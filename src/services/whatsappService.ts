import { randomUUID } from 'node:crypto';
import { db, getAnalysisById, enrichAnalysisFromDb } from '../db-sqlite.js';
import { generateAnalysisPdf } from './pdfService.js';

// Additive tables preserve existing accounts, plans and analyses.
db.exec(`
  CREATE TABLE IF NOT EXISTS coach_whatsapp_settings (
    user_id TEXT PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
    phone TEXT NOT NULL, enabled INTEGER NOT NULL DEFAULT 0,
    consent_at TEXT, updated_at TEXT NOT NULL
  );
  CREATE TABLE IF NOT EXISTS coach_whatsapp_jobs (
    id TEXT PRIMARY KEY, user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    analysis_id TEXT NOT NULL, phone TEXT NOT NULL, status TEXT NOT NULL,
    provider_id TEXT, error TEXT, created_at TEXT NOT NULL, updated_at TEXT NOT NULL,
    UNIQUE(user_id, analysis_id, phone)
  );
  CREATE INDEX IF NOT EXISTS coach_whatsapp_jobs_status ON coach_whatsapp_jobs(status, created_at);
`);
// Migração: versões antigas tinham UNIQUE(user_id, analysis_id), que impedia
// enviar o mesmo relatório para vários números. Recria a tabela preservando os jobs.
{
  const row: any = db.prepare("SELECT sql FROM sqlite_master WHERE type='table' AND name='coach_whatsapp_jobs'").get();
  if (row?.sql && !row.sql.includes('analysis_id, phone')) {
    db.exec(`
      CREATE TABLE coach_whatsapp_jobs_new (
        id TEXT PRIMARY KEY, user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        analysis_id TEXT NOT NULL, phone TEXT NOT NULL, status TEXT NOT NULL,
        provider_id TEXT, error TEXT, created_at TEXT NOT NULL, updated_at TEXT NOT NULL,
        UNIQUE(user_id, analysis_id, phone)
      );
      INSERT OR IGNORE INTO coach_whatsapp_jobs_new SELECT * FROM coach_whatsapp_jobs;
      DROP TABLE coach_whatsapp_jobs;
      ALTER TABLE coach_whatsapp_jobs_new RENAME TO coach_whatsapp_jobs;
      CREATE INDEX IF NOT EXISTS coach_whatsapp_jobs_status ON coach_whatsapp_jobs(status, created_at);
    `);
  }
}

export function normalizeCoachPhone(input: unknown): string {
  const phone = String(input || '').replace(/[\s()+.\-]/g, '');
  if (!/^[1-9]\d{7,14}$/.test(phone)) throw new Error('Informe o telefone com código do país e DDD, por exemplo: 5528999999999.');
  return phone;
}

export type WhatsAppProvider = 'meta' | 'evolution';

// WHATSAPP_PROVIDER=meta (padrão, API oficial da Meta) ou evolution
// (Evolution API open source, self-hosted e gratuita — ver docs/WHATSAPP.md).
export function whatsappProvider(): WhatsAppProvider | 'invalid' {
  const raw = String(process.env.WHATSAPP_PROVIDER || 'meta').trim().toLowerCase();
  return raw === 'meta' || raw === 'evolution' ? raw : 'invalid';
}

export function whatsappReadiness() {
  const provider = whatsappProvider();
  if (provider === 'invalid') {
    return { configured: false, provider, missing: ['WHATSAPP_PROVIDER inválido (use meta ou evolution)'] };
  }
  if (provider === 'evolution') {
    const names = ['EVOLUTION_API_URL', 'EVOLUTION_API_KEY', 'EVOLUTION_INSTANCE'];
    const missing = names.filter(n => !String(process.env[n] || '').trim());
    const url = String(process.env.EVOLUTION_API_URL || '').trim();
    if (url) {
      try {
        const parsed = new URL(url);
        if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') missing.push('EVOLUTION_API_URL inválida');
      } catch { missing.push('EVOLUTION_API_URL inválida'); }
    }
    const instance = String(process.env.EVOLUTION_INSTANCE || '').trim();
    if (instance && !/^[\w.-]+$/.test(instance)) missing.push('EVOLUTION_INSTANCE inválida');
    return { configured: missing.length === 0, provider, missing };
  }
  const names = ['WHATSAPP_ACCESS_TOKEN', 'WHATSAPP_PHONE_NUMBER_ID', 'WHATSAPP_GRAPH_VERSION', 'WHATSAPP_REPORT_TEMPLATE'];
  const missing = names.filter(n => !String(process.env[n] || '').trim());
  if (process.env.WHATSAPP_GRAPH_VERSION && !/^v\d+\.\d+$/.test(process.env.WHATSAPP_GRAPH_VERSION)) missing.push('WHATSAPP_GRAPH_VERSION inválida');
  if (process.env.WHATSAPP_PHONE_NUMBER_ID && !/^\d+$/.test(process.env.WHATSAPP_PHONE_NUMBER_ID)) missing.push('WHATSAPP_PHONE_NUMBER_ID inválido');
  return { configured: missing.length === 0, provider, missing };
}

