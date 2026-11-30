import { propertyInCatalog } from './propertyVisibility.ts';
import { readJSON } from '@/lib/utils';
import { toPublicPropertyCard } from '@/lib/publicProperty';

// Accès direct (serveur) aux biens pour les LISTES publiques, sans self-fetch
// HTTP : lecture du fichier + filtre « visible » + projection carte légère.
// Permet une génération statique/ISR propre (le fetch no-store forçait le
// rendu dynamique et rechargeait tout à chaque visite).
export async function getPropertyCards() {
  const data = await readJSON('properties.json');
  return (Array.isArray(data) ? data : [])
    .filter(propertyInCatalog)
    .map(toPublicPropertyCard);
}

// Les trois pages vendeurs présentent la même référence issue du catalogue public.
export function maisonVendueMontSaintAignan(cartes: Awaited<ReturnType<typeof getPropertyCards>>) {
  return cartes.find(p =>
    p.type === "MAISON" && p.city === "Mont-Saint-Aignan" && p.region === "NORMANDIE" &&
    (p.status === "SOLD" || (p.sold === true && !p.status)) && Number(p.surface) > 0
  );
}
