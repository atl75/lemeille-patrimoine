"use client";
import { FileText, Eye, Download } from "lucide-react";

// Convertit une data URL (data:application/pdf;base64,...) en Blob afin de
// pouvoir l'ouvrir dans un nouvel onglet : les navigateurs bloquent la
// navigation directe vers une URL `data:`, mais autorisent les URL `blob:`.
function dataUrlToBlob(dataUrl: string): Blob {
  const [head, b64] = dataUrl.split(",");
  const mime = (head.match(/data:([^;]+)/) || [])[1] || "application/octet-stream";
  const bin = atob(b64 || "");
  const arr = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) arr[i] = bin.charCodeAt(i);
  return new Blob([arr], { type: mime });
}

export default function DocumentLink({ name, subtitle, url }: { name: string; subtitle?: string; url: string }) {
  const isData = typeof url === "string" && url.startsWith("data:");

  // Ouvre le document dans un nouvel onglet pour le consulter.
  const view = () => {
    let href = url;
    if (isData) {
      const blobUrl = URL.createObjectURL(dataUrlToBlob(url));
      href = blobUrl;
      // On révoque après un délai laissant le temps à l'onglet de charger.
      setTimeout(() => URL.revokeObjectURL(blobUrl), 60000);
    }
    window.open(href, "_blank", "noopener,noreferrer");
  };

  // Force le téléchargement du document.
  const download = async () => {
    let href = url;
    let revoke = false;
    try {
      if (isData) {
        href = URL.createObjectURL(dataUrlToBlob(url));
        revoke = true;
      } else {
        const res = await fetch(url);
        const blob = await res.blob();
        href = URL.createObjectURL(blob);
        revoke = true;
      }
    } catch {
      /* repli : lien direct */
    }
    const a = document.createElement("a");
    a.href = href;
    a.download = (name || "document").replace(/[^\w\-. ]+/g, "_") + (isData ? ".pdf" : "");
    document.body.appendChild(a);
    a.click();
    a.remove();
    if (revoke) setTimeout(() => URL.revokeObjectURL(href), 5000);
  };

  return (
    <div data-document className="card min-w-0 max-w-full !p-4">
      <div className="flex items-start gap-3">
        <FileText className="mt-0.5 h-5 w-5 shrink-0 text-[#765b30]" aria-hidden />
        <div className="min-w-0 [overflow-wrap:anywhere]">
          <p className="font-medium text-luxe">{name || "Document"}</p>
          {subtitle && <p className="mt-1 text-xs text-luxe/80">{subtitle}</p>}
        </div>
      </div>
      <div className="mt-2 flex flex-wrap gap-x-4 border-t border-gold/30 pt-1 text-sm font-medium">
        <button type="button" onClick={view} aria-label={`Consulter ${name || "le document"} dans un nouvel onglet`} className="inline-flex min-h-11 items-center gap-1.5 text-[#765b30] hover:underline">
          <Eye className="w-4 h-4" aria-hidden /> Consulter
        </button>
        <button type="button" onClick={download} aria-label={`Télécharger ${name || "le document"}`} className="inline-flex min-h-11 items-center gap-1.5 text-luxe hover:underline">
          <Download className="w-4 h-4" aria-hidden /> Télécharger
        </button>
      </div>
    </div>
  );
}
