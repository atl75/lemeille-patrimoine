import Image from 'next/image';
import Link from 'next/link';
import { ArrowRight, Phone } from 'lucide-react';
import { TRANSACTION, INGENIERIE } from '@/lib/rubriques';

const panneau = 'relative isolate flex flex-col justify-end overflow-hidden bg-luxe px-5 pb-4 pt-16 sm:px-7 md:min-h-[420px] md:pb-7 lg:px-9';
const titre = 'font-serif text-[1.65rem] leading-[1.1] text-white text-balance md:text-4xl';
const description = 'mt-3 text-sm text-cream leading-relaxed md:text-base';
const liens = 'mt-4 flex flex-wrap items-center gap-x-5 gap-y-1 md:mt-6';
const lien = 'inline-flex min-h-11 items-center gap-2 text-sm text-white hover:underline underline-offset-4';

function Fond({ image }: { image: string }) {
  return (
    <>
      <Image src={image} alt="" fill priority sizes="(min-width: 768px) 50vw, 100vw"
        className="object-cover object-center -z-20" />
      <div className="absolute inset-0 -z-10 bg-gradient-to-t from-[#0d251b] via-[#0d251b]/80 to-transparent" />
    </>
  );
}

export default function AccueilRubriques({ surfaceVendue }: { surfaceVendue?: number }) {
  return (
    <div className="container pt-5 md:pt-9">
      <h1 className="luxe text-center text-2xl md:text-4xl mb-5 md:mb-8">Agence immobilière à Rouen</h1>
      <div className="grid gap-3 md:grid-cols-2 md:gap-5">
        <section aria-labelledby="titre-transaction" className={panneau}>
          <Fond image="/hero-normandie.jpg" />
          <h2 className={titre} id="titre-transaction">{TRANSACTION}</h2>
          <p className={description}>Je viens chez vous pour estimer votre bien et vous accompagne jusqu’à la signature chez le notaire.</p>
          <div className={liens}>
            <a href="#estimation" className="btn btn-gold !px-3 !text-sm !text-[#10281c] hover:opacity-100" data-testid="button-estimation">
              Demander une visite d’estimation
            </a>
          </div>
          <div className="flex flex-wrap gap-x-5">
            <Link href="/vendre" className={lien}>Vendre mon bien <ArrowRight size={15} aria-hidden /></Link>
            <Link href="/immobilier" className={lien}>Nos biens <ArrowRight size={15} aria-hidden /></Link>
          </div>
        </section>
        <section aria-labelledby="titre-ingenierie" className={panneau}>
          <Fond image="/hero-accueil.jpg" />
          <h2 className={titre} id="titre-ingenierie">{INGENIERIE}</h2>
          <p className={description}>Vous investissez dans l’ancien ? J’étudie avec vous le coût des travaux, les loyers et la fiscalité de votre projet.</p>
          <div className={liens}>
            <Link href="/programmes" className="btn btn-ghost !px-4 !text-sm">Découvrir les programmes</Link>
          </div>
          <div className="flex flex-wrap gap-x-5">
            <Link href="/programmes#dispositifs" className={lien}>Dispositifs <ArrowRight size={15} aria-hidden /></Link>
            <Link href="/programmes#simulateur" className={lien}>Simulateur fiscal <ArrowRight size={15} aria-hidden /></Link>
          </div>
        </section>
      </div>
      <div className="flex flex-wrap items-center gap-x-5 gap-y-3 py-6 md:flex-nowrap">
        <Link href="/qui-suis-je" className="flex shrink-0 gap-3 items-center">
          <Image src="/images/arthur-lemeille.jpg" alt="" width={665} height={998} className="w-14 h-16 object-cover rounded" />
          <span><strong>Arthur Lemeille</strong><span className="block text-sm underline underline-offset-4">Mon parcours</span></span>
        </Link>
        <div className="text-sm leading-relaxed md:border-l md:border-gold/50 md:pl-5">
          <p>Je vous rappelle sous 48 heures. Pour une estimation à Rouen, Mont-Saint-Aignan ou Bois-Guillaume, vous recevez mon avis de valeur écrit sous 24 heures maximum après la visite.</p>
          {surfaceVendue && <Link href="/secteurs/mont-saint-aignan-bois-guillaume" className="inline-block mt-1 underline underline-offset-4">Maison vendue à Mont-Saint-Aignan · {surfaceVendue} m²</Link>}
        </div>
        <a href="tel:+33687157259" className="inline-flex min-h-11 shrink-0 items-center gap-2 font-medium text-luxe underline underline-offset-4">
          <Phone size={17} aria-hidden /> Appeler Arthur
        </a>
      </div>
    </div>
  );
}
