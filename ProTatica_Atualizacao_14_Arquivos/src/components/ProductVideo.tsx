import React, { useEffect, useRef, useState } from 'react';
import { Play, X, Clapperboard } from 'lucide-react';
export const PRODUCT_VIDEO = '/media/protatica-apresentacao.mp4';
export function ProductVideoPlayer() {
  return <video className="product-video" controls playsInline preload="none" poster="/media/protatica-apresentacao-poster.jpg" aria-label="Apresentação do ProTática em 30 segundos">
    <source src={PRODUCT_VIDEO} type="video/mp4"/>
    <track kind="captions" src="/media/protatica-apresentacao.vtt" srcLang="pt-BR" label="Português"/>
    Seu navegador não reproduz este vídeo. <a href={PRODUCT_VIDEO}>Abrir apresentação em MP4</a>.
  </video>;
}
export function ProductVideoInline() {
  return <div className="product-video-frame"><div className="product-video-heading"><span><Clapperboard size={16}/> APRESENTAÇÃO DA PLATAFORMA</span><span>30 segundos</span></div><ProductVideoPlayer/><div className="product-video-caption"><span className="video-caption-dot"/>Um olhar sobre análise, preparação e evolução.<small>Vídeo sem áudio. Cenas ilustrativas dos recursos.</small></div></div>;
}
export default function ProductVideoAccess() {
  const [open,setOpen]=useState(false);
  const closeRef=useRef<HTMLButtonElement>(null);
  const panelRef=useRef<HTMLDivElement>(null);
  useEffect(()=>{
    if(!open)return;
    const previous=document.activeElement as HTMLElement|null;
    const previousOverflow=document.body.style.overflow;
    document.body.style.overflow='hidden';closeRef.current?.focus();
    const handle=(e:KeyboardEvent)=>{
      if(e.key==='Escape'){setOpen(false);return;}
      // Keep focus within the modal, including native video controls.
      if(e.key==='Tab') {
        const nodes=Array.from(panelRef.current?.querySelectorAll<HTMLElement>('button,video,a[href],summary,[tabindex="0"]') || []);
        const first=nodes[0],last=nodes[nodes.length-1];
        if(e.shiftKey && document.activeElement===first){e.preventDefault();last?.focus();}
        else if(!e.shiftKey && document.activeElement===last){e.preventDefault();first?.focus();}
      }
    };
    document.addEventListener('keydown',handle);
    return ()=>{document.body.style.overflow=previousOverflow;document.removeEventListener('keydown',handle);previous?.focus();};
  },[open]);
  return <>
    <button type="button" className="product-video-access print:hidden" onClick={()=>setOpen(true)} aria-haspopup="dialog"><Play size={16} fill="currentColor"/><span>Ver apresentação</span></button>
    {open && <div className="product-video-backdrop" onClick={e=>{if(e.target===e.currentTarget)setOpen(false);}}><div ref={panelRef} className="product-video-modal" role="dialog" aria-modal="true" aria-labelledby="product-video-title"><div className="product-video-modal-title"><div><p>CONHEÇA O PROTÁTICA</p><h2 id="product-video-title">Do jogo à próxima decisão.</h2></div><button ref={closeRef} type="button" onClick={()=>setOpen(false)} aria-label="Fechar apresentação"><X size={24}/></button></div><ProductVideoPlayer/><details className="product-video-transcript"><summary>Ler conteúdo do vídeo</summary><p>Analise vídeos e trechos de partidas com apoio da IA. Revise lances na linha do tempo. Observe indicadores e o desempenho individual. Organize dossiês do adversário, quadro tático e planos de treino. Acompanhe histórico, comparativos e metas. Exporte o relatório em PDF e configure o envio ao WhatsApp do treinador. As cenas são ilustrativas. O envio depende da ativação da integração e as observações da IA precisam de revisão técnica.</p></details></div></div>}
  </>;
}
