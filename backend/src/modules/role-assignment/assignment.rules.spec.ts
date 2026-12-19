import { mergeRules, parseCsv } from './assignment.rules';

describe('auto-enrolment rules', () => {
  it('merges rules for one course: mandatory wins and the earliest deadline applies', () => {
    const merged = mergeRules([
      { courseId: 'a', isMandatory: false, dueDays: null },
      { courseId: 'a', isMandatory: true, dueDays: 30 },
      { courseId: 'a', isMandatory: false, dueDays: 7 },
      { courseId: 'b', isMandatory: false, dueDays: null },
    ]);
    expect(merged).toEqual([
      { courseId: 'a', isMandatory: true, dueDays: 7 },
      { courseId: 'b', isMandatory: false, dueDays: null },
    ]);
  });

  it('reads quoted CSV fields', () => {
    expect(parseCsv('email,full_name\r\na@x.com,"Rahim, A. ""RK"""\n\n')).toEqual([
      ['email', 'full_name'],
      ['a@x.com', 'Rahim, A. "RK"'],
    ]);
  });
});
