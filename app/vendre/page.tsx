import { bilanPublic, libelleVentes } from '@/lib/vitrine';
import ReportageVendeur from '@/components/ReportageVendeur';
import Link from "next/link";
import JsonLd from '@/components/JsonLd';
import AccueilVendeur from "@/components/AccueilVendeur";
import Breadcrumb from "@/components/Breadcrumb";
import Section from "@/components/Section";
import EstimationForm from "@/components/EstimationFormLazy";
import { vitrineVendeur, maisonVendueMontSaintAignan } from "@/lib/propertiesData";
import type { Metadata } from "next";
import { OG_IMAGE } from '@/lib/ogImage';

import { pageMetadata } from '@/lib/pageMetadata';

export const metadata: Metadata = pageMetadata({
  title: "Vendre son bien à Rouen | Lemeille Patrimoine",
  description: "Vendez votre maison ou appartement à Rouen et sur le Plateau Nord : estimation gratuite après visite, photos soignées et accompagnement jusqu’à la signature.",
  alternates: { canonical: "/vendre" },
  openGraph: {
      images: OG_IMAGE,
    title: "Vendre son bien à Rouen — estimation gratuite",
    description:
      "Estimation gratuite de votre bien à Rouen et sur le Plateau Nord. Avis de valeur argumenté sous 24 heures maximum après la visite.",
    url: "/vendre",
  },
});

// Rendu à la requête : lecture des biens depuis le volume monté au démarrage.
export const dynamic = "force-dynamic";

const ETAPES: [string, string][] = [
  ["1. Estimation", "Visite du bien, analyse des ventes réelles du quartier et remise d'un avis de valeur argumenté sous 24 heures maximum après la visite."],
  ["2. Mise en valeur", "Reportage photo soigné, description travaillée, plans et diagnostics réunis avant la mise en ligne."],
  ["3. Diffusion ciblée", "Publication sur les grands portails, mon site et mon fichier d'acquéreurs qualifiés — ou en off-market si vous préférez la discrétion."],
  ["4. Visites & retours", "Visites accompagnées, filtrage des candidats et compte rendu après chaque visite."],
  ["5. Négociation", "Analyse des offres, vérification de la solvabilité et du financement, défense de votre prix."],
  ["6. Jusqu'à la signature", "Constitution du dossier notaire, suivi du compromis et de l'acte authentique, sans que vous ayez à relancer."],
];

const FAQ: [string, string][] = [
  ["Combien coûte l'estimation ?", "Rien. L'estimation et l'avis de valeur sont gratuits et sans engagement, que vous vendiez avec moi ou non."],
  ["En combien de temps ai-je mon avis de valeur ?", "Sous 24 heures maximum après la visite du bien. Le formulaire prépare le rendez-vous : je vous rappelle pour organiser la visite. Aucun prix automatique n'est affiché en ligne."],
  ["Quels sont vos honoraires ?", "Ils sont dégressifs selon le prix du bien et annoncés à l'avance, par écrit, dans le mandat. Le barème est public sur le site."],
  ["Puis-je vendre sans que l'annonce soit publiée ?", "Oui. Je présente alors votre bien en toute confidentialité à des acquéreurs ciblés."],
  ["Sur quel secteur intervenez-vous ?", "Rouen et sa métropole : Rouen centre et rive gauche, Mont-Saint-Aignan, Bois-Guillaume, Bihorel, Isneauville, Le Mesnil-Esnard, Franqueville-Saint-Pierre et les communes voisines."],
];

