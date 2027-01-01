/** La dernière page lue, dans le navigateur : écrite à chaque étape ouverte, relue par l'accueil. */
import { lessons } from '../steps/registry';
import type { Tab } from '../steps/types';
import { LAST_READ_KEY, readLast, writeLast, type LastRead } from './lastRead';

/** `localStorage` peut être refusé (navigation privée stricte) : l'accueil garde alors « Commencer ». */
function stored(): string | null {
  try {
    return window.localStorage.getItem(LAST_READ_KEY);
  } catch {
    return null;
  }
}

export const lastRead = $state<{ page?: LastRead }>({ page: readLast(stored(), lessons) });

/** Une étape d'une leçon vient d'être ouverte. */
export function noteRead(lessonId: string, tab: Tab) {
  const raw = writeLast(lessonId, tab);
  lastRead.page = readLast(raw, lessons);
  try {
    window.localStorage.setItem(LAST_READ_KEY, raw);
  } catch {
    // Pas d'enregistrement possible : « Continuer » vaut pour cette visite seulement.
  }
}
