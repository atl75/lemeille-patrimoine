import Image from 'next/image';
import Link from 'next/link';
import { ArrowRight, Phone } from 'lucide-react';
import { TRANSACTION, INGENIERIE } from '@/lib/rubriques';

const panneau = 'relative isolate flex flex-col justify-end overflow-hidden bg-luxe px-5 pb-4 pt-12 max-[360px]:pt-4 sm:px-7 md:min-h-[420px] md:pb-7 lg:px-9';
const titre = 'font-serif text-[1.65rem] max-[360px]:text-[1.35rem] leading-[1.1] text-white text-balance md:text-3xl lg:text-4xl md:max-w-[10em]';
const description = 'mt-3 text-sm text-cream leading-relaxed md:text-base md:min-h-[4.875rem]';
const liens = 'mt-4 flex flex-wrap items-center gap-x-3 gap-y-1 md:mt-6';
const lien = 'inline-flex min-h-11 items-center gap-2 text-sm text-white hover:underline underline-offset-4';

function Fond({ image }: { image: string }) {
  return (
    <>
      <Image src={image} alt="" fill priority sizes="(min-width: 768px) 50vw, 100vw"
        className="object-cover object-center -z-20" />
      <div className="absolute inset-0 -z-10 bg-[linear-gradient(to_top,#0d251b_0%,rgba(13,37,27,0.83)_42%,rgba(13,37,27,0.61)_76%,rgba(13,37,27,0.06)_100%)]" />
    </>
  );
}

export default function AccueilRubriques({ photo }: { photo?: string }) {
  return (
    <div className="container py-4 max-[360px]:py-2 md:py-7">
      <h1 className="luxe text-center text-2xl max-[360px]:text-xl max-[360px]:mb-2 md:text-4xl mb-4 md:mb-6">Agence immobilière à Rouen</h1>
      <div className="grid gap-3 md:grid-cols-2 md:gap-5">
        <section aria-labelledby="titre-transaction" className={panneau}>
          <Fond image={photo || "/hero-normandie.jpg"} />
          <Link href="/qui-suis-je" className="mb-3 inline-flex w-fit items-center gap-3 text-white hover:opacity-100 hover:underline">
            <Image src="/images/arthur-lemeille.jpg" alt="" width={665} height={998} className="w-14 h-16 md:w-16 md:h-20 rounded object-cover border border-cream/60" />
            <span className="text-sm font-semibold [text-shadow:0_1px_4px_#10281c]">Arthur Lemeille<span className="block font-normal">Agent immobilier</span></span>
          </Link>
          <h2 className={titre} id="titre-transaction">{TRANSACTION}</h2>
          <p className={description}>Vous vendez à Rouen ou sur le Plateau Nord ? Je viens chez vous pour estimer votre bien gratuitement.</p>
          <div className={liens}>
            <a href="#estimation" className="btn btn-gold !px-3 !text-sm text-center text-balance !text-[#10281c] hover:opacity-100" data-testid="button-estimation">
              Estimer mon bien
            </a>
            <a href="tel:+33687157259" className="inline-flex min-h-11 items-center gap-1.5 text-sm font-medium text-white underline underline-offset-4">
              <Phone size={15} aria-hidden /> Appeler Arthur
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
          <p className={description}>Vous investissez dans l’ancien ? Étudions ensemble les travaux, les loyers et la fiscalité du projet.</p>
          <div className={liens}>
            <Link href="/programmes" className="btn btn-ghost !px-4 !text-sm">Découvrir les programmes</Link>
          </div>
          <div className="flex flex-wrap gap-x-5">
            <Link href="/programmes#dispositifs" className={lien}>Dispositifs <ArrowRight size={15} aria-hidden /></Link>
            <Link href="/programmes#simulateur" className={lien}>Simulateur fiscal <ArrowRight size={15} aria-hidden /></Link>
          </div>
        </section>
      </div>
    </div>
  );
}
