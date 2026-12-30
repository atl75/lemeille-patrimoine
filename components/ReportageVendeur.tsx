import Image from 'next/image';
import type { reportagePublic } from '@/lib/vitrine';

export default function ReportageVendeur({ photos }: { photos: ReturnType<typeof reportagePublic> }) {
  if (!photos) return null;
  return (
    <section id="reportage" aria-labelledby="titre-reportage" className="container scroll-mt-24 py-8 md:py-12">
      <p className="text-xs font-semibold tracking-[.15em] uppercase text-[#765b30]">Reportage à Mont-Saint-Aignan</p>
      <h2 id="titre-reportage" className="luxe mt-2 text-3xl md:text-4xl text-balance">Donner envie de visiter votre maison</h2>
      <p className="mt-3 mb-5 max-w-2xl text-luxe leading-relaxed">
        Je choisis la lumière de chaque pièce et je travaille chaque photo pour restituer les volumes.
        Quand le lieu s’y prête, une vue au drone montre comment la maison s’inscrit dans son jardin.
      </p>
      <div className="grid grid-cols-2 md:grid-cols-3 gap-3 md:gap-5">
        {photos.map(({src, titre, alt}, i) => (
          <figure key={src} className={i === 0 ? 'col-span-2 md:col-span-1' : ''}>
            <div className="relative aspect-[3/2] overflow-hidden rounded-lg">
              <Image fill src={src} alt={alt} sizes={i === 0 ? '(min-width: 768px) 330px, 100vw' : '(min-width: 768px) 330px, 50vw'} className="object-cover" />
            </div>
            <figcaption className="mt-2 text-sm text-luxe">{titre}</figcaption>
          </figure>
        ))}
      </div>
      <a className="btn btn-gold mt-6 text-center text-balance" href="#estimation">Je souhaite cette mise en valeur pour mon bien</a>
    </section>
  );
}
