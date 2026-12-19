"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
  AlignLeft,
  AlignRight,
  Bold,
  Braces,
  ChevronDown,
  Code2,
  Image as ImageIcon,
  Italic,
  Link2,
  List,
  ListOrdered,
  Loader2,
  Table,
  Underline,
} from "lucide-react";
import { cn } from "@/lib/utils";

/*
 * Visual (WYSIWYG) editor that stores the same lightweight markup RichTextView renders:
 *   # heading · ## subheading · > quote · >> right-aligned · - bullet · 1. numbered
 *   ``` code block ``` · | table | row | · ![alt](url) · **bold** _italic_ <u>underline</u> [link](url) `code`
 */

const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
export const safeUrl = (u: string) => (/^(https?:\/\/|\/api\/trainer\/files\/)[^\s"'<>]+$/.test(u) ? u : "");

function inlineHtml(s: string) {
  return esc(s)
    .replace(/`([^`]+)`/g, "<code>$1</code>")
    .replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>")
    .replace(/(^|[\s(])_([^_]+)_(?=$|[\s.,;:!?)])/g, "$1<em>$2</em>")
    .replace(/&lt;u&gt;(.+?)&lt;\/u&gt;/g, "<u>$1</u>")
    .replace(/\[([^\]]+)\]\(([^)\s]+)\)/g, (_m, t: string, u: string) => {
      const url = safeUrl(u.replace(/&amp;/g, "&"));
      return url ? `<a href="${esc(url)}">${t}</a>` : t;
    });
}

export function markupToHtml(text: string) {
  const lines = text.split("\n");
  const out: string[] = [];
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    if (line.startsWith("```")) {
      const code: string[] = [];
      for (i++; i < lines.length && !lines[i].startsWith("```"); i++) code.push(lines[i]);
      out.push(`<pre>${esc(code.join("\n"))}</pre>`);
      continue;
    }
    if (/^\s*\|.*\|\s*$/.test(line)) {
      const rows: string[] = [];
      for (; i < lines.length && /^\s*\|.*\|\s*$/.test(lines[i]); i++) {
        if (/^\s*\|(\s*:?-{2,}:?\s*\|)+\s*$/.test(lines[i])) continue;
        const cells = lines[i].trim().slice(1, -1).split("|");
        rows.push(`<tr>${cells.map((c) => `<td>${inlineHtml(c.trim()) || "<br>"}</td>`).join("")}</tr>`);
      }
      i--;
      out.push(`<table><tbody>${rows.join("")}</tbody></table>`);
      continue;
    }
    const list = /^([-*]|\d+\.) /.exec(line);
    if (list && !line.startsWith("- [ ] ")) {
      const ordered = /\d/.test(list[1]);
      const items: string[] = [];
      for (; i < lines.length; i++) {
        const m = ordered ? /^\d+\. (.*)$/.exec(lines[i]) : /^[-*] (.*)$/.exec(lines[i]);
        if (!m || lines[i].startsWith("- [ ] ")) break;
        items.push(`<li>${inlineHtml(m[1]) || "<br>"}</li>`);
      }
      i--;
      out.push(ordered ? `<ol>${items.join("")}</ol>` : `<ul>${items.join("")}</ul>`);
      continue;
    }
    const img = /^!\[([^\]]*)\]\(([^)\s]+)\)$/.exec(line.trim());
    if (img && safeUrl(img[2])) {
      out.push(`<p><img src="${esc(img[2])}" alt="${esc(img[1])}"></p>`);
      continue;
    }
    if (line.startsWith("# ")) out.push(`<h3>${inlineHtml(line.slice(2))}</h3>`);
    else if (line.startsWith("## ")) out.push(`<h4>${inlineHtml(line.slice(3))}</h4>`);
    else if (line.startsWith(">> ")) out.push(`<p style="text-align: right;">${inlineHtml(line.slice(3))}</p>`);
    else if (line.startsWith("> ")) out.push(`<blockquote>${inlineHtml(line.slice(2))}</blockquote>`);
    else if (!line.trim()) out.push("<p class=\"h-2\"><br></p>");
    else if (/:s*$/.test(line) && /^([-*]|d+.) /.test(lines[i + 1] ?? "") && line.length < 80 && !line.includes("**")) out.push(`<p><strong>${inlineHtml(line)}</strong></p>`);
    else out.push(`<p>${inlineHtml(line)}</p>`);
  }
  return out.join("") || "<p><br></p>";
}

