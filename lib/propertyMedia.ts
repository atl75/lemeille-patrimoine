const PHOTO_BASE = 'https://res.cloudinary.com/wdigf6v9/image/upload/';
const LAYER = 'l_lemeille-patrimoine:marque:filigrane-v1,c_scale,fl_relative,w_0.23,o_62/fl_layer_apply,g_south_east,x_0.025,y_0.025/';
export const VIDEO_MAX_BYTES = 100_000_000;
export const VIDEO_FORMATS = ['mp4', 'mov', 'webm'] as const;

export function agencyPhoto(src: string) {
  return typeof src === 'string' && src.startsWith(PHOTO_BASE);
}

// L'original reste dans la fiche. Seule la copie présentée au public est marquée.
export function displayPhoto(src: string, watermark: boolean) {
  if (!watermark || !agencyPhoto(src) || src.includes(LAYER)) return src;
  return PHOTO_BASE + LAYER + src.slice(PHOTO_BASE.length);
}

export function videoFileError(name: string, size: number): string | null {
  if (!VIDEO_FORMATS.some(ext => name.toLowerCase().endsWith('.' + ext))) return 'Choisissez une vidéo MP4, MOV ou WebM.';
  if (!Number.isSafeInteger(size) || size <= 0) return 'Le fichier vidéo est vide.';
  return size > VIDEO_MAX_BYTES ? 'La vidéo dépasse 100 Mo.' : null;
}

// Seules les vidéos de notre dossier signé sont envoyées au lecteur natif.
export function uploadedVideoSrc(url?: string) {
  const match = url?.match(/^(https:\/\/res\.cloudinary\.com\/[a-z0-9_-]+\/video\/upload\/)(v\d+\/lemeille-patrimoine\/visites\/[a-f0-9]{32})\.(mp4|mov|webm)$/i);
  return match ? match[1] + 'vc_h264,ac_aac/' + match[2] + '.mp4' : null;
}
