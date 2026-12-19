"use client";

import { ArrowDown, ArrowUp, Paperclip } from "lucide-react";
import { cn } from "@/lib/utils";
import { wordCount, type AnswerValue, type Attachment, type QuizQuestion } from "./types";

const CHOICE = "flex cursor-pointer items-center gap-2.5 rounded-md border border-[#dbe3f3] p-2.5 text-[#0d1b52] hover:bg-[#f6f8fd]";
const INPUT = "rounded-md border border-[#cfd9ee] bg-white px-2.5 py-1.5 text-[#0d1b52] disabled:bg-[#f2f4f9]";

/** The input for one question, of any of the seven types. Read-only when `onChange` is absent. */
export function QuestionField({
  question,
  number,
  answer,
  attachment,
  onChange,
  onAttach,
}: {
  question: QuizQuestion;
  number: number;
  answer: AnswerValue | undefined;
  attachment?: Attachment | null;
  onChange?: (answer: AnswerValue) => void;
  onAttach?: (file: File) => void;
}) {
  const value = answer ?? {};
  const disabled = !onChange;
  const set = (next: AnswerValue) => onChange?.(next);
  const labelId = `q-${question.id}`;

  return (
    <fieldset className="space-y-3" aria-labelledby={labelId}>
      <div id={labelId} className="flex items-start justify-between gap-3">
        <p className="font-semibold text-[#0d1b52]">
          {number}. {question.type === "fill_in_blank" ? "Fill in the blanks" : question.prompt}
        </p>
        <span className="shrink-0 text-xs text-[#5b6786]">{question.points} pt</span>
      </div>

      {(question.type === "mcq_single" || question.type === "mcq_multi") &&
        question.options!.map((option) => {
          const multi = question.type === "mcq_multi";
          const picked = multi ? (value.optionIds ?? []).includes(option.id) : value.optionId === option.id;
          return (
            <label key={option.id} className={cn(CHOICE, picked && "border-[#1a5cff] bg-[#eef3ff]")}>
              <input
                type={multi ? "checkbox" : "radio"}
                name={question.id}
                checked={picked}
                disabled={disabled}
                onChange={() => {
                  if (!multi) return set({ optionId: option.id });
                  const current = value.optionIds ?? [];
                  set({ optionIds: picked ? current.filter((id) => id !== option.id) : [...current, option.id] });
                }}
              />
              {option.text}
            </label>
          );
        })}

      {question.type === "true_false" &&
        [true, false].map((choice) => (
          <label key={String(choice)} className={cn(CHOICE, value.value === choice && "border-[#1a5cff] bg-[#eef3ff]")}>
            <input type="radio" name={question.id} checked={value.value === choice} disabled={disabled} onChange={() => set({ value: choice })} />
            {choice ? "True" : "False"}
          </label>
        ))}

      {question.type === "short_answer" && (
        <input aria-label={`Answer to question ${number}`} className={cn(INPUT, "w-full max-w-md")} value={value.text ?? ""} disabled={disabled} maxLength={500} onChange={(e) => set({ text: e.target.value })} />
      )}

      {question.type === "fill_in_blank" && (
        <p className="leading-10 text-[#0d1b52]">
          {question.prompt.split(/\{\{(\d+)\}\}/).map((part, i) => {
            if (i % 2 === 0) return <span key={i}>{part}</span>;
            const index = Number(part);
            const blank = question.blanks!.find((b) => b.index === index);
            if (!blank) return null;
            const current = value.blanks?.find((b) => b.index === index)?.value ?? "";
            const put = (text: string) => set({ blanks: [...(value.blanks ?? []).filter((b) => b.index !== index), { index, value: text }] });
            return blank.choices ? (
              <select key={i} aria-label={`Blank ${index}`} className={cn(INPUT, "mx-1")} value={current} disabled={disabled} onChange={(e) => put(e.target.value)}>
                <option value="">Choose…</option>
                {blank.choices.map((c) => (
                  <option key={c}>{c}</option>
                ))}
              </select>
            ) : (
              <input key={i} aria-label={`Blank ${index}`} className={cn(INPUT, "mx-1 w-40")} value={current} disabled={disabled} maxLength={200} onChange={(e) => put(e.target.value)} />
            );
          })}
        </p>
      )}

      {question.type === "matching_ordering" && question.items && (
        <ol className="space-y-2">
          {(value.orderedIds ?? question.items.map((i) => i.id)).map((id, position, order) => {
            const move = (by: number) => {
              const next = [...order];
              next.splice(position, 1);
              next.splice(position + by, 0, id);
              set({ orderedIds: next });
            };
            const text = question.items!.find((i) => i.id === id)?.text;
            return (
              <li key={id} className="flex items-center gap-2 rounded-md border border-[#dbe3f3] p-2 text-[#0d1b52]">
                <span className="w-6 text-sm text-[#5b6786]">{position + 1}.</span>
                <span className="flex-1">{text}</span>
                <button type="button" className="rounded p-1 hover:bg-[#eef3ff] disabled:opacity-30" aria-label={`Move ${text} up`} disabled={disabled || position === 0} onClick={() => move(-1)}>
                  <ArrowUp className="h-4 w-4" />
                </button>
                <button type="button" className="rounded p-1 hover:bg-[#eef3ff] disabled:opacity-30" aria-label={`Move ${text} down`} disabled={disabled || position === order.length - 1} onClick={() => move(1)}>
                  <ArrowDown className="h-4 w-4" />
                </button>
              </li>
            );
          })}
        </ol>
      )}

      {question.type === "matching_ordering" &&
        question.left?.map((left) => (
          <label key={left.id} className="grid items-center gap-2 sm:grid-cols-2">
            <span className="text-[#0d1b52]">{left.text}</span>
            <select
              className={INPUT}
              disabled={disabled}
              value={value.pairs?.find((p) => p.leftId === left.id)?.rightId ?? ""}
              onChange={(e) => set({ pairs: [...(value.pairs ?? []).filter((p) => p.leftId !== left.id), { leftId: left.id, rightId: e.target.value }] })}
            >
              <option value="">Match with…</option>
              {question.right!.map((r) => (
                <option key={r.id} value={r.id}>
                  {r.text}
                </option>
              ))}
            </select>
          </label>
        ))}

      {question.type === "written_descriptive" && (
        <div className="space-y-2">
          {question.rubric && (
            <ul className="text-sm text-[#5b6786]">
              {question.rubric.map((c) => (
                <li key={c.criterion}>
                  <b>{c.criterion}</b> ({c.maxPoints} pt){c.description ? `: ${c.description}` : ""}
                </li>
              ))}
            </ul>
          )}
          <textarea aria-label={`Written answer to question ${number}`} rows={8} className={cn(INPUT, "w-full")} value={value.text ?? ""} disabled={disabled} maxLength={20000} onChange={(e) => set({ text: e.target.value })} />
          <p className={cn("text-xs", wordCount(value.text) < (question.minWords ?? 0) ? "text-[#b45309]" : "text-[#5b6786]")}>
            {wordCount(value.text)} words{question.minWords ? ` (at least ${question.minWords})` : ""}
          </p>
          <div className="flex flex-wrap items-center gap-3 text-sm">
            {attachment && (
              <a className="inline-flex items-center gap-1 text-[#1a5cff] underline" href={attachment.url} target="_blank" rel="noreferrer">
                <Paperclip className="h-4 w-4" /> {attachment.name}
              </a>
            )}
            {question.allowAttachment && onAttach && (
              <label className="inline-flex cursor-pointer items-center gap-1.5 text-[#1a3fb8]">
                <Paperclip className="h-4 w-4" /> {attachment ? "Replace file" : "Attach a PDF or image (10 MB)"}
                <input
                  type="file"
                  className="sr-only"
                  accept=".pdf,.png,.jpg,.jpeg,.webp"
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    e.target.value = "";
                    if (file) onAttach(file);
                  }}
                />
              </label>
            )}
          </div>
        </div>
      )}
    </fieldset>
  );
}