export default async function Page() {
  const { cartes, reportage } = await vitrineVendeur().catch(() => ({ cartes: [], reportage: null }));
  const exemple = maisonVendueMontSaintAignan(cartes);
  const { vendus, compromis } = bilanPublic(cartes);
  const faqJsonLd = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: FAQ.map(([q, a]) => ({
      "@type": "Question",
      name: q,
      acceptedAnswer: { "@type": "Answer", text: a },
    })),
  };

  return (
    <main>
      <JsonLd data={faqJsonLd} />

      <AccueilVendeur title="Vendre votre bien à Rouen" surfaceVendue={exemple?.surface} />

      <ReportageVendeur photos={reportage} />

      <section className="border-y border-black/5 bg-white/70">
        <div className="container py-6 grid grid-cols-2 md:grid-cols-4 gap-4 text-center">
          {[
            vendus + compromis ? [libelleVentes(vendus), `${compromis} sous compromis`] : ["Visite à domicile", "Rouen et Plateau Nord"],
            ["Avis de valeur sous 24 heures maximum après la visite", "Gratuit et sans engagement"],
            ["Honoraires transparents", "Barème public, annoncés par écrit"],
            ["Interlocuteur unique", "Réponse sous 48h"],
          ].map(([t, s], i) => (
            <div key={i}>
              <div className="luxe text-base md:text-lg text-luxe">{t}</div>
              <div className="text-xs opacity-70 mt-0.5">{s}</div>
            </div>
          ))}
        </div>
      </section>

      <section className="container py-6">
        <Breadcrumb items={[{ label: "Accueil", href: "/" }, { label: "Vendre à Rouen" }]} />
      </section>

      <section className="container pb-6">
        {!reportage && (
          <p className="mb-4 text-luxe">Je réalise le reportage avec du matériel professionnel et je travaille la lumière de chaque image. Des prises de vue au drone complètent la présentation lorsque le lieu s’y prête.</p>
        )}
          <details className="card p-6" data-photo-method>
            <summary className="luxe text-xl cursor-pointer rounded focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-luxe">Mon matériel et ma méthode</summary>
            <div className="mt-4">
            <p className="text-xs opacity-70 mb-4">Le matériel ne suffit pas : c&apos;est la technique de prise de vue qui fait la différence.</p>
            <ul className="space-y-4 text-sm">
              {[
                ["Boîtier Canon EOS R50", "Hybride APS-C 24 Mpx, autofocus Dual Pixel CMOS, rafale 15 im/s, vidéo 4K/30p."],
                ["Objectif Canon RF-S 10-18 mm f/4,5-6,3 IS STM", "Ultra grand-angle stabilisé : restitue les volumes réels des pièces, même exiguës."],
                ["Drone DJI Mini 3", "Vues aériennes : implantation du bien, terrain, exposition et environnement."],
                ["Trépied K&F", "Poses longues et cadrages parfaitement d'aplomb — les lignes verticales restent droites."],
                ["Prise de vue en bracketing", "Trois expositions par cadrage — standard, sous-exposée, surexposée — fusionnées ensuite : intérieurs et vues par les fenêtres restent nets et lisibles sur la même image."],
                ["Photoshop & Luminar Neo", "Fusion des expositions et retouche mesurée : correction des perspectives, équilibrage de la lumière, ciels réalistes. Jamais de transformation du bien."],
              ].map(([t, d], i) => (
                <li key={i}>
                  <div className="font-semibold text-[#1F3B2C]">{t}</div>
                  <div className="opacity-75 mt-0.5">{d}</div>
                </li>
              ))}
            </ul>
            <p className="text-xs opacity-75 mt-5">
              Je corrige la lumière et les perspectives en veillant à rester fidèle à ce que les visiteurs découvriront sur place.
            </p>
            </div>
          </details>
      </section>

      <Section title="Comment je prépare chaque visite">
        <div className="grid md:grid-cols-3 gap-5">
          {[
            ["L’estimation sur place", "Je compare les ventes signées dans votre quartier et j’examine votre bien, son état, sa lumière et son environnement."],
            ["Le premier appel", "Je demande à chaque acquéreur pourquoi il achète, ce qui compte pour lui et où il en est avec sa banque ou son courtier."],
            ["La visite et la suite", "Je présente les pièces qui correspondent à son projet, puis je vous fais un retour. Dès l’accord trouvé, je contacte les notaires."],
          ].map(([titre, explication]) => (
            <div className="card" key={titre}>
              <h3 className="luxe text-xl">{titre}</h3>
              <p className="mt-2 text-sm leading-relaxed">{explication}</p>
            </div>
          ))}
        </div>
      </Section>

      <Section title="Comment se déroule la vente" subtitle="Six étapes, un interlocuteur unique.">
        <ol className="grid md:grid-cols-3 gap-6">
          {ETAPES.map(([t, d], i) => (
            <li key={i} className="card p-6">
              <div className="luxe text-xl mb-2">{t}</div>
              <p className="opacity-80 text-sm leading-relaxed">{d}</p>
            </li>
          ))}
        </ol>
      </Section>

      {/* Estimation */}
      <div id="estimation" className="scroll-mt-24">
        <Section
          title="Estimez votre bien gratuitement"
          subtitle="Je vous rappelle sous 48 heures. Avis de valeur sous 24 heures maximum après la visite, sans engagement."
        >
          <div className="max-w-3xl mx-auto">
            <EstimationForm />
          </div>
        </Section>
      </div>

      {/* FAQ */}
      <Section title="Questions fréquentes des vendeurs">
        <div className="grid md:grid-cols-2 gap-6">
          {FAQ.map(([q, a], i) => (
            <div key={i} className="card p-6">
              <h3 className="luxe text-lg mb-2">{q}</h3>
              <p className="opacity-80 text-sm leading-relaxed">{a}</p>
            </div>
          ))}
        </div>
        {/* Ces deux pages n'étaient liées depuis aucun contenu : elles répondent
            pourtant aux questions que se pose un vendeur juste ici. */}
        <p className="mt-8 text-center text-sm text-luxe/70">
          D&apos;autres questions ? Consultez la <Link href="/faq" className="underline hover:text-[#B89C6D]">foire aux questions</Link>{" "}
          ou le <Link href="/bareme-honoraires" className="underline hover:text-[#B89C6D]">barème d&apos;honoraires</Link>.
        </p>
        <div className="mt-6 text-center">
          <a href="#estimation" className="btn btn-gold">Demander une visite d’estimation</a>
        </div>
      </Section>
    </main>
  );
}