function inlineMarkup(node: Node): string {
  if (node.nodeType === Node.TEXT_NODE) return (node.textContent ?? "").replace(/ /g, " ").replace(/\n/g, " ");
  if (!(node instanceof HTMLElement)) return "";
  const inner = Array.from(node.childNodes).map(inlineMarkup).join("");
  const wrap = (a: string, b = a) => (inner.trim() ? `${a}${inner}${b}` : inner);
  switch (node.tagName) {
    case "STRONG":
    case "B":
      return wrap("**");
    case "EM":
    case "I":
      return wrap("_");
    case "U":
      return wrap("<u>", "</u>");
    case "CODE":
      return wrap("`");
    case "A": {
      const url = safeUrl(node.getAttribute("href") ?? "");
      return url && inner.trim() ? `[${inner}](${url})` : inner;
    }
    case "IMG": {
      const url = safeUrl(node.getAttribute("src") ?? "");
      return url ? `![${node.getAttribute("alt") ?? ""}](${url})` : "";
    }
    case "BR":
      return "";
    default: {
      const st = node.style;
      let s = inner;
      if (st.fontWeight === "bold" || Number(st.fontWeight) >= 600) s = `**${s}**`;
      if (st.fontStyle === "italic") s = `_${s}_`;
      if (st.textDecorationLine?.includes("underline") || st.textDecoration?.includes("underline")) s = `<u>${s}</u>`;
      return s;
    }
  }
}

export function htmlToMarkup(root: HTMLElement) {
  const out: string[] = [];
  const block = (el: Node) => {
    if (el.nodeType === Node.TEXT_NODE) {
      const t = inlineMarkup(el);
      if (t.trim()) out.push(t);
      return;
    }
    if (!(el instanceof HTMLElement)) return;
    const right = el.style.textAlign === "right" || el.getAttribute("align") === "right";
    switch (el.tagName) {
      case "H1":
      case "H2":
      case "H3":
        out.push(`# ${inlineMarkup(el)}`);
        return;
      case "H4":
      case "H5":
      case "H6":
        out.push(`## ${inlineMarkup(el)}`);
        return;
      case "BLOCKQUOTE":
        out.push(`> ${inlineMarkup(el)}`);
        return;
      case "UL":
      case "OL":
        Array.from(el.children).forEach((li, n) => {
          if (li.tagName !== "LI") return;
          // Blocks dropped inside a list item (table, code, nested list) are written after the item.
          const nested = Array.from(li.childNodes).filter((c) => c instanceof HTMLElement && /^(TABLE|PRE|UL|OL|P|DIV|H\d|BLOCKQUOTE)$/.test(c.tagName));
          const text = Array.from(li.childNodes)
            .filter((c) => !nested.includes(c))
            .map(inlineMarkup)
            .join("")
            .trim();
          if (text || !nested.length) out.push(`${el.tagName === "OL" ? `${n + 1}.` : "-"} ${text}`);
          nested.forEach(block);
        });
        return;
      case "PRE":
        out.push("```", ...(el.textContent ?? "").replace(/\n$/, "").split("\n"), "```");
        return;
      case "TABLE":
        Array.from(el.querySelectorAll("tr")).forEach((tr) => out.push(`| ${Array.from(tr.children).map((c) => inlineMarkup(c).trim().replace(/\|/g, "/") || " ").join(" | ")} |`));
        return;
      case "IMG":
        out.push(inlineMarkup(el));
        return;
      case "BR":
        out.push("");
        return;
      default: {
        const hasBlocks = Array.from(el.children).some((c) => /^(P|DIV|UL|OL|H\d|PRE|TABLE|BLOCKQUOTE)$/.test(c.tagName));
        if (hasBlocks) {
          el.childNodes.forEach(block);
          return;
        }
        const t = inlineMarkup(el).trimEnd();
        out.push(t ? `${right ? ">> " : ""}${t}` : "");
      }
    }
  };
  root.childNodes.forEach(block);
  while (out.length && !out[out.length - 1].trim()) out.pop();
  return out.join("\n");
}

type Cmd = "bold" | "italic" | "underline" | "insertUnorderedList" | "insertOrderedList" | "justifyLeft" | "justifyRight";

