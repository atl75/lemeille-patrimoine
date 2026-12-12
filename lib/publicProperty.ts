import { displayPhoto } from './propertyMedia.ts';
import { codePostalDe } from './sectors.ts';
import { lotsImmeublePublics } from './immeuble.ts';

// Projection « publique » d'un bien : ne renvoie que les champs destinés
// aux visiteurs. Retire les données sensibles jamais destinées au public —
// propriétaires, notaires, acquéreur, montants financiers (net vendeur,
// commissions), documents administratifs (titre de propriété, DPE, mandat,
// PV d'AG…) et référence cadastrale.
//
// Confidentialité de l'adresse : en précision « AREA » (zone), l'adresse
// exacte n'est JAMAIS exposée — la requête carte est réduite à la ville.
// Projection « carte » ULTRA-légère pour les LISTES (page /immobilier, accueil,
// secteurs). PropertyCard est un composant client : tout objet qu'on lui passe
// est sérialisé dans le payload RSC. On ne garde donc que les champs affichés
// sur la carte + ceux nécessaires au filtrage/tri, et une seule image (la 1ʳᵉ).
// Évite d'embarquer descriptions, galeries complètes, plans, vidéos, map… ×N biens.
export function toPublicPropertyCard(p: any) {
  if (!p || typeof p !== 'object') return p;
  const firstImage = Array.isArray(p.images) && p.images[0] ? [displayPhoto(p.images[0], p.photoWatermark === true)] : [];
  return {
    id: p.id,
    title: p.title,
    type: p.type,
    ...(p.type==='IMMEUBLE' ? {buildingLotCount:lotsImmeublePublics(p)?.length || 0} : {}),
    city: p.city,
    region: p.region,
    price: p.price,
    priceOnRequest: p.priceOnRequest,
    surface: p.surface,
    rooms: p.rooms,
    landSize: p.type === 'MAISON' ? p.landSize : undefined,
    dpe: p.dpe ? { classEnergy: p.dpe.classEnergy, classGES: p.dpe.classGES } : undefined,
    // Code postal SEUL, jamais la rue : il sert à départager deux secteurs que
    // la commune ne suffit pas à séparer — « Rouen » couvre les deux rives,
    // 76000 la droite et 76100 la gauche. Il ne dit rien de plus que le
    // quartier, ce que la page de secteur affiche déjà en listant le bien ;
    // la confidentialité de l'adresse exacte reste entière.
    postalCode: codePostalDe(p),
    features: Array.isArray(p.features) ? p.features : [],
    images: firstImage,
    featured: p.featured,
    entreeDeGamme: p.entreeDeGamme,
    visible: p.visible,
    ...(p.unlisted === true ? { unlisted: true } : {}),
    sold: p.sold,
    status: p.status,
    soldDate: p.soldDate,
    sortOrder: p.sortOrder,
  };
}

export function toPublicProperty(p: any) {
  if (!p || typeof p !== 'object') return p;

  const precision = p.map?.precision === 'EXACT' ? 'EXACT' : 'AREA';
  const map = p.map
    ? {
        precision,
        zoom: p.map.zoom,
        query: precision === 'EXACT' ? p.map.query : (p.city || ''),
      }
    : undefined;

  return {
    id: p.id,
    title: p.title,
    type: p.type,
    ...(p.type==='IMMEUBLE' ? {buildingLots:lotsImmeublePublics(p)} : {}),
    city: p.city,
    region: p.region,
    price: p.price,
    priceOnRequest: p.priceOnRequest,
    surface: p.surface,
    rooms: p.rooms,
    // Superficie du terrain : pertinente uniquement pour une maison
    landSize: p.type === 'MAISON' ? p.landSize : undefined,
    annexSurface: p.annexSurface,
    propertyTaxAmount: p.propertyTaxAmount,
    coproChargesMonthly: p.coproChargesMonthly,
    description: p.description,
    images: p.photoWatermark === true && Array.isArray(p.images)
      ? p.images.map((src: string) => displayPhoto(src, true)) : p.images,
    features: p.features,
    dpe: p.dpe,
    videoUrl: p.videoUrl,
    floorPlan: p.floorPlan,
    floorPlans: p.floorPlans,
    featured: p.featured,
    entreeDeGamme: p.entreeDeGamme,
    visible: p.visible,
    ...(p.unlisted === true ? { unlisted: true } : {}),
    sold: p.sold,
    status: p.status,
    soldDate: p.soldDate,
    sortOrder: p.sortOrder,
    map,
  };
}
