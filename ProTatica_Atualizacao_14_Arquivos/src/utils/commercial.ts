export const SALES_PHONE = '5528999863947';
export const salesLink = (category = '') => `https://wa.me/${SALES_PHONE}?text=${encodeURIComponent(`Olá! Quero conhecer o ProTática${category ? ` para ${category}` : ''} e negociar uma proposta.`)}`;
export const COMMERCIAL_CATEGORIES = [
  { id: 'base', name: 'Base / Regional', tag: 'Desenvolva sua equipe', audience: 'Categorias de base, escolinhas estruturadas, clubes estaduais, futebol feminino regional e projetos amadores.', features: ['Uma equipe e volume de jogos a combinar', 'Relatórios táticos essenciais', 'Análise de vídeos e evidências dos lances', 'Relatório pós-jogo pelo WhatsApp, após configuração'] },
  { id: 'pro', name: 'Pro / Clube', tag: 'Apoie sua comissão técnica', audience: 'Clubes profissionais e comissões técnicas com analista dedicado.', features: ['Categorias e jogos definidos na proposta', 'Análises táticas e comparativos', 'Exportação de relatórios', 'Envio automático ao WhatsApp do treinador'] },
  { id: 'enterprise', name: 'Enterprise', tag: 'Estrutura sob medida', audience: 'Clubes de grande porte, federações e ligas.', features: ['Escopo para base e profissional', 'Integrações personalizadas sob avaliação', 'Suporte e condições de atendimento a combinar', 'Treinamento da comissão conforme contratação'] },
];
