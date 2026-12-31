"use client";
import MiniatureBien from '@/components/admin/MiniatureBien';
import { useDemandes } from '@/components/admin/DemandesPortails';
import { normaliser } from '@/lib/demandesPortails';
import { surfaceFr } from '@/lib/formatFr';
import { referenceBienCourte } from '@/lib/referenceBienCourte';
import AdminShell from "@/components/AdminShell";
import Breadcrumb from "@/components/Breadcrumb";
import { useConfirm } from "@/components/ConfirmDialog";
import { useToast } from "@/components/Toast";
import { propertyLabel } from "@/lib/propertyLabel";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
// Le type vivait ici, en tête de 2 227 lignes. Il est partagé depuis le
// 3 septembre 2026 avec la page par bien, qui manipule la même forme.
import type { Bien as Property } from "@/lib/typesBien";



export default function Page() {
  const router = useRouter();
  const [properties, setProperties] = useState<Property[]>([]);
  const [loading, setLoading] = useState(true);
  const [showSoldView, setShowSoldView] = useState(false);
  const [gmail, setGmail] = useState<{ configured: boolean; connected: boolean; email: string }>({ configured: false, connected: false, email: '' });
  const [notaireBusy, setNotaireBusy] = useState<string | null>(null);
  // Filtres de la liste. « » = tous.
  const {bilan,error:erreurDemandes}=useDemandes();
  const messages=new Map(bilan?.parBien.map(x=>[x.id,x.total] as const));
  const [recherche,setRecherche]=useState('');
  const [diffusion,setDiffusion]=useState('');
  const [erreur,setErreur]=useState(false);
  const [filtreVille, setFiltreVille] = useState('');
  const [filtreType, setFiltreType] = useState('');
  const { confirm, dialog } = useConfirm();
  const toast = useToast();

  // Suivi des modifications non enregistrées de la fiche bien.
  // La modification a désormais sa propre adresse : le formulaire vit dans
  // app/admin/contenu/biens/[id]/modifier, plus dans cette page.
  const ouvrirEdition = (p: Partial<Property>) =>
    router.push(p.id ? `/admin/contenu/biens/${p.id}/modifier` : '/admin/contenu/biens/nouveau');
  // Toute modification de `editing` (sauf l'ouverture) marque la fiche « sale ».




  // Fonction pour ouvrir un document dans un nouvel onglet

  const fetchProperties = async () => {
    try {
      const res = await fetch('/api/properties');
      if(!res.ok) throw Error();
      const data = await res.json();
      if(!Array.isArray(data))throw Error();
      setErreur(false);
      // Assigner un type par défaut aux propriétés existantes qui n'en ont pas
      const propertiesWithType = Array.isArray(data) 
        ? data.map((p: any) => ({ ...p, type: p.type || 'APPARTEMENT' }))
        : [];
      setProperties(propertiesWithType);
    } catch {
      setErreur(true);
    }
    setLoading(false);
  };

  useEffect(() => {
    fetchProperties();
  }, []);

  // État de connexion Gmail + retour du flux OAuth (?gmail=...).
  useEffect(() => {
    fetch('/api/google/status').then(r => r.json()).then(setGmail).catch(() => {});
    const g = new URLSearchParams(window.location.search).get('gmail');
    if (g === 'connected') toast('✅ Gmail connecté. Vous pouvez générer les brouillons pour les notaires.');
    else if (g === 'notconfigured') toast('⚠️ Identifiants Google non configurés côté serveur (GOOGLE_CLIENT_ID / GOOGLE_CLIENT_SECRET).');
    else if (g === 'denied') toast('Connexion Gmail refusée.');
    else if (g === 'error') toast('Échec de la connexion Gmail. Réessayez.');
  }, []);

  // Crée un brouillon Gmail à destination des notaires (dossier du bien).
  const sendNotaireDraft = async (property: Property) => {
    if (!gmail.connected) {
      if (await confirm("Gmail n'est pas connecté. Se connecter maintenant pour déposer les brouillons ?")) {
        window.location.href = '/api/google/oauth/start?return=/admin/contenu/biens';
      }
      return;
    }
    setNotaireBusy(property.id);
    try {
      const res = await fetch(`/api/properties/${property.id}/notaire-draft`, { method: 'POST' });
      const d = await res.json();
      if (res.ok) toast(`✅ Brouillon créé dans Gmail (${gmail.email})\nDestinataires : ${(d.recipients || []).join(', ')}\nPièces jointes : ${d.attachments}\n\nRelisez-le dans vos Brouillons avant de l'envoyer.`);
      else toast(d.error || 'Erreur lors de la création du brouillon.');
    } catch { toast('Erreur réseau.'); }
    setNotaireBusy(null);
  };

  // Ouverture directe d'une fiche via ?edit=<id> (ex. depuis le CRM, après
  // création d'une fiche bien à partir d'un lead pour saisir le mandat).
  const openedFromUrl = useRef(false);
  useEffect(() => {
    if (openedFromUrl.current || properties.length === 0) return;
    const editId = new URLSearchParams(window.location.search).get('edit');
    if (!editId) return;
    const prop = properties.find(p => p.id === editId);
    if (prop) {
      // Ancien lien ?edit=<id> : on l'honore en redirigeant vers la page dédiée,
      // pour ne casser aucun favori ni aucun lien déjà envoyé.
      openedFromUrl.current = true;
      router.replace(`/admin/contenu/biens/${prop.id}/modifier`);
    }
  }, [properties]);

  const [reordering, setReordering] = useState(false);

  // Ordre d'affichage public des biens « en vente » : sortOrder puis prix décroissant
  const enVenteOrdered = () =>
    properties
      .filter(p => !(p.sold || p.status === 'UNDER_OFFER' || p.status === 'SOLD'))
      .sort((a, b) => {
        const ao = typeof a.sortOrder === 'number' ? a.sortOrder : null;
        const bo = typeof b.sortOrder === 'number' ? b.sortOrder : null;
        if (ao !== null && bo !== null && ao !== bo) return ao - bo;
        if (ao !== null && bo === null) return -1;
        if (bo !== null && ao === null) return 1;
        return (b.price || 0) - (a.price || 0);
      });

  // Monter/descendre un bien : réordonne la liste en vente et persiste sortOrder
  const moveProperty = async (id: string, dir: 'up' | 'down') => {
    const ordered = enVenteOrdered();
    const idx = ordered.findIndex(p => p.id === id);
    const swap = dir === 'up' ? idx - 1 : idx + 1;
    if (idx < 0 || swap < 0 || swap >= ordered.length) return;
    [ordered[idx], ordered[swap]] = [ordered[swap], ordered[idx]];
    setReordering(true);
    try {
      // Réassigner un sortOrder séquentiel et n'enregistrer que ce qui change
      const changed = ordered
        .map((p, i) => ({ ...p, sortOrder: i }))
        .filter(p => p.sortOrder !== properties.find(q => q.id === p.id)?.sortOrder);
      await Promise.all(
        changed.map(p =>
          fetch(`/api/properties/${p.id}`, {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ ...p, type: p.type || 'APPARTEMENT' }),
          })
        )
      );
      await fetchProperties();
    } catch {
      toast('Erreur lors du réordonnancement');
    }
    setReordering(false);
  };




  return (
    <AdminShell title="Biens immobiliers" wide>

      <Breadcrumb items={[
        { label: "Accueil", href: "/" },
        { label: "Administration", href: "/admin" },
        { label: "Contenu", href: "/admin/contenu" },
        { label: "Biens" }
      ]} />

      {/* Boutons de bascule entre vues */}
      <div className="flex flex-wrap gap-2 my-4">
        <button
          onClick={() => { setShowSoldView(false); setFiltreVille(""); setFiltreType("");setDiffusion("");setRecherche(""); }}
          className={`px-3 py-2 min-h-11 rounded-lg text-sm font-medium transition-all ${
            !showSoldView
              ? 'bg-[#1F3B2C] text-white shadow-lg'
              : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
          }`}
          data-testid="button-view-available"
        >
          Biens en vente
        </button>
        <button
          onClick={() => { setShowSoldView(true); setFiltreVille(""); setFiltreType("");setDiffusion("");setRecherche(""); }}
          className={`px-3 py-2 min-h-11 rounded-lg text-sm font-medium transition-all ${
            showSoldView
              ? 'bg-[#1F3B2C] text-white shadow-lg'
              : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
          }`}
          data-testid="button-view-sold"
        >
          Vendus et sous compromis
        </button>
      </div>

      <div className="mb-6 flex items-center gap-3 flex-wrap">
        <button
          onClick={() => router.push('/admin/contenu/biens/nouveau')}
          className="px-4 min-h-11 bg-[#19382b] text-white rounded-lg hover:bg-[#294b3b]"
          data-testid="button-new-property"
        >
          + Nouveau bien
        </button>
        {gmail.connected ? (
          <span className="text-xs text-green-700 flex items-center gap-1" title="Les brouillons pour notaires seront déposés dans cette boîte">
            ✅ Gmail connecté{gmail.email ? ` (${gmail.email})` : ''}
            <a href="/api/google/oauth/start?return=/admin/contenu/biens" className="ml-1 underline text-[#1F3B2C]/70 hover:text-[#1F3B2C]" title="Ré-autoriser Google (pour ajouter un nouveau droit)">· Reconnecter</a>
          </span>
        ) : (
          <a href="/api/google/oauth/start?return=/admin/contenu/biens" className="text-xs px-3 py-1.5 border border-[#1F3B2C] text-[#1F3B2C] rounded hover:bg-[#1F3B2C]/5">
            Connecter Gmail (brouillons notaires)
          </a>
        )}
      </div>


      {erreur && <p role="alert" className="p-3 text-red-800">Chargement des biens impossible. <button type="button" className="underline" onClick={fetchProperties}>Réessayer</button></p>}
      {erreurDemandes && <p role="alert" className="text-red-800">Décompte des messages indisponible.</p>}
      <div className="grid gap-2 md:grid-cols-[1fr_auto] mb-4">
        <input type="search" value={recherche} onChange={e=>setRecherche(e.target.value)} className="input min-h-11 min-w-0" aria-label="Rechercher un bien" placeholder="Référence, titre, ville…" data-testid="recherche-biens"/>
        <select value={diffusion} onChange={e=>setDiffusion(e.target.value)} className="input min-h-11" aria-label="Filtrer la diffusion">
          <option value="">Tous les biens de la liste</option>
          <option value="public">Dans le catalogue</option>
          <option value="prive">Lien uniquement</option>
          <option value="masque">Masqués</option>
          <option value="demandes">Avec demandes des portails</option>
          <option value="photo">Sans photo</option>
        </select>
      </div>

      {loading && <div className="card p-6">Chargement...</div>}

      {!loading && properties.length === 0 && (
        <div className="card p-6 opacity-70">Aucun bien enregistré.</div>
      )}

      {!loading && properties.length > 0 && (() => {
        // Un bien n'est plus « en vente » s'il est vendu OU sous promesse.
        const isUnavailable = (p: Property) =>
          !!p.sold || p.status === 'UNDER_OFFER' || p.status === 'SOLD';
        let filteredProperties = showSoldView
          ? properties.filter(isUnavailable)
          : properties.filter(p => !isUnavailable(p));
        // Vue « vendus » : toujours les biens sous promesse avant les vendus.
        if (showSoldView) {
          filteredProperties = [...filteredProperties].sort(
            (a, b) => (a.status === 'UNDER_OFFER' ? 0 : 1) - (b.status === 'UNDER_OFFER' ? 0 : 1)
          );
        } else {
          // Vue « en vente » : afficher dans l'ordre public (réordonnable)
          filteredProperties = enVenteOrdered();
        }

        // Les listes déroulantes sont construites sur la vue COURANTE, pas sur
        // tout le portefeuille : on ne propose jamais une ville ou un type qui
        // ne donnerait aucun résultat ici.
        const compter = (liste: Property[], cle: (p: Property) => string) => {
          const m = new Map<string, number>();
          for (const p of liste) {
            const v = (cle(p) || '').trim();
            if (v) m.set(v, (m.get(v) || 0) + 1);
          }
          return [...m.entries()].sort((a, b) => a[0].localeCompare(b[0], 'fr'));
        };
        const villes = compter(filteredProperties, (p) => String(p.city || ''));
        const types = compter(filteredProperties, (p) => String(p.type || ''));

        const avantFiltres = filteredProperties.length;
        if (filtreVille) filteredProperties = filteredProperties.filter(p => String(p.city || '') === filtreVille);
        if (filtreType) filteredProperties = filteredProperties.filter(p => String(p.type || '') === filtreType);
        const termes=normaliser(recherche).split(' ').filter(Boolean);
        if(termes.length) filteredProperties=filteredProperties.filter(p=>{
          const contenu=normaliser([referenceBienCourte(p.id),p.title,p.city,p.type].join(' '));
          return termes.every(t=>contenu.includes(t));
        });
        if(diffusion) filteredProperties=filteredProperties.filter(p=>diffusion==='photo'?!p.images?.length:
          diffusion==='demandes'?messages.has(p.id):diffusion===(p.visible===false?'masque':p.unlisted?'prive':'public'));
        const filtreActif = !!(filtreVille || filtreType || termes.length || diffusion);

        return (
          <>
            {/* Filtres + compteur */}
            <div className="mb-4 flex flex-wrap items-center gap-3">
              <div className="text-lg font-medium text-gray-700">
                {/* « vendu » s'accorde, « en vente » est invariable : le
                    pluriel était collé aux deux et donnait « en ventes ». */}
                {filteredProperties.length} bien{filteredProperties.length > 1 ? 's' : ''}{' '}
                {showSoldView ? (filteredProperties.length===1?'vendu ou sous compromis':'vendus ou sous compromis') : 'en vente'}
                {filtreActif && (
                  <span className="ml-2 text-sm font-normal opacity-70">sur {avantFiltres}</span>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-2 ml-auto">
                <label className="sr-only" htmlFor="filtre-ville">Filtrer par ville</label>
                <select
                  id="filtre-ville"
                  value={filtreVille}
                  onChange={(e) => setFiltreVille(e.target.value)}
                  className="px-3 min-h-11 text-sm border rounded max-w-full bg-white"
                  data-testid="select-filtre-ville"
                >
                  <option value="">Toutes les villes</option>
                  {villes.map(([v, n]) => (
                    <option key={v} value={v}>{v} ({n})</option>
                  ))}
                </select>

                <label className="sr-only" htmlFor="filtre-type">Filtrer par type</label>
                <select
                  id="filtre-type"
                  value={filtreType}
                  onChange={(e) => setFiltreType(e.target.value)}
                  className="px-3 min-h-11 text-sm border rounded max-w-full bg-white"
                  data-testid="select-filtre-type"
                >
                  <option value="">Tous les types</option>
                  {types.map(([t, n]) => (
                    <option key={t} value={t}>
                      {t === 'IMMEUBLE' ? 'Immeuble' : t === 'MAISON' ? 'Maison' : t === 'APPARTEMENT' ? 'Appartement' : t} ({n})
                    </option>
                  ))}
                </select>

                {filtreActif && (
                  <button
                    onClick={() => { setFiltreVille(''); setFiltreType('');setDiffusion('');setRecherche(''); }}
                    className="px-3 py-1.5 text-sm border rounded hover:bg-gray-50"
                    data-testid="button-reinitialiser-filtres"
                  >
                    Tout afficher
                  </button>
                )}
              </div>
            </div>

            {filteredProperties.length === 0 ? (
              <div className="card p-6 opacity-70">
                {filtreActif ? (
                  <>
                    Aucun bien {showSoldView ? 'vendu ou sous compromis' : 'en vente'} ne correspond à ce filtre.{' '}
                    <button
                      onClick={() => { setFiltreVille(''); setFiltreType('');setDiffusion('');setRecherche(''); }}
                      className="underline hover:text-[#1F3B2C]"
                    >
                      Tout afficher
                    </button>
                  </>
                ) : (
                  <>Aucun bien {showSoldView ? 'vendu ou sous compromis' : 'en vente'}.</>
                )}
              </div>
            ) : (
              <div className="grid gap-4">
                {filteredProperties.map((property, idx) => (
                  <div key={property.id} className="card p-3 sm:p-4 min-w-0" data-testid={`property-${property.id}`}>
                    <div className="flex flex-col lg:flex-row gap-3 lg:items-center">
                      <div className="grid grid-cols-[auto_minmax(0,1fr)] items-start gap-3 sm:gap-5 flex-1 min-w-0">
                      <Link href={`/admin/contenu/biens/${property.id}`} aria-label={'Voir la fiche '+referenceBienCourte(property.id)}>
                        <MiniatureBien images={property.images} title={property.title}/>
                      </Link>
                      <div className="min-w-0 break-words">
                        <div className="flex flex-wrap items-center gap-1.5 mb-1 text-xs">
                          <strong className="text-sm tracking-wide">{referenceBienCourte(property.id)}</strong>
                          {property.featured && <span className="px-2 py-1 bg-amber-50 text-amber-900 rounded">À la une</span>}
                          <span className="px-2 py-1 rounded bg-slate-100">{property.visible===false?'Masqué':property.unlisted?'Lien uniquement':'Catalogue'}</span>
                          {showSoldView ? <span className="px-2 py-1 rounded bg-[#19382b] text-white font-medium">
                            {property.status==='UNDER_OFFER'?'Sous compromis':property.soldDate?'Vendu le '+new Date(property.soldDate).toLocaleDateString('fr-FR'):'Vendu'}
                          </span>:property.status==='OFFER_RECEIVED' && <span className="px-2 py-1 rounded bg-amber-100">Offre reçue</span>}
                        </div>
                        <Link className="font-semibold hover:underline leading-snug" href={`/admin/contenu/biens/${property.id}`}>{property.title||propertyLabel(property,{withPrice:false})}</Link>
                        <div className="text-sm text-gray-600 mt-1">{[property.city,property.type,property.rooms?property.rooms+(property.rooms===1?' pièce':' pièces'):'',surfaceFr(property.surface)].filter(Boolean).join(' · ')}</div>
                        <div className="text-base font-semibold text-[#765b30]">
                          {property.priceOnRequest?'Prix sur demande':property.price?property.price.toLocaleString('fr-FR')+' €':'Prix non renseigné'}
                        </div>
                        {messages.has(property.id) && <Link className="inline-flex py-2 text-sm text-green-900 underline" data-testid={'demandes-'+property.id} href={'/admin/crm/acheteurs?bien='+encodeURIComponent(property.id)}>{messages.get(property.id)} message{messages.get(property.id)!>1?'s':''} · Leboncoin / SeLoger</Link>}
                        {property.unlisted && property.visible!==false && <a className="block text-xs underline py-2" href={'/immobilier/biens/'+referenceBienCourte(property.id)} target="_blank" rel="noopener noreferrer">Ouvrir la fiche hors catalogue ↗</a>}
                        {/* Indicateur de documents */}
                        {(() => {
                          const docsCount = [
                            property.titleDeed,
                            property.dpeDocument,
                            property.propertyTax,
                            property.mandate,
                            property.estimation,
                            property.floorPlan,
                            property.propertyRules,
                            property.chargesStatement,
                            ...(Array.isArray(property.floorPlans) ? property.floorPlans : []),
                            ...(Array.isArray(property.agMinutes) ? property.agMinutes : [])
                          ].filter(Boolean).length;
                          
                          if (docsCount > 0) {
                            return (
                              <div className="text-xs text-gray-600 mt-2 flex items-center gap-1">
                                📄 {docsCount} document{docsCount > 1 ? 's' : ''} uploadé{docsCount > 1 ? 's' : ''}
                              </div>
                            );
                          }
                          return null;
                        })()}
                      </div>
                      </div>
                      <div className="flex flex-wrap gap-2 items-center lg:justify-end border-t pt-2 lg:border-none lg:pt-0">
                        {/* Le réordonnancement est masqué dès qu'un filtre est
                            actif : moveProperty travaille sur la liste COMPLÈTE,
                            donc le déplacement resterait juste — mais échangerait
                            avec un voisin masqué, et rien ne bougerait à l'écran.
                            Un bouton qui a l'air cassé est pire qu'un bouton absent. */}
                        {!showSoldView && !filtreActif && (
                          <div className="flex gap-1">
                            <button
                              onClick={() => moveProperty(property.id, 'up')}
                              disabled={idx === 0 || reordering}
                              title="Monter"
                              aria-label="Monter le bien"
                              className="w-10 min-h-11 border rounded text-gray-600 hover:bg-gray-100 disabled:opacity-30 disabled:cursor-not-allowed"
                              data-testid={`button-move-up-${property.id}`}
                            >
                              ↑
                            </button>
                            <button
                              onClick={() => moveProperty(property.id, 'down')}
                              disabled={idx === filteredProperties.length - 1 || reordering}
                              title="Descendre"
                              aria-label="Descendre le bien"
                              className="w-10 min-h-11 border rounded text-gray-600 hover:bg-gray-100 disabled:opacity-30 disabled:cursor-not-allowed"
                              data-testid={`button-move-down-${property.id}`}
                            >
                              ↓
                            </button>
                          </div>
                        )}
                        {/* La lecture a désormais sa propre adresse : le lien
                            peut être mis en favori, envoyé, ou rouvert après un
                            rafraîchissement — ce que le panneau dépliant ne
                            permettait pas. */}
                        <Link
                          href={`/admin/contenu/biens/${property.id}`}
                          className="inline-flex items-center min-h-11 px-3 text-sm border border-gray-400 text-gray-700 rounded hover:bg-gray-100"
                          data-testid={`button-view-${property.id}`}
                        >
                          Lecture
                        </Link>
                        <button
                          onClick={() => sendNotaireDraft(property)}
                          disabled={notaireBusy === property.id}
                          title="Créer un brouillon Gmail vers les notaires (avec les documents du bien)"
                          className="min-h-11 px-3 text-sm border border-[#1F3B2C] text-[#1F3B2C] rounded hover:bg-[#1F3B2C] hover:text-white disabled:opacity-50"
                          data-testid={`button-notaire-draft-${property.id}`}
                        >
                          {notaireBusy === property.id ? '…' : 'Notaires'}
                        </button>
                        <button
                          onClick={() => ouvrirEdition(property)}
                          className="min-h-11 px-3 text-sm bg-[#19382b] text-white rounded"
                          data-testid={`button-edit-${property.id}`}
                        >
                          Modifier
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </>
        );
      })()}
      {dialog}
    </AdminShell>
  );
}
