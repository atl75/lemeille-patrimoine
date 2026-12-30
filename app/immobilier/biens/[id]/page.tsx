import { referenceBienCourte } from '@/lib/referenceBienCourte';
import Hero from "@/components/Hero";
import CompositionImmeuble from '@/components/CompositionImmeuble';
import Breadcrumb from "@/components/Breadcrumb";
import DPECard from "@/components/DPECard";
import MapEmbed from "@/components/MapEmbed";
import PropertyGallery from "@/components/PropertyGallery";
import PropertySeoJsonLd from "@/components/PropertySeoJsonLd";
import { uploadedVideoSrc } from '@/lib/propertyMedia';
import { getVideoInfo, isImageDocument } from "@/lib/utils";
import VideoEmbed from "@/components/VideoEmbed";
import { cldImg } from "@/lib/cldImg";
import { propertyLabel, propertyTypology } from "@/lib/propertyLabel";
import CapaciteEmpruntSimulator from "@/components/CapaciteEmpruntSimulator";
import PlanViewer from "@/components/PlanViewer";
import { notFound, permanentRedirect } from "next/navigation";
import type { Metadata } from 'next';
import { pageMetadata } from '@/lib/pageMetadata';
import { isThinListing } from '@/lib/thinListing';
import Link from "next/link";
import { SECTORS, sectorSlugFor } from "@/lib/sectors";
import { surfaceFr } from "@/lib/formatFr";
import { contactBien } from "@/lib/propertyContact";
import { getProperty } from "@/lib/propertyPageData";

export const dynamic = 'force-dynamic';

function propertyMetaDescription(p: any): string {
  const facts = [
    String(p.title || '').trim(),
    p.surface ? surfaceFr(p.surface) : null,
    p.rooms ? `${p.rooms} pièce${Number(p.rooms) > 1 ? 's' : ''}` : null,
    p.price && !p.priceOnRequest ? `${Number(p.price).toLocaleString('fr-FR')} €` : null,
  ].filter(Boolean);

  return facts.length
    ? `${facts.join(' · ')}.`
    : 'Bien immobilier à découvrir avec Lemeille Patrimoine.';
}

