import { describe, expect, it } from 'vitest';
import { localizedSource, parsePython } from '../src/app/python';
import { steps } from '../src/steps/registry';
import { LOCALES } from '../src/steps/types';

const SRC = `#fr Bonjour
#en Hello
x = 1
# @reprise 1
y = "a # pas un commentaire"
# @fin
`;

describe('extraits Python affichés', () => {
  it('garde la langue courante et replie les reprises', () => {
    const blocks = parsePython(SRC, 'fr');
    expect(blocks.map((b) => b.kind)).toEqual(['code', 'reprise']);
    const text = (b: (typeof blocks)[number]) => b.lines.map((l) => l.map((t) => t.text).join(''));
    expect(text(blocks[0])).toEqual(['# Bonjour', 'x = 1']);
    expect(blocks[1]).toMatchObject({ step: 1 });
    expect(blocks[1].lines[0].find((t) => t.kind === 'string')?.text).toBe('"a # pas un commentaire"');
    expect(localizedSource(SRC, 'en')).toBe('# Hello\nx = 1\ny = "a # pas un commentaire"');
  });

  for (const step of steps.filter((s) => s.python)) {
    it(`${step.id} : chaque commentaire existe dans toutes les langues`, () => {
      const src = step.python!.source;
      const count = (l: string) => src.split('\n').filter((x) => x.trimStart().startsWith(`#${l} `)).length;
      for (const l of LOCALES) expect(count(l), l).toBeGreaterThan(0);
      for (const l of LOCALES) expect(count(l), l).toBe(count(LOCALES[0]));
    });
  }
});
