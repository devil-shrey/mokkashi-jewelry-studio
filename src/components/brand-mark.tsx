import { useId } from "react";

/**
 * Mokkashi's golden lotus emblem.
 *
 * This is a stand-in mark: the owner's "Mokkashi Golden Lotus Emblem.png" has not
 * been attached to the project yet, so it cannot be read from their machine.
 * When the real file lands, upload it with `lovable-assets` and swap the markup
 * below for an <img src={logoAsset.url} /> — every place that shows the brand
 * mark imports this one component.
 */
export function LotusEmblem({ className }: { className?: string }) {
  const uid = useId().replace(/[^a-zA-Z0-9]/g, "");
  const gold = `mokkashi-gold-${uid}`;
  const petal = `mokkashi-petal-${uid}`;

  return (
    <svg className={className} viewBox="0 0 64 64" aria-hidden="true" focusable="false">
      <defs>
        <linearGradient id={gold} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#FCF3D6" />
          <stop offset="34%" stopColor="#EBC976" />
          <stop offset="68%" stopColor="#C79430" />
          <stop offset="100%" stopColor="#8C5D13" />
        </linearGradient>
        <path id={petal} d="M32 4 C 39.6 15.5, 39.6 30, 32 41 C 24.4 30, 24.4 15.5, 32 4 Z" />
      </defs>
      <g fill={`url(#${gold})`} stroke="#7A4E0E" strokeOpacity=".45" strokeWidth=".7">
        {[-64, -43, -21.5, 0, 21.5, 43, 64].map((angle) => (
          <use key={angle} href={`#${petal}`} transform={`rotate(${angle} 32 41)`} />
        ))}
      </g>
      <path
        d="M14 38.5 Q32 56 50 38.5 Q32 47 14 38.5 Z"
        fill={`url(#${gold})`}
        stroke="#7A4E0E"
        strokeOpacity=".45"
        strokeWidth=".7"
      />
    </svg>
  );
}
