export const originesEstimation = ['Annonce Google · Mont-Saint-Aignan', 'Carte de quartier · Mont-Saint-Aignan', 'Fiche établissement Google', 'Flyer vendeurs'] as const;

export function origineEstimation(search: string) {
  const params = new URLSearchParams(search);
  const campagne = params.get('utm_campaign');
  const source = params.get('utm_source');
  const support = params.get('utm_medium');
  if (source === 'flyer' && support === 'qr' && !campagne) return originesEstimation[3];
  if (campagne === 'fiche_etablissement' && source === 'google' && support === 'organic') return originesEstimation[2];
  if (campagne !== 'estimation_msa') return undefined;
  if (source === 'google' && support === 'cpc') return originesEstimation[0];
  if (source === 'quartier' && support === 'qr') return originesEstimation[1];
}
