import { cn } from "@/lib/utils";

const codeColors: Record<string, string> = {
  AC: "bg-[#e0f2fe] text-[#0284c7]",
  GT: "bg-[#dbeafe] text-[#1d4ed8]",
  IS: "bg-[#ccfbf1] text-[#0f766e]",
  BL: "bg-[#dbeafe] text-[#1d4ed8]",
  NL: "bg-[#dcfce7] text-[#15803d]",
  NS: "bg-[#ede9fe] text-[#6d28d9]",
  CW: "bg-[#ede9fe] text-[#6d28d9]",
  AM: "bg-[#e0e7ff] text-[#4338ca]",
  NG: "bg-[#e0edff] text-[#1d4ed8]",
  ED: "bg-[#ede9fe] text-[#6d28d9]",
  HC: "bg-[#dcfce7] text-[#15803d]",
  SF: "bg-[#fef3c7] text-[#d97706]",
};

const palette = [
  "bg-blue-100 text-blue-700",
  "bg-amber-100 text-amber-700",
  "bg-violet-100 text-violet-700",
  "bg-emerald-100 text-emerald-700",
  "bg-rose-100 text-rose-700",
  "bg-cyan-100 text-cyan-700",
];

function hashToIndex(input: string) {
  let hash = 0;
  for (let i = 0; i < input.length; i++) hash = (hash + input.charCodeAt(i)) % palette.length;
  return hash;
}

interface OrgLogoProps {
  code: string;
  name: string;
  size?: "sm" | "md" | "lg";
  className?: string;
}

const sizeStyles = {
  sm: "h-8 w-8 text-xs",
  md: "h-9 w-9 text-sm",
  lg: "h-14 w-14 text-lg",
};

export function OrgLogo({ code, name, size = "md", className }: OrgLogoProps) {
  const tone = codeColors[code.toUpperCase()] ?? palette[hashToIndex(name)];
  return (
    <span
      className={cn(
        "inline-flex flex-none items-center justify-center rounded-full font-bold uppercase",
        sizeStyles[size],
        tone,
        className,
      )}
    >
      {code}
    </span>
  );
}
