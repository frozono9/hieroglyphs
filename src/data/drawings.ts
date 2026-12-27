// Six crests across the drawing, filled down to its base.
const wave = (y: number, shift = 0)=>`M${-shift} ${y}${'q6.25 -9 12.5 0t12.5 0'.repeat(7)}V104H${-shift}Z`

/**
 * What no emoji says, drawn in ink like the letters (.tok.drawing in app.css). The apps download
 * these with the puzzles, so they can only be plain shapes: `isPlainDrawing` in content.ts checks it.
 * `plain` stands for the drawing where only text fits, as in what is shared.
 */
export const drawings: Record<string, { es: string; ca: string; plain: string; svg: string }> = {
  OJO: {
    es: 'el ojo de Ra', ca: 'l’ull de Ra', plain: '👁️',
    svg: '<svg viewBox="0 0 100 80" style="width:1.16em"><g stroke-width="6.5"><path d="M6 14C30 2 66 2 94 16"/><path d="M4 35C24 17 62 15 92 33 66 52 30 52 4 35Z"/><path d="M41 49C41 60 39 68 35 76"/><path d="M56 48C62 62 76 70 86 66c8-4 5-14-3-12-5 1-5 7-1 8"/></g><circle cx="48" cy="33" r="10.5" fill="currentColor" stroke="none"/></svg>',
  },
  GARRA: {
    es: 'tres marcas de garra', ca: 'tres marques d’urpa', plain: '🐾',
    svg: '<svg viewBox="0 0 90 90" style="width:1em"><g fill="currentColor" stroke="none"><path d="M30 4C27 34 20 60 4 84 28 64 38 36 30 4Z"/><path d="M57 4C54 36 45 63 27 88 54 66 66 36 57 4Z"/><path d="M84 6C81 36 73 60 56 82 80 63 92 36 84 6Z"/></g></svg>',
  },
  PISO: {
    es: 'la letra griega pi partida por la mitad, con el texto «SO» en medio',
    ca: 'la lletra grega pi partida per la meitat, amb el text «SO» al mig', plain: 'π',
    svg: '<svg viewBox="0 0 190 92" style="width:2.3em"><path d="M62 16H128" stroke-width="3" stroke-dasharray="1 8" opacity=".5"/><g stroke-width="12"><path d="M6 25C10 18 16 16 26 16H50"/><path d="M34 16C34 46 31 66 20 82"/><path d="M140 16H184"/><path d="M156 16V64C156 78 166 84 178 78"/></g><text x="95" y="80" font-size="54" text-anchor="middle" fill="currentColor" stroke="none" style="font-weight:700;letter-spacing:-.03em">SO</text></svg>',
  },
  AHOGO: {
    es: 'una cara que asoma del agua, con las olas por la barbilla',
    ca: 'una cara que treu el cap de l’aigua, amb les onades fins a la barbeta', plain: '😰🌊',
    svg: `<svg viewBox="0 0 150 104" style="width:1.9em"><text x="75" y="70" font-size="78" style="font-family:var(--emoji)" text-anchor="middle" fill="currentColor" stroke="none">😰</text><g stroke="none"><path d="${wave(67)}" fill="#5bb8f5"/><path d="${wave(82,12.5)}" fill="#2f8fe0"/></g></svg>`,
  },
};
