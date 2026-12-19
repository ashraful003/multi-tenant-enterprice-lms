"use client";

import { useRef, useState, type ReactNode } from "react";
import {
  Bold,
  Code,
  Image as ImageIcon,
  Italic,
  Link2,
  List,
  ListChecks,
  ListOrdered,
  Quote,
  Redo2,
  Underline,
  Undo2,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { RichTextView } from "./richView";

/** Lightweight formatted-text editor (Markdown-style markup) with a working toolbar and undo/redo. */
export function RichText({
  value,
  onChange,
  max,
  rows = 4,
  placeholder,
  label,
  compact,
  bare,
  toolbarEnd,
  previewing,
  onUploadImage,
}: {
  value: string;
  onChange: (v: string) => void;
  max: number;
  rows?: number;
  placeholder?: string;
  label: string;
  compact?: boolean;
  /** Question-form toolbar: B I U, lists, link, image, code and a right-hand slot. */
  bare?: boolean;
  toolbarEnd?: ReactNode;
  /** Show the formatted text instead of the textarea (bare mode). */
  previewing?: boolean;
  onUploadImage?: () => Promise<string | null>;
}) {
  const ref = useRef<HTMLTextAreaElement>(null);
  const [past, setPast] = useState<string[]>([]);
  const [future, setFuture] = useState<string[]>([]);

  function commit(next: string, selStart?: number, selEnd?: number) {
    if (next.length > max) return;
    setPast((p) => [...p.slice(-50), value]);
    setFuture([]);
    onChange(next);
    if (selStart !== undefined)
      requestAnimationFrame(() => {
        ref.current?.focus();
        ref.current?.setSelectionRange(selStart, selEnd ?? selStart);
      });
  }

  function wrap(before: string, after = before, fallback = "text") {
    const el = ref.current;
    if (!el) return;
    const { selectionStart: a, selectionEnd: b } = el;
    const sel = value.slice(a, b) || fallback;
    commit(
      value.slice(0, a) + before + sel + after + value.slice(b),
      a + before.length,
      a + before.length + sel.length,
    );
  }

  function prefixLines(make: (i: number) => string) {
    const el = ref.current;
    if (!el) return;
    const a = value.lastIndexOf("\n", el.selectionStart - 1) + 1;
    let b = value.indexOf("\n", el.selectionEnd);
    if (b === -1) b = value.length;
    const lines = value
      .slice(a, b)
      .split("\n")
      .map(
        (l, i) =>
          make(i) + l.replace(/^(#{1,3} |[-*] |\d+\. |> |- \[ \] )/, ""),
      );
    const block = lines.join("\n");
    commit(value.slice(0, a) + block + value.slice(b), a, a + block.length);
  }

  function insertBlock(text: string) {
    const el = ref.current;
    const at = el ? el.selectionEnd : value.length;
    const pre = value.slice(0, at);
    const lead = pre && !pre.endsWith("\n") ? "\n" : "";
    const next = pre + lead + text + "\n" + value.slice(at);
    commit(next, (pre + lead + text).length + 1);
  }

  if (bare) {
    const b = "flex h-8 w-8 items-center justify-center rounded text-[#0b1433] hover:bg-[#e8eefb] disabled:opacity-40";
    return (
      <div className="overflow-hidden rounded-lg border border-[#d6e0f1] focus-within:border-[#1a5cff] focus-within:ring-2 focus-within:ring-[#1a5cff]/20">
        <div className="flex flex-wrap items-center gap-1.5 border-b border-[#e3e9f5] bg-[#f5f8fd] px-2.5 py-1.5">
          <button type="button" className={b} aria-label="Bold" disabled={previewing} onClick={() => wrap("**")}>
            <Bold className="h-4 w-4" strokeWidth={2.8} />
          </button>
          <button type="button" className={b} aria-label="Italic" disabled={previewing} onClick={() => wrap("_")}>
            <Italic className="h-4 w-4" strokeWidth={2.4} />
          </button>
          <button type="button" className={b} aria-label="Underline" disabled={previewing} onClick={() => wrap("<u>", "</u>")}>
            <Underline className="h-4 w-4" strokeWidth={2.4} />
          </button>
          <button type="button" className={b} aria-label="Bulleted list" disabled={previewing} onClick={() => prefixLines(() => "- ")}>
            <List className="h-4 w-4" strokeWidth={2.4} />
          </button>
          <button type="button" className={b} aria-label="Numbered list" disabled={previewing} onClick={() => prefixLines((i) => `${i + 1}. `)}>
            <ListOrdered className="h-4 w-4" strokeWidth={2.4} />
          </button>
          <button
            type="button"
            className={b}
            aria-label="Insert link"
            disabled={previewing}
            onClick={() => {
              const url = window.prompt("Link URL", "https://");
              if (url && /^https?:\/\/\S+$/.test(url)) wrap("[", `](${url})`, "link text");
            }}
          >
            <Link2 className="h-4 w-4" strokeWidth={2.4} />
          </button>
          {onUploadImage && (
            <button
              type="button"
              className={b}
              aria-label="Insert image"
              disabled={previewing}
              onClick={async () => {
                const url = await onUploadImage();
                if (url) insertBlock(`![image](${url})`);
              }}
            >
              <ImageIcon className="h-4 w-4" strokeWidth={2.4} />
            </button>
          )}
          <button type="button" className={b} aria-label="Code" disabled={previewing} onClick={() => wrap("`", "`", "code")}>
            <Code className="h-4 w-4" strokeWidth={2.6} />
          </button>
          {toolbarEnd && <span className="ml-auto">{toolbarEnd}</span>}
        </div>
        {previewing ? (
          <RichTextView text={value || "Nothing to preview."} className="min-h-[84px] px-4 py-3 text-[13.5px] leading-relaxed text-[#0b1433]" />
        ) : (
          <textarea
            ref={ref}
            value={value}
            rows={rows}
            maxLength={max}
            aria-label={label}
            placeholder={placeholder}
            onChange={(e) => {
              if (Math.abs(e.target.value.length - value.length) > 12 || /\s$/.test(e.target.value)) setPast((p) => [...p.slice(-50), value]);
              setFuture([]);
              onChange(e.target.value);
            }}
            className="block w-full resize-y border-0 px-4 py-3 text-[13.5px] leading-relaxed text-[#0b1433] placeholder:text-[#8190ad] focus:outline-none"
          />
        )}
      </div>
    );
  }

  const btn =
    "flex h-7 w-7 items-center justify-center rounded text-[#0d1b52] hover:bg-[#e8eefb]";
  return (
    <div
      className={cn(
        "overflow-hidden border focus-within:border-[#1a5cff] focus-within:ring-2 focus-within:ring-[#1a5cff]/20",
        compact ? "rounded-lg border-[#d6e0f1]" : "rounded-md border-[#cfd8e8]",
      )}
    >
      <div
        className={cn(
          "flex flex-wrap items-center gap-0.5 border-b border-[#e3e9f5] bg-[#f7f9fd] px-2",
          compact ? "py-1.5" : "py-1",
        )}
      >
        {!compact && (
          <select
            aria-label="Text style"
            className="mr-1 h-7 rounded border border-[#dbe3f0] bg-white px-1 text-xs text-[#0d1b52]"
            value="p"
            onChange={(e) =>
              prefixLines(() =>
                e.target.value === "h1"
                  ? "# "
                  : e.target.value === "h2"
                    ? "## "
                    : "",
              )
            }
          >
            <option value="p">Paragraph</option>
            <option value="h1">Heading</option>
            <option value="h2">Subheading</option>
          </select>
        )}
        <button
          type="button"
          className={btn}
          aria-label="Bold"
          onClick={() => wrap("**")}
        >
          <Bold className="h-4 w-4" />
        </button>
        <button
          type="button"
          className={btn}
          aria-label="Italic"
          onClick={() => wrap("_")}
        >
          <Italic className="h-4 w-4" />
        </button>
        <button
          type="button"
          className={btn}
          aria-label="Underline"
          onClick={() => wrap("<u>", "</u>")}
        >
          <Underline className="h-4 w-4" />
        </button>
        <span className="mx-1 h-4 w-px bg-[#dbe3f0]" />
        <button
          type="button"
          className={btn}
          aria-label="Bulleted list"
          onClick={() => prefixLines(() => "- ")}
        >
          <List className="h-4 w-4" />
        </button>
        <button
          type="button"
          className={btn}
          aria-label="Numbered list"
          onClick={() => prefixLines((i) => `${i + 1}. `)}
        >
          <ListOrdered className="h-4 w-4" />
        </button>
        {!compact && (
          <button
            type="button"
            className={btn}
            aria-label="Checklist"
            onClick={() => prefixLines(() => "- [ ] ")}
          >
            <ListChecks className="h-4 w-4" />
          </button>
        )}
        <span className="mx-1 h-4 w-px bg-[#dbe3f0]" />
        <button
          type="button"
          className={btn}
          aria-label="Insert link"
          onClick={() => {
            const url = window.prompt("Link URL", "https://");
            if (url && /^https?:\/\/\S+$/.test(url))
              wrap("[", `](${url})`, "link text");
          }}
        >
          <Link2 className="h-4 w-4" />
        </button>
        {!compact && (
          <>
            <button
              type="button"
              className={btn}
              aria-label="Quote"
              onClick={() => prefixLines(() => "> ")}
            >
              <Quote className="h-4 w-4" />
            </button>
            <span className="mx-1 h-4 w-px bg-[#dbe3f0]" />
            <button
              type="button"
              className={cn(btn, "disabled:opacity-40")}
              aria-label="Undo"
              disabled={!past.length}
              onClick={() => {
                setFuture((f) => [value, ...f]);
                onChange(past[past.length - 1]);
                setPast((p) => p.slice(0, -1));
              }}
            >
              <Undo2 className="h-4 w-4" />
            </button>
            <button
              type="button"
              className={cn(btn, "disabled:opacity-40")}
              aria-label="Redo"
              disabled={!future.length}
              onClick={() => {
                setPast((p) => [...p, value]);
                onChange(future[0]);
                setFuture((f) => f.slice(1));
              }}
            >
              <Redo2 className="h-4 w-4" />
            </button>
          </>
        )}
      </div>
      <textarea
        ref={ref}
        value={value}
        rows={rows}
        maxLength={max}
        aria-label={label}
        placeholder={placeholder}
        onChange={(e) => {
          if (
            Math.abs(e.target.value.length - value.length) > 12 ||
            /\s$/.test(e.target.value)
          )
            setPast((p) => [...p.slice(-50), value]);
          setFuture([]);
          onChange(e.target.value);
        }}
        className={cn(
          "block w-full resize-y border-0 px-3 py-2 text-sm text-[#0d1b52] placeholder:text-[#8190ad] focus:outline-none",
          compact && "px-4 py-3 leading-relaxed",
        )}
      />
      {compact && (
        <span
          className={cn(
            "block px-3 pb-2 text-right text-[11px]",
            value.length > max
              ? "font-semibold text-rose-600"
              : "text-[#6b7a99]",
          )}
        >
          {value.length}/{max}
        </span>
      )}
    </div>
  );
}

export { RichTextView };
