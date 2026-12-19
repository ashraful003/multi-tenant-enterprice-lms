"use client";

import { useState } from "react";
import { Plus, Trash2 } from "lucide-react";
import { lms } from "@/lib/lmsClient";
import { cn } from "@/lib/utils";
import type { Criterion, QuestionType } from "@/components/lms/quiz/types";
import { field, outline, primary } from "./types";

/** A quiz as the training API gives it to a trainer, answers included. */
export interface TrainerQuiz {
  id: string;
  segmentId: string | null;
  title: string;
  passThresholdPct: number;
  maxAttempts: number;
  retryCooldownMin: number;
  timeLimitSec: number | null;
  isBlockingGate: boolean;
  writtenGatePolicy: string;
  remediationMode: string;
  questionsToSample: number | null;
  shuffleQuestions: boolean;
  shuffleOptions: boolean;
  questions: TrainerQuestion[];
}

interface TrainerQuestion {
  type: QuestionType;
  prompt: string;
  points?: number;
  explanation?: string;
  options?: { id: string; text: string }[];
  correctOptionId?: string;
  correctOptionIds?: string[];
  partialCredit?: boolean;
  correctBoolean?: boolean;
  acceptedValues?: string[];
  caseSensitive?: boolean;
  regex?: string;
  blanks?: { index: number; acceptedValues: string[]; choices?: string[] }[];
  pairs?: { left: string; right: string }[];
  items?: string[];
  rubric?: Criterion[];
  minWords?: number;
  allowAttachment?: boolean;
}

/** The question while it is being typed: lists stay as text until saving. */
interface Draft extends Omit<TrainerQuestion, "acceptedValues" | "items" | "blanks"> {
  key: number;
  acceptedText: string;
  itemsText: string;
  ordering: boolean;
  blankText: Record<number, { accepted: string; choices: string }>;
}

const TYPE_LABELS: Record<QuestionType, string> = {
  mcq_single: "Multiple choice (one answer)",
  mcq_multi: "Multiple choice (several answers)",
  true_false: "True or false",
  short_answer: "Short answer",
  fill_in_blank: "Fill in the blanks",
  matching_ordering: "Matching or ordering",
  written_descriptive: "Written answer (trainer marks it)",
};

let nextKey = 1;
const lines = (text: string) => text.split("\n").map((l) => l.trim()).filter(Boolean);
const blankNumbers = (prompt: string) => Array.from(new Set(Array.from(prompt.matchAll(/\{\{(\d+)\}\}/g), (m) => Number(m[1])))).sort((a, b) => a - b);

function toDraft(q: Partial<TrainerQuestion>): Draft {
  const type = q.type ?? "mcq_single";
  return {
    ...q,
    key: nextKey++,
    type,
    prompt: q.prompt ?? "",
    options: q.options ?? [
      { id: "a", text: "" },
      { id: "b", text: "" },
    ],
    pairs: q.pairs ?? [
      { left: "", right: "" },
      { left: "", right: "" },
    ],
    rubric: q.rubric ?? [{ criterion: "", maxPoints: 5 }],
    acceptedText: (q.acceptedValues ?? []).join("\n"),
    itemsText: (q.items ?? []).join("\n"),
    ordering: !!q.items,
    blankText: Object.fromEntries((q.blanks ?? []).map((b) => [b.index, { accepted: b.acceptedValues.join("\n"), choices: (b.choices ?? []).join("\n") }])),
  };
}

