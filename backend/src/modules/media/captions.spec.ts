import { captionsVtt, sentences } from './captions';

describe('captions', () => {
  it('splits English and Bangla sentences', () => {
    expect(sentences('Wear a helmet.  Check it daily!\nহেলমেট পরুন। ধন্যবাদ।')).toEqual([
      'Wear a helmet.',
      'Check it daily!',
      'হেলমেট পরুন।',
      'ধন্যবাদ।',
    ]);
  });

  it('times cues in proportion to length and ends at the duration', () => {
    const vtt = captionsVtt('Aaaa. Bbbbbbbbbbbbbb.', 10);
    expect(vtt).toContain('00:00:00.000 --> 00:00:02.500\nAaaa.');
    expect(vtt).toContain('00:00:02.500 --> 00:00:10.000\nBbbbbbbbbbbbbb.');
  });
});
