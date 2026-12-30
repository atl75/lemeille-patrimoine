import Image from 'next/image';
import Link from 'next/link';
import { libelleVentes } from '@/lib/vitrine';
import { surfaceFr } from '@/lib/formatFr';

type Props = {
  vendus: number;
  compromis: number;
  exemple?: { surface?: number; images?: string[] };
};

export default function BandeauReassurance({ vendus, compromis, exemple }: Props) {
  return (
    <section className="bg-white border-y border-gold/25" data-testid="bandeau-reassurance">
      <div className="container flex flex-wrap items-center justify-between gap-5 py-5">
        {exemple && (
          <Link href="/secteurs/mont-saint-aignan-bois-guillaume" className="flex items-center gap-4">
            {exemple.images?.[0] && <Image src={exemple.images[0]} width={112} height={84} sizes="112px" alt="" className="w-24 h-20 rounded object-cover md:w-28" />}
            <div>
              <p className="luxe text-lg">Maison vendue à Mont-Saint-Aignan · {surfaceFr(exemple.surface)}</p>
              <p className="text-sm underline underline-offset-4 mt-1">Comment j’estime une maison dans ce secteur</p>
            </div>
          </Link>
        )}
        <div className="text-sm leading-relaxed">
          {vendus + compromis > 0 && (
            <Link href="/references" data-testid="link-preuve-references" className="inline-flex min-h-11 items-center font-semibold underline underline-offset-4">
              {libelleVentes(vendus)} · {compromis} sous compromis
            </Link>
          )}
          <p>Rappel sous 48 heures.<br />Avis de valeur sous 24 heures maximum après la visite.</p>
        </div>
      </div>
    </section>
  );
}
