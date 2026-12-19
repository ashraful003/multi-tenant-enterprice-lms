"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useSearchParams, useRouter } from "next/navigation";
import {
  ArrowRight,
  Award,
  BarChart3,
  Bell,
  BookOpen,
  Calendar,
  Check,
  ChevronDown,
  Clock,
  Copy,
  Download,
  Eye,
  FileBarChart,
  FileText,
  Globe,
  Info,
  LayoutDashboard,
  Loader2,
  Lock,
  Mail,
  Maximize2,
  Palette,
  PenTool,
  Printer,
  RefreshCw,
  RotateCcw,
  Search,
  Send,
  ShieldCheck,
  Sparkles,
  Upload,
  User,
  Users2,
  X,
} from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";
import { cn } from "@/lib/utils";
import { HeroBackdrop } from "@/components/layout/HeroBackdrop";
import type { DirectoryOrganization } from "@/components/platform-admin/PlatformOrganizationsScreen";
import type { TenantBrandingConfig } from "@/lib/server/platformOrgRepository";

interface PlatformTenantBrandingScreenProps {
  initialOrgId?: string;
}

const fontFamilyOptions = [
  "Inter (Default)",
  "Roboto",
  "Poppins",
  "Open Sans",
  "Plus Jakarta Sans",
];

const buttonStyleOptions = [
  "Rounded (Default)",
  "Square",
  "Pill",
];

const sidebarStyleOptions = [
  "Modern (Icons + Text)",
  "Compact (Icons Only)",
  "Classic",
];

const emailTemplateStyleOptions = [
  "Modern (Default)",
  "Classic",
  "Minimal",
];

const themeModes = ["Light Mode", "Dark Mode", "System Default"] as const;
type ThemeMode = (typeof themeModes)[number];

const previewModeTabs = ["Web", "Mobile", "Certificate"] as const;
type PreviewMode = (typeof previewModeTabs)[number];


// Stylized Ribbon Logo SVG matching the reference image exactly
function AcmeRibbonMark({ className = "h-8 w-8", primaryColor = "#1A5CFF" }: { className?: string; primaryColor?: string }) {
  return (
    <svg viewBox="0 0 36 36" fill="none" className={className}>
      <path d="M9 28L18 7L22.5 17L15 28H9Z" fill={primaryColor} />
      <path d="M22.5 17L26 24L29 28H23L19.5 21L22.5 17Z" fill="#60A5FA" />
      <path d="M13 22H24" stroke={primaryColor} strokeWidth="2" strokeLinecap="round" />
    </svg>
  );
}

const signatureStyles = [
  { id: "executive-autograph", name: "Executive Inscribed (Format 1)", fontClass: "" },
  { id: "alex-brush", name: "Executive Calligraphy", fontClass: "font-signature-alex" },
  { id: "great-vibes", name: "Presidential Script", fontClass: "font-signature-greatvibes" },
  { id: "allura", name: "Modern Authority", fontClass: "font-signature-allura" },
  { id: "parisienne", name: "Chancery Cursive", fontClass: "font-signature-parisienne" },
  { id: "montecarlo", name: "Academic Chancellor", fontClass: "font-signature-montecarlo" },
] as const;

const signatureInkColors = [
  { label: "Executive Navy", color: "#0f2b5c" },
  { label: "Royal Blue", color: "#1e40af" },
  { label: "Midnight Black", color: "#09090b" },
];

/* Executive Signature Initial Formatter:
   Takes full name (e.g. "Md. Ashraful Alam") and formats it to
   First Initial + Middle Initial + Last Name (e.g. "M. A. Alam") */

function DynamicExecutiveSignature({
  name,
  inkColor = "#0f2b5c",
  styleKey = "alex-brush",
  className = "",
  size = "md",
  showFlourishTail = true,
}: {
  name: string;
  inkColor?: string;
  styleKey?: string;
  className?: string;
  size?: "sm" | "md" | "lg";
  showFlourishTail?: boolean;
}) {
  const displayName = name?.trim() || "Ashraful Alam";

  // Select font class based on styleKey
  let fontClass = "font-signature-alex";
  if (styleKey === "executive-autograph") fontClass = "font-signature-executive";
  else if (styleKey === "alex-brush") fontClass = "font-signature-alex";
  else if (styleKey === "great-vibes") fontClass = "font-signature-greatvibes";
  else if (styleKey === "allura") fontClass = "font-signature-allura";
  else if (styleKey === "parisienne") fontClass = "font-signature-parisienne";
  else if (styleKey === "montecarlo") fontClass = "font-signature-montecarlo";

  const isDeHaviland = fontClass === "font-signature-executive" || fontClass === "font-signature-dehaviland";

  const sizeClasses = isDeHaviland
    ? {
        sm: "text-base sm:text-lg",
        md: "text-xl sm:text-2xl",
        lg: "text-2xl sm:text-3xl",
      }[size]
    : {
        sm: "text-sm sm:text-base",
        md: "text-lg sm:text-xl",
        lg: "text-xl sm:text-2xl",
      }[size];

  return (
    <div className={cn("inline-flex items-center justify-center select-none whitespace-nowrap", className)}>
      <div className="relative inline-flex items-center whitespace-nowrap">
        <span
          className={cn(
            fontClass,
            sizeClasses,
            "tracking-normal -rotate-1 transition-all leading-none py-1 whitespace-nowrap inline-block"
          )}
          style={{
            color: inkColor,
            textShadow: "0 0.5px 1px rgba(15,27,61,0.12)",
          }}
        >
          {displayName}
        </span>
        {showFlourishTail && styleKey === "executive-autograph" && (
          <svg
            viewBox="0 0 70 20"
            className={cn(
              "overflow-visible -ml-1 transition-all opacity-85 pointer-events-none flex-none",
              size === "sm" ? "h-2 w-6" : size === "lg" ? "h-3.5 w-10" : "h-2.5 w-8"
            )}
            fill="none"
          >
            <path
              d="M 2 13 Q 22 10, 42 12 T 68 10"
              stroke={inkColor}
              strokeWidth="2.2"
              strokeLinecap="round"
            />
          </svg>
        )}
      </div>
    </div>
  );
}

function SignatureFlourish({ color = "#0f2b5c", className = "h-3.5 w-40" }: { color?: string; className?: string }) {
  return (
    <svg viewBox="0 0 240 24" className={cn("overflow-visible", className)} fill="none">
      <path
        d="M6 14 C 40 4, 85 22, 135 11 C 175 2, 205 18, 234 8"
        stroke={color}
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
        opacity="0.85"
      />
      <circle cx="234" cy="8" r="1.5" fill={color} opacity="0.85" />
    </svg>
  );
}

function OfficialSignatureView({
  name,
  title = "Authorized Signature",
  styleKey = "alex-brush",
  inkColor = "#0f2b5c",
  imageUrl,
  showTitle = true,
  showFlourish = true,
  showLine = true,
  size = "md",
  className = "",
}: {
  name: string;
  title?: string;
  styleKey?: string;
  inkColor?: string;
  imageUrl?: string;
  showTitle?: boolean;
  showFlourish?: boolean;
  showLine?: boolean;
  size?: "sm" | "md" | "lg";
  className?: string;
}) {
  const printedName = name.trim() || "Ashraful Alam";

  return (
    <div className={cn("flex flex-col items-center justify-center text-center whitespace-nowrap", className)}>
      {imageUrl ? (
        <img src={imageUrl} alt={printedName} className="h-10 max-w-[180px] object-contain" />
      ) : (
        <div className="relative inline-flex flex-col items-center py-0.5 whitespace-nowrap">
          <DynamicExecutiveSignature
            name={printedName}
            inkColor={inkColor}
            styleKey={styleKey}
            size={size}
            showFlourishTail={styleKey === "executive-autograph"}
          />
          {showFlourish && styleKey !== "executive-autograph" && (
            <SignatureFlourish color={inkColor} className="h-3 w-32 sm:w-40 -mt-1 opacity-90" />
          )}
        </div>
      )}

      {showLine && <div className="mt-1 h-px w-32 sm:w-44 bg-slate-300" />}

      {showTitle && (
        <div className="mt-1 text-center whitespace-nowrap">
          <p className="text-[10px] font-bold uppercase tracking-wider text-slate-800">
            {printedName}
          </p>
          <p className="text-[8.5px] font-semibold text-slate-500">
            {title || "Authorized Signature"}
          </p>
        </div>
      )}
    </div>
  );
}

/* =========================================================================
   LUXURY ENTERPRISE CERTIFICATE OF COMPLETION (EXACT REFERENCE REPLICA)
   ========================================================================= */

function CertificateGuillochePattern({ isCompact = false }: { isCompact?: boolean }) {
  return (
    <svg
      viewBox="0 0 1000 650"
      className="pointer-events-none absolute inset-0 h-full w-full overflow-hidden select-none z-0"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      preserveAspectRatio="none"
    >
      <defs>
        <linearGradient id="guillocheWaveGrad" x1="0%" y1="30%" x2="100%" y2="80%">
          <stop offset="0%" stopColor="#0284c7" stopOpacity="0.18" />
          <stop offset="35%" stopColor="#38bdf8" stopOpacity="0.13" />
          <stop offset="70%" stopColor="#818cf8" stopOpacity="0.07" />
          <stop offset="100%" stopColor="#cbd5e1" stopOpacity="0" />
        </linearGradient>
      </defs>
      <g stroke="url(#guillocheWaveGrad)" strokeWidth={isCompact ? "0.9" : "1.2"} fill="none">
        <path d="M 0 170 C 180 230, 260 90, 480 210 C 680 320, 820 220, 1000 300" />
        <path d="M 0 185 C 190 245, 275 105, 495 225 C 695 335, 835 235, 1000 315" />
        <path d="M 0 200 C 200 260, 290 120, 510 240 C 710 350, 850 250, 1000 330" />
        <path d="M 0 215 C 210 275, 305 135, 525 255 C 725 365, 865 265, 1000 345" />
        <path d="M 0 230 C 220 290, 320 150, 540 270 C 740 380, 880 280, 1000 360" />
        <path d="M 0 245 C 230 305, 335 165, 555 285 C 755 395, 895 295, 1000 375" />
        <path d="M 0 260 C 240 320, 350 180, 570 300 C 770 410, 910 310, 1000 390" />
        <path d="M 0 275 C 250 335, 365 195, 585 315 C 785 425, 925 325, 1000 405" />
        <path d="M 0 290 C 260 350, 380 210, 600 330 C 800 440, 940 340, 1000 420" />
        <path d="M 0 305 C 270 365, 395 225, 615 345 C 815 455, 955 355, 1000 435" />
      </g>
    </svg>
  );
}

function CertificateCornerTopLeft({ className = "w-26 h-26" }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 200 200"
      className={className}
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      preserveAspectRatio="none"
    >
      <defs>
        <linearGradient id="cornerGoldGradTL1" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#fcedb0" />
          <stop offset="50%" stopColor="#c59b27" />
          <stop offset="100%" stopColor="#8d6205" />
        </linearGradient>
        <linearGradient id="cornerGoldGradTL2" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#fff3bf" />
          <stop offset="50%" stopColor="#d4af37" />
          <stop offset="100%" stopColor="#9a7415" />
        </linearGradient>
        <linearGradient id="navyFacetTL" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#0b1b36" />
          <stop offset="100%" stopColor="#16386d" />
        </linearGradient>
      </defs>
      {/* Outer deep navy corner block */}
      <polygon points="0,0 200,0 0,200" fill="#07152b" />
      
      {/* Diagonal gold stripe 1 */}
      <polygon points="172,0 181,0 0,181 0,172" fill="url(#cornerGoldGradTL1)" />
      
      {/* Intermediate navy facet */}
      <polygon points="181,0 191,0 0,191 0,181" fill="url(#navyFacetTL)" />
      
      {/* Diagonal gold stripe 2 */}
      <polygon points="191,0 196,0 0,196 0,191" fill="url(#cornerGoldGradTL2)" />
      
      {/* Main inner navy body with subtle gradient */}
      <polygon points="0,0 168,0 0,168" fill="#091b38" />
      
      {/* Geometric accent facets */}
      <polygon points="0,0 95,0 0,145" fill="#061224" opacity="0.45" />
      <polygon points="0,0 145,0 0,95" fill="#0e2852" opacity="0.45" />
      <polygon points="0,0 50,0 0,50" fill="#050e1c" opacity="0.6" />
    </svg>
  );
}

function CertificateCornerBottomRight({ className = "w-26 h-26" }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 200 200"
      className={className}
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      preserveAspectRatio="none"
    >
      <defs>
        <linearGradient id="cornerGoldGradBR1" x1="100%" y1="100%" x2="0%" y2="0%">
          <stop offset="0%" stopColor="#fcedb0" />
          <stop offset="50%" stopColor="#c59b27" />
          <stop offset="100%" stopColor="#8d6205" />
        </linearGradient>
        <linearGradient id="cornerGoldGradBR2" x1="100%" y1="100%" x2="0%" y2="0%">
          <stop offset="0%" stopColor="#fff3bf" />
          <stop offset="50%" stopColor="#d4af37" />
          <stop offset="100%" stopColor="#9a7415" />
        </linearGradient>
        <linearGradient id="navyFacetBR" x1="100%" y1="100%" x2="0%" y2="0%">
          <stop offset="0%" stopColor="#0b1b36" />
          <stop offset="100%" stopColor="#16386d" />
        </linearGradient>
      </defs>
      {/* Outer deep navy corner block */}
      <polygon points="200,200 0,200 200,0" fill="#07152b" />
      
      {/* Diagonal gold stripe 1 */}
      <polygon points="28,200 19,200 200,19 200,28" fill="url(#cornerGoldGradBR1)" />
      
      {/* Intermediate navy facet */}
      <polygon points="19,200 9,200 200,9 200,19" fill="url(#navyFacetBR)" />
      
      {/* Diagonal gold stripe 2 */}
      <polygon points="9,200 4,200 200,4 200,9" fill="url(#cornerGoldGradBR2)" />
      
      {/* Main inner navy body with subtle gradient */}
      <polygon points="200,200 32,200 200,32" fill="#091b38" />
      
      {/* Geometric accent facets */}
      <polygon points="200,200 105,200 200,55" fill="#061224" opacity="0.45" />
      <polygon points="200,200 55,200 200,105" fill="#0e2852" opacity="0.45" />
      <polygon points="200,200 150,200 200,150" fill="#050e1c" opacity="0.6" />
    </svg>
  );
}

function CertificateGoldCorner({
  position,
  className = "w-8 h-8",
}: {
  position: "tl" | "tr" | "bl" | "br";
  className?: string;
}) {
  const isTop = position === "tl" || position === "tr";
  const isLeft = position === "tl" || position === "bl";

  return (
    <svg
      viewBox="0 0 44 44"
      className={cn("pointer-events-none", className)}
      style={{
        transform: `scale(${isLeft ? 1 : -1}, ${isTop ? 1 : -1})`,
      }}
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
    >
      {/* Outer corner line */}
      <path
        d="M 44 2.5 L 14 2.5 C 7.65 2.5 2.5 7.65 2.5 14 L 2.5 44"
        stroke="#c59b27"
        strokeWidth="1.6"
      />
      {/* Inner corner line */}
      <path
        d="M 44 7.5 L 17 7.5 C 11.75 7.5 7.5 11.75 7.5 17 L 7.5 44"
        stroke="#caa03d"
        strokeWidth="0.9"
      />
      {/* Corner ornamental gold diamond */}
      <polygon
        points="14,14 18,10.5 14,7 10,10.5"
        fill="#caa03d"
      />
      <circle cx="14" cy="10.5" r="1.3" fill="#fff5bf" />
    </svg>
  );
}

function CertificateGoldFrame({ isCompact = false }: { isCompact?: boolean }) {
  return (
    <div
      className={cn(
        "pointer-events-none absolute inset-0 z-10",
        isCompact ? "p-1.5 sm:p-2" : "p-3 sm:p-5"
      )}
    >
      <div className="relative w-full h-full">
        {/* Corners */}
        <div className="absolute top-0 left-0">
          <CertificateGoldCorner position="tl" className={isCompact ? "w-5 h-5 sm:w-6 sm:h-6" : "w-8 h-8 sm:w-11 sm:h-11"} />
        </div>
        <div className="absolute top-0 right-0">
          <CertificateGoldCorner position="tr" className={isCompact ? "w-5 h-5 sm:w-6 sm:h-6" : "w-8 h-8 sm:w-11 sm:h-11"} />
        </div>
        <div className="absolute bottom-0 left-0">
          <CertificateGoldCorner position="bl" className={isCompact ? "w-5 h-5 sm:w-6 sm:h-6" : "w-8 h-8 sm:w-11 sm:h-11"} />
        </div>
        <div className="absolute bottom-0 right-0">
          <CertificateGoldCorner position="br" className={isCompact ? "w-5 h-5 sm:w-6 sm:h-6" : "w-8 h-8 sm:w-11 sm:h-11"} />
        </div>

        {/* Top double borders */}
        <div
          className="absolute flex flex-col gap-1 pointer-events-none"
          style={{
            left: isCompact ? "18px" : "36px",
            right: isCompact ? "18px" : "36px",
            top: isCompact ? "2.5px" : "4.5px",
          }}
        >
          <div className="h-[1.5px] w-full bg-[#c59b27]" />
          <div className="h-[0.8px] w-full bg-[#caa03d]" />
        </div>

        {/* Bottom double borders */}
        <div
          className="absolute flex flex-col gap-1 pointer-events-none"
          style={{
            left: isCompact ? "18px" : "36px",
            right: isCompact ? "18px" : "36px",
            bottom: isCompact ? "2.5px" : "4.5px",
          }}
        >
          <div className="h-[0.8px] w-full bg-[#caa03d]" />
          <div className="h-[1.5px] w-full bg-[#c59b27]" />
        </div>

        {/* Left double borders */}
        <div
          className="absolute flex flex-row gap-1 pointer-events-none"
          style={{
            top: isCompact ? "18px" : "36px",
            bottom: isCompact ? "18px" : "36px",
            left: isCompact ? "2.5px" : "4.5px",
          }}
        >
          <div className="w-[1.5px] h-full bg-[#c59b27]" />
          <div className="w-[0.8px] h-full bg-[#caa03d]" />
        </div>

        {/* Right double borders */}
        <div
          className="absolute flex flex-row gap-1 pointer-events-none"
          style={{
            top: isCompact ? "18px" : "36px",
            bottom: isCompact ? "18px" : "36px",
            right: isCompact ? "2.5px" : "4.5px",
          }}
        >
          <div className="w-[0.8px] h-full bg-[#caa03d]" />
          <div className="w-[1.5px] h-full bg-[#c59b27]" />
        </div>
      </div>
    </div>
  );
}