type BienProps = {
  params: Promise<{ id: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

async function ficheCanonique(props: BienProps) {
  const { id } = await props.params;
  const p = await getProperty(id);
  if (!p) notFound();
  const ref = referenceBienCourte(p.id);
  if (id !== ref) {
    const query = new URLSearchParams();
    for (const [key, value] of Object.entries(await props.searchParams)) {
      if (value !== undefined) for (const v of [value].flat()) query.append(key, v);
    }
    permanentRedirect(`/immobilier/biens/${ref}${query.size ? '?' + query : ''}`);
  }
  return p;
}

export async function generateMetadata(props: BienProps): Promise<Metadata> {
  const p = await ficheCanonique(props);

  const fallbackTitle = `${propertyTypology(p)}${p.city ? ` à ${p.city}` : ''}`;
  // Le titre commercial est le meilleur signal de recherche pour une fiche :
  // ne pas le tronquer littéralement dans la balise <title>.
  const title = `${String(p.title || fallbackTitle).trim()} | Lemeille Patrimoine`;
  const description = propertyMetaDescription(p);
  const coverImage = Array.isArray(p.images) && p.images.length ? p.images[0] : undefined;

  return pageMetadata({
    title,
    description,
    // Fiche vendue sans contenu : retirée de l'index sans casser l'URL.
    robots: (p.unlisted === true || isThinListing(p)) ? { index: false, follow: true } : undefined,
    alternates: { canonical: `/immobilier/biens/${referenceBienCourte(p.id)}` },
    openGraph: {
      title,
      description,
      url: `/immobilier/biens/${referenceBienCourte(p.id)}`,
      type: 'website',
      images: coverImage ? [{ url: coverImage }] : undefined,
    },
    twitter: {
      card: 'summary_large_image',
      title,
      description,
      images: coverImage ? [coverImage] : undefined,
    },
  });
}

export default async function Page(props: BienProps){
  const p = await ficheCanonique(props);
  const imgs: string[] = Array.isArray(p.images) && p.images.length ? p.images : ['/logo.svg'];
  const fileVideo = uploadedVideoSrc(p.videoUrl);
  const video = getVideoInfo(p.videoUrl);
  const contact = contactBien(p);
  // Plans : plusieurs documents possibles (repli sur le plan unique hérité)
  const plans: string[] = Array.isArray(p.floorPlans) && p.floorPlans.length
    ? p.floorPlans
    : (p.floorPlan ? [p.floorPlan] : []);
  const planImages = plans.filter((d: string) => isImageDocument(d));
  const planDocs = plans.filter((d: string) => !isImageDocument(d));

  // Localisation : en mode EXACT, on affiche l'adresse précise (carte + lien
  // Google Maps). En mode AREA (zone), on n'expose que la ville pour préserver
  // la confidentialité — le clic vers Google Maps ne révèle pas l'adresse.
  const secteur = sectorSlugFor(p);
  const mapPrecision: 'EXACT' | 'AREA' = p.map?.precision === 'EXACT' ? 'EXACT' : 'AREA';
  const mapQuery = mapPrecision === 'EXACT' ? p.map?.query : (p.city || p.map?.query);

  // Bloc « Caractéristiques » rendu à deux emplacements : sur mobile dans la
  // colonne principale (position d'origine), sur desktop dans la colonne de
  // droite au-dessus du DPE (via les classes de visibilité md:).
  const caracteristiquesCard = (
    <div className="card p-6">
      <h2 className="luxe text-2xl mb-3">Caractéristiques</h2>
      <ul className="grid sm:grid-cols-2 gap-2 text-sm">
        <li><strong>Prix</strong> : {p.priceOnRequest ? 'Nous consulter' : (p.price ? Number(p.price).toLocaleString('fr-FR')+' €' : '—')}</li>
        <li><strong>Surface</strong> : {surfaceFr(p.surface)}</li>
        <li><strong>Pièces</strong> : {p.rooms ?? '—'}</li>
        {p.type === 'MAISON' && p.landSize ? <li><strong>Terrain</strong> : {surfaceFr(p.landSize)}</li> : null}
        {p.annexSurface && <li><strong>Surface hors Carrez</strong> : {p.annexSurface} m²</li>}
        {p.propertyTaxAmount ? <li><strong>Taxe foncière</strong> : {Number(p.propertyTaxAmount).toLocaleString('fr-FR')} €/an</li> : null}
        {p.coproChargesMonthly ? <li><strong>Charges de copropriété</strong> : {Number(p.coproChargesMonthly).toLocaleString('fr-FR')} €/mois</li> : null}
        <li><strong>Référence</strong> : {referenceBienCourte(p.id)}</li>
      </ul>
      {Array.isArray(p.features) && p.features.length>0 && (
        <>
          <h3 className="luxe text-xl mt-5 mb-2">Atouts du bien</h3>
          <div className="flex flex-wrap gap-2">
            {p.features.map((f:string,i:number)=>(<span key={i} className="px-3 py-1 rounded-2xl border bg-white/70 text-sm">{f}</span>))}
          </div>
        </>
      )}
    </div>
  );

  return (
    <main>
      <PropertySeoJsonLd property={p} />
      <Hero
        title={p.title || `${propertyTypology(p)}${p.city ? ` · ${p.city}` : ''}`}
        ombreRenforcee
        subtitle={<span>
          {contact.statut && (
            <span className="mr-2 inline-block rounded-full bg-luxe px-2.5 py-0.5 text-[11px] font-semibold uppercase tracking-[0.12em] text-white align-middle">{contact.statut}</span>
          )}
          {propertyTypology(p)}{p.surface ? ` · ${surfaceFr(p.surface)}` : ''}{p.city ? ` · ${p.city}` : ''}{p.region ? ` · ${String(p.region).replaceAll('_', ' ')}` : ''}
          {!contact.statut && (p.priceOnRequest || Number(p.price) > 0) && (
            <strong className="mt-2 block text-2xl" data-testid="prix-entete">
              {p.priceOnRequest ? 'Prix sur demande' : Number(p.price).toLocaleString('fr-FR') + ' €'}
            </strong>
          )}
        </span>}
        primary={contact}
        secondary={{label:"Consulter la fiche PDF", href:`/api/properties/${referenceBienCourte(p.id)}/pdf`, blank:true}}
        // La première photo du bien fait l'en-tête. Un bien sans photo retombe
        // sur l'en-tête éditorial de Hero — pas de cadre vide.
        image={(p.images && p.images[0]) || undefined}
      />
      <section className="container py-6">
        <Breadcrumb items={[{label:"Accueil", href:"/"},{label:"Immobilier", href:"/immobilier"},{label: propertyLabel(p, { withPrice: false })}]} />
      </section>

      <section className="container pb-12 grid md:grid-cols-3 gap-6">
        {/* Colonne gauche (galerie + infos) */}
        <div className="md:col-span-2">
          <PropertyGallery images={imgs} title={p.title} />
          {p.type==='IMMEUBLE' && <CompositionImmeuble lots={p.buildingLots || []} />}

          {(fileVideo || video) && (
            <div className="card p-6 mt-6">
              <h2 className="luxe text-2xl mb-3">Visite en vidéo</h2>
              {fileVideo ? <video controls playsInline preload="none" src={fileVideo} poster={p.images?.[0]} aria-label={`Visite en vidéo — ${p.title}`} className="w-full max-h-[75vh] rounded-xl bg-black" />
                : video && <VideoEmbed provider={video.provider} id={video.id} title={`Vidéo — ${p.title}`} />}
            </div>
          )}

          <div className="card p-6 mt-4">
            <h2 className="luxe text-2xl mb-3">Description</h2>
            <p className="whitespace-pre-line">{p.description}</p>
          </div>

          {plans.length > 0 && (
            <div className="card p-6 mt-4">
              <h2 className="luxe text-2xl mb-3">{plans.length > 1 ? 'Plans du bien' : 'Plan du bien'}</h2>
              {/* Les plans image s'ouvrent en plein écran avec zoom ; les PDF
                  restent consultables dans un onglet. */}
              {planImages.length > 0 && <PlanViewer plans={planImages} title={p.title} />}
              {planDocs.length > 0 && (
                <div className={`flex flex-wrap gap-3 ${planImages.length ? 'mt-4' : ''}`}>
                  {planDocs.map((plan, i) => (
                    <a key={i} href={plan} target="_blank" rel="noopener noreferrer" className="btn btn-gold inline-flex w-fit">
                      Consulter le plan {planDocs.length > 1 ? i + 1 : ''} (PDF)
                    </a>
                  ))}
                </div>
              )}
            </div>
          )}

        </div>

        {/* Colonne droite : flex vertical, cartes et contact pleine largeur,
            empilés naturellement (pas d'espace vide sous la dernière carte). */}
        <div className="flex flex-col gap-4">
          {/* Rendu une seule fois : en mobile la colonne de droite passe sous la
              galerie, l'ordre visuel d'origine est donc conservé. */}
          {caracteristiquesCard}
          <DPECard dpe={p.dpe} />
          <div className="card p-6">
            <h3 className="luxe text-xl mb-3">Localisation</h3>
            {mapQuery
              ? <MapEmbed query={mapQuery} precision={mapPrecision}/>
              : <div className="text-sm opacity-80">Adresse non communiquée.</div>}
            {/* Lien vers le secteur : c'est le maillage qu'attend Google pour
                comprendre notre ancrage quartier par quartier. */}
            {secteur && (
              <Link href={`/secteurs/${secteur}`} className="mt-4 inline-flex items-center gap-1.5 text-sm font-medium text-luxe/80 hover:gap-2.5 transition-all" data-testid="link-secteur">
                Le marché à {SECTORS[secteur].title} →
              </Link>
            )}
          </div>
          <Link className="btn btn-gold text-center w-full" href={contact.href}>{contact.label}</Link>
          <a className="text-center underline underline-offset-4 py-3" href={`/api/properties/${referenceBienCourte(p.id)}/pdf`} target="_blank" rel="noopener noreferrer">Consulter la fiche PDF</a>
        </div>
      </section>

      {/* Financement : simulateur prérempli avec le prix de ce bien */}
      {!p.priceOnRequest && Number(p.price) > 0 && (
        <section className="container pb-14">
          <h2 className="luxe text-2xl mb-1">Financer ce bien</h2>
          <p className="text-sm opacity-70 mb-5">
            Estimez la mensualité de ce bien selon votre apport et la durée du prêt. Ajustez le taux : seul un
            courtier peut vous confirmer les conditions réellement accessibles.
          </p>
          <CapaciteEmpruntSimulator propertyPrice={Number(p.price)} />
          <p className="text-xs opacity-75 mt-4">
            Estimation indicative fondée sur un taux d&apos;endettement maximal de 35 % (recommandation HCSF).
            Elle ne constitue ni une offre de prêt, ni un accord de financement.{' '}
            <a href="/financement" className="underline">En savoir plus sur le financement</a>.
          </p>
        </section>
      )}
    </main>
  );
}
