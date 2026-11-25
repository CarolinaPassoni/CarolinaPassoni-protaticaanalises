import test from 'node:test';
import assert from 'node:assert/strict';
import {randomUUID} from 'node:crypto';
import {db, createUserWithPassword, saveAnalysis, createAuthSession} from '../db-sqlite.js';
import {coachSettings,saveCoachSettings,normalizeCoachPhone,enqueueCoachReport,listCoachReports,processOneCoachReport,sendCoachPdf} from '../services/whatsappService.js';
import {COMMERCIAL_CATEGORIES,salesLink} from '../utils/commercial.js';

function configure() {process.env.WHATSAPP_ACCESS_TOKEN='test-not-real';process.env.WHATSAPP_PHONE_NUMBER_ID='123';process.env.WHATSAPP_GRAPH_VERSION='v27.0';process.env.WHATSAPP_REPORT_TEMPLATE='relatorio_pos_jogo';}
function user() {return createUserWithPassword('wa-'+randomUUID(),'Treinador','TestPassword123!');}
function analysis(id: string) {return saveAnalysis({analysisId:randomUUID(),timeA:'Equipe A',timeB:'Equipe B',placar:'1 x 0',resumoPartida:'Trecho analisado.',videoId:'dQw4w9WgXcQ',analiseJogadores:[],linhaDoTempo:[]},id).id;}

test('Commercial categories have no prices and each contact targets the requested number',()=>{
 assert.deepEqual(COMMERCIAL_CATEGORIES.map(c=>c.name),['Base / Regional','Pro / Clube','Enterprise']);
 for (const c of COMMERCIAL_CATEGORIES) {const url=new URL(salesLink(c.name));assert.equal(url.pathname,'/5528999863947');assert.ok(url.searchParams.get('text')?.includes(c.name));assert.ok(!JSON.stringify(c).includes('R$'));}
});
test('Recipient requires international number, consent and provider configuration',()=>{
 configure();const id=user();assert.equal(normalizeCoachPhone('+55 (28) 99986-3947'),'5528999863947');assert.throws(()=>normalizeCoachPhone('abc'));assert.throws(()=>saveCoachSettings(id,{phone:'5528999863947',enabled:true,consent:false}));
 delete process.env.WHATSAPP_ACCESS_TOKEN;assert.throws(()=>saveCoachSettings(id,{phone:'5528999863947',enabled:true,consent:true}));
 saveCoachSettings(id,{phone:'5528999863947',enabled:false,consent:true});assert.equal(coachSettings(id).enabled,false);configure();
});
test('Queue is private, deduplicated and cancelled when consent is withdrawn',async()=>{
 configure();const owner=user(),other=user(),aid=analysis(owner);
 saveCoachSettings(owner,{phone:'5528999863947',enabled:true,consent:true});saveCoachSettings(other,{phone:'5528999863948',enabled:true,consent:true});
 assert.throws(()=>enqueueCoachReport(other,aid));enqueueCoachReport(owner,aid);enqueueCoachReport(owner,aid);assert.equal(listCoachReports(owner).length,1);assert.equal(listCoachReports(other).length,0);
 saveCoachSettings(owner,{phone:'5528999863947',enabled:false,consent:false});let calls=0;await processOneCoachReport(async()=>{calls++;return 'never';});assert.equal(calls,0);assert.equal(listCoachReports(owner)[0].status,'cancelled');
});
test('PDF is uploaded privately and sent in an approved document template once',async()=>{
 configure();const id=user(),aid=analysis(id);saveCoachSettings(id,{phone:'5528999863947',enabled:true,consent:true});enqueueCoachReport(id,aid);
 let calls=0;
 const transport=(async(url:any,init:any)=>{
   calls++;assert.equal(init.headers.Authorization,'Bearer test-not-real');
   if(String(url).endsWith('/media')){assert.ok(init.body instanceof FormData);const file=init.body.get('file');assert.equal(file.type,'application/pdf');assert.ok(file.size>100);return Response.json({id:'media-test'});}
   const body=JSON.parse(init.body);assert.equal(body.to,'5528999863947');assert.equal(body.type,'template');assert.equal(body.template.components[0].parameters[0].document.id,'media-test');assert.equal(body.template.components[1].parameters[0].text,'Equipe A x Equipe B');return Response.json({messages:[{id:'wamid.test'}]});
 }) as typeof fetch;
 await processOneCoachReport(j=>sendCoachPdf(j,transport));assert.equal(calls,2);assert.equal(listCoachReports(id)[0].status,'accepted');assert.equal(listCoachReports(id)[0].provider_id,'wamid.test');
 await processOneCoachReport(j=>sendCoachPdf(j,transport));assert.equal(calls,2);
});
test('Uncertain message result never causes an automatic duplicate',async()=>{
 configure();const id=user(),aid=analysis(id);saveCoachSettings(id,{phone:'5528999863947',enabled:true,consent:true});enqueueCoachReport(id,aid);let calls=0;
 const transport=(async(url:any)=>{calls++;if(String(url).endsWith('/media'))return Response.json({id:'test'});throw new Error('connection lost');}) as typeof fetch;
 await processOneCoachReport(j=>sendCoachPdf(j,transport));assert.equal(listCoachReports(id)[0].status,'unknown');await processOneCoachReport(j=>sendCoachPdf(j,transport));assert.equal(calls,2);
});
test('WhatsApp endpoints require authentication and ignore another user ID',async()=>{
 const {app}=await import('../../server.js');const server=app.listen(0,'127.0.0.1');await new Promise<void>(r=>server.once('listening',r));
 try {const base=`http://127.0.0.1:${(server.address() as any).port}`;assert.equal((await fetch(base+'/api/whatsapp/coach')).status,401);
 const own=user(),other=user();const headers={'Content-Type':'application/json',Authorization:`Bearer ${createAuthSession(own)}`};
 const r=await fetch(base+'/api/whatsapp/coach',{method:'PUT',headers,body:JSON.stringify({userId:other,phone:'5528999863947',enabled:false,consent:true})});assert.equal(r.status,200);assert.equal(coachSettings(other).phone,'');assert.equal(coachSettings(own).phone,'5528999863947');
 }finally{await new Promise<void>(r=>server.close(()=>r()));}
});