function CertificateEmbossedGoldSeal({
  size = 92,
  className = "",
}: {
  size?: number;
  className?: string;
}) {
  // 36 scalloped points around circle
  const points = 36;
  const outerR = 48;
  let pathD = "";
  for (let i = 0; i < points; i++) {
    const angle1 = (i * 2 * Math.PI) / points;
    const angleMid = ((i + 0.5) * 2 * Math.PI) / points;
    const angle2 = ((i + 1) * 2 * Math.PI) / points;

    const x1 = 50 + outerR * Math.cos(angle1);
    const y1 = 50 + outerR * Math.sin(angle1);
    const xMid = 50 + (outerR + 2.5) * Math.cos(angleMid);
    const yMid = 50 + (outerR + 2.5) * Math.sin(angleMid);
    const x2 = 50 + outerR * Math.cos(angle2);
    const y2 = 50 + outerR * Math.sin(angle2);

    if (i === 0) {
      pathD += `M ${x1.toFixed(2)} ${y1.toFixed(2)} Q ${xMid.toFixed(2)} ${yMid.toFixed(2)} ${x2.toFixed(2)} ${y2.toFixed(2)}`;
    } else {
      pathD += ` Q ${xMid.toFixed(2)} ${yMid.toFixed(2)} ${x2.toFixed(2)} ${y2.toFixed(2)}`;
    }
  }
  pathD += " Z";

  return (
    <div
      className={cn("relative inline-flex flex-col items-center select-none flex-none", className)}
      style={{ width: size, height: size * 1.15 }}
    >
      <svg
        viewBox="0 0 100 118"
        className="w-full h-full overflow-visible drop-shadow-[0_4px_10px_rgba(10,28,61,0.2)]"
      >
        <defs>
          <linearGradient id="sealGoldOuter" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#fae59a" />
            <stop offset="25%" stopColor="#e5b842" />
            <stop offset="50%" stopColor="#fff3b3" />
            <stop offset="75%" stopColor="#c59218" />
            <stop offset="100%" stopColor="#8d6205" />
          </linearGradient>

          <linearGradient id="sealGoldBevel" x1="0%" y1="100%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#8a6108" />
            <stop offset="50%" stopColor="#eec75b" />
            <stop offset="100%" stopColor="#fdf0b0" />
          </linearGradient>

          <linearGradient id="ribbonGradLeft" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#0d2448" />
            <stop offset="50%" stopColor="#123366" />
            <stop offset="100%" stopColor="#081830" />
          </linearGradient>

          <linearGradient id="ribbonGradRight" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#123366" />
            <stop offset="50%" stopColor="#184285" />
            <stop offset="100%" stopColor="#0a1d3b" />
          </linearGradient>
        </defs>

        {/* Ribbon tails hanging below seal */}
        {/* Left ribbon tail */}
        <path
          d="M 37 68 L 22 114 L 33 108 L 44 114 L 43 68 Z"
          fill="url(#ribbonGradLeft)"
        />
        <path
          d="M 22 114 L 33 108 L 44 114"
          stroke="#caa03d"
          strokeWidth="1.2"
          fill="none"
        />

        {/* Right ribbon tail */}
        <path
          d="M 57 68 L 56 114 L 67 108 L 78 114 L 63 68 Z"
          fill="url(#ribbonGradRight)"
        />
        <path
          d="M 56 114 L 67 108 L 78 114"
          stroke="#caa03d"
          strokeWidth="1.2"
          fill="none"
        />

        {/* Scalloped outer gold ring */}
        <path d={pathD} fill="url(#sealGoldOuter)" />

        {/* Raised gold bevel rings */}
        <circle cx="50" cy="50" r="41" fill="none" stroke="url(#sealGoldBevel)" strokeWidth="2.4" />
        <circle cx="50" cy="50" r="38" fill="none" stroke="#8d6205" strokeWidth="0.8" />
        <circle cx="50" cy="50" r="36" fill="none" stroke="#fce594" strokeWidth="1" />

        {/* Inner midnight navy disc */}
        <circle cx="50" cy="50" r="34" fill="#091b38" />

        {/* Dotted gold perimeter ring */}
        <circle
          cx="50"
          cy="50"
          r="32"
          fill="none"
          stroke="#caa03d"
          strokeWidth="0.75"
          strokeDasharray="1.5 1.5"
          opacity="0.8"
        />

        {/* Golden Laurel Wreath */}
        {/* Left branch */}
        <g fill="#e5b842" stroke="#b8860b" strokeWidth="0.2">
          <path
            d="M 45 72 C 30 68 24 53 26 38"
            fill="none"
            stroke="#e5b842"
            strokeWidth="1.2"
            strokeLinecap="round"
          />
          <ellipse cx="27" cy="40" rx="3.2" ry="1.8" transform="rotate(-30 27 40)" />
          <ellipse cx="25" cy="46" rx="3.2" ry="1.8" transform="rotate(-15 25 46)" />
          <ellipse cx="25" cy="52" rx="3.2" ry="1.8" transform="rotate(5 25 52)" />
          <ellipse cx="27" cy="58" rx="3.2" ry="1.8" transform="rotate(25 27 58)" />
          <ellipse cx="32" cy="64" rx="3.2" ry="1.8" transform="rotate(45 32 64)" />
          <ellipse cx="38" cy="69" rx="3.2" ry="1.8" transform="rotate(65 38 69)" />

          <ellipse cx="29" cy="43" rx="2.8" ry="1.5" transform="rotate(40 29 43)" />
          <ellipse cx="28" cy="49" rx="2.8" ry="1.5" transform="rotate(55 28 49)" />
          <ellipse cx="29" cy="55" rx="2.8" ry="1.5" transform="rotate(70 29 55)" />
          <ellipse cx="33" cy="61" rx="2.8" ry="1.5" transform="rotate(85 33 61)" />
        </g>

        {/* Right branch */}
        <g fill="#e5b842" stroke="#b8860b" strokeWidth="0.2">
          <path
            d="M 55 72 C 70 68 76 53 74 38"
            fill="none"
            stroke="#e5b842"
            strokeWidth="1.2"
            strokeLinecap="round"
          />
          <ellipse cx="73" cy="40" rx="3.2" ry="1.8" transform="rotate(30 73 40)" />
          <ellipse cx="75" cy="46" rx="3.2" ry="1.8" transform="rotate(15 75 46)" />
          <ellipse cx="75" cy="52" rx="3.2" ry="1.8" transform="rotate(-5 75 52)" />
          <ellipse cx="73" cy="58" rx="3.2" ry="1.8" transform="rotate(-25 73 58)" />
          <ellipse cx="68" cy="64" rx="3.2" ry="1.8" transform="rotate(-45 68 64)" />
          <ellipse cx="62" cy="69" rx="3.2" ry="1.8" transform="rotate(-65 62 69)" />

          <ellipse cx="71" cy="43" rx="2.8" ry="1.5" transform="rotate(-40 71 43)" />
          <ellipse cx="72" cy="49" rx="2.8" ry="1.5" transform="rotate(-55 72 49)" />
          <ellipse cx="71" cy="55" rx="2.8" ry="1.5" transform="rotate(-70 71 55)" />
          <ellipse cx="67" cy="61" rx="2.8" ry="1.5" transform="rotate(-85 67 61)" />
        </g>

        {/* Bow */}
        <path d="M 47 72 Q 50 70 53 72 Q 51 74 50 76 Q 49 74 47 72 Z" fill="#ffd700" />

        {/* Center crisp white Acme Ribbon A Logo */}
        <g transform="translate(41.5, 36.5) scale(0.62)">
          <path
            d="M12.8 2.5 C13.3 1.7 14.5 1.7 15.0 2.5 L24.6 18.2 C25.1 19.1 24.5 20.2 23.5 20.2 L19.2 20.2 C18.5 20.2 17.8 19.8 17.4 19.2 L13.9 13.5 L10.4 19.2 C10.0 19.8 9.3 20.2 8.6 20.2 L4.3 20.2 C3.3 20.2 2.7 19.1 3.2 18.2 Z"
            fill="#ffffff"
          />
          <path
            d="M9.8 14.2 L13.9 7.5 L18.0 14.2 Z"
            fill="#091b38"
          />
        </g>

        {/* 5 Golden Stars Arched at Bottom */}
        <polygon points="38,75 38.6,76.5 40.2,76.5 38.9,77.4 39.4,78.9 38,77.9 36.6,78.9 37.1,77.4 35.8,76.5 37.4,76.5" fill="#fce594" stroke="#b8860b" strokeWidth="0.3" />
        <polygon points="44,76.5 44.6,78 46.2,78 44.9,78.9 45.4,80.4 44,79.4 42.6,80.4 43.1,78.9 41.8,78 43.4,78" fill="#fce594" stroke="#b8860b" strokeWidth="0.3" />
        <polygon points="50,77 50.7,78.6 52.4,78.6 51,79.6 51.5,81.2 50,80.1 48.5,81.2 49,79.6 47.6,78.6 49.3,78.6" fill="#ffe277" stroke="#b8860b" strokeWidth="0.3" />
        <polygon points="56,76.5 56.6,78 58.2,78 56.9,78.9 57.4,80.4 56,79.4 54.6,80.4 55.1,78.9 53.8,78 55.4,78" fill="#fce594" stroke="#b8860b" strokeWidth="0.3" />
        <polygon points="62,75 62.6,76.5 64.2,76.5 62.9,77.4 63.4,78.9 62,77.9 60.6,78.9 61.1,77.4 59.8,76.5 61.4,76.5" fill="#fce594" stroke="#b8860b" strokeWidth="0.3" />
      </svg>
    </div>
  );
}

function CertificateSignatureBlock({
  name,
  title = "Authorized Signature",
  styleKey = "alex-brush",
  inkColor = "#0f2b5c",
  imageUrl,
  isCompact = false,
}: {
  name: string;
  title?: string;
  styleKey?: string;
  inkColor?: string;
  imageUrl?: string;
  isCompact?: boolean;
}) {
  const displayName = name.trim() || "Ashraful Alam";

  return (
    <div className="flex flex-col items-center justify-center text-center whitespace-nowrap min-w-0">
      {/* Cursive Signature or Image */}
      <div className={cn("flex items-center justify-center overflow-visible", isCompact ? "h-5 sm:h-6" : "h-8 sm:h-9")}>
        {imageUrl ? (
          <img
            src={imageUrl}
            alt={displayName}
            crossOrigin="anonymous"
            className={cn("object-contain", isCompact ? "h-5 max-w-[80px]" : "h-8 max-w-[150px]")}
          />
        ) : (
          <DynamicExecutiveSignature
            name={displayName}
            inkColor={inkColor}
            styleKey={styleKey}
            size={isCompact ? "sm" : "md"}
            showFlourishTail={styleKey === "executive-autograph"}
            className={cn(isCompact ? "scale-[0.8] -my-1 origin-center" : "")}
          />
        )}
      </div>

      {/* Baseline rule line */}
      <div className={cn("bg-slate-400/90", isCompact ? "my-0.5 h-[0.9px] w-20 sm:w-24" : "my-0.5 h-[1.2px] w-36 sm:w-44")} />

      {/* Printed Uppercase Name */}
      <p
        className={cn(
          "font-bold uppercase tracking-wider text-[#0a1c3d] whitespace-nowrap",
          isCompact ? "text-[5px] sm:text-[5.5px] leading-tight" : "text-[10px] sm:text-[11px] leading-snug"
        )}
      >
        {displayName}
      </p>

      {/* Designation */}
      <p
        className={cn(
          "font-medium text-slate-500 whitespace-nowrap",
          isCompact ? "text-[4px] sm:text-[4.5px] leading-tight" : "text-[8.5px] sm:text-[9.5px] leading-snug"
        )}
      >
        {title || "Authorized Signature"}
      </p>
    </div>
  );
}

interface EnterpriseCertificateProps {
  orgName?: string;
  tagline?: string;
  recipientName?: string;
  courseTitle?: string;
  credentialId?: string;
  issueDate?: string;
  signatureName?: string;
  signatureTitle?: string;
  signatureStyle?: string;
  signatureInkColor?: string;
  signatureImageUrl?: string;
  logoUrl?: string;
  footerText?: string;
  primaryColor?: string;
  isCompact?: boolean;
  className?: string;
  id?: string;
}

function EnterpriseCertificate({
  orgName = "Acme Corp",
  tagline = "LEARN · GROW · SUCCEED · TOGETHER",
  recipientName = "Md. Ashraful Alam",
  courseTitle = "Enterprise Cloud Architecture",
  credentialId = "PRK-2024-8842",
  issueDate = "March 15, 2024",
  signatureName = "Ashraful Alam",
  signatureTitle = "Authorized Signature",
  signatureStyle = "alex-brush",
  signatureInkColor = "#0f2b5c",
  signatureImageUrl,
  logoUrl,
  footerText = "Powered by Acme Corp",
  primaryColor = "#1a5cff",
  isCompact = false,
  className = "",
  id,
}: EnterpriseCertificateProps) {
  return (
    <div
      id={id || (isCompact ? "compact-certificate-card" : "printable-certificate-full-card")}
      className={cn(
        "relative w-full aspect-[1.48/1] overflow-hidden rounded-xl bg-white shadow-xl border border-slate-200 select-none text-center flex flex-col justify-between",
        isCompact ? "p-2 sm:p-3" : "p-6 sm:p-10",
        className
      )}
    >
      {/* Top-Left Corner Geometric Polygon (compact corner accent) */}
      <CertificateCornerTopLeft
        className={cn(
          "absolute top-0 left-0 z-[5] pointer-events-none",
          isCompact ? "w-7 h-7 sm:w-8 sm:h-8" : "w-26 h-26"
        )}
      />

      {/* Bottom-Right Corner Geometric Polygon (compact corner accent) */}
      <CertificateCornerBottomRight
        className={cn(
          "absolute bottom-0 right-0 z-[5] pointer-events-none",
          isCompact ? "w-7 h-7 sm:w-8 sm:h-8" : "w-26 h-26"
        )}
      />

      {/* Inner Double Gold Ornate Frame */}
      <CertificateGoldFrame isCompact={isCompact} />

      {/* Background Sinuous Guilloché Security Wave Curves */}
      <CertificateGuillochePattern isCompact={isCompact} />

      {/* Large Watermark on Right Half */}
      <div
        className={cn(
          "pointer-events-none absolute top-1/2 -translate-y-1/2 z-0 opacity-[0.045] text-slate-800",
          isCompact ? "right-1 w-28 h-28" : "right-8 sm:right-16 w-56 h-56 sm:w-84 sm:h-84"
        )}
      >
        <AcmeRibbonMark className="w-full h-full" primaryColor={primaryColor} />
      </div>

      {/* Main Inner Content */}
      <div className="relative z-10 flex flex-col justify-between h-full w-full py-1">
        {/* HEADER SECTION */}
        <div>
          <div className="flex items-center justify-center gap-1.5 sm:gap-2">
            {logoUrl ? (
              <img
                src={logoUrl}
                alt={orgName}
                crossOrigin="anonymous"
                className={cn("object-contain", isCompact ? "h-4.5 max-w-[90px]" : "h-7 sm:h-8 max-w-[160px]")}
              />
            ) : (
              <>
                <AcmeRibbonMark className={cn("flex-none", isCompact ? "h-4 w-4" : "h-7 w-7")} primaryColor={primaryColor} />
                <span
                  className={cn(
                    "font-extrabold text-[#0a1c3d] tracking-tight",
                    isCompact ? "text-xs sm:text-sm" : "text-xl sm:text-2xl"
                  )}
                >
                  {orgName}
                </span>
              </>
            )}
          </div>

          {/* Slogan framed with thin lines */}
          <div className={cn("flex items-center justify-center gap-2", isCompact ? "mt-0.5" : "mt-1.5")}>
            <div className={cn("bg-slate-300", isCompact ? "h-[0.8px] w-6 sm:w-8" : "h-[1px] w-12 sm:w-16")} />
            <span
              className={cn(
                "uppercase font-semibold text-slate-500 tracking-[0.25em]",
                isCompact ? "text-[5px] sm:text-[6px]" : "text-[9px] sm:text-[10px]"
              )}
            >
              {tagline || "LEARN · GROW · SUCCEED · TOGETHER"}
            </span>
            <div className={cn("bg-slate-300", isCompact ? "h-[0.8px] w-6 sm:w-8" : "h-[1px] w-12 sm:w-16")} />
          </div>
        </div>

        {/* TITLE SECTION */}
        <div>
          <h2
            className={cn(
              "font-certificate-title font-extrabold uppercase tracking-[0.16em] text-[#091b38]",
              isCompact ? "text-[10px] sm:text-[12px] mt-1" : "text-xl sm:text-3xl mt-2 sm:mt-3"
            )}
          >
            CERTIFICATE OF COMPLETION
          </h2>

          {/* Subtext framed with gold lines */}
          <div className={cn("flex items-center justify-center gap-2", isCompact ? "my-0.5" : "my-1 sm:my-1.5")}>
            <div className={cn("bg-[#caa03d]/80", isCompact ? "h-[0.8px] w-8 sm:w-12" : "h-[1px] w-20 sm:w-28")} />
            <span
              className={cn(
                "uppercase font-semibold text-slate-600 tracking-[0.22em]",
                isCompact ? "text-[5.5px] sm:text-[6.5px]" : "text-[10px] sm:text-[11px]"
              )}
            >
              THIS CERTIFIES THAT
            </span>
            <div className={cn("bg-[#caa03d]/80", isCompact ? "h-[0.8px] w-8 sm:w-12" : "h-[1px] w-20 sm:w-28")} />
          </div>

          {/* Centered Golden Diamond Ornament */}
          <div className={cn("flex items-center justify-center", isCompact ? "my-0.5" : "my-0.5 sm:my-1")}>
            <svg viewBox="0 0 12 12" className={isCompact ? "w-1.5 h-1.5" : "w-2.5 h-2.5"} fill="none">
              <polygon points="6,0 12,6 6,12 0,6" fill="#caa03d" />
              <circle cx="6" cy="6" r="1.4" fill="#ffffff" />
            </svg>
          </div>

          {/* Recipient Name in Signature/Cursive Font */}
          <p
            className={cn(
              "font-signature-alex text-[#0a1c3d] tracking-normal font-normal",
              isCompact ? "text-base sm:text-lg my-0.5" : "text-3xl sm:text-5xl my-1 sm:my-1.5"
            )}
          >
            {recipientName || "Md. Ashraful Alam"}
          </p>

          {/* Gold Underline Accent Rule below Recipient Name */}
          <div
            className={cn(
              "bg-[#caa03d]/70 mx-auto",
              isCompact ? "h-[0.6px] w-32 sm:w-44 mb-0.5" : "h-[0.9px] w-64 sm:w-84 mb-1.5"
            )}
          />

          {/* Completion Details */}
          <p className={cn("text-slate-600", isCompact ? "text-[5.5px] sm:text-[6.5px]" : "text-[11px] sm:text-[12px]")}>
            has successfully completed the
          </p>
          <h3
            className={cn(
              "font-certificate-serif font-bold text-[#0a1c3d]",
              isCompact ? "text-[8.5px] sm:text-[10px] my-0.5" : "text-base sm:text-xl my-1 sm:my-1.5"
            )}
          >
            {courseTitle}
          </h3>
          <p
            className={cn(
              "max-w-[85%] mx-auto text-slate-500 leading-snug",
              isCompact ? "text-[5px] sm:text-[6px]" : "text-[9.5px] sm:text-[11px]"
            )}
          >
            program offered by {orgName}. This certificate recognizes your dedication, hard work and
            <br className="hidden sm:inline" /> successful completion of all requirements.
          </p>
        </div>

        {/* BOTTOM VERIFICATION & SIGNATURE ROW */}
        <div>
          <div
            className={cn(
              "relative flex items-center justify-between border-t border-slate-100",
              isCompact ? "pt-1 px-1" : "pt-2 sm:pt-3 px-2 sm:px-6"
            )}
          >
            {/* 1. Certificate ID (Credential ID) + Vertical Divider */}
            <div className="flex items-center gap-1 sm:gap-2.5 z-10 flex-none">
              <div className="flex items-center gap-1 sm:gap-2 text-left">
                <div
                  className={cn(
                    "flex items-center justify-center rounded-lg border border-blue-200 bg-blue-50/70 text-[#1a5cff] flex-none",
                    isCompact ? "h-5 w-5 rounded-md" : "h-9 w-9 rounded-lg"
                  )}
                >
                  <ShieldCheck className={isCompact ? "h-3 w-3" : "h-5 w-5"} />
                </div>
                <div>
                  <p
                    className={cn(
                      "font-semibold uppercase tracking-wider text-slate-400",
                      isCompact ? "text-[4.5px] sm:text-[5px]" : "text-[8.5px] sm:text-[9.5px]"
                    )}
                  >
                    CREDENTIAL ID
                  </p>
                  <p
                    className={cn(
                      "font-bold tracking-wide text-[#0a1c3d]",
                      isCompact ? "text-[6px] sm:text-[7px]" : "text-xs sm:text-sm"
                    )}
                  >
                    {credentialId}
                  </p>
                </div>
              </div>

              {/* Vertical Divider Line after Credential ID */}
              <div className={cn("bg-slate-300/80 ml-0.5 sm:ml-1", isCompact ? "h-4 w-[0.8px]" : "h-8 w-[1.2px]")} />
            </div>

            {/* 2. Logo (3D Embossed Gold Seal Medallion with Royal Navy Ribbons - standard proportion) */}
            <div className="z-10 flex-none flex items-center justify-center -my-1 sm:-my-2">
              <CertificateEmbossedGoldSeal size={isCompact ? 28 : 58} />
            </div>

            {/* 3. Completion Date + Vertical Divider */}
            <div className="flex items-center gap-1 sm:gap-2.5 z-10 flex-none">
              <div className="flex items-center gap-1 sm:gap-2 text-left">
                <div
                  className={cn(
                    "flex items-center justify-center rounded-lg border border-blue-200 bg-blue-50/70 text-[#1a5cff] flex-none",
                    isCompact ? "h-5 w-5 rounded-md" : "h-9 w-9 rounded-lg"
                  )}
                >
                  <Calendar className={isCompact ? "h-3 w-3" : "h-5 w-5"} />
                </div>
                <div>
                  <p
                    className={cn(
                      "font-semibold uppercase tracking-wider text-slate-400",
                      isCompact ? "text-[4.5px] sm:text-[5px]" : "text-[8.5px] sm:text-[9.5px]"
                    )}
                  >
                    COMPLETION DATE
                  </p>
                  <p
                    className={cn(
                      "font-bold tracking-wide text-[#0a1c3d]",
                      isCompact ? "text-[6px] sm:text-[7px]" : "text-xs sm:text-sm"
                    )}
                  >
                    {issueDate}
                  </p>
                </div>
              </div>

              {/* Vertical Divider Line after Completion Date */}
              <div className={cn("bg-slate-300/80 ml-0.5 sm:ml-1", isCompact ? "h-4 w-[0.8px]" : "h-8 w-[1.2px]")} />
            </div>

            {/* 4. Authorized Signature Block */}
            <div className="z-10 flex-none">
              <CertificateSignatureBlock
                name={signatureName}
                title={signatureTitle}
                styleKey={signatureStyle}
                inkColor={signatureInkColor}
                imageUrl={signatureImageUrl}
                isCompact={isCompact}
              />
            </div>
          </div>

          {/* FOOTER BAR */}
          <div
            className={cn(
              "relative z-10 flex items-center justify-between text-slate-500",
              isCompact ? "text-[5px] sm:text-[6px] px-1 pt-0.5" : "text-[9px] sm:text-[10px] px-3 sm:px-6 pt-2"
            )}
          >
            <span className="font-bold text-slate-700">{footerText}</span>
            <span className="font-bold tracking-[0.25em] uppercase text-slate-500">LEARN  /  BUILD  /  GROW</span>
          </div>
        </div>
      </div>
    </div>
  );
}

