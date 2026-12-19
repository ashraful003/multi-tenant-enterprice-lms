export interface RuleLike {
  courseId: string;
  isMandatory: boolean;
  dueDays: number | null;
}

/** Several rules may point at one course: mandatory wins, and the tightest deadline wins. */
export function mergeRules<T extends RuleLike>(rules: T[]): T[] {
  const byCourse = new Map<string, T>();
  for (const rule of rules) {
    const seen = byCourse.get(rule.courseId);
    if (!seen) {
      byCourse.set(rule.courseId, { ...rule });
      continue;
    }
    seen.isMandatory = seen.isMandatory || rule.isMandatory;
    const days = [seen.dueDays, rule.dueDays].filter((d): d is number => d !== null);
    seen.dueDays = days.length ? Math.min(...days) : null;
  }
  return [...byCourse.values()];
}

/** Splits CSV text into rows of fields; fields may be quoted and contain commas or newlines. */
export function parseCsv(text: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let field = '';
  let quoted = false;
  for (let i = 0; i < text.length; i++) {
    const char = text[i];
    if (quoted) {
      if (char === '"' && text[i + 1] === '"') field += text[++i];
      else if (char === '"') quoted = false;
      else field += char;
    } else if (char === '"') quoted = true;
    else if (char === ',') {
      row.push(field);
      field = '';
    } else if (char === '\n' || char === '\r') {
      if (char === '\r' && text[i + 1] === '\n') i++;
      row.push(field);
      rows.push(row);
      row = [];
      field = '';
    } else field += char;
  }
  if (field || row.length) rows.push([...row, field]);
  return rows.filter((r) => r.some((value) => value.trim()));
}