/** Only the fields the question's type uses are sent. */
function fromDraft(d: Draft): TrainerQuestion {
  const base = { type: d.type, prompt: d.prompt, explanation: d.explanation || undefined, points: d.type === "written_descriptive" ? undefined : (d.points ?? 1) };
  const options = d.options!.filter((o) => o.text.trim());
  switch (d.type) {
    case "mcq_single":
      return { ...base, options, correctOptionId: d.correctOptionId };
    case "mcq_multi":
      return { ...base, options, correctOptionIds: (d.correctOptionIds ?? []).filter((id) => options.some((o) => o.id === id)), partialCredit: !!d.partialCredit };
    case "true_false":
      return { ...base, correctBoolean: d.correctBoolean };
    case "short_answer":
      return { ...base, acceptedValues: lines(d.acceptedText), caseSensitive: !!d.caseSensitive, regex: d.regex || undefined };
    case "fill_in_blank":
      return {
        ...base,
        caseSensitive: !!d.caseSensitive,
        blanks: blankNumbers(d.prompt).map((index) => ({ index, acceptedValues: lines(d.blankText[index]?.accepted ?? ""), choices: lines(d.blankText[index]?.choices ?? "") })),
      };
    case "matching_ordering":
      return d.ordering ? { ...base, items: lines(d.itemsText) } : { ...base, pairs: d.pairs!.filter((p) => p.left.trim() && p.right.trim()) };
    case "written_descriptive":
      return { ...base, rubric: d.rubric!.filter((c) => c.criterion.trim()), minWords: d.minWords ?? 0, allowAttachment: !!d.allowAttachment };
  }
}

const area = cn(field, "h-auto w-full py-1.5");
const small = "flex items-center gap-1.5 text-sm text-[#3d4b6b]";