interface BrandStats {
  brandedTenants: { value: string; helperText: string };
  pendingReviews: { value: string; note: string };
  defaultThemeUsage: { value: string; note: string };
  customDomainsActive: { value: string; helperText: string };
  brandedOrgIds: string[];
  pendingOrgIds: string[];
  domainOrgIds: string[];
  assetStatus: { label: string; used: number; total: number; percent: number }[];
}

const BRAND_REVIEWS = [
  { org: "InnovateSoft", action: "Custom domain CNAME verification", domain: "learn.innovatesoft.com" },
  { org: "EduNext", action: "Updated graduation certificate template", domain: "edunext.proshikhon.com" },
  { org: "Apex Manufacturing", action: "Re-branding brand palette submission", domain: "apexmfg.proshikhon.com" },
];

export function PlatformTenantBrandingScreen({ initialOrgId }: PlatformTenantBrandingScreenProps) {
  const searchParams = useSearchParams();
  const router = useRouter();

  const currentOrgId = searchParams.get("orgId") || initialOrgId || "1";

  // Data state
  const [organizations, setOrganizations] = useState<DirectoryOrganization[]>([]);
  const [selectedOrg, setSelectedOrg] = useState<DirectoryOrganization | null>(null);
  const [saving, setSaving] = useState(false);

  // Selector state
  const [orgDropdownOpen, setOrgDropdownOpen] = useState(false);
  const [orgSearchQuery, setOrgSearchQuery] = useState("");
  const orgDropdownRef = useRef<HTMLDivElement>(null);

  // Hidden File Inputs for real native file pickers
  const logoFileInputRef = useRef<HTMLInputElement>(null);
  const faviconFileInputRef = useRef<HTMLInputElement>(null);
  const emailLogoFileInputRef = useRef<HTMLInputElement>(null);
  const bgFileInputRef = useRef<HTMLInputElement>(null);
  const certLogoFileInputRef = useRef<HTMLInputElement>(null);
  const sigFileInputRef = useRef<HTMLInputElement>(null);

  // Editable branding state
  const [previewMode, setPreviewMode] = useState<PreviewMode>("Web");
  const [livePreviewTab, setLivePreviewTab] = useState<number>(0);

  const [primaryColor, setPrimaryColor] = useState("#2563EB");
  const [secondaryColor, setSecondaryColor] = useState("#7C3AED");
  const [accentColor, setAccentColor] = useState("#10B981");
  const [fontFamily, setFontFamily] = useState("Inter (Default)");
  const [buttonStyle, setButtonStyle] = useState("Rounded (Default)");
  const [sidebarStyle, setSidebarStyle] = useState("Modern (Icons + Text)");
  const [themeMode, setThemeMode] = useState<ThemeMode>("Light Mode");

  // Custom Logo URLs & Uploaded Storage Assets
  const [logoCustomUrl, setLogoCustomUrl] = useState<string | null>(null);
  const [faviconCustomUrl, setFaviconCustomUrl] = useState<string | null>(null);
  const [emailLogoCustomUrl, setEmailLogoCustomUrl] = useState<string | null>(null);
  const [certLogoCustomUrl, setCertLogoCustomUrl] = useState<string | null>(null);

  // Uploaded assets are stored on the local server, in the organization's branding record
  const ASSET_FIELDS: Record<string, string> = {
    logo: "logoUrl",
    favicon: "faviconUrl",
    wallpaper: "loginBgImage",
    email_logo: "emailLogoUrl",
    cert_logo: "certificateLogoUrl",
    signature: "signatureImageUrl",
  };

  const saveAssetOnServer = (key: string, value: string, orgId?: string) => {
    const id = orgId || selectedOrg?.id || currentOrgId || "1";
    const field = ASSET_FIELDS[key];
    if (!field) return;
    fetch("/api/platform/branding", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ orgId: id, action: "assets", branding: { [field]: value } }),
    }).catch((err) => console.warn("Could not save brand asset on the server:", err));
  };

  const storeLocalAsset = (key: string, dataUrl: string, orgId?: string) => saveAssetOnServer(key, dataUrl, orgId);

  // assets are read from the server branding record in loadBrandingForOrg
  const getLocalAsset = (_key: string, _orgId?: string): string | null => null;

  const removeLocalAsset = (key: string, orgId?: string) => saveAssetOnServer(key, "", orgId);

  const applyFaviconToDocument = (url: string) => {
    try {
      if (typeof document === "undefined") return;
      let link: HTMLLinkElement | null = document.querySelector("link[rel*='icon']");
      if (!link) {
        link = document.createElement("link");
        link.type = "image/x-icon";
        link.rel = "shortcut icon";
        document.getElementsByTagName("head")[0]?.appendChild(link);
      }
      link.href = url;
    } catch (err) {
      console.warn("Could not apply favicon to document:", err);
    }
  };

  // Domain state
  const [subdomain, setSubdomain] = useState("acme");
  const [customDomain, setCustomDomain] = useState("lms.acmecorp.com");
  const [domainConnected, setDomainConnected] = useState(true);

  // Email Branding state
  const [emailFooterText, setEmailFooterText] = useState(
    "© 2024 Acme Corp. All rights reserved.\nLearning today. A brighter tomorrow."
  );
  const [emailTemplateStyle, setEmailTemplateStyle] = useState("Modern (Default)");

  // Login Page state
  const [bgWallpaperUrl, setBgWallpaperUrl] = useState(
    "https://images.unsplash.com/photo-1562774053-701939374585?w=400&auto=format&fit=crop&q=80"
  );
  const [welcomeText, setWelcomeText] = useState("Welcome to Acme Corp Learning");
  const [showTagline, setShowTagline] = useState(true);
  const [tagline, setTagline] = useState("Learn. Grow. Succeed. Together.");

  // Certificate state
  const [signatureName, setSignatureName] = useState("Ashraful Alam");
  const [signatureTitle, setSignatureTitle] = useState("Authorized Signature");
  const [signatureStyle, setSignatureStyle] = useState<string>("executive-autograph");
  const [signatureInkColor, setSignatureInkColor] = useState("#0f2b5c");
  const [signatureImageUrl, setSignatureImageUrl] = useState("");
  const [signatureFlourish, setSignatureFlourish] = useState(true);
  const [signatureModalTab, setSignatureModalTab] = useState<"type" | "draw" | "upload">("type");
  const [certificateFooterText, setCertificateFooterText] = useState("Powered by Acme Corp");

  // Canvas drawing for interactive signature pad
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [isDrawing, setIsDrawing] = useState(false);

  const startDrawing = (e: React.MouseEvent<HTMLCanvasElement> | React.TouchEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    const rect = canvas.getBoundingClientRect();
    const clientX = "touches" in e ? e.touches[0].clientX : (e as React.MouseEvent).clientX;
    const clientY = "touches" in e ? e.touches[0].clientY : (e as React.MouseEvent).clientY;
    ctx.beginPath();
    ctx.moveTo(clientX - rect.left, clientY - rect.top);
    setIsDrawing(true);
  };

  const drawOnCanvas = (e: React.MouseEvent<HTMLCanvasElement> | React.TouchEvent<HTMLCanvasElement>) => {
    if (!isDrawing) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    const rect = canvas.getBoundingClientRect();
    const clientX = "touches" in e ? e.touches[0].clientX : (e as React.MouseEvent).clientX;
    const clientY = "touches" in e ? e.touches[0].clientY : (e as React.MouseEvent).clientY;
    ctx.lineTo(clientX - rect.left, clientY - rect.top);
    ctx.strokeStyle = signatureInkColor;
    ctx.lineWidth = 2.5;
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    ctx.stroke();
  };

  const stopDrawing = () => {
    setIsDrawing(false);
  };

  const clearCanvas = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
  };

  const handleSignatureUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = () => {
        if (typeof reader.result === "string") {
          const res = reader.result;
          setSignatureImageUrl(res);
          storeLocalAsset("signature", res);
          showToast("Signature image uploaded and saved to local storage!");
        }
      };
      reader.readAsDataURL(file);
      e.target.value = "";
    }
  };

  const handleApplySignature = () => {
    if (signatureModalTab === "draw" && canvasRef.current) {
      const dataUrl = canvasRef.current.toDataURL("image/png");
      setSignatureImageUrl(dataUrl);
      storeLocalAsset("signature", dataUrl);
    } else if (signatureModalTab === "upload") {
      if (signatureImageUrl) {
        storeLocalAsset("signature", signatureImageUrl);
      }
    } else if (signatureModalTab === "type") {
      setSignatureImageUrl("");
      removeLocalAsset("signature");
    }
    showToast("Official certificate signature applied!");
    setSignatureModalOpen(false);
  };

  // Modals state
  const [dnsModalOpen, setDnsModalOpen] = useState(false);
  const [dnsVerifying, setDnsVerifying] = useState(false);
  const [fullPreviewModalOpen, setFullPreviewModalOpen] = useState(false);
  const [guidelinesModalOpen, setGuidelinesModalOpen] = useState(false);
  const [activityModalOpen, setActivityModalOpen] = useState(false);
  const [assetStatusModalOpen, setAssetStatusModalOpen] = useState(false);
  const [downloadingPdf, setDownloadingPdf] = useState(false);

  // Dedicated Uploader / Signature / Reset Modals
  const [signatureModalOpen, setSignatureModalOpen] = useState(false);
  const [resetModalOpen, setResetModalOpen] = useState(false);
  const [brandedTenantsModalOpen, setBrandedTenantsModalOpen] = useState(false);
  const [pendingReviewsModalOpen, setPendingReviewsModalOpen] = useState(false);
  const [reviewDecisions, setReviewDecisions] = useState<Record<string, "Approved" | "Changes requested">>({});
  const [defaultThemesModalOpen, setDefaultThemesModalOpen] = useState(false);
  const [customDomainsModalOpen, setCustomDomainsModalOpen] = useState(false);

  // Toast feedback state
  const [toastMessage, setToastMessage] = useState<{ text: string; type: "success" | "info" | "warning" } | null>(null);

  const showToast = (text: string, type: "success" | "info" | "warning" = "success") => {
    setToastMessage({ text, type });
    setTimeout(() => setToastMessage(null), 3500);
  };

  // Close dropdown on outside click
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (orgDropdownRef.current && !orgDropdownRef.current.contains(event.target as Node)) {
        setOrgDropdownOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  // KPI / asset stats calculated by the server from saved branding records
  const [brandStats, setBrandStats] = useState<BrandStats | null>(null);
  const refreshBrandStats = (orgId?: string) =>
    fetch(`/api/platform/branding?orgId=${orgId || selectedOrg?.id || "1"}`, { cache: "no-store" })
      .then((r) => r.json())
      .then((d) => d.ok && d.stats && setBrandStats(d.stats))
      .catch(() => {});

  // Fetch initial branding & orgs from server
  const loadBrandingForOrg = async (orgId: string) => {
    try {

      // Hydrate uploaded assets from localStorage partitioned by orgId
      const localLogo = getLocalAsset("logo", orgId);
      const localFavicon = getLocalAsset("favicon", orgId);
      const localWallpaper = getLocalAsset("wallpaper", orgId);
      const localEmailLogo = getLocalAsset("email_logo", orgId);
      const localCertLogo = getLocalAsset("cert_logo", orgId);
      const localSignature = getLocalAsset("signature", orgId);

      setLogoCustomUrl(localLogo);
      setFaviconCustomUrl(localFavicon);
      if (localFavicon) applyFaviconToDocument(localFavicon);
      setEmailLogoCustomUrl(localEmailLogo);
      setCertLogoCustomUrl(localCertLogo);
      if (localWallpaper) setBgWallpaperUrl(localWallpaper);
      if (localSignature) setSignatureImageUrl(localSignature);

      const res = await fetch(`/api/platform/branding?orgId=${orgId}`, { cache: "no-store" });
      if (!res.ok) throw new Error("Failed to fetch branding");
      const data = await res.json();
      if (data.ok) {
        setOrganizations(data.organizations || []);
        if (data.stats) setBrandStats(data.stats);
        const foundOrg = (data.organizations || []).find((o: any) => o.id === orgId) || data.organizations?.[0];
        setSelectedOrg(foundOrg || null);

        const b: TenantBrandingConfig = data.branding;
        setPrimaryColor(b.primaryColor || "#2563EB");
        setSecondaryColor(b.secondaryColor || "#7C3AED");
        setAccentColor(b.accentColor || "#10B981");
        setFontFamily(b.fontFamily || "Inter (Default)");
        setButtonStyle(b.buttonStyle || "Rounded (Default)");
        setSidebarStyle(b.sidebarStyle || "Modern (Icons + Text)");
        setThemeMode(b.themeMode || "Light Mode");
        setSubdomain(b.subdomain || "acme");
        setCustomDomain(b.customDomain || "lms.acmecorp.com");
        setDomainConnected(b.domainConnected !== false);
        setEmailFooterText(
          b.emailFooterText
            ? b.emailFooterText.replace(". Learning today.", ".\nLearning today.")
            : `© 2024 ${foundOrg?.name || "Acme Corp"}. All rights reserved.\nLearning today. A brighter tomorrow.`
        );
        setEmailTemplateStyle(b.emailTemplateStyle || "Modern (Default)");
        setWelcomeText(b.welcomeText || `Welcome to ${foundOrg?.name || "Acme Corp"} Learning`);
        setShowTagline(b.showTagline !== false);
        setTagline(b.tagline || "Learn. Grow. Succeed. Together.");

        // If not in localStorage, fallback to backend config
        if (!localWallpaper && b.loginBgImage) setBgWallpaperUrl(b.loginBgImage);
        if (!localLogo && (b as any).logoUrl) setLogoCustomUrl((b as any).logoUrl);
        if (!localFavicon && (b as any).faviconUrl) {
          setFaviconCustomUrl((b as any).faviconUrl);
          applyFaviconToDocument((b as any).faviconUrl);
        }
        if (!localEmailLogo && (b as any).emailLogoUrl) setEmailLogoCustomUrl((b as any).emailLogoUrl);
        if (!localCertLogo && (b as any).certificateLogoUrl) setCertLogoCustomUrl((b as any).certificateLogoUrl);

        setSignatureName(b.signatureName || (foundOrg?.id === "1" ? "Ashraful Alam" : (foundOrg?.admin || "Ashraful Alam")));
        setSignatureTitle(b.signatureTitle && b.signatureTitle !== "Authorized Signatory" ? b.signatureTitle : "Authorized Signature");
        setSignatureStyle((b.signatureStyle as any) || "alex-brush");
        setSignatureInkColor(b.signatureInkColor || "#0f2b5c");
        if (!localSignature) {
          setSignatureImageUrl(b.signatureImageUrl || "");
        }
        setCertificateFooterText(b.certificateFooterText || `Powered by ${foundOrg?.name || "Acme Corp"}`);
      }
    } catch (err) {
      console.error("Error loading tenant branding:", err);
      showToast("Failed to load branding from server", "warning");
    }
  };

  // reload only when the organization changes (loadBrandingForOrg is recreated every render)
  useEffect(() => {
    loadBrandingForOrg(currentOrgId);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currentOrgId]);

  // Handle switching org from dropdown
  const handleSelectOrg = (org: DirectoryOrganization) => {
    setOrgDropdownOpen(false);
    setSelectedOrg(org);
    router.push(`/platform-admin/branding?orgId=${org.id}`);
    showToast(`Loaded branding configuration for ${org.name}`);
  };

  // Sync preview tabs
  const handlePreviewModeChange = (mode: PreviewMode) => {
    setPreviewMode(mode);
    if (mode === "Web") setLivePreviewTab(0);
    else if (mode === "Mobile") setLivePreviewTab(1);
    else if (mode === "Certificate") setLivePreviewTab(2);
  };

  const handleLivePreviewTabChange = (idx: number) => {
    setLivePreviewTab(idx);
    if (idx === 0) setPreviewMode("Web");
    else if (idx === 1) setPreviewMode("Mobile");
    else if (idx === 2) setPreviewMode("Certificate");
  };

  // Save Draft to SQLite server
  const handleSaveDraft = async () => {
    if (!selectedOrg) return;
    try {
      setSaving(true);
      const patch = {
        primaryColor,
        secondaryColor,
        accentColor,
        fontFamily,
        buttonStyle,
        sidebarStyle,
        themeMode,
        subdomain,
        customDomain,
        domainConnected,
        emailFooterText,
        emailTemplateStyle,
        welcomeText,
        showTagline,
        tagline,
        signatureName,
        signatureTitle,
        signatureStyle,
        signatureInkColor,
        signatureImageUrl,
        certificateFooterText,
        logoUrl: logoCustomUrl || undefined,
        faviconUrl: faviconCustomUrl || undefined,
        emailLogoUrl: emailLogoCustomUrl || undefined,
        certificateLogoUrl: certLogoCustomUrl || undefined,
        loginBgImage: bgWallpaperUrl,
      };

      const res = await fetch("/api/platform/branding", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          orgId: selectedOrg.id,
          branding: patch,
          action: "save_draft",
        }),
      });

      const data = await res.json();
      void refreshBrandStats();
      if (data.ok) {
        showToast("Draft saved successfully to local database!");
      } else {
        throw new Error(data.error);
      }
    } catch (err) {
      console.error("Error saving branding draft:", err);
      showToast("Failed to save draft to database", "warning");
    } finally {
      setSaving(false);
    }
  };

  // Publish Branding to SQLite server and broadcast across platform
  const handlePublishBranding = async () => {
    if (!selectedOrg) return;
    try {
      setSaving(true);
      const patch = {
        primaryColor,
        secondaryColor,
        accentColor,
        fontFamily,
        buttonStyle,
        sidebarStyle,
        themeMode,
        subdomain,
        customDomain,
        domainConnected,
        emailFooterText,
        emailTemplateStyle,
        welcomeText,
        showTagline,
        tagline,
        signatureName,
        signatureTitle,
        signatureStyle,
        signatureInkColor,
        signatureImageUrl,
        certificateFooterText,
        logoUrl: logoCustomUrl || undefined,
        faviconUrl: faviconCustomUrl || undefined,
        emailLogoUrl: emailLogoCustomUrl || undefined,
        certificateLogoUrl: certLogoCustomUrl || undefined,
        loginBgImage: bgWallpaperUrl,
      };

      const res = await fetch("/api/platform/branding", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          orgId: selectedOrg.id,
          branding: patch,
          action: "publish",
        }),
      });

      const data = await res.json();
      void refreshBrandStats();
      if (data.ok) {
        showToast(`Branding successfully published for ${selectedOrg.name}!`);
      } else {
        throw new Error(data.error);
      }
    } catch (err) {
      console.error("Error publishing branding:", err);
      showToast("Failed to publish branding to server", "warning");
    } finally {
      setSaving(false);
    }
  };

  // Reset to default
  const handleResetToDefault = async () => {
    if (!selectedOrg) return;
    try {
      setSaving(true);
      const res = await fetch("/api/platform/branding", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          orgId: selectedOrg.id,
          action: "reset",
        }),
      });
      const data = await res.json();
      void refreshBrandStats();
      if (data.ok) {
        removeLocalAsset("logo", selectedOrg.id);
        removeLocalAsset("favicon", selectedOrg.id);
        removeLocalAsset("wallpaper", selectedOrg.id);
        removeLocalAsset("email_logo", selectedOrg.id);
        removeLocalAsset("cert_logo", selectedOrg.id);
        removeLocalAsset("signature", selectedOrg.id);
        setLogoCustomUrl(null);
        setFaviconCustomUrl(null);
        setEmailLogoCustomUrl(null);
        setCertLogoCustomUrl(null);
        setResetModalOpen(false);
        showToast("Branding reset to system defaults!");
        loadBrandingForOrg(selectedOrg.id);
      }
    } catch (err) {
      console.error("Error resetting branding:", err);
      showToast("Failed to reset branding", "warning");
    } finally {
      setSaving(false);
    }
  };

  // Download Certificate as High-Resolution PDF matching Web design exactly
  const handleDownloadPdf = async () => {
    if (downloadingPdf) return;
    setDownloadingPdf(true);
    showToast("Generating official high-resolution certificate PDF...", "info");

    try {
      // 1. Ensure all custom web fonts (Alex Brush, Cinzel, Playfair Display) are fully loaded
      if (typeof document !== "undefined" && document.fonts) {
        await document.fonts.ready;
      }

      await new Promise((resolve) => setTimeout(resolve, 200));

      const certElement =
        document.getElementById("printable-certificate-full-card") ||
        document.getElementById("printable-certificate-card");

      if (!certElement) {
        throw new Error("Certificate element not found in DOM");
      }

      const { toPng } = await import("html-to-image");
      const { jsPDF } = await import("jspdf");

      // Generate ultra-sharp native SVG foreignObject rendered PNG with 100% vector font, gradient & shadow fidelity
      const imgData = await toPng(certElement, {
        pixelRatio: 2.5,
        backgroundColor: "#ffffff",
        style: {
          boxShadow: "none",
        },
      });

      // Create landscape A4 PDF: 297mm x 210mm
      const pdf = new jsPDF({
        orientation: "landscape",
        unit: "mm",
        format: "a4",
        compress: true,
      });

      const pdfWidth = pdf.internal.pageSize.getWidth(); // 297 mm
      const pdfHeight = pdf.internal.pageSize.getHeight(); // 210 mm

      // Certificate aspect ratio is 1.48 / 1
      const margin = 6;
      const targetWidth = pdfWidth - margin * 2; // 285 mm
      const targetHeight = targetWidth / 1.48; // ~192.5 mm

      const renderX = margin;
      const renderY = (pdfHeight - targetHeight) / 2; // ~8.75 mm

      pdf.addImage(imgData, "PNG", renderX, renderY, targetWidth, targetHeight, undefined, "FAST");

      const filename = `Certificate-PRK-2024-8842.pdf`;
      pdf.save(filename);

      showToast("Official certificate PDF downloaded successfully!", "success");
    } catch (err) {
      console.error("PDF generation failed:", err);
      showToast("Failed to generate PDF. Please use the Print button to Save as PDF.", "warning");
    } finally {
      setDownloadingPdf(false);
    }
  };

  // Handle Local File Uploads
  const handleFileChange = (
    e: React.ChangeEvent<HTMLInputElement>,
    target: "logo" | "favicon" | "wallpaper" | "email_logo" | "cert_logo" | "signature"
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      const url = event.target?.result as string;
      if (!url) return;

      if (target === "logo") {
        setLogoCustomUrl(url);
        storeLocalAsset("logo", url);
        showToast("Organization logo updated and saved to local storage!");
      } else if (target === "favicon") {
        setFaviconCustomUrl(url);
        storeLocalAsset("favicon", url);
        applyFaviconToDocument(url);
        showToast("Favicon icon updated and saved to local storage!");
      } else if (target === "wallpaper") {
        setBgWallpaperUrl(url);
        storeLocalAsset("wallpaper", url);
        showToast("Login wallpaper updated and saved to local storage!");
      } else if (target === "email_logo") {
        setEmailLogoCustomUrl(url);
        storeLocalAsset("email_logo", url);
        showToast("Email logo updated and saved to local storage!");
      } else if (target === "cert_logo") {
        setCertLogoCustomUrl(url);
        storeLocalAsset("cert_logo", url);
        showToast("Certificate logo updated and saved to local storage!");
      } else if (target === "signature") {
        setSignatureImageUrl(url);
        storeLocalAsset("signature", url);
        showToast("Signature asset updated and saved to local storage!");
      }
    };
    reader.readAsDataURL(file);
    e.target.value = "";
  };

  // DNS Verification Simulator
  const handleVerifyDns = () => {
    setDnsVerifying(true);
    setTimeout(() => {
      setDnsVerifying(false);
      setDomainConnected(true);
      setDnsModalOpen(false);
      showToast(`DNS CNAME verified: ${customDomain} -> domains.proshikhon.com`);
    }, 1200);
  };

  // Filtered orgs for dropdown
  const filteredOrgs = useMemo(() => {
    if (!orgSearchQuery.trim()) return organizations;
    const q = orgSearchQuery.toLowerCase();
    return organizations.filter(
      (o) => o.name.toLowerCase().includes(q) || o.code.toLowerCase().includes(q) || o.domain.toLowerCase().includes(q)
    );
  }, [organizations, orgSearchQuery]);

  return (
    <AppShell
      screenLabel="Screen 5"
      searchPlaceholder="Search organizations, users, courses, or anything..."
      navVariant="platform"
      sidebarFooter={["Building a smarter workforce together.", "Learn · Grow · Perform"]}
      headerTitle="Platform Admin"
      headerBadge="Platform Admin — Screen 5"
      user={{ name: "Platform Admin", org: "Proshikhon" }}
    >
      {/* Hidden Native File Pickers */}
      <input
        type="file"
        ref={logoFileInputRef}
        accept="image/png,image/svg+xml,image/jpeg,image/webp"
        className="hidden"
        onChange={(e) => handleFileChange(e, "logo")}
      />
      <input
        type="file"
        ref={faviconFileInputRef}
        accept="image/x-icon,image/png,image/svg+xml"
        className="hidden"
        onChange={(e) => handleFileChange(e, "favicon")}
      />
      <input
        type="file"
        ref={emailLogoFileInputRef}
        accept="image/png,image/svg+xml,image/jpeg,image/webp"
        className="hidden"
        onChange={(e) => handleFileChange(e, "email_logo")}
      />
      <input
        type="file"
        ref={bgFileInputRef}
        accept="image/jpeg,image/png,image/webp"
        className="hidden"
        onChange={(e) => handleFileChange(e, "wallpaper")}
      />
      <input
        type="file"
        ref={certLogoFileInputRef}
        accept="image/png,image/svg+xml,image/jpeg,image/webp"
        className="hidden"
        onChange={(e) => handleFileChange(e, "cert_logo")}
      />
      <input
        type="file"
        ref={sigFileInputRef}
        accept="image/png,image/svg+xml"
        className="hidden"
        onChange={(e) => handleFileChange(e, "signature")}
      />

      {/* TOAST NOTIFICATION */}
      {toastMessage && (
        <div className="fixed bottom-6 right-6 z-50 flex items-center gap-2.5 rounded-xl border border-slate-200 bg-white px-4 py-3 text-xs font-semibold text-[#0f1b3d] shadow-2xl transition-all animate-in fade-in slide-in-from-bottom-3">
          <span className={cn(
            "flex h-6 w-6 items-center justify-center rounded-full text-white",
            toastMessage.type === "success" ? "bg-emerald-600" : toastMessage.type === "warning" ? "bg-amber-600" : "bg-blue-600"
          )}>
            <Check className="h-3.5 w-3.5 stroke-[3]" />
          </span>
          {toastMessage.text}
        </div>
      )}

      {/* 1. HERO BANNER - LIGHT THEMED WITH MOUNTAIN SILHOUETTE (MATCHING REFERENCE IMAGE EXACTLY) */}
      <section className="relative mb-6 overflow-hidden rounded-2xl border border-blue-100 bg-gradient-to-r from-[#eef5ff] via-[#f4f8ff] to-[#e8f1fd] text-[#0f1b3d] shadow-2xs">
        <HeroBackdrop />

        <div className="relative z-10 flex flex-col justify-between gap-4 p-6 sm:p-7 lg:flex-row lg:items-center">
          <div>
            <nav className="mb-2 flex items-center gap-2 text-xs font-medium text-slate-500">
              <Link href="/platform-admin" className="transition-colors hover:text-[#1a5cff]">
                Platform Admin
              </Link>
              <span className="text-slate-400">/</span>
              <span className="font-semibold text-slate-600">Tenant Branding</span>
            </nav>
            <div className="flex flex-wrap items-center gap-3">
              <h1 className="text-2xl font-extrabold tracking-tight text-[#0f1b3d] sm:text-3xl">
                Tenant Branding
              </h1>
              <span className="inline-flex items-center rounded-full bg-[#dbeafe] px-3 py-0.5 text-xs font-semibold text-[#1e40af]">
                Platform Admin — Screen 5
              </span>
            </div>
            <p className="mt-1 text-xs text-slate-500 sm:text-sm">
              Customize each tenant&apos;s appearance and brand identity across the learning platform.
            </p>
          </div>

          <div className="hidden max-w-[190px] lg:block">
            <p className="text-[14px] font-medium leading-snug text-[#2c4370]">
              Empowering organizations through continuous learning.
            </p>
            <div className="mt-2 h-1 w-12 rounded-full bg-[#1a5cff] " />
          </div>
        </div>
      </section>

      {/* 2. TOP ROW: SELECT ORGANIZATION & 4 METRIC TILES */}
      <div className="mb-6 grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-5">
        {/* Card 1: Select Organization */}
        <div className="relative rounded-xl border border-slate-200/80 bg-white p-4 shadow-[0_1px_3px_rgba(15,27,61,0.04)]" ref={orgDropdownRef}>
          <span className="mb-2 block text-xs font-semibold text-slate-500">Select Organization</span>
          <button
            type="button"
            onClick={() => setOrgDropdownOpen((prev) => !prev)}
            className="flex h-11 w-full items-center justify-between gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 text-left shadow-2xs transition-colors hover:bg-slate-50 focus:outline-none"
          >
            <div className="flex items-center gap-1.5 min-w-0">
              <div className="flex h-7 w-7 flex-none items-center justify-center rounded-full bg-[#e0edff] text-xs font-bold text-[#1a5cff]">
                {selectedOrg?.code || "AC"}
              </div>
              <span className="text-xs font-bold text-[#0f1b3d] whitespace-nowrap">
                {selectedOrg?.name || "Acme Corp"}
              </span>
              <span className="inline-flex flex-none items-center gap-1 rounded-full bg-[#dcfce7] px-1.5 py-0.5 text-[10px] font-semibold text-[#15803d]">
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                {selectedOrg?.status || "Active"}
              </span>
            </div>
            <ChevronDown className={cn("h-4 w-4 flex-none text-slate-400 transition-transform", orgDropdownOpen && "rotate-180")} />
          </button>

          {/* Interactive Dropdown */}
          {orgDropdownOpen && (
            <div className="absolute left-0 right-0 top-full z-40 mt-1.5 max-h-80 overflow-hidden rounded-xl border border-slate-200 bg-white p-2 shadow-2xl animate-in fade-in">
              <div className="relative mb-2">
                <Search className="absolute left-2.5 top-2.5 h-3.5 w-3.5 text-slate-400" />
                <input
                  type="text"
                  placeholder="Filter organizations..."
                  value={orgSearchQuery}
                  onChange={(e) => setOrgSearchQuery(e.target.value)}
                  className="h-8 w-full rounded-lg border border-slate-200 pl-8 pr-3 text-xs focus:border-[#1a5cff] focus:outline-none"
                  autoFocus
                />
              </div>

              <div className="max-h-60 overflow-y-auto space-y-1">
                {filteredOrgs.map((org) => (
                  <button
                    key={org.id}
                    type="button"
                    onClick={() => handleSelectOrg(org)}
                    className={cn(
                      "flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-left text-xs transition-colors",
                      selectedOrg?.id === org.id
                        ? "bg-[#eff6ff] text-[#1a5cff] font-bold"
                        : "text-slate-700 hover:bg-slate-50"
                    )}
                  >
                    <div className="flex h-6 w-6 flex-none items-center justify-center rounded-full bg-slate-100 text-[10px] font-bold text-slate-700">
                      {org.code}
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="truncate font-semibold">{org.name}</p>
                      <p className="truncate text-[10px] text-slate-400">{org.domain}</p>
                    </div>
                    <span className={cn(
                      "rounded px-1.5 py-0.5 text-[9px] font-bold",
                      org.status === "Active" ? "bg-emerald-50 text-emerald-700" : "bg-slate-100 text-slate-600"
                    )}>
                      {org.status}
                    </span>
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Card 2: Branded Tenants */}
        <div
          onClick={() => setBrandedTenantsModalOpen(true)}
          className="flex cursor-pointer items-start gap-3.5 rounded-xl border border-slate-200/80 bg-white p-4 shadow-[0_1px_3px_rgba(15,27,61,0.04)] transition-all hover:border-[#bfd6fd]"
        >
          <span className="flex h-11 w-11 flex-none items-center justify-center rounded-xl bg-[#edf5ff] text-[#1a5cff]">
            <BarChart3 className="h-5 w-5" />
          </span>
          <div className="min-w-0 flex-1">
            <span className="text-xs font-medium text-slate-500">Branded Tenants</span>
            <p className="mt-0.5 text-lg font-extrabold leading-tight text-[#0f1b3d]">
              {brandStats?.brandedTenants.value ?? "—"}
            </p>
            <p className="mt-1 text-[11.5px] font-medium text-[#1a5cff]">
              {brandStats?.brandedTenants.helperText ?? ""}
            </p>
          </div>
        </div>

        {/* Card 3: Pending Brand Reviews */}
        <div
          onClick={() => setPendingReviewsModalOpen(true)}
          className="flex cursor-pointer items-start gap-3.5 rounded-xl border border-slate-200/80 bg-white p-4 shadow-[0_1px_3px_rgba(15,27,61,0.04)] transition-all hover:border-amber-300"
        >
          <span className="flex h-11 w-11 flex-none items-center justify-center rounded-xl bg-[#edf5ff] text-[#1a5cff]">
            <Clock className="h-5 w-5" />
          </span>
          <div className="min-w-0 flex-1">
            <span className="text-xs font-medium text-slate-500">Pending Brand Reviews</span>
            <p className="mt-0.5 text-lg font-extrabold leading-tight text-[#0f1b3d]">
              {brandStats?.pendingReviews.value ?? "—"}
            </p>
            <p className="mt-1 flex items-center gap-1.5 text-[11.5px] font-medium text-amber-600">
              <span className="flex items-end gap-0.5 h-3">
                <span className="w-1 h-1.5 rounded-full bg-amber-500" />
                <span className="w-1 h-2.5 rounded-full bg-amber-500" />
                <span className="w-1 h-3 rounded-full bg-amber-500" />
              </span>
              {brandStats?.pendingReviews.note ?? "Needs approval"}
            </p>
          </div>
        </div>

        {/* Card 4: Default Theme Usage */}
        <div
          onClick={() => setDefaultThemesModalOpen(true)}
          className="flex cursor-pointer items-start gap-3.5 rounded-xl border border-slate-200/80 bg-white p-4 shadow-[0_1px_3px_rgba(15,27,61,0.04)] transition-all hover:border-purple-200"
        >
          <span className="flex h-11 w-11 flex-none items-center justify-center rounded-xl bg-[#f3e8ff] text-[#9333ea]">
            <Palette className="h-5 w-5" />
          </span>
          <div className="min-w-0 flex-1">
            <span className="text-xs font-medium text-slate-500">Default Theme Usage</span>
            <p className="mt-0.5 text-lg font-extrabold leading-tight text-[#0f1b3d]">
              {brandStats?.defaultThemeUsage.value ?? "—"}
            </p>
            <p className="mt-1 flex items-center gap-1.5 text-[11.5px] font-medium text-slate-500">
              <span className="flex items-end gap-0.5 h-3">
                <span className="w-1 h-2 rounded-full bg-slate-400" />
                <span className="w-1 h-3 rounded-full bg-slate-400" />
                <span className="w-1 h-1.5 rounded-full bg-slate-400" />
              </span>
              Using default theme
            </p>
          </div>
        </div>

        {/* Card 5: Custom Domains Active */}
        <div
          onClick={() => setCustomDomainsModalOpen(true)}
          className="flex cursor-pointer items-start gap-3.5 rounded-xl border border-slate-200/80 bg-white p-4 shadow-[0_1px_3px_rgba(15,27,61,0.04)] transition-all hover:border-blue-200"
        >
          <span className="flex h-11 w-11 flex-none items-center justify-center rounded-xl bg-[#edf5ff] text-[#1a5cff]">
            <Globe className="h-5 w-5" />
          </span>
          <div className="min-w-0 flex-1">
            <span className="text-xs font-medium text-slate-500">Custom Domains Active</span>
            <p className="mt-0.5 text-lg font-extrabold leading-tight text-[#0f1b3d]">
              {brandStats?.customDomainsActive.value ?? "—"}
            </p>
            <p className="mt-1 text-[11.5px] font-medium text-[#1a5cff]">
              {brandStats?.customDomainsActive.helperText ?? ""}
            </p>
          </div>
        </div>
      </div>

      {/* 3. MAIN 2-COLUMN SECTION: LEFT CONTROLS (66%) & RIGHT PREVIEW (34%) */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        {/* ================= LEFT COLUMN ================= */}
        <div className="flex flex-col gap-5 lg:col-span-7 xl:col-span-8">
          {/* CARD 1: Brand Customization */}
          <div className="rounded-xl border border-slate-200/80 bg-white p-5 shadow-[0_1px_3px_rgba(15,27,61,0.04)]">
            {/* Header + Preview Mode toggle */}
            <div className="mb-5 flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-4">
              <div>
                <h3 className="text-base font-bold text-[#0f1b3d]">Brand Customization</h3>
                <p className="mt-0.5 text-xs text-slate-400">
                  Configure the visual identity and branding elemens for your organization.
                </p>
              </div>

              <div className="flex items-center gap-2">
                <span className="text-xs font-medium text-slate-500">Preview Mode:</span>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => handlePreviewModeChange("Web")}
                    className={cn(
                      "rounded-lg px-3 py-1.5 text-xs font-semibold transition-all cursor-pointer",
                      previewMode === "Web"
                        ? "bg-[#1a5cff] text-white shadow-2xs"
                        : "border border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
                    )}
                  >
                    Web
                  </button>
                  <button
                    type="button"
                    onClick={() => handlePreviewModeChange("Mobile")}
                    className={cn(
                      "rounded-lg px-3 py-1.5 text-xs font-semibold transition-all cursor-pointer",
                      previewMode === "Mobile"
                        ? "bg-[#1a5cff] text-white shadow-2xs"
                        : "border border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
                    )}
                  >
                    Mobile
                  </button>
                  <button
                    type="button"
                    onClick={() => handlePreviewModeChange("Certificate")}
                    className={cn(
                      "rounded-lg px-3 py-1.5 text-xs font-semibold transition-all cursor-pointer",
                      previewMode === "Certificate"
                        ? "bg-[#1a5cff] text-white shadow-2xs"
                        : "border border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
                    )}
                  >
                    Certificate
                  </button>
                </div>
              </div>
            </div>

            {/* Logos Row: Organization Logo & Favicon */}
            <div className="grid grid-cols-1 gap-5 sm:grid-cols-12">
              {/* Organization Logo */}
              <div className="sm:col-span-7">
                <div className="mb-1.5 flex items-center gap-1.5 text-xs font-semibold text-slate-700">
                  <span>Organization Logo</span>
                  <button type="button" onClick={() => setGuidelinesModalOpen(true)} className="text-slate-400 hover:text-slate-600">
                    <Info className="h-3.5 w-3.5" />
                  </button>
                </div>

                <div className="flex items-center gap-3">
                  <div
                    onClick={() => logoFileInputRef.current?.click()}
                    className="flex h-20 flex-1 cursor-pointer items-center justify-center rounded-xl border-2 border-dashed border-blue-200/80 bg-white p-2 transition-all hover:bg-blue-50/20"
                  >
                    {logoCustomUrl ? (
                      <img src={logoCustomUrl} alt="Logo" className="h-10 object-contain" />
                    ) : (
                      <div className="flex items-center gap-2">
                        <AcmeRibbonMark className="h-8 w-8" primaryColor={primaryColor} />
                        <span className="text-2xl font-extrabold tracking-tight text-[#0f1b3d] lowercase">
                          {selectedOrg?.name?.split(" ")[0]?.toLowerCase() || "acme"}
                        </span>
                      </div>
                    )}
                  </div>

                  <div className="flex flex-col gap-2">
                    <button
                      type="button"
                      onClick={() => logoFileInputRef.current?.click()}
                      className="inline-flex h-8 items-center justify-center rounded-lg border border-slate-200 bg-white px-4 text-xs font-semibold text-slate-700 shadow-2xs hover:bg-slate-50"
                    >
                      Change Logo
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setLogoCustomUrl(null);
                        removeLocalAsset("logo");
                        showToast("Organization logo reset to default");
                      }}
                      className="inline-flex h-8 items-center justify-center rounded-lg border border-rose-100 bg-rose-50/40 px-4 text-xs font-semibold text-rose-500 hover:bg-rose-50"
                    >
                      Remove
                    </button>
                  </div>
                </div>
                <p className="mt-1.5 text-[11px] text-slate-400">Recommended: 300 × 100px (PNG, SVG)</p>
              </div>

              {/* Favicon */}
              <div className="sm:col-span-5">
                <div className="mb-1.5 flex items-center gap-1.5 text-xs font-semibold text-slate-700">
                  <span>Favicon</span>
                  <button type="button" onClick={() => setGuidelinesModalOpen(true)} className="text-slate-400 hover:text-slate-600">
                    <Info className="h-3.5 w-3.5" />
                  </button>
                </div>

                <div className="flex items-center gap-3">
                  <div
                    onClick={() => faviconFileInputRef.current?.click()}
                    className="flex h-18 w-18 flex-none cursor-pointer items-center justify-center rounded-xl border-2 border-dashed border-blue-200/80 bg-white p-2 transition-all hover:bg-blue-50/20"
                  >
                    {faviconCustomUrl ? (
                      <img src={faviconCustomUrl} alt="Favicon" className="h-9 w-9 object-contain" />
                    ) : (
                      <AcmeRibbonMark className="h-9 w-9" primaryColor={primaryColor} />
                    )}
                  </div>

                  <div className="flex flex-col justify-center gap-1.5">
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => faviconFileInputRef.current?.click()}
                        className="inline-flex h-8 items-center justify-center rounded-lg bg-[#eef4ff] px-3 text-xs font-semibold text-[#1a5cff] transition-colors hover:bg-blue-100 whitespace-nowrap"
                      >
                        Change Favicon
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setFaviconCustomUrl(null);
                          removeLocalAsset("favicon");
                          showToast("Favicon reset to default");
                        }}
                        className="inline-flex h-8 items-center justify-center rounded-lg border border-rose-200 bg-white px-3 text-xs font-semibold text-rose-500 transition-colors hover:bg-rose-50 whitespace-nowrap"
                      >
                        Remove
                      </button>
                    </div>
                    <p className="text-[10px] text-slate-400">Recommended: 32 × 32px (ICO, PNG)</p>
                  </div>
                </div>
              </div>
            </div>

            {/* Colors Section: Primary, Secondary, Accent */}
            <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-3">
              {/* Primary Color */}
              <div>
                <div className="mb-1.5 flex items-center justify-between">
                  <span className="text-xs font-semibold text-slate-700">Primary Color</span>
                  <Info className="h-3.5 w-3.5 text-slate-400" />
                </div>
                <label className="flex cursor-pointer items-center rounded-lg border border-slate-200 bg-white p-1.5 shadow-2xs focus-within:border-[#1a5cff]">
                  <input
                    type="color"
                    value={primaryColor}
                    onChange={(e) => setPrimaryColor(e.target.value)}
                    className="h-7 w-7 flex-none cursor-pointer rounded border-0 p-0"
                  />
                  <input
                    type="text"
                    value={primaryColor}
                    onChange={(e) => setPrimaryColor(e.target.value)}
                    className="ml-2 min-w-0 flex-1 text-xs font-mono font-bold text-slate-800 focus:outline-none uppercase"
                  />
                  <ChevronDown className="h-3.5 w-3.5 text-slate-400" />
                </label>
              </div>

              {/* Secondary Color */}
              <div>
                <div className="mb-1.5 flex items-center justify-between">
                  <span className="text-xs font-semibold text-slate-700">Secondary Color</span>
                  <Info className="h-3.5 w-3.5 text-slate-400" />
                </div>
                <label className="flex cursor-pointer items-center rounded-lg border border-slate-200 bg-white p-1.5 shadow-2xs focus-within:border-[#1a5cff]">
                  <input
                    type="color"
                    value={secondaryColor}
                    onChange={(e) => setSecondaryColor(e.target.value)}
                    className="h-7 w-7 flex-none cursor-pointer rounded border-0 p-0"
                  />
                  <input
                    type="text"
                    value={secondaryColor}
                    onChange={(e) => setSecondaryColor(e.target.value)}
                    className="ml-2 min-w-0 flex-1 text-xs font-mono font-bold text-slate-800 focus:outline-none uppercase"
                  />
                  <ChevronDown className="h-3.5 w-3.5 text-slate-400" />
                </label>
              </div>

              {/* Accent Color */}
              <div>
                <div className="mb-1.5 flex items-center justify-between">
                  <span className="text-xs font-semibold text-slate-700">Accent Color</span>
                  <Info className="h-3.5 w-3.5 text-slate-400" />
                </div>
                <label className="flex cursor-pointer items-center rounded-lg border border-slate-200 bg-white p-1.5 shadow-2xs focus-within:border-[#1a5cff]">
                  <input
                    type="color"
                    value={accentColor}
                    onChange={(e) => setAccentColor(e.target.value)}
                    className="h-7 w-7 flex-none cursor-pointer rounded border-0 p-0"
                  />
                  <input
                    type="text"
                    value={accentColor}
                    onChange={(e) => setAccentColor(e.target.value)}
                    className="ml-2 min-w-0 flex-1 text-xs font-mono font-bold text-slate-800 focus:outline-none uppercase"
                  />
                  <ChevronDown className="h-3.5 w-3.5 text-slate-400" />
                </label>
              </div>
            </div>

            {/* Typography, Button Style, Sidebar Style */}
            <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-3">
              {/* Typography */}
              <div>
                <span className="mb-1.5 block text-xs font-semibold text-slate-700">Typography / Font</span>
                <div className="relative">
                  <select
                    value={fontFamily}
                    onChange={(e) => {
                      setFontFamily(e.target.value);
                      showToast(`Font changed to: ${e.target.value}`);
                    }}
                    className="h-9 w-full appearance-none rounded-lg border border-slate-200 bg-white pl-3 pr-8 text-xs font-medium text-slate-700 shadow-2xs focus:border-[#1a5cff] focus:outline-none"
                  >
                    {fontFamilyOptions.map((opt) => (
                      <option key={opt} value={opt}>{opt}</option>
                    ))}
                  </select>
                  <ChevronDown className="pointer-events-none absolute right-2.5 top-2.5 h-4 w-4 text-slate-400" />
                </div>
              </div>

              {/* Button Style */}
              <div>
                <span className="mb-1.5 block text-xs font-semibold text-slate-700">Button Style</span>
                <div className="relative">
                  <select
                    value={buttonStyle}
                    onChange={(e) => {
                      setButtonStyle(e.target.value);
                      showToast(`Button style changed to: ${e.target.value}`);
                    }}
                    className="h-9 w-full appearance-none rounded-lg border border-slate-200 bg-white pl-3 pr-8 text-xs font-medium text-slate-700 shadow-2xs focus:border-[#1a5cff] focus:outline-none"
                  >
                    {buttonStyleOptions.map((opt) => (
                      <option key={opt} value={opt}>{opt}</option>
                    ))}
                  </select>
                  <ChevronDown className="pointer-events-none absolute right-2.5 top-2.5 h-4 w-4 text-slate-400" />
                </div>
              </div>

              {/* Sidebar Style */}
              <div>
                <span className="mb-1.5 block text-xs font-semibold text-slate-700">Sidebar Style</span>
                <div className="relative">
                  <select
                    value={sidebarStyle}
                    onChange={(e) => {
                      setSidebarStyle(e.target.value);
                      showToast(`Sidebar style changed to: ${e.target.value}`);
                    }}
                    className="h-9 w-full appearance-none rounded-lg border border-slate-200 bg-white pl-3 pr-8 text-xs font-medium text-slate-700 shadow-2xs focus:border-[#1a5cff] focus:outline-none"
                  >
                    {sidebarStyleOptions.map((opt) => (
                      <option key={opt} value={opt}>{opt}</option>
                    ))}
                  </select>
                  <ChevronDown className="pointer-events-none absolute right-2.5 top-2.5 h-4 w-4 text-slate-400" />
                </div>
              </div>
            </div>

            {/* Theme Options */}
            <div className="mt-5 border-t border-slate-100 pt-4">
              <span className="mb-2.5 block text-xs font-semibold text-slate-700">Theme Options</span>
              <div className="flex flex-wrap gap-6 text-xs font-medium text-slate-700">
                {themeModes.map((mode) => (
                  <label key={mode} className="flex cursor-pointer items-center gap-2">
                    <input
                      type="radio"
                      name="themeMode"
                      value={mode}
                      checked={themeMode === mode}
                      onChange={() => {
                        setThemeMode(mode);
                        showToast(`Theme set to ${mode}`);
                      }}
                      className="h-4 w-4 accent-[#1a5cff]"
                    />
                    <span>{mode}</span>
                  </label>
                ))}
              </div>
            </div>
          </div>

          {/* ROW 2: Domain & Subdomain + Email Branding */}
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
            {/* Card 2: Domain & Subdomain */}
            <div className="rounded-xl border border-slate-200/80 bg-white p-4 sm:p-4.5 shadow-[0_1px_3px_rgba(15,27,61,0.04)]">
              <div className="mb-3.5 flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Globe className="h-4 w-4 text-[#1a5cff]" />
                  <h3 className="text-xs font-bold text-[#0f1b3d]">Domain &amp; Subdomain</h3>
                  <button type="button" onClick={() => setGuidelinesModalOpen(true)} className="text-slate-400 hover:text-slate-600">
                    <Info className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>

              <div className="space-y-3.5">
                <div>
                  <span className="mb-1 block text-xs font-semibold text-slate-700">Subdomain</span>
                  <div className="flex items-center">
                    <input
                      type="text"
                      value={subdomain}
                      onChange={(e) => setSubdomain(e.target.value)}
                      className="h-9 flex-1 rounded-l-lg border border-r-0 border-slate-200 px-3 text-xs font-medium text-slate-800 focus:border-[#1a5cff] focus:outline-none"
                    />
                    <span className="flex h-9 items-center rounded-r-lg border border-slate-200 bg-slate-50 px-3 text-xs text-slate-500">
                      .proshikhon.com
                    </span>
                  </div>
                </div>

                <div>
                  <div className="mb-1 flex items-center gap-1.5">
                    <span className="text-xs font-semibold text-slate-700">Custom Domain (Optional)</span>
                    <button type="button" onClick={() => setGuidelinesModalOpen(true)} className="text-slate-400 hover:text-slate-600">
                      <Info className="h-3.5 w-3.5" />
                    </button>
                  </div>
                  <div className="flex items-center gap-2">
                    <input
                      type="text"
                      value={customDomain}
                      onChange={(e) => setCustomDomain(e.target.value)}
                      className="h-9 flex-1 rounded-lg border border-slate-200 px-3 text-xs font-medium text-slate-800 focus:border-[#1a5cff] focus:outline-none"
                    />
                    <span className="inline-flex h-9 items-center rounded-lg bg-[#dcfce7] px-3 text-xs font-bold text-[#15803d]">
                      Connected
                    </span>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => setDnsModalOpen(true)}
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#1a5cff] transition-colors hover:text-blue-700"
                >
                  View DNS Setup Guide
                  <ArrowRight className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>

            {/* Card 3: Email Branding */}
            <div className="rounded-xl border border-slate-200/80 bg-white p-4 sm:p-4.5 shadow-[0_1px_3px_rgba(15,27,61,0.04)]">
              <div className="mb-3.5 flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Mail className="h-4 w-4 text-[#1a5cff]" />
                  <h3 className="text-xs font-bold text-[#0f1b3d]">Email Branding</h3>
                  <button type="button" onClick={() => setGuidelinesModalOpen(true)} className="text-slate-400 hover:text-slate-600">
                    <Info className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>

              <div className="space-y-3">
                <div className="flex flex-col gap-2.5 sm:flex-row sm:items-start sm:gap-3">
                  <div className="shrink-0 w-32 sm:w-34">
                    <span className="mb-1 block text-xs font-semibold text-slate-700">Email Logo</span>
                    <div className="flex items-center gap-1.5">
                      <div
                        onClick={() => emailLogoFileInputRef.current?.click()}
                        className="flex h-9 flex-1 cursor-pointer items-center justify-center overflow-hidden rounded-lg border border-dashed border-blue-200/80 bg-white px-1 hover:bg-blue-50/20 transition-colors"
                      >
                        {(emailLogoCustomUrl || logoCustomUrl) ? (
                          <img
                            src={emailLogoCustomUrl || logoCustomUrl!}
                            alt="Email Logo"
                            className="h-6 max-w-full object-contain"
                          />
                        ) : (
                          <div className="flex items-center gap-1">
                            <AcmeRibbonMark className="h-4 w-4 flex-none" primaryColor={primaryColor} />
                            <span className="text-[11px] font-bold text-[#0f1b3d] lowercase">
                              {selectedOrg?.name?.split(" ")[0]?.toLowerCase() || "acme"}
                            </span>
                          </div>
                        )}
                      </div>
                      <button
                        type="button"
                        onClick={() => emailLogoFileInputRef.current?.click()}
                        className="h-9 shrink-0 whitespace-nowrap rounded-lg bg-[#eef4ff] px-2 text-[11px] font-semibold text-[#1a5cff] transition-colors hover:bg-blue-100"
                      >
                        Change
                      </button>
                    </div>
                  </div>

                  <div className="flex-1 min-w-0">
                    <span className="mb-1 block text-xs font-semibold text-slate-700">Email Footer Text</span>
                    <textarea
                      value={emailFooterText}
                      onChange={(e) => setEmailFooterText(e.target.value.slice(0, 200))}
                      rows={2}
                      className="h-11 w-full resize-none rounded-md border border-slate-200 px-1.5 py-1 text-[8.5px] sm:text-[9px] leading-tight font-medium text-slate-700 focus:border-[#1a5cff] focus:outline-none"
                    />
                    <p className="text-right text-[10px] text-slate-400">56/200</p>
                  </div>
                </div>

                <div className="flex flex-col gap-1.5 sm:flex-row sm:items-center sm:gap-3">
                  <div className="flex items-center gap-1.5 shrink-0 w-32 sm:w-34">
                    <span className="text-xs font-semibold text-slate-700">Email Template Style</span>
                    <button type="button" onClick={() => setGuidelinesModalOpen(true)} className="text-slate-400 hover:text-slate-600">
                      <Info className="h-3.5 w-3.5" />
                    </button>
                  </div>
                  <div className="relative flex-1 min-w-0">
                    <select
                      value={emailTemplateStyle}
                      onChange={(e) => {
                        setEmailTemplateStyle(e.target.value);
                        showToast(`Email style: ${e.target.value}`);
                      }}
                      className="h-8 w-full appearance-none rounded-lg border border-slate-200 bg-white pl-2.5 pr-7 text-xs font-medium text-slate-700 shadow-2xs focus:border-[#1a5cff] focus:outline-none"
                    >
                      {emailTemplateStyleOptions.map((opt) => (
                        <option key={opt} value={opt}>{opt}</option>
                      ))}
                    </select>
                    <ChevronDown className="pointer-events-none absolute right-2.5 top-2 h-4 w-4 text-slate-400" />
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* ROW 3: Login Page Branding + Certificate Branding */}
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
            {/* Card 4: Login Page Branding */}
            <div className="rounded-xl border border-slate-200/80 bg-white p-4 sm:p-4.5 shadow-[0_1px_3px_rgba(15,27,61,0.04)]">
              <div className="mb-3.5 flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Lock className="h-4 w-4 text-[#1a5cff]" />
                  <h3 className="text-xs font-bold text-[#0f1b3d]">Login Page Branding</h3>
                  <button type="button" onClick={() => setGuidelinesModalOpen(true)} className="text-slate-400 hover:text-slate-600">
                    <Info className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>

              <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:gap-2.5">
                {/* Left: Background image */}
                <div className="shrink-0">
                  <span className="mb-1 block text-xs font-semibold text-slate-700">Background Image</span>
                  <div className="flex items-center gap-1.5">
                    <div
                      onClick={() => bgFileInputRef.current?.click()}
                      className="group relative h-10 w-14 shrink-0 cursor-pointer overflow-hidden rounded-lg border border-slate-200 shadow-inner"
                    >
                      <img
                        src={bgWallpaperUrl}
                        alt="Background"
                        className="h-full w-full object-cover"
                      />
                    </div>
                    <div className="flex flex-col gap-0.5 shrink-0">
                      <button
                        type="button"
                        onClick={() => bgFileInputRef.current?.click()}
                        className="rounded-md bg-[#eef4ff] px-1.5 py-0.5 text-center text-[8.5px] font-semibold text-[#1a5cff] transition-colors hover:bg-blue-100 whitespace-nowrap"
                      >
                        Change Image
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          const defaultBg = "https://images.unsplash.com/photo-1562774053-701939374585?w=400&auto=format&fit=crop&q=80";
                          setBgWallpaperUrl(defaultBg);
                          removeLocalAsset("wallpaper");
                          showToast("Background reset to default campus image");
                        }}
                        className="rounded-md border border-rose-200 bg-white px-1.5 py-0.5 text-center text-[8.5px] font-semibold text-rose-500 transition-colors hover:bg-rose-50 whitespace-nowrap"
                      >
                        Remove
                      </button>
                    </div>
                  </div>
                  <p className="mt-1 text-[8.5px] text-slate-400">Recommended: 1920 × 1080px (JPG, PNG)</p>
                </div>

                {/* Right: Welcome text & Tagline */}
                <div className="flex-1 min-w-0 space-y-1.5">
                  <div>
                    <span className="mb-1 block text-xs font-semibold text-slate-700">Welcome Text</span>
                    <input
                      type="text"
                      value={welcomeText}
                      onChange={(e) => setWelcomeText(e.target.value.slice(0, 100))}
                      className="h-7 w-full rounded-md border border-slate-200 px-1.5 text-[8.5px] tracking-tight font-medium text-slate-700 focus:border-[#1a5cff] focus:outline-none"
                    />
                    <p className="text-right text-[10px] text-slate-400">36/100</p>
                  </div>

                  <div>
                    <label className="mb-1 flex cursor-pointer items-center gap-1.5 text-xs font-semibold text-slate-700">
                      <input
                        type="checkbox"
                        checked={showTagline}
                        onChange={(e) => setShowTagline(e.target.checked)}
                        className="h-3.5 w-3.5 rounded accent-[#1a5cff]"
                      />
                      Show organization tagline
                    </label>
                    {showTagline && (
                      <div>
                        <input
                          type="text"
                          value={tagline}
                          onChange={(e) => setTagline(e.target.value.slice(0, 100))}
                          className="h-7 w-full rounded-md border border-slate-200 px-1.5 text-[8.5px] tracking-tight font-medium text-slate-700 focus:border-[#1a5cff] focus:outline-none"
                        />
                        <p className="text-right text-[10px] text-slate-400">29/100</p>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </div>

            {/* Card 5: Certificate Branding */}
            <div className="rounded-xl border border-slate-200/80 bg-white p-4 sm:p-4.5 shadow-[0_1px_3px_rgba(15,27,61,0.04)]">
              <div className="mb-3.5 flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <FileText className="h-4 w-4 text-[#1a5cff]" />
                  <h3 className="text-xs font-bold text-[#0f1b3d]">Certificate Branding</h3>
                  <button type="button" onClick={() => setGuidelinesModalOpen(true)} className="text-slate-400 hover:text-slate-600">
                    <Info className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
                <div>
                  <span className="mb-1 block text-xs font-semibold text-slate-700">Certificate Logo</span>
                  <div className="flex items-center gap-2">
                    <div
                      onClick={() => certLogoFileInputRef.current?.click()}
                      className="flex h-10 flex-1 cursor-pointer items-center justify-center overflow-hidden rounded-lg border border-slate-200 bg-slate-50 px-3 min-w-0 hover:bg-slate-100 transition-colors"
                    >
                      {(certLogoCustomUrl || logoCustomUrl) ? (
                        <img
                          src={certLogoCustomUrl || logoCustomUrl!}
                          alt="Certificate Logo"
                          className="h-7 max-w-full object-contain"
                        />
                      ) : (
                        <div className="flex items-center gap-1.5">
                          <AcmeRibbonMark className="h-5 w-5 flex-none" primaryColor={primaryColor} />
                          <span className="text-xs font-bold text-[#0f1b3d] lowercase">
                            {selectedOrg?.name?.split(" ")[0]?.toLowerCase() || "acme"}
                          </span>
                        </div>
                      )}
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={() => certLogoFileInputRef.current?.click()}
                        className="h-10 whitespace-nowrap rounded-lg bg-[#eef4ff] px-3.5 text-xs font-semibold text-[#1a5cff] transition-colors hover:bg-blue-100"
                      >
                        Change
                      </button>
                      {certLogoCustomUrl && (
                        <button
                          type="button"
                          onClick={() => {
                            setCertLogoCustomUrl(null);
                            removeLocalAsset("cert_logo");
                            showToast("Certificate logo reset to default");
                          }}
                          className="h-10 whitespace-nowrap rounded-lg border border-rose-200 bg-white px-2.5 text-xs font-semibold text-rose-500 hover:bg-rose-50 transition-colors"
                        >
                          Remove
                        </button>
                      )}
                    </div>
                  </div>
                </div>

                <div>
                  <span className="mb-1 block text-xs font-semibold text-slate-700">Signature Image (Optional)</span>
                  <div className="flex items-center gap-2">
                    <div
                      onClick={() => setSignatureModalOpen(true)}
                      className="flex h-10 flex-1 cursor-pointer items-center justify-center overflow-hidden rounded-lg border border-slate-200 bg-white px-2 py-0.5 min-w-0 hover:bg-slate-50 transition-colors"
                    >
                      {signatureImageUrl ? (
                        <img src={signatureImageUrl} alt="Signature" className="h-7 max-w-full object-contain" />
                      ) : (
                        <img src="/images/executive-signature.png" alt="Signature" className="h-7 max-w-full object-contain" />
                      )}
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={() => setSignatureModalOpen(true)}
                        className="h-10 whitespace-nowrap rounded-lg bg-[#eef4ff] px-3.5 text-xs font-semibold text-[#1a5cff] transition-colors hover:bg-blue-100"
                      >
                        Change
                      </button>
                      {signatureImageUrl && (
                        <button
                          type="button"
                          onClick={() => {
                            setSignatureImageUrl("");
                            removeLocalAsset("signature");
                            showToast("Signature removed");
                          }}
                          className="h-10 whitespace-nowrap rounded-lg border border-rose-200 bg-white px-2.5 text-xs font-semibold text-rose-500 hover:bg-rose-50 transition-colors"
                        >
                          Remove
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              </div>

              <div className="mt-3">
                <span className="mb-1 block text-xs font-semibold text-slate-700">Certificate Footer Text</span>
                <input
                  type="text"
                  value={certificateFooterText}
                  onChange={(e) => setCertificateFooterText(e.target.value.slice(0, 100))}
                  className="h-8 w-full rounded-lg border border-slate-200 px-2.5 text-xs font-medium text-slate-700 focus:border-[#1a5cff] focus:outline-none"
                />
                <p className="text-right text-[10px] text-slate-400">22/100</p>
              </div>
            </div>
          </div>

          {/* BOTTOM ACTION BAR */}
          <div className="rounded-xl border border-slate-200/80 bg-white p-4 shadow-[0_1px_3px_rgba(15,27,61,0.04)]">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <button
                type="button"
                onClick={() => setResetModalOpen(true)}
                className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-4 text-xs font-semibold text-slate-700 shadow-2xs transition-colors hover:bg-slate-50 hover:border-slate-300"
              >
                <RefreshCw className="h-3.5 w-3.5 text-slate-500" />
                Reset to Default
              </button>

              <div className="flex flex-wrap items-center gap-2.5">
                <button
                  type="button"
                  onClick={handleSaveDraft}
                  disabled={saving}
                  className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-4 text-xs font-semibold text-slate-700 shadow-2xs transition-colors hover:bg-slate-50 hover:border-slate-300 disabled:opacity-50"
                >
                  <FileText className="h-3.5 w-3.5 text-slate-500" />
                  {saving ? "Saving..." : "Save Draft"}
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setFullPreviewModalOpen(true);
                  }}
                  className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-4 text-xs font-semibold text-slate-700 shadow-2xs transition-colors hover:bg-slate-50 hover:border-slate-300"
                >
                  <Eye className="h-3.5 w-3.5 text-slate-500" />
                  Preview Live
                </button>

                <button
                  type="button"
                  onClick={handlePublishBranding}
                  disabled={saving}
                  className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-[#1a5cff] px-5 text-xs font-bold text-white shadow-sm transition-colors hover:bg-blue-600 disabled:opacity-50"
                >
                  <Send className="h-3.5 w-3.5" />
                  {saving ? "Publishing..." : "Publish Branding"}
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* ================= RIGHT COLUMN ================= */}
        <div className="flex flex-col gap-5 lg:col-span-5 xl:col-span-4">
          {/* CARD 1: LIVE PREVIEW (MATCHING REFERENCE UI EXACTLY) */}
          <div className="rounded-xl border border-slate-200/80 bg-white p-5 shadow-[0_1px_3px_rgba(15,27,61,0.04)]">
            <div className="mb-3.5 flex items-center justify-between">
              <h3 className="text-base font-bold text-[#0f1b3d]">Live Preview</h3>
              <button
                type="button"
                onClick={() => {
                  setFullPreviewModalOpen(true);
                }}
                className="inline-flex items-center gap-1 text-xs font-semibold text-[#1a5cff] hover:underline cursor-pointer"
              >
                View Full Preview
                <ArrowRight className="h-3 w-3" />
              </button>
            </div>

            {/* 3 PREVIEW TABS */}
            <div className="mb-4 grid grid-cols-3 gap-2">
              <button
                type="button"
                onClick={() => handleLivePreviewTabChange(0)}
                className={cn(
                  "rounded-lg py-2 text-xs font-semibold transition-all cursor-pointer text-center",
                  livePreviewTab === 0
                    ? "bg-[#1a5cff] text-white shadow-2xs"
                    : "border border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
                )}
              >
                Web Portal
              </button>
              <button
                type="button"
                onClick={() => handleLivePreviewTabChange(1)}
                className={cn(
                  "rounded-lg py-2 text-xs font-semibold transition-all cursor-pointer text-center",
                  livePreviewTab === 1
                    ? "bg-[#1a5cff] text-white shadow-2xs"
                    : "border border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
                )}
              >
                Mobile App
              </button>
              <button
                type="button"
                onClick={() => handleLivePreviewTabChange(2)}
                className={cn(
                  "rounded-lg py-2 text-xs font-semibold transition-all cursor-pointer text-center",
                  livePreviewTab === 2
                    ? "bg-[#1a5cff] text-white shadow-2xs"
                    : "border border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
                )}
              >
                Certificate
              </button>
            </div>

            {/* TAB 0: WEB PORTAL PREVIEW */}
            {livePreviewTab === 0 && (
              <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-2xs">
                {/* Browser Title Bar */}
                <div className="flex items-center gap-1.5 border-b border-slate-200/80 bg-slate-100/70 px-3 py-2">
                  <span className="h-2.5 w-2.5 rounded-full bg-[#ef4444]" />
                  <span className="h-2.5 w-2.5 rounded-full bg-[#f59e0b]" />
                  <span className="h-2.5 w-2.5 rounded-full bg-[#10b981]" />
                </div>

                {/* Browser Inner Header */}
                <div className="flex items-center justify-between border-b border-slate-100 bg-white px-3.5 py-2">
                  <div className="flex items-center gap-1.5">
                    {logoCustomUrl ? (
                      <img src={logoCustomUrl} alt="Logo" className="h-4 object-contain" />
                    ) : (
                      <div className="flex items-center gap-1">
                        <AcmeRibbonMark className="h-4 w-4" primaryColor={primaryColor} />
                        <span className="text-xs font-extrabold tracking-tight text-[#0f1b3d] lowercase">
                          {selectedOrg?.name?.split(" ")[0]?.toLowerCase() || "acme"}
                        </span>
                      </div>
                    )}
                  </div>
                  <div className="hidden sm:block w-32 h-4.5 rounded-full bg-slate-100/80 border border-slate-200/50" />
                  <div className="flex items-center gap-2 text-slate-400">
                    <Search className="h-3 w-3 text-slate-400" />
                    <Bell className="h-3 w-3 text-slate-400" />
                    <div className="h-5 w-5 rounded-full bg-blue-100 text-[#1a5cff] flex items-center justify-center text-[9px] font-bold">
                      SK
                    </div>
                  </div>
                </div>

                {/* Browser Layout Body */}
                <div className="flex bg-[#f8fafc]">
                  {/* Left Mini Sidebar */}
                  <div className="w-[76px] sm:w-[82px] flex-none border-r border-slate-100 bg-white p-1 flex flex-col gap-0.5">
                    <div className="flex items-center gap-1 rounded-md bg-[#eef4ff] px-1.5 py-1 text-[8px] font-bold text-[#1a5cff]">
                      <LayoutDashboard className="h-2.5 w-2.5 flex-none text-[#1a5cff]" />
                      <span className="whitespace-nowrap">Dashboard</span>
                    </div>
                    <div className="flex items-center gap-1 rounded-md px-1.5 py-1 text-[8px] font-medium text-slate-500">
                      <BookOpen className="h-2.5 w-2.5 flex-none text-slate-400" />
                      <span className="whitespace-nowrap">My Learning</span>
                    </div>
                    <div className="flex items-center gap-1 rounded-md px-1.5 py-1 text-[8px] font-medium text-slate-500">
                      <BookOpen className="h-2.5 w-2.5 flex-none text-slate-400" />
                      <span className="whitespace-nowrap">Courses</span>
                    </div>
                    <div className="flex items-center gap-1 rounded-md px-1.5 py-1 text-[8px] font-medium text-slate-500">
                      <Award className="h-2.5 w-2.5 flex-none text-slate-400" />
                      <span className="whitespace-nowrap">Certifications</span>
                    </div>
                    <div className="flex items-center gap-1 rounded-md px-1.5 py-1 text-[8px] font-medium text-slate-500">
                      <BarChart3 className="h-2.5 w-2.5 flex-none text-slate-400" />
                      <span className="whitespace-nowrap">Progress</span>
                    </div>
                    <div className="flex items-center gap-1 rounded-md px-1.5 py-1 text-[8px] font-medium text-slate-500">
                      <Users2 className="h-2.5 w-2.5 flex-none text-slate-400" />
                      <span className="whitespace-nowrap">My Team</span>
                    </div>
                    <div className="flex items-center gap-1 rounded-md px-1.5 py-1 text-[8px] font-medium text-slate-500">
                      <FileBarChart className="h-2.5 w-2.5 flex-none text-slate-400" />
                      <span className="whitespace-nowrap">Reports</span>
                    </div>
                  </div>

                  {/* Main Content Area */}
                  <div className="flex-1 p-2 sm:p-2.5 space-y-2 overflow-hidden">
                    {/* Hero Card */}
                    <div className="flex items-center justify-between rounded-xl border border-slate-100 bg-[#f0f4fa] p-2 sm:p-2.5 shadow-2xs gap-2">
                      <div className="min-w-0 flex-1">
                        <h4 className="text-[11px] sm:text-xs font-bold text-[#0f1b3d] leading-snug">
                          Welcome back,<br />Sarah!
                        </h4>
                        <p className="mt-0.5 text-[8px] text-slate-400 font-medium">Continue your learning journey</p>
                        {/* part of the preview picture, not a control */}
                        <span
                          className="mt-1.5 inline-flex items-center rounded px-2 py-0.5 text-[8px] font-bold text-white shadow-2xs whitespace-nowrap"
                          style={{ backgroundColor: primaryColor || "#1a5cff" }}
                        >
                          Continue Learning
                        </span>
                      </div>
                      <div className="relative h-15 w-24 sm:h-16 sm:w-28 flex-none overflow-hidden rounded-lg shadow-2xs">
                        <img
                          src="https://images.unsplash.com/photo-1464822759023-fed622ff2c3b?w=400&auto=format&fit=crop&q=80"
                          alt="Learning journey"
                          className="h-full w-full object-cover"
                        />
                      </div>
                    </div>

                    {/* 4 Mini Stats */}
                    <div className="grid grid-cols-4 gap-1.5">
                      <div className="rounded-lg border border-slate-100 bg-white p-1.5 text-left shadow-2xs">
                        <span className="text-xs sm:text-sm font-extrabold text-[#0f1b3d]">12</span>
                        <p className="text-[8px] font-medium text-slate-400 leading-tight">Courses Enrolled</p>
                      </div>
                      <div className="rounded-lg border border-slate-100 bg-white p-1.5 text-left shadow-2xs">
                        <span className="text-xs sm:text-sm font-extrabold" style={{ color: primaryColor || "#1a5cff" }}>6</span>
                        <p className="text-[8px] font-medium text-slate-400 leading-tight">Certificates</p>
                      </div>
                      <div className="rounded-lg border border-slate-100 bg-white p-1.5 text-left shadow-2xs">
                        <span className="text-xs sm:text-sm font-extrabold text-[#0f1b3d]">28</span>
                        <p className="text-[8px] font-medium text-slate-400 leading-tight">Learning Hours</p>
                      </div>
                      <div className="rounded-lg border border-slate-100 bg-white p-1.5 text-left shadow-2xs">
                        <span className="text-xs sm:text-sm font-extrabold text-[#0f1b3d]">3</span>
                        <p className="text-[8px] font-medium text-slate-400 leading-tight">In Progress</p>
                      </div>
                    </div>

                    {/* Recommended for You */}
                    <div>
                      <div className="flex items-center justify-between mb-1">
                        <span className="text-[10px] font-bold text-[#0f1b3d]">Recommended for You</span>
                        <span className="text-[9px] font-semibold text-[#1a5cff] cursor-pointer hover:underline">View all &gt;</span>
                      </div>
                      <div className="grid grid-cols-3 gap-1.5">
                        <div className="h-10 sm:h-12 overflow-hidden rounded-md border border-slate-100 shadow-2xs">
                          <img
                            src="https://images.unsplash.com/photo-1506744038136-46273834b3fb?w=300&auto=format&fit=crop&q=80"
                            alt="Course 1"
                            className="h-full w-full object-cover"
                          />
                        </div>
                        <div className="h-10 sm:h-12 overflow-hidden rounded-md border border-slate-100 shadow-2xs">
                          <img
                            src="https://images.unsplash.com/photo-1518770660439-4636190af475?w=300&auto=format&fit=crop&q=80"
                            alt="Course 2"
                            className="h-full w-full object-cover"
                          />
                        </div>
                        <div className="h-10 sm:h-12 overflow-hidden rounded-md border border-slate-100 shadow-2xs">
                          <img
                            src="https://images.unsplash.com/photo-1519681393784-d120267933ba?w=300&auto=format&fit=crop&q=80"
                            alt="Course 3"
                            className="h-full w-full object-cover"
                          />
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* TAB 1: MOBILE APP PREVIEW */}
            {livePreviewTab === 1 && (
              <div className="mx-auto max-w-[280px] overflow-hidden rounded-2xl border-4 border-slate-800 bg-white shadow-xl">
                {/* Phone Speaker & Camera Notch */}
                <div className="flex items-center justify-between bg-slate-800 px-4 py-1 text-white">
                  <span className="text-[9px] font-semibold">9:41</span>
                  <div className="h-1.5 w-12 rounded-full bg-slate-700" />
                  <div className="flex items-center gap-1 text-[8px]">
                    <span>●●●</span>
                  </div>
                </div>

                {/* Mobile App Header */}
                <div className="flex items-center justify-between border-b border-slate-100 px-3 py-2 bg-white">
                  <div className="flex items-center gap-1.5">
                    {logoCustomUrl ? (
                      <img src={logoCustomUrl} alt="Logo" className="h-4 object-contain" />
                    ) : (
                      <div className="flex items-center gap-1">
                        <AcmeRibbonMark className="h-4 w-4" primaryColor={primaryColor} />
                        <span className="text-xs font-bold text-[#0f1b3d] lowercase">
                          {selectedOrg?.name?.split(" ")[0]?.toLowerCase() || "acme"}
                        </span>
                      </div>
                    )}
                  </div>
                  <div className="flex items-center gap-1.5">
                    <Bell className="h-3 w-3 text-slate-400" />
                    <div className="h-5 w-5 rounded-full bg-blue-100 text-[#1a5cff] flex items-center justify-center text-[9px] font-bold">
                      SK
                    </div>
                  </div>
                </div>

                {/* Mobile Body */}
                <div className="p-3 space-y-2.5 bg-slate-50/50">
                  <div className="rounded-xl border border-slate-100 bg-white p-2.5 shadow-2xs">
                    <p className="text-xs font-bold text-[#0f1b3d]">Welcome back, Sarah!</p>
                    <p className="text-[9px] text-slate-400">Continue your learning journey</p>
                    {/* part of the preview picture, not a control */}
                    <span
                      className="mt-2 block w-full rounded-md py-1 text-[9px] font-bold text-white shadow-2xs text-center"
                      style={{ backgroundColor: primaryColor || "#1a5cff" }}
                    >
                      Continue Learning
                    </span>
                  </div>

                  <div className="grid grid-cols-2 gap-1.5">
                    <div className="rounded-lg border border-slate-100 bg-white p-2 text-center shadow-2xs">
                      <span className="text-xs font-bold text-[#0f1b3d]">12</span>
                      <p className="text-[8px] text-slate-400">Courses</p>
                    </div>
                    <div className="rounded-lg border border-slate-100 bg-white p-2 text-center shadow-2xs">
                      <span className="text-xs font-bold" style={{ color: primaryColor || "#1a5cff" }}>6</span>
                      <p className="text-[8px] text-slate-400">Certificates</p>
                    </div>
                  </div>

                  <div>
                    <p className="text-[10px] font-bold text-[#0f1b3d] mb-1">Recommended</p>
                    <div className="space-y-1.5">
                      <div className="flex items-center gap-2 rounded-lg border border-slate-100 bg-white p-1.5 shadow-2xs">
                        <div className="h-8 w-10 flex-none rounded bg-slate-100 overflow-hidden">
                          <img
                            src="https://images.unsplash.com/photo-1516321318423-f06f85e504b3?w=200&auto=format&fit=crop&q=80"
                            alt="Course"
                            className="h-full w-full object-cover"
                          />
                        </div>
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-[9px] font-bold text-[#0f1b3d]">Cloud Fundamentals</p>
                          <p className="text-[8px] text-slate-400">4 modules · 8 hrs</p>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Mobile Bottom Navigation */}
                <div className="flex items-center justify-around border-t border-slate-100 bg-white py-1.5 text-slate-400">
                  <div className="flex flex-col items-center text-[#1a5cff]">
                    <LayoutDashboard className="h-3.5 w-3.5" />
                    <span className="text-[7px] font-bold">Home</span>
                  </div>
                  <div className="flex flex-col items-center">
                    <BookOpen className="h-3.5 w-3.5" />
                    <span className="text-[7px]">Courses</span>
                  </div>
                  <div className="flex flex-col items-center">
                    <Award className="h-3.5 w-3.5" />
                    <span className="text-[7px]">Certs</span>
                  </div>
                  <div className="flex flex-col items-center">
                    <User className="h-3.5 w-3.5" />
                    <span className="text-[7px]">Profile</span>
                  </div>
                </div>
              </div>
            )}

            {/* TAB 2: CERTIFICATE PREVIEW */}
            {livePreviewTab === 2 && (
              <div
                className="group relative cursor-pointer overflow-hidden rounded-xl transition-all hover:shadow-lg"
                onClick={() => {
                  setFullPreviewModalOpen(true);
                }}
              >
                <EnterpriseCertificate
                  isCompact={true}
                  orgName={selectedOrg?.name || "Acme Corp"}
                  tagline={tagline || "LEARN · GROW · SUCCEED · TOGETHER"}
                  recipientName="Md. Ashraful Alam"
                  courseTitle="Enterprise Cloud Architecture"
                  credentialId="PRK-2024-8842"
                  issueDate="March 15, 2024"
                  signatureName={signatureName || "Ashraful Alam"}
                  signatureTitle={signatureTitle || "Authorized Signature"}
                  signatureStyle={signatureStyle}
                  signatureInkColor={signatureInkColor}
                  signatureImageUrl={signatureImageUrl}
                  logoUrl={certLogoCustomUrl || logoCustomUrl || undefined}
                  footerText={certificateFooterText || `Powered by ${selectedOrg?.name || "Acme Corp"}`}
                  primaryColor={primaryColor}
                />
                <div className="absolute inset-0 flex items-center justify-center rounded-xl bg-slate-900/0 transition-all group-hover:bg-slate-900/15 pointer-events-none">
                  <span className="translate-y-2 rounded-lg bg-white/95 px-3 py-1.5 text-[10px] font-bold text-slate-800 opacity-0 shadow-lg transition-all group-hover:translate-y-0 group-hover:opacity-100 flex items-center gap-1.5 border border-slate-200">
                    <Maximize2 className="h-3.5 w-3.5 text-[#1a5cff]" />
                    Click to View Full Resolution Diploma
                  </span>
                </div>
              </div>
            )}
          </div>


          {/* CARD 2: Branding Guidelines & Validation */}
          <div className="rounded-xl border border-slate-200/80 bg-white p-5 shadow-[0_1px_3px_rgba(15,27,61,0.04)]">
            <div className="mb-3.5 flex items-center justify-between">
              <h3 className="text-sm font-bold text-[#0f1b3d]">Branding Guidelines &amp; Validation</h3>
              <button
                type="button"
                onClick={() => setGuidelinesModalOpen(true)}
                className="inline-flex items-center gap-1 text-xs font-semibold text-[#1a5cff] hover:underline"
              >
                View Guide
                <ArrowRight className="h-3 w-3" />
              </button>
            </div>

            <div className="space-y-2.5">
              {[
                { label: "Logo meets recommended dimensions", value: "300 × 100px" },
                { label: "Favicon uploaded", value: "32 × 32px" },
                { label: "Color contrast meets accessibility standards", value: "AA Compliant" },
                { label: "Brand assets are optimized", value: "All good" },
                { label: "Domain is properly configured", value: "Connected" },
                { label: "Email template is valid", value: "Valid" },
                { label: "Certificate template is ready", value: "Ready" },
              ].map((item) => (
                <div
                  key={item.label}
                  onClick={() => setGuidelinesModalOpen(true)}
                  className="flex cursor-pointer items-center justify-between text-xs transition-colors hover:bg-slate-50 p-0.5 rounded"
                >
                  <div className="flex items-center gap-2">
                    <span className="flex h-4 w-4 flex-none items-center justify-center rounded-full bg-emerald-600 text-white">
                      <Check className="h-2.5 w-2.5 stroke-[3]" />
                    </span>
                    <span className="text-slate-600">{item.label}</span>
                  </div>
                  <span className="font-semibold text-slate-500">{item.value}</span>
                </div>
              ))}
            </div>
          </div>

          {/* CARD 3: Recent Branding Activity */}
          <div className="rounded-xl border border-slate-200/80 bg-white p-5 shadow-[0_1px_3px_rgba(15,27,61,0.04)]">
            <div className="mb-3.5 flex items-center justify-between">
              <h3 className="text-sm font-bold text-[#0f1b3d]">Recent Branding Activity</h3>
              <button
                type="button"
                onClick={() => setActivityModalOpen(true)}
                className="inline-flex items-center gap-1 text-xs font-semibold text-[#1a5cff] hover:underline"
              >
                View all
                <ArrowRight className="h-3 w-3" />
              </button>
            </div>

            <div className="space-y-3">
              {[
                {
                  id: "act-1",
                  user: "Sarah Khan",
                  action: "Branding updated for Acme Corp",
                  time: "2 hours ago",
                  avatar: "https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=150&auto=format&fit=crop&q=80",
                },
                {
                  id: "act-2",
                  user: "Rahul Mehta",
                  action: "Logo changed for Horizon Ltd",
                  time: "1 day ago",
                  avatar: "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=150&auto=format&fit=crop&q=80",
                },
                {
                  id: "act-3",
                  user: "Amina Rahman",
                  action: "Custom domain connected (lms.techvista.com)",
                  time: "2 days ago",
                  avatar: "https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150&auto=format&fit=crop&q=80",
                },
                {
                  id: "act-4",
                  user: "Platform Admin",
                  action: "Branding published for GlobalMart",
                  time: "3 days ago",
                  avatar: "https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?w=150&auto=format&fit=crop&q=80",
                },
                {
                  id: "act-5",
                  user: "Daniel Kim",
                  action: "Certificate template updated for EduNext",
                  time: "4 days ago",
                  avatar: "https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=150&auto=format&fit=crop&q=80",
                },
              ].map((act) => (
                <div
                  key={act.id}
                  onClick={() => setActivityModalOpen(true)}
                  className="flex cursor-pointer items-start gap-2.5 rounded p-0.5 transition-colors hover:bg-slate-50"
                >
                  <img
                    src={act.avatar}
                    alt={act.user}
                    className="h-7 w-7 flex-none rounded-full object-cover"
                  />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-xs font-bold text-[#0f1b3d]">{act.action}</p>
                    <p className="text-[11px] text-slate-400">{act.user}</p>
                  </div>
                  <span className="flex-none text-[10px] text-slate-400">{act.time}</span>
                </div>
              ))}
            </div>
          </div>

          {/* CARD 4: Brand Asset Status */}
          <div className="rounded-xl border border-slate-200/80 bg-white p-5 shadow-[0_1px_3px_rgba(15,27,61,0.04)]">
            <div className="mb-3.5 flex items-center justify-between">
              <h3 className="text-sm font-bold text-[#0f1b3d]">Brand Asset Status</h3>
              <button
                type="button"
                onClick={() => setAssetStatusModalOpen(true)}
                className="inline-flex items-center gap-1 text-xs font-semibold text-[#1a5cff] hover:underline"
              >
                View all
                <ArrowRight className="h-3 w-3" />
              </button>
            </div>

            <div className="space-y-3">
              {(brandStats?.assetStatus ?? []).map((a, i) => ({
                label: a.label,
                used: `${a.used} / ${a.total}`,
                percent: `${a.percent}%`,
                color: ["#2563eb", "#06b6d4", "#10b981", "#8b5cf6", "#f97316"][i % 5],
                barWidth: `${a.percent}%`,
              })).map((item) => (
                <div
                  key={item.label}
                  onClick={() => setAssetStatusModalOpen(true)}
                  className="flex items-center gap-2.5 text-xs cursor-pointer hover:bg-slate-50/80 p-0.5 rounded transition-colors"
                >
                  <div className="flex items-center gap-2 w-36 sm:w-40 shrink-0">
                    <span className="h-2 w-2 rounded-full shrink-0" style={{ backgroundColor: item.color }} />
                    <span className="font-medium text-slate-700 truncate">{item.label}</span>
                  </div>
                  <div className="flex-1 h-1.5 overflow-hidden rounded-full bg-slate-100">
                    <div
                      className="h-full rounded-full transition-all"
                      style={{ width: item.barWidth, backgroundColor: item.color }}
                    />
                  </div>
                  <div className="flex items-center gap-3 shrink-0 text-[11px] font-semibold">
                    <span className="w-12 text-right text-slate-600">{item.used}</span>
                    <span className="w-8 text-right text-slate-400">{item.percent}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* ================= MODAL DIALOGS ================= */}

      {/* 1. PROFESSIONAL OFFICIAL SIGNATURE MODAL */}
      {signatureModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-xs">
          <div className="w-full max-w-lg rounded-2xl border border-slate-100 bg-white p-6 shadow-2xl animate-in fade-in">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div>
                <h3 className="text-base font-bold text-[#0f1b3d]">Update Certificate Signer</h3>
                <p className="text-[11px] text-slate-500">Configure a verified official signature for institutional certificates.</p>
              </div>
              <button
                type="button"
                onClick={() => setSignatureModalOpen(false)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 transition-colors"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {/* Mode Switcher Tabs */}
            <div className="mt-4 flex rounded-lg bg-slate-100 p-1 text-xs font-semibold">
              <button
                type="button"
                onClick={() => setSignatureModalTab("type")}
                className={cn(
                  "flex-1 py-1.5 rounded-md transition-all flex items-center justify-center gap-1.5",
                  signatureModalTab === "type"
                    ? "bg-white text-[#1a5cff] shadow-2xs font-bold"
                    : "text-slate-600 hover:text-slate-900"
                )}
              >
                <Sparkles className="h-3.5 w-3.5" />
                Official Script
              </button>
              <button
                type="button"
                onClick={() => setSignatureModalTab("draw")}
                className={cn(
                  "flex-1 py-1.5 rounded-md transition-all flex items-center justify-center gap-1.5",
                  signatureModalTab === "draw"
                    ? "bg-white text-[#1a5cff] shadow-2xs font-bold"
                    : "text-slate-600 hover:text-slate-900"
                )}
              >
                <PenTool className="h-3.5 w-3.5" />
                Draw by Hand
              </button>
              <button
                type="button"
                onClick={() => setSignatureModalTab("upload")}
                className={cn(
                  "flex-1 py-1.5 rounded-md transition-all flex items-center justify-center gap-1.5",
                  signatureModalTab === "upload"
                    ? "bg-white text-[#1a5cff] shadow-2xs font-bold"
                    : "text-slate-600 hover:text-slate-900"
                )}
              >
                <Upload className="h-3.5 w-3.5" />
                Upload Image
              </button>
            </div>

            <div className="mt-4 space-y-3.5 text-xs">
              {/* Form Inputs: Name & Title */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block font-semibold text-slate-700">Authorized Signer Full Name</label>
                  <input
                    type="text"
                    value={signatureName}
                    onChange={(e) => setSignatureName(e.target.value)}
                    placeholder="e.g. Ashraful Alam"
                    className="h-9 w-full rounded-lg border border-slate-200 px-3 text-xs font-semibold text-slate-800 focus:border-[#1a5cff] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1 block font-semibold text-slate-700">Signer Title / Designation</label>
                  <input
                    type="text"
                    value={signatureTitle}
                    onChange={(e) => setSignatureTitle(e.target.value)}
                    placeholder="e.g. Authorized Signature"
                    className="h-9 w-full rounded-lg border border-slate-200 px-3 text-xs font-semibold text-slate-800 focus:border-[#1a5cff] focus:outline-none"
                  />
                </div>
              </div>

              {/* Mode-Specific Controls */}
              {signatureModalTab === "type" && (
                <div className="space-y-3 rounded-xl border border-slate-100 bg-slate-50/70 p-3">
                  {/* Style Choices */}
                  <div>
                    <span className="mb-1.5 block text-[11px] font-semibold text-slate-600">Executive Signature Style</span>
                    <div className="grid grid-cols-2 sm:grid-cols-3 gap-1.5">
                      {signatureStyles.map((style) => (
                        <button
                          key={style.id}
                          type="button"
                          onClick={() => setSignatureStyle(style.id as any)}
                          className={cn(
                            "flex flex-col items-center justify-center rounded-lg border p-2 text-center transition-all",
                            signatureStyle === style.id
                              ? "border-[#1a5cff] bg-blue-50/50 shadow-2xs ring-1 ring-[#1a5cff]"
                              : "border-slate-200 bg-white hover:bg-slate-50"
                          )}
                        >
                          <DynamicExecutiveSignature
                            name={signatureName || "Md. Ashraful Alam"}
                            inkColor={signatureInkColor}
                            styleKey={style.id}
                            size="sm"
                            showFlourishTail={style.id === "executive-autograph"}
                          />
                          <span className="mt-1 text-[10px] font-semibold text-slate-600 truncate w-full">
                            {style.name}
                          </span>
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Ink Color & Flourish */}
                  <div className="flex flex-wrap items-center justify-between gap-3 pt-1 border-t border-slate-200/60">
                    <div className="flex items-center gap-2">
                      <span className="text-[11px] font-semibold text-slate-600">Ink Color:</span>
                      <div className="flex gap-1.5">
                        {signatureInkColors.map((ink) => (
                          <button
                            key={ink.color}
                            type="button"
                            onClick={() => setSignatureInkColor(ink.color)}
                            className={cn(
                              "flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[10.5px] font-medium transition-all",
                              signatureInkColor === ink.color
                                ? "border-[#1a5cff] bg-white shadow-2xs font-bold text-[#0f1b3d]"
                                : "border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
                            )}
                          >
                            <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: ink.color }} />
                            {ink.label}
                          </button>
                        ))}
                      </div>
                    </div>

                    <label className="flex items-center gap-1.5 text-[11px] font-medium text-slate-700 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={signatureFlourish}
                        onChange={(e) => setSignatureFlourish(e.target.checked)}
                        className="h-3.5 w-3.5 rounded border-slate-300 text-[#1a5cff] focus:ring-[#1a5cff]"
                      />
                      Add Flourish Stroke
                    </label>
                  </div>
                </div>
              )}

              {signatureModalTab === "draw" && (
                <div className="rounded-xl border border-slate-200 bg-slate-50 p-3 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-semibold text-slate-600">Draw with your mouse or stylus:</span>
                    <button
                      type="button"
                      onClick={clearCanvas}
                      className="inline-flex items-center gap-1 text-[11px] font-semibold text-rose-600 hover:underline"
                    >
                      <RotateCcw className="h-3 w-3" />
                      Clear Pad
                    </button>
                  </div>
                  <canvas
                    ref={canvasRef}
                    width={440}
                    height={120}
                    onMouseDown={startDrawing}
                    onMouseMove={drawOnCanvas}
                    onMouseUp={stopDrawing}
                    onMouseLeave={stopDrawing}
                    onTouchStart={startDrawing}
                    onTouchMove={drawOnCanvas}
                    onTouchEnd={stopDrawing}
                    className="w-full h-28 bg-white border border-dashed border-slate-300 rounded-lg cursor-crosshair touch-none"
                  />
                  <p className="text-[10px] text-slate-400">Signature will be captured upon clicking Apply Signature.</p>
                </div>
              )}

              {signatureModalTab === "upload" && (
                <div className="rounded-xl border border-dashed border-slate-300 bg-slate-50 p-6 text-center">
                  <Upload className="mx-auto h-8 w-8 text-slate-400" />
                  <p className="mt-2 text-xs font-semibold text-slate-700">Upload Official Signature Asset</p>
                  <p className="text-[11px] text-slate-400">PNG, SVG or WEBP with transparent background</p>
                  <label className="mt-3 inline-block cursor-pointer rounded-lg bg-[#1a5cff] px-3.5 py-1.5 text-xs font-bold text-white hover:bg-blue-600 shadow-2xs">
                    Browse File
                    <input
                      type="file"
                      accept="image/*"
                      onChange={handleSignatureUpload}
                      className="hidden"
                    />
                  </label>
                </div>
              )}

              {/* The Official Certificate Signature Preview Box */}
              <div>
                <div className="mb-1.5 flex items-center justify-between">
                  <span className="text-xs font-bold text-slate-700">Official Certificate Signature Preview</span>
                  <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-bold text-emerald-700 border border-emerald-200/60">
                    <ShieldCheck className="h-3 w-3" />
                    Verified Official Signatory
                  </span>
                </div>
                <div className="relative overflow-hidden rounded-xl border border-amber-200/70 bg-gradient-to-b from-[#fffefc] via-white to-slate-50/50 p-5 shadow-xs">
                  {/* Subtle Certificate Corner Accents */}
                  <div className="pointer-events-none absolute left-1.5 top-1.5 h-3 w-3 border-l-2 border-t-2 border-amber-300/80" />
                  <div className="pointer-events-none absolute right-1.5 top-1.5 h-3 w-3 border-r-2 border-t-2 border-amber-300/80" />
                  <div className="pointer-events-none absolute bottom-1.5 left-1.5 h-3 w-3 border-b-2 border-l-2 border-amber-300/80" />
                  <div className="pointer-events-none absolute bottom-1.5 right-1.5 h-3 w-3 border-b-2 border-r-2 border-amber-300/80" />

                  <OfficialSignatureView
                    name={signatureName}
                    title={signatureTitle}
                    styleKey={signatureStyle}
                    inkColor={signatureInkColor}
                    imageUrl={signatureModalTab === "upload" || signatureModalTab === "draw" ? signatureImageUrl : undefined}
                    showFlourish={signatureFlourish}
                    showLine={true}
                    showTitle={true}
                    size="md"
                  />

                  <p className="mt-2 text-center text-[9px] font-medium text-slate-400">
                    Secured &amp; Verified by Proshikhon Enterprise LMS
                  </p>
                </div>
              </div>
            </div>

            <div className="mt-6 flex justify-end gap-2.5">
              <button
                type="button"
                onClick={() => setSignatureModalOpen(false)}
                className="rounded-lg border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 transition-colors"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleApplySignature}
                className="rounded-lg bg-[#1a5cff] px-4 py-2 text-xs font-bold text-white hover:bg-blue-600 shadow-2xs transition-colors"
              >
                Apply Signature
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 2. DNS SETUP GUIDE MODAL */}
      {dnsModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-xs">
          <div className="w-full max-w-lg rounded-2xl border border-slate-100 bg-white p-6 shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div className="flex items-center gap-2">
                <Globe className="h-5 w-5 text-[#1a5cff]" />
                <h3 className="text-base font-bold text-[#0f1b3d]">DNS Configuration Guide</h3>
              </div>
              <button type="button" onClick={() => setDnsModalOpen(false)} className="rounded-lg p-1 text-slate-400 hover:bg-slate-100">
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="mt-4 space-y-4 text-xs text-slate-600">
              <p>Configure the following CNAME record in your domain registrar DNS:</p>
              <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 space-y-2.5 font-mono text-xs">
                <div className="flex justify-between">
                  <span className="text-slate-400">TYPE:</span>
                  <span className="font-bold text-[#0f1b3d]">CNAME</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-400">HOST:</span>
                  <div className="flex items-center gap-2 font-bold text-[#0f1b3d]">
                    <span>lms</span>
                    <button type="button" onClick={() => { navigator.clipboard?.writeText("lms"); showToast("Host copied!"); }}>
                      <Copy className="h-3 w-3 text-slate-400 hover:text-blue-600" />
                    </button>
                  </div>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-400">TARGET:</span>
                  <div className="flex items-center gap-2 font-bold text-[#1a5cff]">
                    <span>domains.proshikhon.com</span>
                    <button type="button" onClick={() => { navigator.clipboard?.writeText("domains.proshikhon.com"); showToast("Target copied!"); }}>
                      <Copy className="h-3 w-3 text-slate-400 hover:text-blue-600" />
                    </button>
                  </div>
                </div>
              </div>
              <div className="flex items-center gap-2 text-emerald-600 font-semibold">
                <ShieldCheck className="h-4 w-4" />
                <span>SSL certificate will be automatically generated upon resolution.</span>
              </div>
            </div>

            <div className="mt-6 flex justify-end gap-2.5">
              <button type="button" onClick={() => setDnsModalOpen(false)} className="rounded-lg border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50">
                Close
              </button>
              <button
                type="button"
                onClick={handleVerifyDns}
                disabled={dnsVerifying}
                className="rounded-lg bg-[#1a5cff] px-4 py-2 text-xs font-bold text-white hover:bg-blue-600"
              >
                {dnsVerifying ? "Verifying..." : "Verify DNS Records"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 3. FULL LIVE PREVIEW MODAL */}
      {fullPreviewModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm">
          <div className="flex h-[92vh] w-full max-w-6xl flex-col rounded-2xl border border-slate-200 bg-white shadow-2xl overflow-hidden">
            {/* Modal Header */}
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 px-6 py-3.5 bg-white">
              <div className="flex items-center gap-3">
                {logoCustomUrl ? (
                  <img src={logoCustomUrl} alt="Logo" className="h-7 object-contain" />
                ) : (
                  <AcmeRibbonMark className="h-7 w-7" primaryColor={primaryColor} />
                )}
                <div>
                  <h3 className="text-base font-bold text-[#0f1b3d]">Live Preview — {selectedOrg?.name}</h3>
                  <p className="text-xs text-slate-400">Custom Domain: {customDomain}</p>
                </div>
              </div>

              {/* Action Buttons & Close */}
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handleDownloadPdf}
                  disabled={downloadingPdf}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 shadow-2xs cursor-pointer transition-all disabled:opacity-60"
                >
                  {downloadingPdf ? (
                    <>
                      <Loader2 className="h-3.5 w-3.5 animate-spin text-[#1a5cff]" />
                      Generating PDF...
                    </>
                  ) : (
                    <>
                      <Download className="h-3.5 w-3.5 text-slate-500" />
                      Download PDF
                    </>
                  )}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    if (typeof window !== "undefined") {
                      window.print();
                    }
                  }}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-[#1a5cff] px-3.5 py-1.5 text-xs font-bold text-white hover:bg-blue-600 shadow-2xs cursor-pointer transition-all"
                >
                  <Printer className="h-3.5 w-3.5" />
                  Print
                </button>
                <button
                  type="button"
                  onClick={() => setFullPreviewModalOpen(false)}
                  className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 ml-1 cursor-pointer"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>
            </div>

            {/* Modal Body: Dedicated High-Resolution Enterprise Certificate */}
            <div
              id="printable-certificate-container"
              className="flex-1 overflow-y-auto p-4 sm:p-6 bg-slate-100/70 flex items-center justify-center"
            >
              <div id="printable-certificate-card" className="w-full max-w-4xl py-2">
                <EnterpriseCertificate
                  id="printable-certificate-full-card"
                  isCompact={false}
                  orgName={selectedOrg?.name || "Acme Corp"}
                  tagline={tagline || "LEARN · GROW · SUCCEED · TOGETHER"}
                  recipientName="Md. Ashraful Alam"
                  courseTitle="Enterprise Cloud Architecture"
                  credentialId="PRK-2024-8842"
                  issueDate="March 15, 2024"
                  signatureName={signatureName || "Ashraful Alam"}
                  signatureTitle={signatureTitle || "Authorized Signature"}
                  signatureStyle={signatureStyle}
                  signatureInkColor={signatureInkColor}
                  signatureImageUrl={signatureImageUrl}
                  logoUrl={certLogoCustomUrl || logoCustomUrl || undefined}
                  footerText={certificateFooterText || `Powered by ${selectedOrg?.name || "Acme Corp"}`}
                  primaryColor={primaryColor}
                />
              </div>
            </div>
          </div>
        </div>
      )}

      {/* 4. GUIDELINES MODAL */}
      {guidelinesModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-xs">
          <div className="w-full max-w-lg rounded-2xl border border-slate-100 bg-white p-6 shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="text-base font-bold text-[#0f1b3d]">Branding Guidelines &amp; Quality Checks</h3>
              <button type="button" onClick={() => setGuidelinesModalOpen(false)} className="rounded-lg p-1 text-slate-400 hover:bg-slate-100">
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="mt-4 space-y-3 text-xs text-slate-600">
              <p>Each tenant portal must comply with accessibility standard <strong>WCAG 2.1 AA</strong> to ensure readability across all displays:</p>
              <div className="rounded-xl border border-slate-100 bg-slate-50 p-3 space-y-2">
                <p><strong>Primary Color Contrast:</strong> 4.5:1 minimum on white background.</p>
                <p><strong>Favicon:</strong> Minimum 32 × 32 square ICO/PNG format.</p>
                <p><strong>Header Logo:</strong> Transparent background recommended for dark/light transitions.</p>
              </div>
            </div>
            <div className="mt-6 flex justify-end">
              <button type="button" onClick={() => setGuidelinesModalOpen(false)} className="rounded-lg bg-[#1a5cff] px-4 py-2 text-xs font-bold text-white hover:bg-blue-600">
                Got It
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 5. RECENT ACTIVITY MODAL */}
      {activityModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-xs">
          <div className="w-full max-w-lg rounded-2xl border border-slate-100 bg-white p-6 shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="text-base font-bold text-[#0f1b3d]">All Branding Audit Activities</h3>
              <button type="button" onClick={() => setActivityModalOpen(false)} className="rounded-lg p-1 text-slate-400 hover:bg-slate-100">
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="mt-4 max-h-80 overflow-y-auto space-y-3">
              {[
                { user: "Sarah Khan", action: "Branding updated for Acme Corp", time: "2 hours ago" },
                { user: "Rahul Mehta", action: "Logo changed for Horizon Ltd", time: "1 day ago" },
                { user: "Amina Rahman", action: "Custom domain connected (lms.techvista.com)", time: "2 days ago" },
                { user: "Platform Admin", action: "Branding published for GlobalMart", time: "3 days ago" },
                { user: "Daniel Kim", action: "Certificate template updated for EduNext", time: "4 days ago" },
              ].map((act, i) => (
                <div key={i} className="flex items-center gap-3 border-b border-slate-50 pb-2 text-xs">
                  <div className="h-8 w-8 rounded-full bg-blue-100 text-blue-700 flex items-center justify-center font-bold text-xs">
                    {act.user.slice(0, 2).toUpperCase()}
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="font-bold text-[#0f1b3d]">{act.action}</p>
                    <p className="text-[11px] text-slate-400">{act.user}</p>
                  </div>
                  <span className="text-[10px] text-slate-400">{act.time}</span>
                </div>
              ))}
            </div>
            <div className="mt-6 flex justify-end">
              <button type="button" onClick={() => setActivityModalOpen(false)} className="rounded-lg border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50">
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 6. BRAND ASSET STATUS MODAL */}
      {assetStatusModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-xs">
          <div className="w-full max-w-md rounded-2xl border border-slate-100 bg-white p-6 shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="text-base font-bold text-[#0f1b3d]">Brand Asset Coverage Details</h3>
              <button type="button" onClick={() => setAssetStatusModalOpen(false)} className="rounded-lg p-1 text-slate-400 hover:bg-slate-100">
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="mt-4 space-y-3.5 text-xs">
              {[
                { label: "Logos", used: 18, total: 24, percent: 75, color: "#2563eb" },
                { label: "Favicons", used: 16, total: 24, percent: 67, color: "#0ea5e9" },
                { label: "Custom Domains", used: 12, total: 24, percent: 50, color: "#10b981" },
                { label: "Email Templates", used: 14, total: 24, percent: 58, color: "#8b5cf6" },
                { label: "Certificate Templates", used: 10, total: 24, percent: 42, color: "#f59e0b" },
              ].map((item) => (
                <div key={item.label}>
                  <div className="flex justify-between font-medium">
                    <span className="text-[#0f1b3d]">{item.label}</span>
                    <span className="font-bold">{item.used} of {item.total} tenants ({item.percent}%)</span>
                  </div>
                  <div className="mt-1 h-2 w-full rounded-full bg-slate-100">
                    <div className="h-full rounded-full" style={{ width: `${item.percent}%`, backgroundColor: item.color }} />
                  </div>
                </div>
              ))}
            </div>
            <div className="mt-6 flex justify-end">
              <button type="button" onClick={() => setAssetStatusModalOpen(false)} className="rounded-lg bg-[#1a5cff] px-4 py-2 text-xs font-bold text-white hover:bg-blue-600">
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 7. TOP KPI MODAL: BRANDED TENANTS */}
      {brandedTenantsModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-xs">
          <div className="w-full max-w-lg rounded-2xl border border-slate-100 bg-white p-6 shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div className="flex items-center gap-2">
                <BarChart3 className="h-5 w-5 text-[#1a5cff]" />
                <h3 className="text-base font-bold text-[#0f1b3d]">Branded Tenants ({brandStats?.brandedTenants.value ?? ""})</h3>
              </div>
              <button type="button" onClick={() => setBrandedTenantsModalOpen(false)} className="rounded-lg p-1 text-slate-400 hover:bg-slate-100">
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="mt-4 max-h-80 overflow-y-auto space-y-2 text-xs">
              {organizations.filter((o) => brandStats?.brandedOrgIds.includes(o.id)).map((org) => (
                <div key={org.id} className="flex items-center justify-between p-2.5 rounded-xl border border-slate-100 hover:bg-slate-50">
                  <div className="flex items-center gap-2.5">
                    <div className="h-7 w-7 rounded-full bg-blue-50 text-blue-600 font-bold flex items-center justify-center text-xs">
                      {org.code}
                    </div>
                    <div>
                      <p className="font-bold text-[#0f1b3d]">{org.name}</p>
                      <p className="text-[11px] text-slate-400">{org.domain}</p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setBrandedTenantsModalOpen(false);
                      handleSelectOrg(org);
                    }}
                    className="text-xs font-semibold text-[#1a5cff] hover:underline"
                  >
                    Edit Branding →
                  </button>
                </div>
              ))}
            </div>
            <div className="mt-5 flex justify-end">
              <button type="button" onClick={() => setBrandedTenantsModalOpen(false)} className="rounded-lg bg-[#1a5cff] px-4 py-2 text-xs font-bold text-white">
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 8. TOP KPI MODAL: PENDING BRAND REVIEWS */}
      {pendingReviewsModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-xs">
          <div className="w-full max-w-lg rounded-2xl border border-slate-100 bg-white p-6 shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div className="flex items-center gap-2">
                <Clock className="h-5 w-5 text-amber-600" />
                <h3 className="text-base font-bold text-[#0f1b3d]">Pending Brand Reviews ({BRAND_REVIEWS.filter((r) => !reviewDecisions[r.org]).length})</h3>
              </div>
              <button type="button" onClick={() => setPendingReviewsModalOpen(false)} className="rounded-lg p-1 text-slate-400 hover:bg-slate-100">
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="mt-4 space-y-3 text-xs">
              {BRAND_REVIEWS.map((item) => (
                <div key={item.org} className="rounded-xl border border-slate-200 bg-slate-50 p-3.5 flex items-center justify-between">
                  <div>
                    <p className="font-bold text-[#0f1b3d]">{item.org}</p>
                    <p className="text-[11px] text-slate-500">{item.action} ({item.domain})</p>
                  </div>
                  {reviewDecisions[item.org] ? (
                    <span
                      className={cn(
                        "rounded px-2 py-1 text-[11px] font-bold",
                        reviewDecisions[item.org] === "Approved" ? "bg-emerald-50 text-emerald-700" : "bg-amber-50 text-amber-700",
                      )}
                    >
                      {reviewDecisions[item.org]}
                    </span>
                  ) : (
                    <div className="flex gap-1.5">
                      <button
                        type="button"
                        onClick={() => {
                          setReviewDecisions((d) => ({ ...d, [item.org]: "Approved" }));
                          showToast(`Approved brand review for ${item.org}!`);
                        }}
                        className="rounded bg-emerald-600 px-2.5 py-1 text-[11px] font-bold text-white hover:bg-emerald-700"
                      >
                        Approve
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setReviewDecisions((d) => ({ ...d, [item.org]: "Changes requested" }));
                          showToast(`Requested changes from ${item.org}`);
                        }}
                        className="rounded border border-slate-200 bg-white px-2 py-1 text-[11px] font-semibold text-slate-700 hover:bg-slate-100"
                      >
                        Review
                      </button>
                    </div>
                  )}
                </div>
              ))}
            </div>
            <div className="mt-5 flex justify-end">
              <button type="button" onClick={() => setPendingReviewsModalOpen(false)} className="rounded-lg bg-[#1a5cff] px-4 py-2 text-xs font-bold text-white">
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 9. TOP KPI MODAL: DEFAULT THEME USAGE */}
      {defaultThemesModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-xs">
          <div className="w-full max-w-lg rounded-2xl border border-slate-100 bg-white p-6 shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div className="flex items-center gap-2">
                <Palette className="h-5 w-5 text-purple-600" />
                <h3 className="text-base font-bold text-[#0f1b3d]">Default Theme Usage (6 Tenants)</h3>
              </div>
              <button type="button" onClick={() => setDefaultThemesModalOpen(false)} className="rounded-lg p-1 text-slate-400 hover:bg-slate-100">
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="mt-4 max-h-80 overflow-y-auto space-y-2 text-xs">
              {organizations.slice(18, 24).map((org) => (
                <div key={org.id} className="flex items-center justify-between p-2.5 rounded-xl border border-slate-100 hover:bg-slate-50">
                  <div className="flex items-center gap-2.5">
                    <div className="h-7 w-7 rounded-full bg-purple-50 text-purple-600 font-bold flex items-center justify-center text-xs">
                      {org.code}
                    </div>
                    <div>
                      <p className="font-bold text-[#0f1b3d]">{org.name}</p>
                      <p className="text-[11px] text-slate-400">Using Standard Proshikhon Theme</p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setDefaultThemesModalOpen(false);
                      handleSelectOrg(org);
                    }}
                    className="text-xs font-semibold text-[#1a5cff] hover:underline"
                  >
                    Customize Theme →
                  </button>
                </div>
              ))}
            </div>
            <div className="mt-5 flex justify-end">
              <button type="button" onClick={() => setDefaultThemesModalOpen(false)} className="rounded-lg bg-[#1a5cff] px-4 py-2 text-xs font-bold text-white">
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 10. TOP KPI MODAL: ACTIVE CUSTOM DOMAINS */}
      {customDomainsModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-xs">
          <div className="w-full max-w-lg rounded-2xl border border-slate-100 bg-white p-6 shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div className="flex items-center gap-2">
                <Globe className="h-5 w-5 text-[#1a5cff]" />
                <h3 className="text-base font-bold text-[#0f1b3d]">Active Custom Domains (12)</h3>
              </div>
              <button type="button" onClick={() => setCustomDomainsModalOpen(false)} className="rounded-lg p-1 text-slate-400 hover:bg-slate-100">
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="mt-4 max-h-80 overflow-y-auto space-y-2.5 text-xs">
              {organizations.slice(0, 12).map((org) => (
                <div key={org.id} className="flex items-center justify-between p-2.5 rounded-xl border border-slate-200 bg-slate-50/50">
                  <div>
                    <p className="font-bold text-[#0f1b3d]">lms.{org.name.toLowerCase().replace(/[^a-z0-9]/g, "")}.com</p>
                    <p className="text-[11px] text-slate-400">{org.name} · CNAME Connected</p>
                  </div>
                  <span className="inline-flex items-center gap-1 rounded bg-emerald-100 px-2 py-0.5 text-[10px] font-bold text-emerald-700">
                    <Check className="h-3 w-3" />
                    SSL Active
                  </span>
                </div>
              ))}
            </div>
            <div className="mt-5 flex justify-end">
              <button type="button" onClick={() => setCustomDomainsModalOpen(false)} className="rounded-lg bg-[#1a5cff] px-4 py-2 text-xs font-bold text-white">
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 11. RESET TO DEFAULT CONFIRMATION */}
      {resetModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-xs">
          <div className="w-full max-w-sm rounded-2xl border border-slate-100 bg-white p-6 shadow-2xl">
            <h3 className="text-base font-bold text-[#0f1b3d]">Reset Branding to Default?</h3>
            <p className="mt-2 text-xs text-slate-500">
              Are you sure you want to reset all branding settings for <strong>{selectedOrg?.name}</strong> to the system defaults? This action will reset colors, typography, logos, and custom domains.
            </p>
            <div className="mt-6 flex justify-end gap-2.5">
              <button
                type="button"
                onClick={() => setResetModalOpen(false)}
                className="rounded-lg border border-slate-200 px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleResetToDefault}
                disabled={saving}
                className="rounded-lg bg-rose-600 px-3.5 py-2 text-xs font-bold text-white hover:bg-rose-700"
              >
                {saving ? "Resetting..." : "Yes, Reset to Default"}
              </button>
            </div>
          </div>
        </div>
      )}
    </AppShell>
  );
}
