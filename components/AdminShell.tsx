"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { ArrowUpRight, Menu, X } from 'lucide-react';

const nav = [
  ["Tableau de bord","/admin"], ["Biens","/admin/contenu/biens"], ["Vendeurs","/admin/crm/vendeurs"],
  ["Acheteurs","/admin/crm/acheteurs"], ["Estimations","/admin/estimations"], ["Mandats","/admin/mandats"],
  ["Indicateurs","/admin/kpi"], ["CRM","/admin/crm"], ["Répertoire","/admin/repertoire"],
  ["Documents","/admin/documents"], ["Contenu","/admin/contenu"]
];

export default function AdminShell({title,children,wide=false}:{title:string;children:React.ReactNode;wide?:boolean}) {
  const path=usePathname() || '';
  const [open,setOpen]=useState(false);
  const actif=nav.filter(([,url])=>path===url || path.startsWith(url+'/')).sort((a,b)=>b[1].length-a[1].length)[0]?.[1];
  const largeur=wide?'w-full px-4 lg:px-8':'container';
  return <>
    <a href="#admin-principal" className="skip-link">Aller au contenu</a>
    <div className="bg-[#19382b] text-white print:hidden">
      <div className="max-w-[1580px] mx-auto px-4 lg:px-8">
        <div className="flex items-center justify-between gap-2 min-h-14">
          <Link className="font-serif text-lg text-white" href="/admin">Lemeille Patrimoine</Link>
          <a className="hidden sm:inline-flex items-center gap-1 text-sm text-white min-h-11" href="/" target="_blank" rel="noopener noreferrer">Voir le site <ArrowUpRight size={16}/></a>
          <button type="button" className="lg:hidden flex gap-2 items-center min-h-11 px-2 text-sm" aria-controls="admin-menu" aria-expanded={open} onClick={()=>setOpen(!open)}>{open?<X size={18}/>:<Menu size={18}/>} Menu</button>
        </div>
        <nav id="admin-menu" aria-label="Administration" className={(open?'grid':'hidden')+' grid-cols-2 sm:grid-cols-3 lg:flex flex-wrap gap-1 pb-3 border-t border-white/15 pt-2'}>
          {nav.map(([label,url])=><Link key={url} prefetch={false} onClick={()=>setOpen(false)} aria-current={actif===url?'page':undefined}
            className={'flex items-center min-h-11 px-3 text-sm rounded-lg '+(actif===url?'bg-white text-[#19382b] font-semibold':'text-white hover:bg-white/10')} href={url}>{label}</Link>)}
          <Link href="/" className="sm:hidden flex items-center min-h-11 px-3 text-sm text-white">Voir le site ↗</Link>
        </nav>
      </div>
    </div>
    <section id="admin-principal" className={largeur+' py-5 lg:py-7'}>
      <h1 className="luxe text-3xl mb-2">{title}</h1>
      {children}
    </section>
  </>;
}
