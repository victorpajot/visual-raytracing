/** La dernière page lue : ce que l'accueil relit pour proposer « Continuer ». */
import { expect, test } from 'vitest';
import { lessons } from '../src/steps/registry';
import { readLast, writeLast } from '../src/app/lastRead';

test('sans rien de gardé, ou avec un contenu illisible, il n’y a rien à continuer', () => {
  for (const raw of [null, '', '{pas du json', '42', 'null']) expect(readLast(raw, lessons)).toBeUndefined();
});

test('la leçon et l’étape gardées sont retrouvées, leçon bonus comprise', () => {
  const last = readLast(writeLast('metal', 'practice'), lessons);
  expect(last?.lesson.id).toBe('metal');
  expect(last?.tab).toBe('practice');
  expect(readLast(writeLast('osl', 'render'), lessons)?.tab).toBe('render');
});

test('une leçon qui n’existe plus : rien à continuer ; une étape que la leçon n’a pas : sa première étape', () => {
  expect(readLast(writeLast('disparue', 'concept'), lessons)).toBeUndefined();
  expect(readLast(writeLast('metal', 'inconnue'), lessons)?.tab).toBe('concept');
  // La leçon 1 n'a pas d'onglet Formule.
  expect(readLast(writeLast('grille', 'formula'), lessons)?.tab).toBe('concept');
});
