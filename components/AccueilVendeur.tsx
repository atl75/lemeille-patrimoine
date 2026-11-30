import Image from "next/image";
import Link from "next/link";
import { Phone } from "lucide-react";

type Props = {
  title: string;
  surfaceVendue?: number;
};

export default function AccueilVendeur({ title, surfaceVendue }: Props) {
  return (
    <section aria-labelledby="titre-vendeur" className="border-b border-gold/30 bg-cream">
      <div className="container grid gap-x-12 gap-y-4 py-7 md:grid-cols-[minmax(0,1fr)_15rem] md:items-center md:py-14 lg:grid-cols-[minmax(0,1fr)_19rem]">
        <div className="flex items-center gap-4 md:col-start-2 md:row-start-1 md:row-span-2 md:block">
          <Image
            src="/images/arthur-lemeille.jpg"
            alt="Arthur Lemeille"
            width={665}
            height={998}
            priority
            className="h-20 w-16 rounded object-cover object-center md:h-72 md:w-full lg:h-80"
          />
          <div className="md:mt-3">
            <p className="font-semibold text-luxe">Arthur Lemeille</p>
            <Link href="/qui-suis-je" className="text-sm underline underline-offset-4 text-luxe">Mon parcours</Link>
          </div>
        </div>

        <div className="md:col-start-1 md:row-start-1">
          <h1 id="titre-vendeur" className="luxe max-w-2xl text-3xl leading-tight md:text-5xl">{title}</h1>
          <p className="mt-3 max-w-xl leading-relaxed text-luxe">
            Vous vendez à Rouen, Mont-Saint-Aignan ou Bois-Guillaume ? Je viens chez vous pour estimer votre maison ou votre appartement.
          </p>
          <p className="mt-3 max-w-xl text-sm leading-relaxed">
            Je vous rappelle sous 48 heures pour fixer le rendez-vous. Vous recevez mon avis de valeur écrit sous 24 heures maximum après la visite.
          </p>
          <div className="mt-5 flex flex-wrap items-center gap-x-5 gap-y-2">
            <a href="#estimation" className="btn btn-gold" data-testid="button-estimation">Demander une visite d’estimation</a>
            <a href="tel:+33687157259" className="inline-flex min-h-11 items-center gap-2 font-medium text-luxe underline underline-offset-4">
              <Phone size={17} aria-hidden="true" /> Appeler Arthur
            </a>
          </div>
          <p className="mt-1 text-sm text-luxe/80">Estimation gratuite et sans engagement.</p>
        </div>

        {surfaceVendue && (
          <p className="border-t border-gold/40 pt-3 text-sm leading-relaxed text-luxe md:col-start-1 md:row-start-2">
            <strong>Maison vendue à Mont-Saint-Aignan · {surfaceVendue} m²</strong>{" "}
            <Link href="/secteurs/mont-saint-aignan-bois-guillaume" className="inline-block underline underline-offset-4">
              Voir comment j’estime une maison dans ce secteur
            </Link>
          </p>
        )}
      </div>
    </section>
  );
}
