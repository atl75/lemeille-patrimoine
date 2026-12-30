import { agencyPhoto, displayPhoto } from './propertyMedia.ts';
import { propertyInCatalog } from './propertyVisibility.ts';

type Statut = { sold?: boolean; status?: string; visible?: boolean; unlisted?: boolean };
export function venteConclue(p: Statut) {
  return p.status === 'SOLD' || (!p.status && p.sold === true);
}

export function bilanPublic(biens: Statut[]) {
  let vendus = 0, compromis = 0;
  for (const p of biens) {
    if (!propertyInCatalog(p)) continue;
    if (p.status === 'UNDER_OFFER') compromis++;
    else if (venteConclue(p)) vendus++;
  }
  return { vendus, compromis };
}

export function libelleVentes(n: number) {
  return n === 1 ? '1 bien vendu' : n + ' biens vendus';
}

// Sélection éditoriale liée aux photos, jamais à leur ordre dans l’annonce.
// Aucun original copié dans public/. Seules les vues encore publiées sont admises.
const selection = [
  ['nqbjcbdpkpb3iz0zxaxk.jpg', 'La façade', 'Façade de la maison et grandes baies vitrées'],
  ['glqamwweh9i39kfnbjgf.jpg', 'La lumière intérieure', 'Bureau et bibliothèque éclairés par la verrière'],
  ['rdy3tuqa6hrljvgecnvr.jpg', 'La vue aérienne', 'Maison et jardin arboré vus du ciel'],
] as const;

type BienPhoto = Statut & {id: string; city?: string; images?: unknown; photoWatermark?: boolean};
export function reportagePublic(biens: BienPhoto[]) {
  const maison = biens.find(p => propertyInCatalog(p) && p.id === 'bad3f95fdf65a2884db1887e4' && p.city === 'Mont-Saint-Aignan');
  if (!maison || !Array.isArray(maison.images)) return null;
  const images: unknown[] = maison.images;
  const photos = [];
  for (const [file, titre, alt] of selection) {
    const src = images.find(i => typeof i === 'string' && agencyPhoto(i) && i.endsWith('/properties/' + file));
    if (typeof src !== 'string') return null;
    photos.push({ src: displayPhoto(src, maison.photoWatermark === true), titre, alt });
  }
  return photos;
}
