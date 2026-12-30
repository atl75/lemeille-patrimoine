import { contactProgramme } from './programContact.ts';

export const TRANSACTION = 'Transaction immobilière';
export const INGENIERIE = 'Ingénierie & Fiscalité Immobilière';

export const rubriques = [
  {
    titre: TRANSACTION,
    liens: [
      { id: 'vendre', href: '/vendre', label: 'Vendre' },
      { id: 'immobilier', href: '/immobilier', label: 'Nos biens' },
      { id: 'financement', href: '/financement', label: 'Financement' },
    ],
  },
  {
    titre: INGENIERIE,
    liens: [
      { id: 'programmes', href: '/programmes', label: 'Programmes' },
      { id: 'dispositifs', href: '/programmes#dispositifs', label: 'Dispositifs' },
      { id: 'simulateur', href: '/programmes#simulateur', label: 'Simulateur' },
    ],
  },
] as const;

// Conserver la référence du programme et du lot dans les demandes de contact.
export function contactInvestisseur(pathname: string) {
  const match = /^\/programmes(?:\/([^/]+)(?:\/lots\/([^/]+))?)?\/?$/.exec(pathname);
  if (!match) return null;
  try {
    return contactProgramme(decodeURIComponent(match[1] || ''), decodeURIComponent(match[2] || ''));
  } catch {
    return contactProgramme('');
  }
}
