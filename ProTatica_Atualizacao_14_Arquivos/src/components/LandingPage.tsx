import React, { useEffect, useState } from 'react';
import { ArrowRight, Play, ScanLine, MessageCircle, FileText, Target, Check } from 'lucide-react';
import TrialRegisterModal from './TrialRegisterModal';
import CommercialCategories from './CommercialCategories';
import { salesLink } from '../utils/commercial';
interface LandingPageProps { onStartClick: () => void; onLoginClick: () => void; }
export default function LandingPage({ onStartClick, onLoginClick }: LandingPageProps) {
  const [trial, setTrial] = useState(false);
  const [payment, setPayment] = useState('');
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const sessionId = params.get('session_id');
    if (params.get('payment_success') === 'true' && sessionId) {
      setPayment('Conferindo o pagamento anterior…');
      fetch('/api/stripe/verify-session', { method: 'POST', headers: {'Content-Type':'application/json'}, body: JSON.stringify({sessionId}) })
        .then(async r => { const d = await r.json(); if (!r.ok) throw new Error(d.error || 'Não foi possível confirmar o pagamento.'); setPayment('Pagamento confirmado. Entre com sua conta ou use a recuperação de senha.'); })
        .catch(e => setPayment(e.message));
    }
  }, []);
  return <div className="min-h-screen bg-[#0b0c10] text-zinc-200 selection:bg-amber-400 selection:text-black">
    <header className="sticky top-0 z-40 border-b border-white/10 bg-[#0b0c10]/95 backdrop-blur-xl"><div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-5 py-5 md:px-8">
      <a href="#inicio" className="text-xl font-black tracking-tight text-white">PRO<span className="text-amber-400">TÁTICA</span><span className="ml-2 text-[10px] font-medium tracking-[0.2em] text-zinc-500">SCOUT & ANÁLISE</span></a>
      <nav aria-label="Navegação principal" className="flex flex-wrap items-center gap-5 text-sm"><a href="#recursos" className="hover:text-white">Como funciona</a><a href="#categorias" className="hover:text-white">Categorias</a><button onClick={onLoginClick} className="rounded-lg border border-white/20 px-4 py-2 font-bold hover:bg-white/10">Entrar</button></nav>
    </div></header>
    <main id="inicio" className="mx-auto max-w-7xl px-5 md:px-8">
      {payment && <p role="status" className="mt-6 rounded-xl border border-amber-400/40 p-4">{payment}</p>}
      <section className="grid items-center gap-12 py-16 md:py-24 lg:grid-cols-[1.1fr_1fr]">
        <div><p className="inline-flex items-center gap-2 rounded-full border border-amber-400/25 bg-amber-400/10 px-4 py-2 text-xs font-bold uppercase tracking-widest text-amber-300"><ScanLine size={15}/>O jogo continua depois do apito</p>
          <h1 className="mt-7 text-5xl font-black leading-[1.04] tracking-tight text-white md:text-7xl">Veja o lance.<br/>Entenda o jogo.<br/><span className="text-amber-400">Prepare a evolução.</span></h1>
          <p className="mt-7 max-w-lg text-lg leading-8 text-zinc-400">Transforme vídeos de partidas em análises táticas, evidências e relatórios para orientar as decisões da sua comissão.</p>
          <div className="mt-8 flex flex-wrap gap-3"><a href={salesLink()} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-3 rounded-xl bg-amber-400 px-6 py-4 font-bold text-black hover:bg-amber-300">Falar sobre minha equipe<ArrowRight size={18}/></a><button onClick={() => setTrial(true)} className="rounded-xl border border-white/20 px-6 py-4 font-semibold hover:bg-white/5">Conhecer a plataforma</button></div>
          <p className="mt-5 text-xs text-zinc-500">Base e regional · Clubes profissionais · Federações e ligas</p>
        </div>
        <div className="relative overflow-hidden rounded-[2rem] border border-white/15 bg-gradient-to-br from-[#1e3029] via-[#121c19] to-[#171014] p-5 shadow-2xl md:p-8">
          <div className="mb-7 flex items-center justify-between text-xs"><span className="font-bold uppercase tracking-widest text-amber-300">A leitura começa em campo</span><span className="rounded-full bg-white/10 px-3 py-1 text-zinc-300">Ilustração</span></div>
          <svg viewBox="0 0 440 285" className="w-full" role="img" aria-label="Ilustração de um campo de futebol com posições e movimentos táticos"><defs><pattern id="pitchGrid" width="44" height="285" patternUnits="userSpaceOnUse"><rect width="22" height="285" fill="#ffffff" opacity="0.025"/></pattern></defs><rect x="1" y="1" width="438" height="283" rx="14" fill="#142b23"/><rect width="440" height="285" fill="url(#pitchGrid)"/><g stroke="#ffffff" strokeOpacity=".27" fill="none" strokeWidth="1.5"><rect x="20" y="20" width="400" height="245"/><path d="M220 20V265"/><circle cx="220" cy="142" r="43"/><path d="M20 85H85V200H20M420 85H355V200H420M20 115H48V170H20M420 115H392V170H420"/></g><g stroke="#fbbf24" strokeWidth="2" strokeDasharray="6 5" opacity=".65"><path d="M120 85L205 108L285 65M148 215L238 180L320 150"/></g>{[[50,142],[120,85],[120,190],[180,142],[205,108],[238,180],[285,65],[320,150]].map(([x,y],i)=><g key={i}><circle cx={x} cy={y} r="17" fill="#fbbf24" opacity=".12"/><circle cx={x} cy={y} r="7" fill="#fbbf24"/></g>)}{[[370,142],[300,105],[295,205],[245,135],[180,60]].map(([x,y],i)=><circle key={i} cx={x} cy={y} r="7" fill="#e2e8f0"/> )}</svg>
          <div className="mt-6 rounded-2xl border border-white/10 bg-black/30 p-5"><div className="flex items-center gap-3"><div className="rounded-xl bg-emerald-400/10 p-3"><MessageCircle className="text-emerald-400" size={22}/></div><div><p className="font-bold text-white">Do pós-jogo ao WhatsApp</p><p className="mt-1 text-xs leading-5 text-zinc-400">PDF enviado ao treinador após a conclusão da análise e ativação da integração.</p></div></div></div>
        </div>
      </section>
      <section id="recursos" className="scroll-mt-24 border-y border-white/10 py-12"><div className="grid gap-8 md:grid-cols-3">{[{icon:Play,title:'Escolha sua partida',text:'Use um vídeo ou selecione o trecho que merece atenção.'},{icon:Target,title:'Encontre evidências',text:'Revise os lances e as observações da IA com sua comissão.'},{icon:FileText,title:'Leve a análise ao treino',text:'Exporte o relatório e configure seu envio ao WhatsApp do treinador.'}].map(({icon:Icon,title,text},i)=><div key={title}><p className="mb-5 text-xs font-bold text-amber-400">0{i+1}</p><Icon size={24} className="mb-4 text-zinc-400"/><h2 className="text-xl font-bold text-white">{title}</h2><p className="mt-3 text-sm leading-6 text-zinc-400">{text}</p></div>)}</div></section>
      <CommercialCategories/>
      <section className="my-8 flex flex-col items-start justify-between gap-6 rounded-3xl border border-amber-400/20 bg-amber-400/5 p-8 md:flex-row md:items-center"><div><h2 className="text-2xl font-black text-white">Sua próxima decisão começa no jogo.</h2><p className="mt-3 text-zinc-400">Conte o que sua equipe precisa. Vamos construir a proposta.</p></div><a href={salesLink()} target="_blank" rel="noopener noreferrer" className="inline-flex shrink-0 items-center gap-2 rounded-xl bg-white px-5 py-4 text-sm font-bold text-black"><MessageCircle size={18}/> (28) 99986-3947</a></section>
      <button onClick={onStartClick} className="mb-8 text-sm text-zinc-400 underline underline-offset-4 hover:text-white">Já conhece? Acessar a plataforma</button>
    </main><footer className="border-t border-white/10 px-5 py-8 text-center text-xs text-zinc-500">© {new Date().getFullYear()} ProTática. Análise assistida por IA, com revisão da comissão técnica.</footer>
    <TrialRegisterModal isOpen={trial} onClose={() => setTrial(false)} onOpenLogin={() => {setTrial(false);onLoginClick();}}/>
  </div>;
}