export function VisualEditor({ value, onChange, max, label, minHeight = 150, onUploadImage }: { value: string; onChange: (v: string) => void; max: number; label: string; minHeight?: number; onUploadImage?: () => Promise<string | null> }) {
  const ref = useRef<HTMLDivElement>(null);
  const emitted = useRef<string | null>(null);
  const [source, setSource] = useState(false);
  const [active, setActive] = useState<Record<string, boolean>>({});
  const [blockType, setBlockType] = useState("p");
  const [uploading, setUploading] = useState(false);

  useEffect(() => {
    if (source || !ref.current || value === emitted.current) return;
    ref.current.innerHTML = markupToHtml(value);
    emitted.current = value;
  }, [value, source]);

  const emit = useCallback(() => {
    if (!ref.current) return;
    const md = htmlToMarkup(ref.current);
    emitted.current = md;
    onChange(md);
  }, [onChange]);

  const refresh = useCallback(() => {
    const sel = document.getSelection();
    if (!ref.current || !sel?.anchorNode || !ref.current.contains(sel.anchorNode)) return;
    const next: Record<string, boolean> = {};
    for (const c of ["bold", "italic", "underline", "insertUnorderedList", "insertOrderedList", "justifyRight"]) {
      try {
        next[c] = document.queryCommandState(c);
      } catch {
        next[c] = false;
      }
    }
    setActive(next);
    let n: Node | null = sel.anchorNode;
    while (n && n !== ref.current && !(n instanceof HTMLElement && /^(H3|H4|P|PRE|LI|DIV|BLOCKQUOTE)$/.test(n.tagName))) n = n.parentNode;
    setBlockType(n instanceof HTMLElement ? (n.tagName === "H3" ? "h3" : n.tagName === "H4" ? "h4" : "p") : "p");
  }, []);

  useEffect(() => {
    document.addEventListener("selectionchange", refresh);
    return () => document.removeEventListener("selectionchange", refresh);
  }, [refresh]);

  function exec(cmd: string, arg?: string) {
    ref.current?.focus();
    document.execCommand("styleWithCSS", false, "false");
    document.execCommand(cmd, false, arg);
    emit();
    refresh();
  }

  function insertHtml(html: string) {
    ref.current?.focus();
    document.execCommand("insertHTML", false, html);
    emit();
  }

  const btn = (on?: boolean) => cn("flex h-8 w-[30px] items-center justify-center rounded-md text-[#0b1f8f] transition-colors hover:bg-[#e3ecfd] disabled:opacity-40", on && "bg-[#dbe7ff] text-[#1a3fb8]");
  const sep = <span className="mx-0.5 h-5 w-px bg-[#dbe3f0]" aria-hidden="true" />;
  const tool = (cmd: Cmd, icon: React.ReactNode, name: string) => (
    <button type="button" className={btn(active[cmd])} aria-label={name} aria-pressed={!!active[cmd]} title={name} disabled={source} onMouseDown={(e) => e.preventDefault()} onClick={() => exec(cmd)}>
      {icon}
    </button>
  );

  return (
    <div className="overflow-hidden rounded-lg border border-[#cfdcf2] bg-white focus-within:border-[#1a5cff] focus-within:ring-2 focus-within:ring-[#1a5cff]/20">
      <div className="flex flex-wrap items-center gap-px border-b border-[#e3e9f5] bg-[#f7faff] px-1.5 py-1.5">
        <span className="relative mr-1">
          <select
            aria-label="Text style"
            value={blockType}
            disabled={source}
            onChange={(e) => exec("formatBlock", e.target.value === "p" ? "<p>" : `<${e.target.value}>`)}
            className="h-8 w-[104px] appearance-none rounded-md bg-transparent pl-1.5 pr-6 text-[13.5px] text-[#0b1f8f] hover:bg-[#e3ecfd] focus:outline-none"
          >
            <option value="p">Paragraph</option>
            <option value="h3">Heading</option>
            <option value="h4">Subheading</option>
          </select>
          <ChevronDown className="pointer-events-none absolute right-1.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#0b1f8f]" strokeWidth={2.6} />
        </span>
        {sep}
        {tool("bold", <Bold className="h-[18px] w-[18px]" strokeWidth={2.8} />, "Bold")}
        {tool("italic", <Italic className="h-[18px] w-[18px]" strokeWidth={2.4} />, "Italic")}
        {tool("underline", <Underline className="h-[18px] w-[18px]" strokeWidth={2.4} />, "Underline")}
        {sep}
        {tool("insertUnorderedList", <List className="h-[18px] w-[18px]" strokeWidth={2.4} />, "Bulleted list")}
        {tool("insertOrderedList", <ListOrdered className="h-[18px] w-[18px]" strokeWidth={2.4} />, "Numbered list")}
        {sep}
        {tool("justifyLeft", <AlignLeft className="h-[18px] w-[18px]" strokeWidth={2.4} />, "Align left")}
        {tool("justifyRight", <AlignRight className="h-[18px] w-[18px]" strokeWidth={2.4} />, "Align right")}
        {sep}
        <button
          type="button"
          className={btn()}
          aria-label="Insert link"
          title="Insert link"
          disabled={source}
          onMouseDown={(e) => e.preventDefault()}
          onClick={() => {
            const url = window.prompt("Link URL (https://…)", "https://");
            if (!url || !safeUrl(url.trim())) return;
            const sel = document.getSelection();
            if (sel && !sel.isCollapsed) exec("createLink", url.trim());
            else insertHtml(`<a href="${esc(url.trim())}">${esc(url.trim())}</a>&nbsp;`);
          }}
        >
          <Link2 className="h-[18px] w-[18px]" strokeWidth={2.4} />
        </button>
        <button
          type="button"
          className={btn()}
          aria-label="Insert image"
          title="Insert image"
          disabled={source || uploading}
          onMouseDown={(e) => e.preventDefault()}
          onClick={async () => {
            let url: string | null = null;
            if (onUploadImage) {
              setUploading(true);
              try {
                url = await onUploadImage();
              } finally {
                setUploading(false);
              }
            } else url = window.prompt("Image URL (https://…)", "https://");
            if (url && safeUrl(url)) insertHtml(`<p><img src="${esc(url)}" alt=""></p><p><br></p>`);
          }}
        >
          {uploading ? <Loader2 className="h-[18px] w-[18px] animate-spin" /> : <ImageIcon className="h-[18px] w-[18px]" strokeWidth={2.4} />}
        </button>
        <button type="button" className={btn()} aria-label="Insert table" title="Insert table" disabled={source} onMouseDown={(e) => e.preventDefault()} onClick={() => insertHtml("<table><tbody><tr><td>Column 1</td><td>Column 2</td></tr><tr><td><br></td><td><br></td></tr></tbody></table><p><br></p>")}>
          <Table className="h-[18px] w-[18px]" strokeWidth={2.4} />
        </button>
        <button type="button" className={btn()} aria-label="Code block" title="Code block" disabled={source} onMouseDown={(e) => e.preventDefault()} onClick={() => exec("formatBlock", "<pre>")}>
          <Code2 className="h-[18px] w-[18px]" strokeWidth={2.4} />
        </button>
        {sep}
        <button
          type="button"
          className={btn(source)}
          aria-label={source ? "Back to visual editor" : "Edit source"}
          aria-pressed={source}
          title={source ? "Back to visual editor" : "Edit source"}
          onMouseDown={(e) => e.preventDefault()}
          onClick={() => {
            if (source) emitted.current = null;
            setSource((v) => !v);
          }}
        >
          <Braces className="h-[18px] w-[18px]" strokeWidth={2.4} />
        </button>
      </div>
      {source ? (
        <textarea value={value} onChange={(e) => onChange(e.target.value)} maxLength={max} aria-label={`${label} (source)`} style={{ minHeight }} className="block w-full resize-y border-0 px-3 py-2.5 font-mono text-[13px] text-[#0b1f8f] focus:outline-none" />
      ) : (
        <div
          ref={ref}
          contentEditable
          suppressContentEditableWarning
          role="textbox"
          aria-multiline="true"
          aria-label={label}
          onInput={emit}
          onBlur={emit}
          onKeyUp={refresh}
          onMouseUp={refresh}
          onPaste={(e) => {
            e.preventDefault();
            document.execCommand("insertText", false, e.clipboardData.getData("text/plain"));
          }}
          style={{ minHeight }}
          className={cn(
            "max-h-[520px] overflow-y-auto px-4 py-3 text-[14.5px] leading-relaxed text-[#1f2d6b] focus:outline-none",
            "[&_a]:text-[#1a5cff] [&_a]:underline [&_blockquote]:border-l-2 [&_blockquote]:border-[#1a5cff] [&_blockquote]:pl-3 [&_blockquote]:italic",
            "[&_code]:rounded [&_code]:bg-[#eef3fd] [&_code]:px-1 [&_code]:text-[13px] [&_h3]:text-[17px] [&_h3]:font-bold [&_h3]:text-[#0b1f8f] [&_h4]:font-bold [&_h4]:text-[#0b1f8f]",
            "[&_img]:my-1 [&_img]:max-h-72 [&_img]:rounded-lg [&_ol]:list-decimal [&_ol]:pl-9 [&_ul]:list-disc [&_ul]:pl-9 [&_li]:pl-1 [&_strong]:font-bold [&_strong]:text-[#0b1f8f]",
            "[&_pre]:my-1 [&_pre]:whitespace-pre-wrap [&_pre]:rounded-lg [&_pre]:bg-[#0b1433] [&_pre]:p-3 [&_pre]:font-mono [&_pre]:text-[13px] [&_pre]:text-[#dbeafe]",
            "[&_table]:my-1 [&_table]:border-collapse [&_td]:min-w-[90px] [&_td]:border [&_td]:border-[#cfdcf2] [&_td]:px-2 [&_td]:py-1",
          )}
        />
      )}
      <div className="flex justify-end border-t border-[#eef2f8] px-3 py-1 text-[11px] text-[#6b7a99]">
        <span className={value.length > max ? "font-semibold text-rose-600" : undefined}>
          {value.length}/{max}
        </span>
      </div>
    </div>
  );
}
