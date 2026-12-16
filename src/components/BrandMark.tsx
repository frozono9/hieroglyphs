/**
 * The house mark: a wedjat eye — the oldest hieroglyph you can still read at a
 * glance — printed on a vermilion tile, like a sticker on a Barcelona postcard.
 * Pass `bare` for the plain glyph in currentColor (the printed newspaper).
 */
export function BrandMark({ className, bare }: { className?: string; bare?: boolean }) {
  return (
    <svg className={className} viewBox="0 0 32 32" fill="none" aria-hidden="true" focusable="false">
      {!bare && <rect width="32" height="32" rx="9" fill="var(--mark-bg, #db3a22)" />}
      <g
        transform={bare ? undefined : 'translate(3.2 3.4) scale(0.8)'}
        stroke={bare ? 'currentColor' : 'var(--mark-fg, #fff4de)'}
        strokeWidth={bare ? 2.4 : 3}
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <path d="M4.5 9.6C10.5 6.3 20.6 6.2 27.6 8.6" />
        <path d="M3.6 16.2C9 10.6 20.8 10.4 28.4 15.6 20.9 20.7 9.9 21 3.6 16.2Z" fill={bare ? undefined : 'var(--mark-fg, #fff4de)'} />
        <path d="M12.2 20.4 10.6 27.4" />
        <path d="M18.4 20.3C19.5 24 22.4 27.4 25.4 26.5 27.6 25.8 27.2 22.8 25 23.1" />
      </g>
      <circle
        cx={bare ? 16 : 16}
        cy={bare ? 15.7 : 15.95}
        r={bare ? 3.4 : 3.1}
        fill={bare ? 'currentColor' : 'var(--mark-pupil, #16194a)'}
      />
    </svg>
  );
}