export function coachSettings(userId: string) {
  const row: any = db.prepare('SELECT phone, enabled, consent_at FROM coach_whatsapp_settings WHERE user_id = ?').get(userId);
  const phones = String(row?.phone || '').split(',').map((p: string) => p.trim()).filter(Boolean);
  return { phone: phones[0] || '', phones, enabled: Boolean(row?.enabled), consent: Boolean(row?.consent_at), provider: whatsappReadiness() };
}

export function saveCoachSettings(userId: string, input: any) {
  if (typeof input.enabled !== 'boolean' || typeof input.consent !== 'boolean') throw new Error('Informe as opções de envio e autorização.');
  const rawPhones: unknown[] = Array.isArray(input.phones) ? input.phones : String(input.phone || '').split(/[,;\n]/);
  const phones = [...new Set(rawPhones.map((p: unknown) => String(p || '').trim()).filter(Boolean).map(normalizeCoachPhone))];
  if (phones.length > 10) throw new Error('Informe no máximo 10 números de WhatsApp.');
  const phone = phones.join(',');
  if (input.enabled && (!phones.length || !input.consent)) throw new Error('Para ativar, informe ao menos um número e confirme a autorização dos destinatários.');
  if (input.enabled && !whatsappReadiness().configured) throw new Error('A integração do WhatsApp ainda precisa ser configurada no servidor.');
  const now = new Date().toISOString();
  db.prepare(`INSERT INTO coach_whatsapp_settings(user_id,phone,enabled,consent_at,updated_at) VALUES(?,?,?,?,?)
    ON CONFLICT(user_id) DO UPDATE SET phone=excluded.phone,enabled=excluded.enabled,consent_at=excluded.consent_at,updated_at=excluded.updated_at`)
    .run(userId, phone, input.enabled ? 1 : 0, input.consent ? now : null, now);
  // Revoked consent or a changed recipient also cancels already queued work.
  const keep = phones.length ? phones.map(() => '?').join(',') : "''";
  db.prepare(`UPDATE coach_whatsapp_jobs SET status='cancelled',updated_at=? WHERE user_id=? AND status='queued' AND (phone NOT IN (${keep}) OR ?=0)`)
    .run(now, userId, ...phones, input.enabled && input.consent ? 1 : 0);
  return coachSettings(userId);
}

export function enqueueCoachReport(userId: string, analysisId: string) {
  const settings = coachSettings(userId);
  if (!settings.enabled || !settings.consent || !settings.phones.length) return null;
  if (!getAnalysisById(analysisId, userId)) throw new Error('Análise não encontrada para esta conta.');
  const now = new Date().toISOString();
  for (const phone of settings.phones) {
    db.prepare(`INSERT OR IGNORE INTO coach_whatsapp_jobs(id,user_id,analysis_id,phone,status,created_at,updated_at) VALUES(?,?,?,?,'queued',?,?)`)
      .run(randomUUID(), userId, analysisId, phone, now, now);
  }
  return db.prepare('SELECT id,status,phone FROM coach_whatsapp_jobs WHERE user_id=? AND analysis_id=?').all(userId, analysisId);
}

export function resendLatestCoachReport(userId: string) {
  const settings = coachSettings(userId);
  if (!settings.enabled || !settings.consent || !settings.phones.length) throw new Error('Ative o envio e confirme a autorização dos destinatários antes de reenviar.');
  const latest: any = db.prepare('SELECT id FROM analyses WHERE user_id=? ORDER BY created_at DESC LIMIT 1').get(userId);
  if (!latest?.id) throw new Error('Nenhuma análise concluída encontrada para esta conta.');
  const now = new Date().toISOString();
  for (const phone of settings.phones) {
    db.prepare(`INSERT INTO coach_whatsapp_jobs(id,user_id,analysis_id,phone,status,created_at,updated_at) VALUES(?,?,?,?,'queued',?,?)
      ON CONFLICT(user_id,analysis_id,phone) DO UPDATE SET status='queued',provider_id=NULL,error=NULL,updated_at=excluded.updated_at`)
      .run(randomUUID(), userId, latest.id, phone, now, now);
  }
  return db.prepare('SELECT id,status,analysis_id,phone FROM coach_whatsapp_jobs WHERE user_id=? AND analysis_id=?').all(userId, latest.id);
}

