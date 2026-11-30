import Image from "next/image";
import Link from "next/link";
import Section from "@/components/Section";
import AccueilVendeur from "@/components/AccueilVendeur";
import PropertyCard from "@/components/PropertyCard";
import EstimationForm from "@/components/EstimationFormLazy";
import { getPropertyCards, maisonVendueMontSaintAignan } from "@/lib/propertiesData";
import type { Metadata } from "next";
import BandeauReassurance from "@/components/BandeauReassurance";
import PreuveVentes from "@/components/PreuveVentes";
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

// Trois ventes réelles pour le bandeau de preuve, choisies pour couvrir
// l'amplitude du portefeuille : la plus grande, la médiane, la plus petite.
// Tant que les dates de vente ne sont pas fiables (quinze fiches portent encore
// la date d'import), on ne peut pas prendre « les trois plus récentes » — la
// surface est le seul critère qui distingue honnêtement les fiches entre elles.
function getPreuves(all: Awaited<ReturnType<typeof getPropertyCards>>) {
  const vendus = all
    .filter((p: any) => p && p.visible !== false && (p.sold || p.status === 'SOLD'))
    .filter((p: any) => String(p.region || '').toUpperCase() === 'NORMANDIE')
    .filter((p: any) => Number(p.surface) > 0)
    .sort((a: any, b: any) => (b.surface || 0) - (a.surface || 0));

  // Le lien renvoie vers /references, qui présente TOUT le portefeuille vendu
  // et sous compromis, toutes régions. Compter seulement les normands ici
  // annoncerait 13 alors que la page en affiche 19.
  const total = all.filter(
    (p: any) => p && p.visible !== false && (p.sold || p.status === 'SOLD' || p.status === 'UNDER_OFFER')
  ).length;

  if (vendus.length < 3) return { ventes: [], total };
  const choix = [vendus[0], vendus[Math.floor(vendus.length / 2)], vendus[vendus.length - 1]];
  return { ventes: choix, total };
}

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
  const cartes = await getPropertyCards().catch(() => []);
  const featured = getFeatured(cartes);
  const preuves = getPreuves(cartes);
  const exemple = maisonVendueMontSaintAignan(cartes);
  const soldCount = cartes.filter(p => p.status === "SOLD" || (p.sold && !p.status)).length;
  return (
    <main>
      <AccueilVendeur title="Agence immobilière à Rouen" surfaceVendue={exemple?.surface} />
      <BandeauReassurance soldCount={soldCount} />

      {/* Biens à la une */}
      {featured.length > 0 && (
        <Section title="Nos biens à vendre à Rouen et alentours" subtitle="Une sélection de maisons et appartements de caractère.">
          <div className="grid md:grid-cols-3 gap-6">
            {featured.map((p: any, i: number) => (
              <PropertyCard
                key={p.id}
                property={p}
                cityLabel={[p.city, String(p.region || '').replaceAll('_', ' ')].filter(Boolean).join(' · ')}
                priority={i === 0}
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

      {/* RESPIRATION — bandeau photo pleine largeur.
          La page enchaînait quatre grilles de cartes identiques (biens,
          engagements, démarche, secteurs). Ce bloc bord à bord coupe la série
          au premier tiers : pas de carte, pas de conteneur, une photo et une
          phrase. Texte repris de /qui-suis-je pour ne rien affirmer de neuf. */}
      <section className="relative isolate overflow-hidden">
        {/* alt vide : la photo est un fond, pas un contenu. Même convention que
            HeroSlideshow, qui neutralise ses images. Un alt descriptif la
            faisait annoncer juste après « Voir tous nos biens », où rien ne la
            distinguait d'un quatrième bien à vendre.
            Pas de prop quality : next.config n'autorise que 75 et 85, et le
            loader maison ignore de toute façon ce paramètre pour /hero-*.jpg. */}
        <Image
          src="/hero-rouen.jpg"
          alt=""
          fill
          sizes="100vw"
          className="object-cover object-[center_45%]"
        />
        {/* Voile calé sur le contraste, pas sur l'œil. Deux régimes : uniforme
            tant que le texte occupe toute la largeur, dégradé horizontal à
            partir de md, où le texte s'arrête avant que le voile ne s'ouvre.
            Allégé le 3 septembre pour laisser voir la photo — de 0,91 à 0,70 sur
            mobile. Ce qui l'a permis : le sur-titre est passé du doré au crème.
            Le doré #B89C6D tombait à 4,3:1 sur le ciel de crépuscule et
            imposait à lui seul un voile opaque ; en crème, c'est le paragraphe
            qui devient la contrainte, et il tient 4,7:1 au pire pixel. */}
        <div
          className="absolute inset-0 bg-[linear-gradient(to_bottom,rgba(18,36,27,0.70),rgba(18,36,27,0.68))] md:bg-[linear-gradient(to_right,rgba(18,36,27,0.82)_0%,rgba(18,36,27,0.72)_78%,rgba(31,59,44,0.25)_100%)]"
        />
        <div className="container relative py-16 md:py-24">
          {/* Même largeur de texte que le hero : les lignes s'arrêtent avant
              que le voile ne s'éclaircisse. */}
          <div className="max-w-xl">
            {/* La classe .eyebrow est dorée : illisible sur cette photo une fois
                le voile allégé. Crème ici, la teinte de marque restant réservée
                aux fonds sombres. */}
            <span className="eyebrow !text-cream">Le terrain</span>
            <p className="mt-4 luxe text-2xl md:text-[2rem] leading-[1.3] text-cream">
              Rouen, Mont-Saint-Aignan, Bois-Guillaume, Bihorel, Isneauville.
            </p>
            <p className="mt-5 text-sm md:text-base text-cream/85 leading-relaxed">
              Quelques kilomètres carrés, et des écarts de prix qui se jouent d&apos;une rue à
              l&apos;autre. Connaître le terrain n&apos;est pas un argument commercial :
              c&apos;est une condition d&apos;exercice.
            </p>
            {/* Crédit obligatoire : la photo est sous CC BY-SA 4.0, qui impose de
                nommer l'auteur et la licence. Placé dans le bloc de texte, là où
                le voile est le plus dense — contraste mesuré à 6,0:1 minimum. */}
            <p className="mt-6 text-[11px] leading-relaxed text-cream/85">
              Rouen vue depuis la tour du Beffroi — photo{" "}
              <a
                href="https://commons.wikimedia.org/wiki/File:Vue_Ville_depuis_Tour_Beffroi_-_Rouen_(FR76)_-_2021-11-14_-_5.jpg"
                target="_blank"
                rel="noopener noreferrer"
                className="underline underline-offset-2 hover:text-cream transition-colors"
              >
                Chabe01
              </a>
              ,{" "}
              <a
                href="https://creativecommons.org/licenses/by-sa/4.0/deed.fr"
                target="_blank"
                rel="noopener noreferrer"
                className="underline underline-offset-2 hover:text-cream transition-colors"
              >
                CC BY-SA 4.0
              </a>
              .
            </p>
          </div>
        </div>
      </section>

      {/* Engagements Immobilier — six cartes et non sept : sur trois colonnes,
          la septième restait seule sur la dernière ligne et se lisait comme un
          oubli. « Réseau d'experts » et « Expertise locale » ont été réunis. */}
      <Section title="Nos engagements immobiliers" subtitle="Sélection rigoureuse, accompagnement sur-mesure, confidentialité.">
        <div className="grid md:grid-cols-3 gap-6">
          {[
            ["Sélection de qualité","Biens vérifiés, diagnostics et potentiel de valorisation."],
            ["Conseil indépendant","Alignement d'intérêts, honoraires transparents."],
            ["Discrétion","Mandats off-market, confidentialité totale."],
            ["Photographie professionnelle","Boîtier hybride, ultra grand-angle et drone — vos biens présentés comme ils le méritent."],
            ["Expertise locale","Connaissance fine de Rouen et du Plateau Nord, et un réseau de notaires, banques, architectes et artisans de la région."],
            ["Réactivité","Retour sous 48h, suivi jusqu'à la signature."]
          ].map(([t, s], i)=>(
            <div key={i} className="card p-6">
              <div className="luxe text-xl mb-2">{t}</div>
              <p className="opacity-80">{s}</p>
            </div>
          ))}
        </div>
      </Section>

      {/* Démarche d'achat — frise et non grille de cartes.
          Le contenu est une séquence numérotée : la forme doit le dire. Le
          pastillage relié rend l'enchaînement lisible d'un coup d'œil, et
          suffit à ce qu'aucune grille de cartes n'en suive une autre. */}
      <Section title="Notre démarche d'acquisition" subtitle="Quatre étapes, un seul interlocuteur.">
        {/* role="list" : le preflight Tailwind met list-style:none sur les ol,
            ce qui fait perdre la sémantique de liste à VoiceOver. On la rétablit
            explicitement, sinon l'ordre des étapes n'est plus annoncé du tout. */}
        <ol role="list" className="grid gap-9 md:grid-cols-4 md:gap-7">
          {[
            ["Brief & critères","Budget, localisation, surface, objectifs d'investissement."],
            ["Sélection & visites","Présentation de biens ciblés, visites accompagnées."],
            ["Négociation","Défense de vos intérêts, analyse juridique et technique."],
            ["Signature & suivi","Accompagnement notarial, financement, travaux."]
          ].map(([t,s],i)=>(
            <li key={i} className="relative pl-14 md:pl-0 md:pt-12">
              {/* Filet de liaison : de cette pastille à la suivante, gouttière
                  comprise. Rien après la dernière — la frise s'arrête à la
                  signature, elle ne se prolonge pas dans le vide. */}
              {i < 3 && (
                <span
                  aria-hidden
                  className="hidden md:block absolute top-[18px] left-0 -right-7 h-px bg-gold/35"
                />
              )}
              {/* Pastille décorative : le rang est déjà porté par le ol/li, la
                  lire aussi ferait annoncer « 1 » deux fois. */}
              <span
                aria-hidden
                className="absolute left-0 top-0 flex h-9 w-9 items-center justify-center rounded-full border border-gold bg-cream font-serif text-base text-gold"
              >
                {i + 1}
              </span>
              <div className="luxe text-lg">{t}</div>
              <p className="mt-2 text-sm text-luxe/75 leading-relaxed break-words">{s}</p>
            </li>
          ))}
        </ol>
      </Section>

      {/* Secteurs */}
      <Section title="Nos secteurs à Rouen et alentours" subtitle="Une connaissance quartier par quartier du marché rouennais.">
        <div className="grid md:grid-cols-3 gap-6">
          {[
            ["Rouen centre & rive droite","Vieux-Marché, Cathédrale, quartier Pasteur • Appartements de caractère, immeubles anciens, hôtels particuliers.","/secteurs/rouen-centre"],
            ["Plateau Nord","Mont-Saint-Aignan, Bois-Guillaume, Bihorel, Isneauville • Maisons familiales, terrains arborés, secteurs prisés.","/secteurs/mont-saint-aignan-bois-guillaume"],
            ["Rive gauche & Plateau Est","Saint-Sever, Grammont, Le Mesnil-Esnard, Franqueville • Prix d'entrée accessibles et bons rendements locatifs.","/secteurs/rouen-rive-gauche"]
          ].map(([t,s,href],i)=>(
            <Link key={i} href={href} className="card p-6 block hover:border-[#B89C6D] transition" data-testid={`link-sector-${i}`}>
              <div className="luxe text-xl mb-2">{t}</div>
              <p className="opacity-80 text-sm">{s}</p>
            </Link>
          ))}
        </div>

        {/* Pas de bouton ici : « Voir tous nos biens » mène déjà à /immobilier
            trois sections plus haut. Deux boutons dorés vers la même page se
            diluaient l'un l'autre. */}
      </Section>

      {/* PREUVE — juste avant le formulaire : on demande une estimation après
          avoir montré des ventes réelles. Ruban sombre pleine largeur : deuxième
          rupture de la série de grilles, après le bandeau « Le terrain ». */}
      <PreuveVentes ventes={preuves.ventes} total={preuves.total} />

      {/* Estimation gratuite — demande client */}
      <div id="estimation" className="scroll-mt-24">
        <Section title="Estimez votre bien gratuitement" subtitle="Décrivez votre bien : je vous rappelle pour préparer la visite, puis vous remets un avis de valeur argumenté sous 24 heures maximum après la visite. Gratuit et sans engagement.">
          <div className="max-w-3xl mx-auto">
            <EstimationForm />
          </div>
        </Section>
      </div>

      {/* Défiscalisation */}
      <Section title="Défiscalisation immobilière" subtitle="Réduisez votre imposition grâce à l'immobilier ancien de caractère.">
        <div className="grid md:grid-cols-3 gap-6">
          {[
            ["Loi Malraux","Réduction d'impôt jusqu'à 30% sur les travaux de restauration en secteur sauvegardé."],
            ["Monument Historique","Déduction fiscale intégrale des travaux, sans plafonnement de ressources."],
            ["Déficit Foncier","Imputation sur le revenu global jusqu'à 10 700€/an, report possible."]
          ].map(([t, s], i)=>(
            <div key={i} className="card p-6">
              <div className="luxe text-xl mb-2">{t}</div>
              <p className="opacity-80 text-sm">{s}</p>
            </div>
          ))}
        </div>
        <div className="mt-8 text-center">
          <Link href="/programmes" className="btn btn-gold inline-flex items-center gap-2" data-testid="button-defiscalisation-plus">
            En savoir plus sur la défiscalisation
            <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M5 12h14"/>
              <path d="m12 5 7 7-7 7"/>
            </svg>
          </Link>
        </div>
      </Section>

    </main>
  );
}
