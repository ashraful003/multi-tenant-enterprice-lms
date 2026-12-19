import { BrandMark } from "@/components/auth/BrandLogo";
import { cn } from "@/lib/utils";

interface SlideArtworkProps {
  title: string;
  subtitle?: string;
  bullets?: string[];
  footer?: string[];
  page?: number;
  className?: string;
}

export function SlideArtwork({ title, subtitle, bullets, footer, page = 1, className }: SlideArtworkProps) {
  const cover = page === 1;
  return (
    <div
      className={cn("relative flex h-full w-full flex-col overflow-hidden bg-white text-left", className)}
      style={{ containerType: "inline-size" }}
    >
      <svg className="pointer-events-none absolute bottom-0 right-0 h-[68%] w-[62%]" viewBox="0 0 200 140" preserveAspectRatio="none" aria-hidden="true">
        <path d="M200 10 C 165 55, 140 115, 52 140 L 200 140 Z" fill="#c7dbfb" opacity="0.7" />
        <path d="M200 50 C 175 85, 152 124, 98 140 L 200 140 Z" fill="#7aa7f7" opacity="0.65" />
      </svg>

      <div className="relative flex items-start justify-between gap-2 px-[7%] pt-[6%]">
        <span className="flex items-center gap-[2cqw]">
          <BrandMark className="h-[8.8cqw] w-[8.8cqw] flex-none" />
          <span className="leading-none">
            <span className="block text-[5.3cqw] font-extrabold tracking-tight text-[#1a5cff]">Proshikhon</span>
            <span className="mt-[0.5cqw] block text-[2.3cqw] font-extrabold text-[#0d1b52]">
              Learn<span className="text-[#1a5cff]">•</span>Grow<span className="text-[#1a5cff]">•</span>Perform
            </span>
          </span>
        </span>
        <span className="pt-[0.6cqw] text-right text-[2.5cqw] font-medium leading-[1.28] text-[#1f3a9f]">
          Empowering Learners
          <br />
          for a Brighter Tomorrow
        </span>
      </div>

      <div className="relative flex flex-1 flex-col justify-center px-[9%]">
        {cover ? (
          <>
            <h3 className="max-w-[88%] text-[8.2cqw] font-extrabold leading-[1.06] tracking-tight text-[#0d1b52]">{title}</h3>
            {subtitle && <p className="mt-[2.8cqw] max-w-[78%] text-[3.75cqw] leading-[1.32] text-[#1e293b]">{subtitle}</p>}
          </>
        ) : (
          <>
            <p className="text-[2.6cqw] font-semibold uppercase tracking-wide text-[#1a5cff]">Page {page}</p>
            <h3 className="mt-[1cqw] text-[5.5cqw] font-bold leading-tight text-[#0d1b52]">{title}</h3>
            <span className="my-[1.8cqw] block h-[0.6cqw] w-[8cqw] bg-[#0d1b52]" />
            {subtitle && <p className="text-[3cqw] font-medium leading-snug text-slate-600">{subtitle}</p>}
            {bullets && bullets.length > 0 && (
              <ul className="mt-[2.2cqw] space-y-[1.4cqw]">
                {bullets.map((item, idx) => (
                  <li key={idx} className="flex items-start gap-[1.8cqw]">
                    <span className="mt-[1cqw] h-[1.4cqw] w-[1.4cqw] flex-none rounded-full bg-[#1a5cff]" />
                    <span className="text-[2.55cqw] leading-[1.35] text-slate-700">{item}</span>
                  </li>
                ))}
              </ul>
            )}
          </>
        )}
      </div>

      {footer &&
        (cover ? (
          <p className="relative px-[9%] pb-[6.5%] text-[2.7cqw] leading-[1.38] text-[#1e293b]">
            {footer.map((line, i) => (
              <span key={line} className={cn("block", i === 1 && "font-semibold text-[#0d1b52]")}>
                {line}
              </span>
            ))}
          </p>
        ) : (
          <p className="relative px-[9%] pb-[5%] text-[2.3cqw] leading-snug text-slate-500">
            {footer.join(" • ")}
          </p>
        ))}
    </div>
  );
}
