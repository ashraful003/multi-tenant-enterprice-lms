import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

const safe = (u: string) => (/^(https?:\/\/|\/api\/trainer\/files\/)[^\s"<>]+$/.test(u) ? u : "");
const isList = (l?: string) => !!l && /^([-*]|\d+\.) /.test(l) && !l.startsWith("- [ ] ");
const isRow = (l?: string) => !!l && /^\s*\|.*\|\s*$/.test(l);

function inline(s: string, key: string) {
  const parts: ReactNode[] = [];
  const re = /(`[^`]+`|\*\*[^*]+\*\*|_[^_]+_|<u>[^<]+<\/u>|\[[^\]]+\]\([^)\s]+\))/g;
  let last = 0;
  let m: RegExpExecArray | null;
  let i = 0;
  while ((m = re.exec(s))) {
    if (m.index > last) parts.push(s.slice(last, m.index));
    const t = m[0];
    const k = `${key}-${i++}`;
    if (t.startsWith("`")) parts.push(<code key={k} className="rounded bg-[#eef3fd] px-1 text-[0.92em]">{t.slice(1, -1)}</code>);
    else if (t.startsWith("**")) parts.push(<strong key={k} className="font-bold text-[#0b1f8f]">{t.slice(2, -2)}</strong>);
    else if (t.startsWith("_")) parts.push(<em key={k}>{t.slice(1, -1)}</em>);
    else if (t.startsWith("<u>")) parts.push(<u key={k}>{t.slice(3, -4)}</u>);
    else {
      const lm = /^\[([^\]]+)\]\((.+)\)$/.exec(t)!;
      const url = safe(lm[2]);
      parts.push(
        url ? (
          <a key={k} href={url} target="_blank" rel="noopener noreferrer" className="text-[#1a5cff] underline">
            {lm[1]}
          </a>
        ) : (
          lm[1]
        ),
      );
    }
    last = m.index + t.length;
  }
  if (last < s.length) parts.push(s.slice(last));
  return parts;
}

/** Renders the editor markup as formatted text (safe: builds React elements, never raw HTML). */
export function RichTextView({ text, className }: { text: string; className?: string }) {
  const lines = text.split("\n");
  const out: ReactNode[] = [];
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    const k = `l${i}`;
    if (line.startsWith("```")) {
      const code: string[] = [];
      for (i++; i < lines.length && !lines[i].startsWith("```"); i++) code.push(lines[i]);
      out.push(
        <pre key={k} className="whitespace-pre-wrap rounded-lg bg-[#0b1433] p-3 font-mono text-[13px] text-[#dbeafe]">
          {code.join("\n")}
        </pre>,
      );
      continue;
    }
    if (isRow(line)) {
      const rows: string[][] = [];
      for (; i < lines.length && isRow(lines[i]); i++) if (!/^\s*\|(\s*:?-{2,}:?\s*\|)+\s*$/.test(lines[i])) rows.push(lines[i].trim().slice(1, -1).split("|").map((c) => c.trim()));
      i--;
      out.push(
        <div key={k} className="overflow-x-auto">
          <table className="border-collapse text-[0.95em]">
            <tbody>
              {rows.map((r, ri) => (
                <tr key={ri}>
                  {r.map((c, ci) => (
                    <td key={ci} className={cn("border border-[#cfdcf2] px-2 py-1", ri === 0 && "bg-[#f3f7ff] font-semibold")}>
                      {inline(c, `${k}-${ri}-${ci}`)}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>,
      );
      continue;
    }
    if (isList(line)) {
      const ordered = /^\d/.test(line);
      const items: string[] = [];
      for (; i < lines.length && isList(lines[i]) && /^\d/.test(lines[i]) === ordered; i++) items.push(lines[i].replace(/^([-*]|\d+\.) /, ""));
      i--;
      const cls = cn("space-y-0.5 pl-9", ordered ? "list-decimal" : "list-disc");
      const lis = items.map((it, n) => (
        <li key={n} className="pl-1">
          {inline(it, `${k}-${n}`)}
        </li>
      ));
      out.push(
        ordered ? (
          <ol key={k} className={cls}>
            {lis}
          </ol>
        ) : (
          <ul key={k} className={cls}>
            {lis}
          </ul>
        ),
      );
      continue;
    }
    const img = /^!\[([^\]]*)\]\(([^)\s]+)\)$/.exec(line.trim());
    if (img && safe(img[2])) {
      // eslint-disable-next-line @next/next/no-img-element
      out.push(<img key={k} src={safe(img[2])} alt={img[1]} className="max-h-72 rounded-lg" />);
      continue;
    }
    if (!line.trim()) out.push(<div key={k} className="h-1" />);
    else if (line.startsWith("# ")) out.push(<h3 key={k} className="text-base font-bold text-[#0d1b52]">{inline(line.slice(2), k)}</h3>);
    else if (line.startsWith("## ")) out.push(<h4 key={k} className="font-semibold text-[#0d1b52]">{inline(line.slice(3), k)}</h4>);
    else if (line.startsWith(">> ")) out.push(<p key={k} className="text-right">{inline(line.slice(3), k)}</p>);
    else if (line.startsWith("> ")) out.push(<blockquote key={k} className="border-l-2 border-[#1a5cff] pl-3 italic">{inline(line.slice(2), k)}</blockquote>);
    else if (line.startsWith("- [ ] ")) out.push(<p key={k}>☐ {inline(line.slice(6), k)}</p>);
    else if (/:\s*$/.test(line) && isList(lines[i + 1]) && line.length < 80) out.push(<p key={k} className="font-bold text-[#0b1f8f]">{inline(line, k)}</p>);
    else out.push(<p key={k}>{inline(line, k)}</p>);
  }
  return <div className={cn("space-y-1.5", className)}>{out}</div>;
}
