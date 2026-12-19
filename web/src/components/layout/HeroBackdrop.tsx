import { cn } from "@/lib/utils";

/**
 * Shared header (hero) background: snowy peaks with pine trees on a pale sky.
 * Fills the right side of its (relative, overflow-hidden) parent at any height,
 * softened to the light hero palette and faded in from the left so text stays readable.
 */
export function HeroBackdrop({ className, fadeFrom = 20 }: { className?: string; fadeFrom?: number }) {
  const mask = `linear-gradient(to right, transparent 0%, black ${fadeFrom}%, black 100%)`;
  return (
    <div
      aria-hidden="true"
      className={cn("pointer-events-none absolute inset-y-0 right-0 hidden w-[58%] select-none md:block", className)}
      style={{ WebkitMaskImage: mask, maskImage: mask }}
    >
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src="/images/studio-hero-blank.jpg"
        alt=""
        className="h-full w-full max-w-none object-cover"
        style={{ objectPosition: "42% 100%", filter: "saturate(0.62) brightness(1.08)" }}
      />
    </div>
  );
}
