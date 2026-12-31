'use client';
import Image from 'next/image';
import { ImageOff } from 'lucide-react';
import { useState } from 'react';

export default function MiniatureBien({images,title}:{images?:string[];title:string}) {
  const [failed,setFailed]=useState('');
  const src=images?.[0];
  return <div className="relative w-[100px] h-[82px] md:w-[144px] md:h-[104px] rounded-lg border bg-white overflow-hidden flex items-center justify-center">
    {src && failed!==src ? <Image fill sizes="(min-width:768px) 144px, 100px" alt={title || 'Photo du bien'} className="object-cover" src={src} onError={()=>setFailed(src)}/> :
      <span className="text-center text-gray-600 text-xs"><ImageOff className="mx-auto mb-1" size={18}/>{src?'Indisponible':'Sans photo'}</span>}
    {!!images?.length && <span className="absolute right-1 bottom-1 px-1.5 py-0.5 rounded text-xs bg-[#11281e]/90 text-white">{images.length} photo{images.length>1?'s':''}</span>}
  </div>;
}
