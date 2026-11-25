import React from 'react';
import CommercialCategories from './CommercialCategories';
interface PlansModuleProps { isAdmin?: boolean; currentPlanId?: string | null; }
export const PlansModule: React.FC<PlansModuleProps> = () => <div className="pb-12"><CommercialCategories/><p className="text-sm text-zinc-400">A proposta e a liberação dos recursos são definidas com a equipe ProTática. Consulte as condições pelo WhatsApp.</p></div>;
export default PlansModule;
