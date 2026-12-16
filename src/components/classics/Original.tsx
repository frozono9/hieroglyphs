import { useEffect, useRef, useState } from 'react';
import { FileUp, X } from 'lucide-react';
import type { PDFDocumentProxy, RenderTask } from 'pdfjs-dist/legacy/build/pdf.mjs';
import { sha256 } from '@noble/hashes/sha2.js';
import { bytesToHex } from '@noble/hashes/utils.js';
import { classicInfo } from '../../lib/classics';

const fingerprint = '96a37421b7cd4bb93bb126d1e09053cbf68d3d8dd3cbe4715b424e35220472bb';
export function useBooklet() {
  const [booklet, setBooklet] = useState<PDFDocumentProxy>();
  const [state, setState] = useState<'idle' | 'wrongFile' | 'unavailable' | 'loading'>('idle');
  const current = useRef(0);

  useEffect(() => () => { ++current.current; void booklet?.destroy(); }, [booklet]);

  const load = async (file?: File) => {
    if (!file) return;
    const id = ++current.current;
    setState('loading');
    try {
      if (file.size !== 854996) return setState('wrongFile');
      const bytes = new Uint8Array(await file.arrayBuffer());
      if (id !== current.current) return;
      if (bytesToHex(sha256(bytes)) !== fingerprint) return setState('wrongFile');
      const module = await import('./openBooklet');
      if (id !== current.current) return;
      const doc = await module.openBooklet(bytes);
      if (id !== current.current) { void doc.destroy(); return; }
      setBooklet(doc);
      setState('idle');
    } catch { if (id === current.current) setState('unavailable'); }
  };

  return { booklet, load, state, close: () => setBooklet(undefined) };
}

export function LocalFile({ ca, reader }: { ca: boolean; reader: ReturnType<typeof useBooklet> }) {
  const { state, load, booklet, close } = reader;
  const input = useRef<HTMLInputElement>(null);
  return (
    <div className="classic-file">
      {booklet ?
        <button type="button" onClick={close}><X />{ca ? 'Tanca el PDF' : 'Cerrar el PDF'}</button> :
        <>
          <input ref={input} hidden type="file" accept="application/pdf,.pdf" onChange={e => {
            void load(e.target.files?.[0]);
            e.target.value = '';
          }} />
          <button type="button" onClick={() => input.current?.click()} disabled={state === 'loading'}>
            <FileUp aria-hidden="true" />
            {state === 'loading' ? (ca ? 'Obrint…' : 'Abriendo…') : (ca ? 'Obre el meu PDF' : 'Abrir mi PDF')}
          </button>
        </>}
      <span role="status">{state === 'wrongFile'
        ? ca ? 'Cal el fitxer original jeropag.pdf de 129 pàgines.' : 'Elige el archivo original jeropag.pdf de 129 páginas.'
        : state === 'unavailable'
        ? ca ? 'No s’ha pogut obrir. Pots seguir amb l’enllaç de l’autor.' : 'No se ha podido abrir. Puedes seguir con el enlace del autor.'
        : booklet ? 'jeropag.pdf' : ca ? 'Només es llegeix aquí. No es puja.' : 'Se lee en tu dispositivo. No se sube.'}</span>
    </div>
  );
}

export function Drawing({ booklet, issue, ca }: { booklet: PDFDocumentProxy; issue: number; ca: boolean }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const [state, setState] = useState<'loading' | 'ready' | 'error'>('loading');
  useEffect(() => {
    const node = canvas.current;
    if (!node) return;
    let cancelled = false;
    let paint: RenderTask | undefined;
    const { slot, page } = classicInfo(issue);
    const scale = 4;
    // The original has a fixed 3 × 3 lattice in PDF points. Include the number and question.
    // Two unusually wide questions extend just beyond the usual cell.
    const pad = issue === 65 || issue === 905 ? 4 : 0;
    const left = 41.5 + slot % 3 * 158.6 - pad;
    const top = 60 + Math.floor(slot / 3) * 236.6;
    const draw = async () => {
      const leaf = await booklet.getPage(page);
      if (cancelled) return;
      node.width = Math.round((158.6 + pad * 2) * scale);
      node.height = Math.round(236.6 * scale);
      paint = leaf.render({ canvas: node, viewport: leaf.getViewport({ scale }),
        transform: [1, 0, 0, 1, -left * scale, -top * scale] });
      await paint.promise;
      if (!cancelled) setState('ready');
      leaf.cleanup();
    };
    void draw().catch(() => { if (!cancelled) setState('error'); });
    return () => { cancelled = true; paint?.cancel(); };
  }, [booklet, issue]);
  return (
    <div className="classic-drawing" aria-busy={state === 'loading'}>
      <canvas ref={canvas} hidden={state !== 'ready'} role="img" aria-label={'Ángel Montesdeoca · ' + issue} />
      {state === 'loading' && <span>{ca ? 'Obrint el dibuix…' : 'Abriendo el dibujo…'}</span>}
      {state === 'error' && <span role="alert">{ca ? 'Obre el dibuix a l’enllaç de sota.' : 'Abre el dibujo en el enlace de abajo.'}</span>}
    </div>
  );
}