function QuestionForm({ draft, locked, onChange, onRemove, number }: { draft: Draft; number: number; locked: boolean; onChange: (next: Draft) => void; onRemove: () => void }) {
  const set = (part: Partial<Draft>) => onChange({ ...draft, ...part });
  const multi = draft.type === "mcq_multi";
  const freeId = () => "abcdefghijklmnopqrst".split("").find((c) => !draft.options!.some((o) => o.id === c))!;

  return (
    <li className="space-y-2 rounded-lg border border-[#e3e9f5] bg-[#fafbff] p-3">
      <fieldset disabled={locked} className="space-y-2">
        <div className="flex flex-wrap items-center gap-2">
          <b className="text-[#0d1b52]">Question {number}</b>
          <select aria-label={`Type of question ${number}`} className={field} value={draft.type} onChange={(e) => set({ type: e.target.value as QuestionType })}>
            {Object.entries(TYPE_LABELS).map(([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </select>
          {draft.type !== "written_descriptive" && (
            <label className={small}>
              Points
              <input type="number" min={1} max={100} className={cn(field, "w-20")} value={draft.points ?? 1} onChange={(e) => set({ points: Number(e.target.value) })} />
            </label>
          )}
          <button type="button" className="ml-auto p-1 disabled:opacity-30" aria-label={`Remove question ${number}`} onClick={onRemove}>
            <Trash2 className="h-4 w-4 text-[#c62828]" />
          </button>
        </div>
        <textarea
          aria-label={`Text of question ${number}`}
          rows={2}
          className={area}
          placeholder={draft.type === "fill_in_blank" ? "Write the sentence and put {{1}}, {{2}} where the blanks go" : "Question"}
          value={draft.prompt}
          onChange={(e) => set({ prompt: e.target.value })}
        />

        {(draft.type === "mcq_single" || multi) && (
          <div className="space-y-1.5">
            {draft.options!.map((option, i) => (
              <div key={option.id} className="flex items-center gap-2">
                <input
                  type={multi ? "checkbox" : "radio"}
                  name={`correct-${draft.key}`}
                  aria-label={`Option ${i + 1} is correct`}
                  checked={multi ? (draft.correctOptionIds ?? []).includes(option.id) : draft.correctOptionId === option.id}
                  onChange={(e) => {
                    if (!multi) return set({ correctOptionId: option.id });
                    const current = draft.correctOptionIds ?? [];
                    set({ correctOptionIds: e.target.checked ? [...current, option.id] : current.filter((id) => id !== option.id) });
                  }}
                />
                <input aria-label={`Text of option ${i + 1}`} className={cn(field, "flex-1")} placeholder={`Option ${i + 1}`} value={option.text} onChange={(e) => set({ options: draft.options!.map((o) => (o.id === option.id ? { ...o, text: e.target.value } : o)) })} />
                <button type="button" className="p-1 disabled:opacity-30" aria-label={`Remove option ${i + 1}`} disabled={draft.options!.length <= 2} onClick={() => set({ options: draft.options!.filter((o) => o.id !== option.id) })}>
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            ))}
            <div className="flex flex-wrap gap-3">
              <button type="button" className="text-sm font-medium text-[#1a3fb8]" disabled={draft.options!.length >= 20} onClick={() => set({ options: [...draft.options!, { id: freeId(), text: "" }] })}>
                + Add option
              </button>
              {multi && (
                <label className={small}>
                  <input type="checkbox" checked={!!draft.partialCredit} onChange={(e) => set({ partialCredit: e.target.checked })} /> Part marks
                </label>
              )}
            </div>
          </div>
        )}

        {draft.type === "true_false" && (
          <div className="flex gap-4">
            {[true, false].map((v) => (
              <label key={String(v)} className={small}>
                <input type="radio" name={`truth-${draft.key}`} checked={draft.correctBoolean === v} onChange={() => set({ correctBoolean: v })} /> The statement is {v ? "true" : "false"}
              </label>
            ))}
          </div>
        )}

        {draft.type === "short_answer" && (
          <div className="space-y-1.5">
            <textarea aria-label="Accepted answers" rows={2} className={area} placeholder="Accepted answers, one per line" value={draft.acceptedText} onChange={(e) => set({ acceptedText: e.target.value })} />
            <div className="flex flex-wrap items-center gap-3">
              <label className={small}>
                <input type="checkbox" checked={!!draft.caseSensitive} onChange={(e) => set({ caseSensitive: e.target.checked })} /> Capitals matter
              </label>
              <input aria-label="Pattern" className={cn(field, "w-72")} placeholder="Or a pattern (regular expression)" value={draft.regex ?? ""} onChange={(e) => set({ regex: e.target.value })} />
            </div>
          </div>
        )}

        {draft.type === "fill_in_blank" && (
          <div className="space-y-2">
            {blankNumbers(draft.prompt).map((index) => {
              const blank = draft.blankText[index] ?? { accepted: "", choices: "" };
              const put = (part: Partial<typeof blank>) => set({ blankText: { ...draft.blankText, [index]: { ...blank, ...part } } });
              return (
                <div key={index} className="grid gap-2 sm:grid-cols-2">
                  <textarea aria-label={`Accepted answers for blank ${index}`} rows={2} className={area} placeholder={`Blank ${index}: accepted answers, one per line`} value={blank.accepted} onChange={(e) => put({ accepted: e.target.value })} />
                  <textarea aria-label={`Drop-down choices for blank ${index}`} rows={2} className={area} placeholder="Drop-down choices, one per line (leave empty to type)" value={blank.choices} onChange={(e) => put({ choices: e.target.value })} />
                </div>
              );
            })}
            <label className={small}>
              <input type="checkbox" checked={!!draft.caseSensitive} onChange={(e) => set({ caseSensitive: e.target.checked })} /> Capitals matter
            </label>
          </div>
        )}

        {draft.type === "matching_ordering" && (
          <div className="space-y-2">
            <div className="flex gap-4">
              <label className={small}>
                <input type="radio" name={`mode-${draft.key}`} checked={!draft.ordering} onChange={() => set({ ordering: false })} /> Match pairs
              </label>
              <label className={small}>
                <input type="radio" name={`mode-${draft.key}`} checked={draft.ordering} onChange={() => set({ ordering: true })} /> Put steps in order
              </label>
            </div>
            {draft.ordering ? (
              <textarea aria-label="Steps in the right order" rows={4} className={area} placeholder="Steps in the right order, one per line" value={draft.itemsText} onChange={(e) => set({ itemsText: e.target.value })} />
            ) : (
              <div className="space-y-1.5">
                {draft.pairs!.map((pair, i) => (
                  <div key={i} className="flex gap-2">
                    <input aria-label={`Left side of pair ${i + 1}`} className={cn(field, "flex-1")} value={pair.left} onChange={(e) => set({ pairs: draft.pairs!.map((p, x) => (x === i ? { ...p, left: e.target.value } : p)) })} />
                    <input aria-label={`Right side of pair ${i + 1}`} className={cn(field, "flex-1")} value={pair.right} onChange={(e) => set({ pairs: draft.pairs!.map((p, x) => (x === i ? { ...p, right: e.target.value } : p)) })} />
                  </div>
                ))}
                <button type="button" className="text-sm font-medium text-[#1a3fb8]" onClick={() => set({ pairs: [...draft.pairs!, { left: "", right: "" }] })}>
                  + Add pair
                </button>
              </div>
            )}
          </div>
        )}

        {draft.type === "written_descriptive" && (
          <div className="space-y-1.5">
            {draft.rubric!.map((c, i) => {
              const put = (part: Partial<Criterion>) => set({ rubric: draft.rubric!.map((r, x) => (x === i ? { ...r, ...part } : r)) });
              return (
                <div key={i} className="flex flex-wrap gap-2">
                  <input aria-label={`Criterion ${i + 1}`} className={cn(field, "min-w-[180px] flex-1")} placeholder="What is marked" value={c.criterion} onChange={(e) => put({ criterion: e.target.value })} />
                  <input aria-label={`Points for criterion ${i + 1}`} type="number" min={1} max={100} className={cn(field, "w-20")} value={c.maxPoints} onChange={(e) => put({ maxPoints: Number(e.target.value) })} />
                  <input aria-label={`Guidance for criterion ${i + 1}`} className={cn(field, "min-w-[180px] flex-1")} placeholder="Guidance (optional)" value={c.description ?? ""} onChange={(e) => put({ description: e.target.value || undefined })} />
                </div>
              );
            })}
            <div className="flex flex-wrap items-center gap-3">
              <button type="button" className="text-sm font-medium text-[#1a3fb8]" onClick={() => set({ rubric: [...draft.rubric!, { criterion: "", maxPoints: 5 }] })}>
                + Add criterion
              </button>
              <label className={small}>
                At least
                <input type="number" min={0} max={2000} className={cn(field, "w-20")} value={draft.minWords ?? 0} onChange={(e) => set({ minWords: Number(e.target.value) })} />
                words
              </label>
              <label className={small}>
                <input type="checkbox" checked={!!draft.allowAttachment} onChange={(e) => set({ allowAttachment: e.target.checked })} /> Allow a file
              </label>
            </div>
          </div>
        )}

        <input aria-label={`Explanation for question ${number}`} className={cn(field, "w-full")} placeholder="Explanation shown after passing (optional)" value={draft.explanation ?? ""} onChange={(e) => set({ explanation: e.target.value })} />
      </fieldset>
    </li>
  );
}

/**
 * Creates or edits one quiz: a checkpoint on a segment, or a module's final exam.
 * `path` is where the training API saves it; `quiz` is what is there now.
 */
export function QuizEditor({ path, quiz, final, locked, defaultTitle, notify, onSaved }: { path: string; quiz?: TrainerQuiz; final?: boolean; locked: boolean; defaultTitle: string; notify: (text: string, ok?: boolean) => void; onSaved: () => void }) {
  const [settings, setSettings] = useState(() => ({
    title: quiz?.title ?? defaultTitle,
    passThresholdPct: quiz?.passThresholdPct ?? 70,
    maxAttempts: quiz?.maxAttempts ?? 3,
    retryCooldownMin: quiz?.retryCooldownMin ?? 10,
    timeLimitMin: quiz?.timeLimitSec ? quiz.timeLimitSec / 60 : "",
    isBlockingGate: quiz?.isBlockingGate ?? true,
    writtenGatePolicy: quiz?.writtenGatePolicy ?? "defer_to_certificate_gate",
    remediationMode: quiz?.remediationMode ?? "none",
    questionsToSample: (quiz?.questionsToSample ?? "") as number | "",
    shuffleQuestions: quiz?.shuffleQuestions ?? true,
    shuffleOptions: quiz?.shuffleOptions ?? true,
  }));
  const [questions, setQuestions] = useState<Draft[]>(() => (quiz?.questions ?? [{}]).map(toDraft));
  const [busy, setBusy] = useState(false);
  const set = (part: Partial<typeof settings>) => setSettings((s) => ({ ...s, ...part }));
  const hasWritten = questions.some((q) => q.type === "written_descriptive");

  const run = async (work: () => Promise<unknown>, done: string) => {
    setBusy(true);
    try {
      await work();
      notify(done);
      onSaved();
    } catch (e) {
      notify((e as Error).message, false);
    }
    setBusy(false);
  };

  const save = () => {
    const { timeLimitMin, questionsToSample, ...rest } = settings;
    run(
      () =>
        lms(path, {
          method: "PUT",
          body: {
            ...rest,
            timeLimitSec: timeLimitMin ? Math.round(Number(timeLimitMin) * 60) : null,
            questionsToSample: questionsToSample || null,
            questions: questions.map(fromDraft),
          },
        }),
      "Quiz saved.",
    );
  };

  const num = (label: string, value: number | string, key: keyof typeof settings, extra: React.InputHTMLAttributes<HTMLInputElement>) => (
    <label className={small}>
      {label}
      <input type="number" className={cn(field, "w-24")} disabled={locked} value={value} onChange={(e) => set({ [key]: e.target.value === "" ? "" : Number(e.target.value) })} {...extra} />
    </label>
  );

  return (
    <div className="space-y-3 rounded-lg border border-[#cfd9ee] bg-white p-3">
      <input aria-label="Quiz title" className={cn(field, "w-full font-semibold")} disabled={locked} value={settings.title} onChange={(e) => set({ title: e.target.value })} />
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
        {num("Pass mark %", settings.passThresholdPct, "passThresholdPct", { min: 1, max: 100 })}
        {num("Attempts", settings.maxAttempts, "maxAttempts", { min: 1, max: 20 })}
        {num("Wait between tries (min)", settings.retryCooldownMin, "retryCooldownMin", { min: 0 })}
        {num("Time limit (min)", settings.timeLimitMin, "timeLimitMin", { min: 1, step: 0.5, placeholder: "none" })}
        {num("Ask only", settings.questionsToSample, "questionsToSample", { min: 1, placeholder: "all" })}
        {!final && (
          <label className={small}>
            <input type="checkbox" disabled={locked} checked={settings.isBlockingGate} onChange={(e) => set({ isBlockingGate: e.target.checked })} /> Must pass before the next segment
          </label>
        )}
        <label className={small}>
          <input type="checkbox" disabled={locked} checked={settings.shuffleQuestions} onChange={(e) => set({ shuffleQuestions: e.target.checked })} /> Mix questions
        </label>
        <label className={small}>
          <input type="checkbox" disabled={locked} checked={settings.shuffleOptions} onChange={(e) => set({ shuffleOptions: e.target.checked })} /> Mix options
        </label>
        {!final && (
          <label className={small}>
            After a failed try
            <select className={field} disabled={locked} value={settings.remediationMode} onChange={(e) => set({ remediationMode: e.target.value })}>
              <option value="none">Just try again</option>
              <option value="rewatch_segment_on_fail">Watch the segment again first</option>
            </select>
          </label>
        )}
        {hasWritten && !final && (
          <label className={small}>
            While written answers wait
            <select className={field} disabled={locked} value={settings.writtenGatePolicy} onChange={(e) => set({ writtenGatePolicy: e.target.value })}>
              <option value="defer_to_certificate_gate">Let the learner carry on; hold the certificate</option>
              <option value="block_until_graded">Block the next segment until marked</option>
            </select>
          </label>
        )}
      </div>

      <ol className="space-y-2">
        {questions.map((draft, i) => (
          <QuestionForm
            key={draft.key}
            draft={draft}
            number={i + 1}
            locked={locked}
            onChange={(next) => setQuestions((all) => all.map((q) => (q.key === next.key ? next : q)))}
            onRemove={() => setQuestions((all) => all.filter((q) => q.key !== draft.key))}
          />
        ))}
      </ol>

      {!locked && (
        <div className="flex flex-wrap gap-2">
          <button type="button" className={outline} onClick={() => setQuestions((all) => [...all, toDraft({})])}>
            <Plus className="h-4 w-4" /> Add question
          </button>
          <button type="button" className={primary} disabled={busy || !questions.length} onClick={save}>
            Save quiz
          </button>
          {quiz && (
            <button type="button" className="text-sm text-[#c62828] hover:underline" disabled={busy} onClick={() => window.confirm(`Delete the quiz "${quiz.title}"?`) && run(() => lms(path, { method: "DELETE" }), "Quiz deleted.")}>
              Delete quiz
            </button>
          )}
        </div>
      )}
    </div>
  );
}
