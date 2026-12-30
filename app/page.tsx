import Link from "next/link";
import Section from "@/components/Section";
import AccueilRubriques from "@/components/AccueilRubriques";
import PropertyCard from "@/components/PropertyCard";
import EstimationForm from "@/components/EstimationFormLazy";
import { getPropertyCards, vitrineVendeur, maisonVendueMontSaintAignan } from "@/lib/propertiesData";
import type { Metadata } from "next";
import BandeauReassurance from "@/components/BandeauReassurance";
import ReportageVendeur from "@/components/ReportageVendeur";
import { bilanPublic } from "@/lib/vitrine";
import { OG_IMAGE } from '@/lib/ogImage';

import { pageMetadata } from '@/lib/pageMetadata';

export const metadata: Metadata = pageMetadata({
  title: "Agence immobilière à Rouen | Lemeille Patrimoine",
  description: "Vous vendez à Rouen, Mont-Saint-Aignan ou Bois-Guillaume ? Estimation gratuite, avis de valeur après visite et accompagnement jusqu’à la signature.",
  alternates: { canonical: "/" },
  openGraph: {
      images: OG_IMAGE,
    title: "Agence immobilière à Rouen & Plateau Nord | Lemeille Patrimoine",
    description:
      "Maisons et appartements de caractère à Rouen, Mont-Saint-Aignan, Bois-Guillaume. Estimation gratuite et conseil en défiscalisation.",
    url: "/",
  },
});

// Rendu à la requête : les biens sont lus depuis le volume monté au démarrage
// (bucket GCS). En prérendu statique, ce volume n'existe pas encore au build et
// la page serait figée sans aucun bien pendant toute la fenêtre de revalidation.
export const dynamic = 'force-dynamic';

function getFeatured(all: Awaited<ReturnType<typeof getPropertyCards>>) {
  const available = all.filter(
    (p: any) => p && p.visible !== false && !p.sold && p.status !== 'UNDER_OFFER' && p.status !== 'SOLD'
  );
  // Le site est positionné sur Rouen : les biens normands passent devant,
  // quel que soit leur prix. Sans cela, le tri par prix faisait remonter
  // Cannes et Paris sous un H1 « Agence immobilière à Rouen ».
  const rang = (p: any) => (p.featured ? 0 : 1) + (String(p.region || '').toUpperCase() === 'NORMANDIE' ? 0 : 10);
  const list = [...available].sort((a: any, b: any) => rang(a) - rang(b) || (b.price || 0) - (a.price || 0));
  return list.slice(0, 3);
}

export default async function Home() {
  const { cartes, reportage } = await vitrineVendeur().catch(() => ({ cartes: [], reportage: null }));
  const featured = getFeatured(cartes);
  const exemple = maisonVendueMontSaintAignan(cartes);
  return (
    <main>
      <AccueilRubriques photo={reportage?.[1].src} />
      <BandeauReassurance {...bilanPublic(cartes)} exemple={exemple} />
      <ReportageVendeur photos={reportage} />
      <div id="estimation" className="scroll-mt-24 bg-white/70">
        <Section title="Estimez votre bien gratuitement" subtitle="Je vous rappelle sous 48 heures. Avis de valeur sous 24 heures maximum après la visite, sans engagement.">
          <div className="max-w-3xl mx-auto">
            <EstimationForm />
          </div>
        </Section>
      </div>

      {/* Biens à la une */}
      {featured.length > 0 && (
        <Section title="Nos biens à vendre à Rouen et alentours" subtitle="Une sélection de maisons et appartements de caractère.">
          <div className="grid md:grid-cols-3 gap-6">
            {featured.map((p: any) => (
              <PropertyCard
                key={p.id}
                property={p}
                cityLabel={[p.city, String(p.region || '').replaceAll('_', ' ')].filter(Boolean).join(' · ')}
                priority={false}
              />
            ))}
          </div>
          <div className="mt-8 text-center">
            <Link href="/immobilier" className="btn btn-gold inline-flex items-center gap-2" data-testid="button-featured-all">
              Voir tous nos biens
              <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M5 12h14"/><path d="m12 5 7 7-7 7"/>
              </svg>
            </Link>
          </div>
        </Section>
      )}

      <section className="container pb-10">
        <h2 className="luxe text-2xl">Estimer votre bien par secteur</h2>
        <div className="mt-3 flex flex-wrap gap-x-6 text-sm">
          {[
            ["Rouen centre et rive droite", "/secteurs/rouen-centre"],
            ["Mont-Saint-Aignan et Bois-Guillaume", "/secteurs/mont-saint-aignan-bois-guillaume"],
            ["Rive gauche et Plateau Est", "/secteurs/rouen-rive-gauche"],
          ].map(([label, href], i) => (
            <Link key={href} href={href} className="inline-flex min-h-11 items-center underline underline-offset-4" data-testid={`link-sector-${i}`}>{label}</Link>
          ))}
        </div>
      </section>
    </main>
  );
}
