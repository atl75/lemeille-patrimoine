"use client";
import dynamic from "next/dynamic";

const EstimationForm = dynamic(() => import("@/components/EstimationForm"), {
  ssr: false,
  loading: () => <div role="status" className="card min-h-72 text-luxe">Chargement du formulaire d’estimation…</div>,
});

export default function EstimationFormLoader() {
  return <EstimationForm />;
}
