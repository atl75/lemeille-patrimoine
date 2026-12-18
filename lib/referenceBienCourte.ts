/** Référence publique stable, indépendante du titre. Conserver les liens courts existants. */
export function referenceBienCourte(id: unknown): string {
  if (typeof id !== 'string' || !id) return '';
  if (/^[A-Za-z0-9]{1,7}$/.test(id)) return id.toUpperCase();
  const alphabet = '0123456789ABCDEFGHJKMNPQRSTVWXYZ';
  let hash = 2166136261;
  for (let i = 0; i < id.length; i++) hash = Math.imul(hash ^ id.charCodeAt(i), 16777619) >>> 0;
  let value = hash & 0x1ffffff;
  let result = '';
  for (let i = 0; i < 5; i++) { result = alphabet[value & 31] + result; value >>>= 5; }
  return result;
}

/** À appeler dans la mutation atomique de la collection, jamais avant. */
export function nouvelIdBien(ids: string[], generer: () => string): string {
  const references = new Set(ids.map(referenceBienCourte));
  for (let i = 0; i < 100; i++) {
    const id = generer();
    if (id && !references.has(referenceBienCourte(id))) return id;
  }
  throw new Error('Impossible de réserver une référence unique. Réessayez.');
}
