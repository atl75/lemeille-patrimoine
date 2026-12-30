'use client';

import { useEffect } from 'react';

// Lors d’une navigation depuis une autre page, l’écran de chargement peut
// recevoir le premier défilement avant que les sections existent dans le DOM.
export default function AncreProgramme() {
  useEffect(() => {
    const id = window.location.hash.slice(1);
    if (id !== 'simulateur' && id !== 'dispositifs') return;
    const frame = requestAnimationFrame(() => {
      if (window.location.hash === '#' + id) {
        document.getElementById(id)?.scrollIntoView({ block: 'start' });
      }
    });
    return () => cancelAnimationFrame(frame);
  }, []);
  return null;
}
