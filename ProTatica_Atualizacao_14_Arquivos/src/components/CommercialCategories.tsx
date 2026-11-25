import React from 'react';
import { ArrowUpRight, Check, MessageCircle } from 'lucide-react';
import { COMMERCIAL_CATEGORIES, salesLink } from '../utils/commercial';
export default function CommercialCategories() {
  return <section id="categorias" className="scroll-mt-24 py-12">
    <div className="mb-9"><p className="text-xs font-bold uppercase tracking-[0.25em] text-amber-400">Do primeiro treino ao próximo desafio</p><h2 className="mt-3 text-3xl md:text-5xl font-black text-white">O seu futebol. A sua estrutura.</h2><p className="mt-4 max-w-2xl text-zinc-400">Escolha o perfil da sua equipe. Vamos combinar recursos, quantidade de jogos e condições pelo WhatsApp.</p></div>
    <div className="grid gap-5 lg:grid-cols-3">{COMMERCIAL_CATEGORIES.map((c, i) => <article key={c.id} className={`flex flex-col rounded-3xl border p-7 ${i === 1 ? 'border-amber-400/60 bg-gradient-to-b from-amber-500/10 to-[#160d12]' : 'border-white/10 bg-white/[0.03]'}`}>
      <p className="text-xs uppercase tracking-widest text-amber-300">{c.tag}</p><h3 className="mt-4 text-2xl font-black text-white">{c.name}</h3><p className="mt-4 text-sm leading-6 text-zinc-400">{c.audience}</p>
      <ul className="my-7 flex-1 space-y-4">{c.features.map(f => <li key={f} className="flex gap-3 text-sm text-zinc-300"><Check className="mt-0.5 h-4 w-4 shrink-0 text-amber-400"/>{f}</li>)}</ul>
      <p className="mb-4 text-sm font-semibold text-white">Condições sob consulta</p><a href={salesLink(c.name)} target="_blank" rel="noopener noreferrer" className="flex items-center justify-center gap-2 rounded-xl bg-amber-400 px-4 py-4 text-sm font-bold text-zinc-950 hover:bg-amber-300"><MessageCircle size={18}/>Negociar pelo WhatsApp<ArrowUpRight size={16}/></a>
    </article>)}</div>
  </section>;
}
