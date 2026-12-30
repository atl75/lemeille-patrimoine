import Image from "next/image";
import Link from "next/link";

type Btn = { label: string; href: string; blank?: boolean };

// En-tête de page interne. Deux variantes :
// - avec `image` : hero photo plein cadre + voile vert (registre premium).
// - sans `image` : en-tête éditorial clair (filet doré, titre serif vert).
export default function Hero({
  title,
  subtitle,
  primary,
  secondary,
  image,
  compact = false,
  ombreRenforcee = false,
}: {
  title: string;
  subtitle?: React.ReactNode;
  primary?: Btn;
  secondary?: Btn;
  image?: string;
  compact?: boolean;
  ombreRenforcee?: boolean;
}) {
  // Certaines cibles (routes /api, liens externes, ouverture nouvel onglet) ne
  // sont pas des pages Next : un <Link> déclencherait un prefetch RSC inutile —
  // sur les fiches biens, le prefetch de la fiche PDF pesait ~890 Ko par page.
  const isRoute = (href: string) => href.startsWith('/') && !href.startsWith('/api/');

  const renderBtn = (b: Btn, className: string, children: React.ReactNode) => {
    const blank = b.blank ? { target: "_blank", rel: "noopener noreferrer" } : {};
    return isRoute(b.href) && !b.blank
      ? <Link href={b.href} className={className}>{children}</Link>
      : <a href={b.href} className={className} {...blank}>{children}</a>;
  };

  const cta = (primary || secondary) && (
    <div className="mt-7 flex flex-wrap items-center gap-x-7 gap-y-3">
      {primary && renderBtn(primary, "btn btn-gold", primary.label)}
      {secondary && renderBtn(
        secondary,
        `group inline-flex items-center gap-1.5 font-medium transition-colors ${image ? "text-cream/90 hover:text-cream" : "text-luxe/70 hover:text-luxe"}`,
        <>
          {secondary.label}
          <span aria-hidden className="transition-transform group-hover:translate-x-1">→</span>
        </>
      )}
    </div>
  );

  if (image) {
    return (
      <section className={`relative isolate flex ${compact ? 'min-h-[260px]' : 'min-h-[var(--hero-h)]'} items-center overflow-hidden`}>
        {/* Le bandeau est décoratif : il vit sous un dégradé opaque à 65-90 %
            (juste en dessous), et aucun détail n'y est lisible. On déclare donc
            volontairement un emplacement plus petit que la largeur réelle, ce
            qui plafonne la résolution servie sans rien changer à l'affichage.
            Mesuré sur une fiche bien : 489 Ko en 2400 px contre 136 Ko en
            1200 px, pour un rendu identique à l'œil. Le mobile garde 100vw —
            à cette largeur il demandait déjà 1200 px. */}
        <Image
          src={image}
          alt=""
          fill
          priority
          sizes="(max-width: 768px) 100vw, 600px"
          className="object-cover object-center"
        />
        <div className={`absolute inset-0 bg-gradient-to-r from-[#12241b]/90 ${ombreRenforcee ? 'via-[#12241b]/75 to-[#12241b]/60' : 'via-[#1F3B2C]/65 to-[#1F3B2C]/30'}`} />
        <div className="container relative w-full py-12">
          <h1 className="text-4xl md:text-5xl luxe text-cream leading-tight">{title}</h1>
          <div className="mt-4 h-px w-14 bg-gold/70" />
          {subtitle && <p className="mt-5 max-w-2xl text-cream/90 leading-relaxed">{subtitle}</p>}
          {cta}
        </div>
      </section>
    );
  }

  return (
    <section className={`flex ${compact ? 'min-h-[260px]' : 'min-h-[var(--hero-h)]'} items-center border-b border-gold/20 bg-white/50`}>
      <div className="container w-full py-12">
        <h1 className="text-4xl md:text-5xl luxe text-luxe leading-tight">{title}</h1>
        <div className="mt-4 h-px w-14 bg-gold/60" />
        {subtitle && <p className="mt-5 max-w-2xl text-luxe/70 leading-relaxed">{subtitle}</p>}
        {cta}
      </div>
    </section>
  );
}
