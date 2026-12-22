import { cn } from "@/lib/utils";

// Flat, muted tones (no purple/cyan gradients) so avatars stay distinguishable
// without looking templated.
const PALETTE = [
  "bg-blue-700",
  "bg-emerald-700",
  "bg-orange-700",
  "bg-rose-700",
  "bg-slate-700",
  "bg-amber-700",
];

function hash(s: string) {
  let h = 0;
  for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) >>> 0;
  return h;
}

/**
 * Generic initials avatar used in place of society logos, so the project
 * ships no third-party or trademarked artwork.
 */
export function SocietyLogo({
  society,
  className,
}: {
  society: { name?: string; acronym?: string };
  className?: string;
}) {
  const label = (society.acronym || society.name || "?").slice(0, 3).toUpperCase();
  const gradient = PALETTE[hash(society.name || label) % PALETTE.length];
  return (
    <div
      aria-hidden
      className={cn(
        "flex items-center justify-center rounded-lg font-bold text-white select-none",
        "text-[10px] sm:text-lg",
        gradient,
        className,
      )}
    >
      {label}
    </div>
  );
}
