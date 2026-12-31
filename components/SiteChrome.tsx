"use client";

import { usePathname } from "next/navigation";
import dynamic from "next/dynamic";
import { contactInvestisseur } from "@/lib/rubriques";
import { Header } from "@/components/Header";
import { Footer } from "@/components/Footer";
import CtaBand from "@/components/CtaBand";
import { WhatsAppButton } from "@/components/WhatsAppButton";
// Le chatbot est secondaire pour l’acquisition vendeur. Le charger après le
// shell initial évite d’ajouter son état, ses icônes et sa logique au premier
// paquet hydraté sur mobile ; le bouton reste disponible dès que le chunk est
// prêt. Les soumissions du formulaire n’en dépendent pas.
const ChatWidget = dynamic(() => import("@/components/ChatWidget"), { ssr: false, loading: () => null });
import { useAudiencePreferences } from '@/components/AnalyticsProvider';

// Affiche l'habillage du site (en-tête, pied, boutons flottants) sauf sur les
// pages « épurées » comme la signature de mandat, qui doivent ressembler à un
// document contractuel sans distraction.
export function SiteChrome({ children }: { children: React.ReactNode }) {
  const pathname = usePathname() || "";
  const { noticeVisible, notice } = useAudiencePreferences();
  const bare = pathname.startsWith("/mandat/signer") || pathname === "/admin" || pathname.startsWith("/admin/");
  if (bare) return <>{children}</>;

  // Bloc CTA de bas de page sur les pages publiques internes — pas sur
  // l'accueil (déjà des CTA), la page contact (redondant), ni l'admin.
  const noCta =
    pathname === "/" ||
    pathname === "/vendre" ||
    pathname.startsWith("/immobilier/biens/") ||
    pathname.startsWith("/contact") ||
    pathname.startsWith("/admin") ||
    pathname.startsWith("/debug-immobilier");

  return (
    <>
      <a href="#contenu-principal" className="skip-link">Aller au contenu</a>
      <Header />
      {notice}
      <div id="contenu-principal" tabIndex={-1}>{children}</div>
      {!noCta && <CtaBand investissement={contactInvestisseur(pathname)} />}
      {/* Sur téléphone, les raccourcis restent dans le flux, sans masquer le contenu. */}
      {!pathname.startsWith("/admin") && (
        <div role="region" aria-label="Contact rapide"
          className={`flex justify-center gap-3 py-5 md:py-0 ${noticeVisible ? "md:hidden" : ""}`}>
          <WhatsAppButton />
          <ChatWidget />
        </div>
      )}
      <Footer />
    </>
  );
}
