'use client';
import { useEffect, useRef, useState } from 'react';
import { uploadedVideoSrc, videoFileError } from './propertyMedia';

export function usePropertyVideoUpload(onVideo: (url: string) => void, notify: (message: string) => void) {
  const [busy, setBusy] = useState(false);
  const controller = useRef<AbortController | null>(null);
  useEffect(() => () => controller.current?.abort(), []);

  async function upload(file?: File) {
    if (!file || controller.current) return;
    const invalid = videoFileError(file.name, file.size);
    if (invalid) { notify(invalid); return; }
    const task = new AbortController();
    controller.current = task;
    setBusy(true);
    try {
      const auth = await fetch('/api/upload-video', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: file.name, size: file.size }), signal: task.signal,
      });
      const ticket = await auth.json();
      if (!auth.ok) throw new Error(ticket.error || 'Autorisation de transfert refusée.');
      const form = new FormData();
      for (const [k, v] of Object.entries(ticket.fields)) form.append(k, String(v));
      form.append('file', file);
      const response = await fetch(ticket.endpoint, { method: 'POST', body: form, signal: task.signal });
      if (!response.ok) throw new Error('Transfert refusé. Vérifiez le format et la taille de la vidéo, puis réessayez.');
      const data = await response.json();
      if (typeof data.secure_url !== 'string' || !uploadedVideoSrc(data.secure_url)) throw new Error('Le service n’a pas renvoyé de vidéo lisible.');
      onVideo(data.secure_url);
      notify('Vidéo importée. Sauvegardez la fiche pour la publier.');
    } catch (e) {
      if (!task.signal.aborted) notify(e instanceof TypeError ? 'Transfert interrompu. Vérifiez votre connexion et réessayez.' : e instanceof Error ? e.message : 'Transfert impossible.');
    } finally {
      controller.current = null;
      if (!task.signal.aborted) setBusy(false);
    }
  }
  return { busy, upload };
}
