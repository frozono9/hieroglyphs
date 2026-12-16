import type { CSSProperties } from 'react';

const COLOURS = ['#db3a22', '#ffc23a', '#2457d6', '#138a50', '#ff8fae', '#fff4de', '#6fc3ff'];

/**
 * A shower of trencadís shards for a fresh win. Trajectories are fixed (not random)
 * so the same moment always looks the same; hidden when motion is reduced.
 */
export function Confetti({ pieces = 44 }: { pieces?: number }) {
  return (
    <div className="confetti" aria-hidden="true">
      {Array.from({ length: pieces }, (_, i) => {
        const x = (i * 37) % 100;
        const style = {
          '--x': `${x}%`,
          '--w': `${8 + (i % 4) * 3}px`,
          '--h': `${10 + ((i * 7) % 5) * 3}px`,
          '--c': COLOURS[i % COLOURS.length],
          '--dx': `${((i * 53) % 120) - 60}px`,
          '--r': `${(i % 2 ? 1 : -1) * (240 + ((i * 41) % 480))}deg`,
          '--t': `${1500 + ((i * 97) % 1100)}ms`,
          '--delay': `${(i % 11) * 45}ms`,
        } as CSSProperties;
        return <i key={i} style={style} />;
      })}
    </div>
  );
}
