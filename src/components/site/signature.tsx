"use client";

import { useEffect, useId, useState } from "react";
import { motion, useReducedMotion } from "motion/react";
import { SIGNATURE } from "./signature-strokes";

/** seconds to sign the whole name */
const SIGN_SECONDS = 2.9;
/** each stroke starts just before the previous one finishes, so the hand never stalls */
const OVERLAP = 0.08;

// Long flourishes move faster than small letters, as they do when someone signs: a stroke's time
// grows with the square root of its length.
const weights = SIGNATURE.strokes.map((s) => Math.sqrt(s.len) + 2);
const unit = SIGN_SECONDS / (weights.reduce((a, b) => a + b, 0) * (1 - OVERLAP));
const timing = weights.reduce<{ at: number; d: number }[]>((out, w) => {
  const prev = out[out.length - 1];
  out.push({ at: prev ? prev.at + prev.d * (1 - OVERLAP) : 0, d: w * unit });
  return out;
}, []);
const total = Math.max(...timing.map((t) => t.at + t.d));

/**
 * David's signature logo, written on as if by hand: the logo is revealed through a mask of its
 * own pen strokes, drawn one after another in writing order. The underline crosses several
 * letters, so it reveals a layer of its own and none of it shows before its turn.
 */
export function Signature({ play, delay = 0, className = "" }: { play: boolean; delay?: number; className?: string }) {
  const mask = `sig-${useId().replace(/[^a-zA-Z0-9]/g, "")}`;
  const still = useReducedMotion();
  const [signed, setSigned] = useState(false);

  useEffect(() => {
    if (!play) return;
    const t = setTimeout(() => setSigned(true), (delay + total) * 1000 + 100);
    return () => clearTimeout(t);
  }, [play, delay]);

  const { width, height, strokes } = SIGNATURE;
  const masked = !still && !signed;
  const layers = [
    { id: `${mask}-letters`, href: "/logo-letters.png", underline: false },
    { id: `${mask}-underline`, href: "/logo-underline.png", underline: true },
  ];

  return (
    <svg viewBox={`0 0 ${width} ${height}`} className={`block ${className}`} style={{ aspectRatio: `${width} / ${height}` }} aria-hidden>
      {layers.map((layer) => (
        <g key={layer.id}>
          {masked && (
            <mask id={layer.id} maskUnits="userSpaceOnUse" x="0" y="0" width={width} height={height}>
              {strokes.map((s, i) =>
                ("underline" in s) !== layer.underline ? null : (
                  <motion.path
                    key={i}
                    d={s.d}
                    fill="none"
                    stroke="#fff"
                    strokeWidth={s.w}
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    // hidden until its turn, so the round cap doesn't show as a dot beforehand
                    initial={{ pathLength: 0, opacity: 0 }}
                    animate={play ? { pathLength: 1, opacity: 1 } : { pathLength: 0, opacity: 0 }}
                    transition={{
                      pathLength: { delay: delay + timing[i].at, duration: timing[i].d, ease: [0.45, 0.05, 0.55, 0.95] },
                      opacity: { delay: delay + timing[i].at, duration: 0.01 },
                    }}
                  />
                )
              )}
            </mask>
          )}
          {/* together the two layers are the whole logo, so once signed they simply lose their masks */}
          <image href={layer.href} width={width} height={height} mask={masked ? `url(#${layer.id})` : undefined} />
        </g>
      ))}
    </svg>
  );
}
