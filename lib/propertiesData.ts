import { reportagePublic, venteConclue } from './vitrine';
import { propertyInCatalog } from './propertyVisibility.ts';
import { readJSON } from '@/lib/utils';
import { toPublicPropertyCard } from '@/lib/publicProperty';

// Accès direct (serveur) aux biens pour les LISTES publiques, sans self-fetch
// HTTP : lecture du fichier + filtre « visible » + projection carte légère.
// Permet une génération statique/ISR propre (le fetch no-store forçait le
// rendu dynamique et rechargeait tout à chaque visite).
async function catalogue() {
  const data = await readJSON('properties.json');
  return (Array.isArray(data) ? data : [])
    .filter(propertyInCatalog);
}

export async function getPropertyCards() {
  return (await catalogue()).map(toPublicPropertyCard);
}

// Une seule lecture, y compris pour le reportage des pages vendeurs.
export async function vitrineVendeur() {
  const biens = await catalogue();
  return { cartes: biens.map(toPublicPropertyCard), reportage: reportagePublic(biens) };
}

// Les trois pages vendeurs présentent la même référence issue du catalogue public.
export function maisonVendueMontSaintAignan(cartes: Awaited<ReturnType<typeof getPropertyCards>>) {
  return cartes.find(p =>
    p.type === "MAISON" && p.city === "Mont-Saint-Aignan" && p.region === "NORMANDIE" &&
    venteConclue(p) && Number(p.surface) > 0
  );
}