export function listCoachReports(userId: string) {
  return db.prepare(`SELECT id,analysis_id,phone,status,provider_id,error,created_at,updated_at FROM coach_whatsapp_jobs WHERE user_id=? ORDER BY created_at DESC LIMIT 20`).all(userId);
}

class ProviderFailure extends Error {
  constructor(public safeCode: string, public uncertain = false) { super(safeCode); }
}

function reportTitle(analysis: any): string {
  return `${String(analysis.timeA || 'Equipe A')} x ${String(analysis.timeB || 'Equipe B')}`.replace(/[\r\n\t]+/g, ' ').slice(0, 200);
}

// Evolution API (open source, self-hosted): envia texto de acompanhamento e o
// PDF como documento em base64. Não é a API oficial da Meta — ver docs/WHATSAPP.md.
async function sendCoachPdfEvolution(job: any, transport: typeof fetch): Promise<string> {
  const analysis = getAnalysisById(job.analysis_id, job.user_id);
  if (!analysis) throw new ProviderFailure('ANALYSIS_UNAVAILABLE');
  const title = reportTitle(analysis);
  const base = String(process.env.EVOLUTION_API_URL || '').trim().replace(/\/+$/, '');
  const instance = encodeURIComponent(String(process.env.EVOLUTION_INSTANCE || '').trim());
  const headers = { apikey: String(process.env.EVOLUTION_API_KEY || ''), 'Content-Type': 'application/json' };
  // Acorda o serviço Evolution antes (plano free hiberna e o primeiro
  // request pode estourar o timeout): ping na raiz com espera generosa.
  try { await transport(`${base}/`, { signal: AbortSignal.timeout(90000) }); } catch { /* segue para o envio */ }
  // Texto primeiro: se ele falhar, nenhum PDF foi enviado e a fila pode tentar de novo.
  let textResponse: Response;
  try {
    textResponse = await transport(`${base}/message/sendText/${instance}`, {
      method: 'POST', headers, signal: AbortSignal.timeout(60000),
      body: JSON.stringify({ number: job.phone, text: `Olá! Seu relatório PROTÁTICA de ${title} ficou pronto. O PDF segue logo abaixo.` }),
    });
  } catch { throw new ProviderFailure('EVOLUTION_UNREACHABLE'); }
  if (!textResponse.ok) throw new ProviderFailure(`EVOLUTION_REJECTED_${textResponse.status}`, textResponse.status >= 500);
  // PDF depois do texto e com teto de tempo: geração travada não pode
  // deixar o envio preso em "Preparando envio" para sempre.
  const pdf = await Promise.race([
    generateAnalysisPdf(enrichAnalysisFromDb(analysis)),
    new Promise<never>((_, reject) => setTimeout(() => reject(new ProviderFailure('PDF_TIMEOUT')), 60000)),
  ]);
  let response: Response;
  try {
    response = await transport(`${base}/message/sendMedia/${instance}`, {
      method: 'POST', headers, signal: AbortSignal.timeout(120000),
      body: JSON.stringify({
        number: job.phone,
        mediatype: 'document',
        mimetype: 'application/pdf',
        caption: `Relatório PROTÁTICA — ${title}`,
        media: Buffer.from(pdf.buffer).toString('base64'),
        fileName: pdf.filename,
      }),
    });
  } catch { throw new ProviderFailure('SEND_RESULT_UNKNOWN', true); }
  const result: any = await response.json().catch(() => ({}));
  if (!response.ok) throw new ProviderFailure(`EVOLUTION_REJECTED_${response.status}`, response.status >= 500);
  const providerId = result?.key?.id || result?.id || result?.messageId;
  if (!providerId) throw new ProviderFailure('SEND_RESULT_UNKNOWN', true);
  return String(providerId);
}

export async function sendCoachPdf(job: any, transport: typeof fetch = fetch) {
  if (!whatsappReadiness().configured) throw new ProviderFailure('WHATSAPP_NOT_CONFIGURED');
  return whatsappProvider() === 'evolution'
    ? sendCoachPdfEvolution(job, transport)
    : sendCoachPdfMeta(job, transport);
}

