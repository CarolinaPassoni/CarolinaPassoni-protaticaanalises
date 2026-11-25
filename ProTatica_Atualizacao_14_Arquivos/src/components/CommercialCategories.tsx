import React from 'react';
import { ArrowUpRight, Check, MessageCircle } from 'lucide-react';
import { COMMERCIAL_CATEGORIES, salesLink } from '../utils/commercial';
export default function CommercialCategories() {
  return <section id="categorias" className="commercial-section">
    <div className="commercial-intro"><p className="brand-eyebrow">UMA PROPOSTA PARA CADA REALIDADE</p><h2>Da base ao profissional.<br/><span>Encontre o seu perfil.</span></h2><p>Conte o que sua equipe precisa. Combinamos recursos, volume de jogos e condições diretamente pelo WhatsApp.</p></div>
    <div className="commercial-grid">{COMMERCIAL_CATEGORIES.map((c,i)=><article key={c.id} className={`commercial-card ${i===1?'commercial-card-featured':''}`}>
      <p className="commercial-card-tag">{c.tag}</p><h3>{c.name}</h3><p className="commercial-card-audience">{c.audience}</p>
      <ul>{c.features.map(f=><li key={f}><Check size={17}/><span>{f}</span></li>)}</ul>
      <div className="commercial-card-bottom"><p>Condições sob consulta</p><a href={salesLink(c.name)} target="_blank" rel="noopener noreferrer"><MessageCircle size={18}/>Negociar pelo WhatsApp<ArrowUpRight size={16}/></a></div>
    </article>)}</div>
  </section>;
}
