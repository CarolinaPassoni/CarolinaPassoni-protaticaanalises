import React, { useEffect, useState } from 'react';
import { MessageCircle, ChevronDown } from 'lucide-react';
import { getAuthHeaders } from '../services/geminiService';
const labels: Record<string,string> = {queued:'Na fila',processing:'Preparando envio',accepted:'Aceito pelo WhatsApp',failed:'Falha no envio',unknown:'Resultado não confirmado',cancelled:'Cancelado'};
export default function CoachWhatsAppSettings() {
  const [open,setOpen] = useState(false);
  const [phones,setPhones] = useState<string[]>(['']);
  const [enabled,setEnabled] = useState(false);
  const [consent,setConsent] = useState(false);
  const [provider,setProvider] = useState<any>(null);
  const [jobs,setJobs] = useState<any[]>([]);
  const [message,setMessage] = useState('');
  const [busy,setBusy] = useState(false);
  const [loaded,setLoaded] = useState(false);
  const load = async (refreshSettings = true) => {
    try {
      const r = await fetch('/api/whatsapp/coach', {headers:getAuthHeaders()});
      const d = await r.json();
      if (!r.ok) throw new Error(d.error || 'Não foi possível carregar o WhatsApp.');
      if (refreshSettings) {setPhones(d.settings.phones?.length ? d.settings.phones : [d.settings.phone || '']);setEnabled(d.settings.enabled);setConsent(d.settings.consent);}
      setProvider(d.settings.provider);setJobs(d.jobs || []);setLoaded(true);
    } catch(e) {setMessage(e instanceof Error ? e.message : 'Erro de conexão.');}
  };
  useEffect(() => { if (!open) return; void load(); const timer = setInterval(() => {void load(false);},15000); return () => clearInterval(timer); },[open]);
  const save = async (e: React.FormEvent) => {
    e.preventDefault();setBusy(true);setMessage('');
    try {
      const r = await fetch('/api/whatsapp/coach', {method:'PUT',headers:{...getAuthHeaders(),'Content-Type':'application/json'},body:JSON.stringify({phones:phones.map(p=>p.trim()).filter(Boolean),enabled,consent})});
      const d = await r.json();if (!r.ok) throw new Error(d.error || 'Não foi possível salvar.');
      setMessage('Preferências salvas. A automação vale para as próximas análises concluídas.');await load();
    } catch(e) {setMessage(e instanceof Error ? e.message : 'Falha ao salvar.');}
    finally {setBusy(false);}
  };
  const resend = async () => {
    setBusy(true);setMessage('');
    try {
      const r = await fetch('/api/whatsapp/coach/resend-latest', {method:'POST',headers:getAuthHeaders()});
      const d = await r.json();if (!r.ok) throw new Error(d.error || 'Não foi possível reenviar.');
      setMessage('Relatório mais recente na fila de envio pelo WhatsApp.');await load(false);
    } catch(e) {setMessage(e instanceof Error ? e.message : 'Falha ao reenviar.');}
    finally {setBusy(false);}
  };
  return <section className="rounded-2xl border border-emerald-400/20 bg-emerald-400/5 p-5">
    <button type="button" aria-expanded={open} onClick={()=>setOpen(!open)} className="flex w-full items-center justify-between gap-3 text-left"><span className="flex items-center gap-3"><MessageCircle className="text-emerald-400"/><span><span className="block font-bold text-white">Relatório no WhatsApp</span><span className="mt-1 block text-xs text-zinc-400">Configure o destinatário e acompanhe os envios automáticos.</span></span></span><ChevronDown className={open ? 'rotate-180' : ''}/></button>
    {open && <div className="mt-6">{!loaded ? <p role="status" className="text-sm text-zinc-300">{message || 'Carregando configurações…'}</p> : <>
      {!provider?.configured && <p className="mb-4 rounded-xl bg-amber-400/10 p-3 text-sm text-amber-200">Integração pendente. O administrador precisa configurar a integração do WhatsApp no servidor. Você pode salvar o número enquanto isso.</p>}
      <form onSubmit={save} className="space-y-4"><div><span className="block text-sm text-zinc-300">Números de WhatsApp que recebem o relatório (com país e DDD)</span>{phones.map((p,i)=><div key={i} className="mt-2 flex max-w-md gap-2"><input type="tel" inputMode="tel" autoComplete="tel" value={p} onChange={e=>setPhones(phones.map((x,j)=>j===i?e.target.value:x))} placeholder="5528999999999" className="block w-full rounded-xl border border-white/20 bg-black/30 p-3 text-white"/>{phones.length>1&&<button type="button" onClick={()=>setPhones(phones.filter((_,j)=>j!==i))} className="rounded-xl border border-white/20 px-3 text-sm text-zinc-300">Remover</button>}</div>)}{phones.length<10&&<button type="button" onClick={()=>setPhones([...phones,''])} className="mt-3 rounded-xl border border-emerald-400/50 px-4 py-2 text-sm font-bold text-emerald-300">+ Adicionar outro número</button>}<p className="mt-2 text-xs text-zinc-400">O PDF é enviado para todos os números da lista ao concluir uma análise.</p></div>
      <label className="flex items-start gap-3 text-sm text-zinc-300"><input type="checkbox" checked={consent} onChange={e=>{setConsent(e.target.checked);if(!e.target.checked)setEnabled(false);}} className="mt-1"/>Os destinatários autorizaram receber os relatórios desta conta nesses números.</label>
      <label className="flex items-start gap-3 text-sm text-zinc-300"><input type="checkbox" checked={enabled} disabled={!provider?.configured || !consent} onChange={e=>setEnabled(e.target.checked)} className="mt-1"/>Enviar automaticamente o PDF quando uma nova análise for concluída.</label>
      <p className="text-xs text-zinc-400">O envio acontece após a análise do vídeo, sem detecção automática do apito final. O relatório segue com as ressalvas e limitações registradas na análise.</p>
      <div className="flex flex-wrap gap-3"><button disabled={busy} className="rounded-xl bg-emerald-400 px-5 py-3 text-sm font-bold text-black disabled:opacity-50">{busy?'Salvando…':'Salvar preferências'}</button><button type="button" disabled={busy || !enabled || !consent} onClick={resend} className="rounded-xl border border-emerald-400/50 px-5 py-3 text-sm font-bold text-emerald-300 disabled:opacity-50">Reenviar relatório mais recente pelo WhatsApp</button></div><p role="status" className="text-sm text-amber-200">{message}</p></form>
      <div className="mt-6 border-t border-white/10 pt-5"><h3 className="font-bold text-white">Últimos envios</h3><p className="my-2 text-xs text-zinc-400">“Aceito pelo WhatsApp” confirma o recebimento pela API, sem confirmar entrega ou leitura no aparelho. Falhas não são reenviadas automaticamente para evitar duplicidade.</p>{jobs.length===0?<p className="mt-3 text-sm text-zinc-400">Nenhum envio registrado.</p>:<ul className="divide-y divide-white/10">{jobs.map(j=><li key={j.id} className="flex flex-wrap justify-between gap-2 py-3 text-xs text-zinc-300"><span>{new Date(j.created_at).toLocaleString('pt-BR')} · {j.phone}</span><span>{labels[j.status] || j.status}{j.error ? ` (${j.error})` : ''}</span></li>)}</ul>}</div>
    </>}</div>}
  </section>;
}