async function sendCoachPdfMeta(job: any, transport: typeof fetch = fetch) {
  const analysis = getAnalysisById(job.analysis_id, job.user_id);
  if (!analysis) throw new ProviderFailure('ANALYSIS_UNAVAILABLE');
  const pdf = await generateAnalysisPdf(enrichAnalysisFromDb(analysis));
  const base = `https://graph.facebook.com/${process.env.WHATSAPP_GRAPH_VERSION}/${process.env.WHATSAPP_PHONE_NUMBER_ID}`;
  const headers = { Authorization: `Bearer ${process.env.WHATSAPP_ACCESS_TOKEN}` };
  const form = new FormData();
  form.append('messaging_product', 'whatsapp');
  form.append('type', 'application/pdf');
  form.append('file', new Blob([new Uint8Array(pdf.buffer)], {type:'application/pdf'}), pdf.filename);
  const upload = await transport(`${base}/media`, {method:'POST', headers, body: form, signal: AbortSignal.timeout(60000)});
  const media: any = await upload.json().catch(() => ({}));
  if (!upload.ok || !media.id) throw new ProviderFailure(`MEDIA_REJECTED_${media?.error?.code || upload.status}`);
  const title = reportTitle(analysis);
  let response: Response;
  try {
    response = await transport(`${base}/messages`, {
      method:'POST', headers: {...headers, 'Content-Type':'application/json'}, signal: AbortSignal.timeout(60000),
      body: JSON.stringify({ messaging_product:'whatsapp', recipient_type:'individual', to:job.phone, type:'template',
        template: { name:process.env.WHATSAPP_REPORT_TEMPLATE, language:{code:process.env.WHATSAPP_TEMPLATE_LANGUAGE || 'pt_BR'},
          components:[{type:'header',parameters:[{type:'document',document:{id:media.id,filename:pdf.filename}}]},
            {type:'body',parameters:[{type:'text',text:title}]}] } }),
    });
  } catch { throw new ProviderFailure('SEND_RESULT_UNKNOWN', true); }
  const result: any = await response.json().catch(() => ({}));
  if (!response.ok) throw new ProviderFailure(`MESSAGE_REJECTED_${result?.error?.code || response.status}`, response.status >= 500);
  if (!result.messages?.[0]?.id) throw new ProviderFailure('SEND_RESULT_UNKNOWN', true);
  return String(result.messages[0].id);
}

// Claim one row atomically: safe with more than one server process.
export async function processOneCoachReport(send: (job: any) => Promise<string> = sendCoachPdf) {
  if (!whatsappReadiness().configured) return false;
  const job: any = db.transaction(() => {
    const row = db.prepare(`SELECT * FROM coach_whatsapp_jobs WHERE status='queued' ORDER BY created_at LIMIT 1`).get();
    if (!row) return null;
    db.prepare(`UPDATE coach_whatsapp_jobs SET status='processing',updated_at=? WHERE id=? AND status='queued'`).run(new Date().toISOString(),row.id);
    return row;
  });
  if (!job) return false;
  const settings = coachSettings(job.user_id);
  if (!settings.enabled || !settings.consent || !settings.phones.includes(job.phone)) {
    db.prepare(`UPDATE coach_whatsapp_jobs SET status='cancelled',updated_at=? WHERE id=?`).run(new Date().toISOString(),job.id);
    return true;
  }
  let providerId: string;
  try { providerId = await send(job); }
  catch (error) {
    const status = error instanceof ProviderFailure && error.uncertain ? 'unknown' : 'failed';
    const code = error instanceof ProviderFailure ? error.safeCode : 'REPORT_PREPARATION_FAILED';
    db.prepare('UPDATE coach_whatsapp_jobs SET status=?,error=?,updated_at=? WHERE id=?').run(status,code,new Date().toISOString(),job.id);
    return true;
  }
  // A database failure after API acceptance must never cause an automatic resend.
  db.prepare(`UPDATE coach_whatsapp_jobs SET status='accepted',provider_id=?,error=NULL,updated_at=? WHERE id=?`).run(providerId,new Date().toISOString(),job.id);
  return true;
}

export function startCoachReportWorker() {
  let busy = false;
  const tick = async () => {
    if (busy) return;
    busy = true;
    try {
      // An interrupted send has an uncertain outcome. Do not resend blindly.
      db.prepare(`UPDATE coach_whatsapp_jobs SET status='unknown',error='INTERRUPTED_SEND',updated_at=? WHERE status='processing' AND updated_at<?`)
        .run(new Date().toISOString(),new Date(Date.now()-10*60*1000).toISOString());
      for (let i=0;i<5;i++) if (!await processOneCoachReport()) break;
    } catch { console.warn('[WhatsApp] Falha no processamento da fila; consulte o histórico de envios.'); }
    finally { busy = false; }
  };
  const timer = setInterval(() => { void tick(); }, 15000);
  timer.unref();
  void tick();
  return () => clearInterval(timer);
}
