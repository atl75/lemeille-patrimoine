'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { contactInvestisseur, rubriques } from '@/lib/rubriques';

function Navigation({ mobile = false, fermer }: { mobile?: boolean; fermer: () => void }) {
  const prefix = mobile ? 'link-mobile-' : 'link-';
  const lien = mobile ? "inline-flex min-h-11 items-center text-sm" : "py-1 text-[13px]";
  return (
    <nav aria-label={mobile ? "Navigation mobile" : "Navigation principale"}
      className={mobile ? "container divide-y divide-gold/30" : "hidden lg:flex items-center gap-5 xl:gap-7"}>
      {rubriques.map(({ titre, liens }) => (
        <div key={titre} role="group" aria-label={titre} className={mobile ? "pt-4 pb-1" : "border-l border-gold/50 pl-4"}>
          <div className="font-serif text-base text-luxe leading-tight">{titre}</div>
          <div className="mt-1 flex flex-wrap gap-x-4 lg:gap-x-3">
            {liens.map(({ id, href, label }) => (
              <Link key={id} href={href} data-testid={prefix + id} className={lien} onClick={fermer}>{label}</Link>
            ))}
          </div>
        </div>
      ))}
      <div className={mobile ? "flex gap-6 py-2" : "flex flex-col border-l border-gold/50 pl-4"}>
        <Link href="/actualites" data-testid={prefix + 'actualites'} className={lien} onClick={fermer}>Actualités</Link>
        <Link href="/contact" data-testid={prefix + 'contact'} className={lien} onClick={fermer}>Contact</Link>
      </div>
    </nav>
  );
}
import { Menu, X } from 'lucide-react';

export function Header(){
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const contact = contactInvestisseur(usePathname() || '');
  const fermer = () => setMobileMenuOpen(false);
  const menuButton = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (!mobileMenuOpen) return;
    const fermer = (event: KeyboardEvent) => {
      if (event.key === 'Escape') { setMobileMenuOpen(false); menuButton.current?.focus(); }
    };
    document.addEventListener('keydown', fermer);
    return () => document.removeEventListener('keydown', fermer);
  }, [mobileMenuOpen]);

  return (
    <header className="border-b border-black/5 bg-white/95 backdrop-blur sticky top-0 z-40">
      <div className="container lg:!max-w-6xl py-3 flex items-center justify-between gap-2">
        <Link href="/" className="logo-group" data-testid="link-home" onClick={() => setMobileMenuOpen(false)}>
          <svg xmlns="http://www.w3.org/2000/svg" width="280" height="64" viewBox="0 0 280 64" role="img" aria-label="Lemeille Patrimoine" className="h-auto w-[140px] sm:w-[175px]">
            <defs>
              <style>{`.serif { font-family: Georgia, "Times New Roman", Times, serif; }`}</style>
            </defs>
            <circle cx="32" cy="32" r="26" fill="none" stroke="#B89C6D" strokeWidth="2"/>
            <text x="32" y="39" className="serif" fontSize="22" textAnchor="middle" fill="#B89C6D">LP</text>
            <text x="72" y="40" className="serif logo-text" fontSize="22" fill="#1F3B2C" letterSpacing=".4">
              Lemeille Patrimoine
            </text>
          </svg>
        </Link>

        <Navigation fermer={fermer} />

        <Link href={contact || "/immobilier/estimation#estimation"} className="btn btn-gold min-h-[44px] !px-3 !py-2 text-sm whitespace-nowrap ml-auto lg:ml-0" data-testid={contact ? "link-header-projet" : "link-header-estimation"} onClick={fermer}>
          <span className="sm:hidden">{contact ? "Contact" : "Estimer"}</span>
          <span className="hidden sm:inline">{contact ? "Étudier mon projet" : "Estimer mon bien"}</span>
        </Link>

        {/* Mobile Menu Button */}
        <button 
          type="button"
          ref={menuButton}
          onClick={() => setMobileMenuOpen(open => !open)}
          className="lg:hidden p-2 min-h-[44px] min-w-[44px]"
          aria-label={mobileMenuOpen ? "Fermer le menu" : "Ouvrir le menu"}
          aria-expanded={mobileMenuOpen}
          aria-controls="mobile-navigation"
          data-testid="button-mobile-menu"
        >
          {mobileMenuOpen ? (
            <X className="h-6 w-6 text-[#1F3B2C]" />
          ) : (
            <Menu className="h-6 w-6 text-[#1F3B2C]" />
          )}
        </button>
      </div>

      <div id="mobile-navigation" hidden={!mobileMenuOpen} className="lg:hidden max-h-[calc(100dvh-70px)] overflow-y-auto border-t border-black/5 bg-white">
        <Navigation mobile fermer={fermer} />
      </div>
    </header>
  );
}
