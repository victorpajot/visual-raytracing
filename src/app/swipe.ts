/**
 * Balayage horizontal au doigt (mobile) : gauche = suivant, droite = précédent.
 * Ignoré quand le geste commence sur un élément qui a besoin du glisser horizontal
 * (vue 3D, curseurs, code ou formule qui défilent en largeur). Le rendu (canvas marqué
 * `data-swipe`) laisse passer : il ne réagit qu'au clic.
 */
const MIN_DX = 60;
const MAX_MS = 700;

function blocked(target: EventTarget | null, root: HTMLElement): boolean {
  let el = target instanceof Element ? target : null;
  if (el?.closest('canvas:not([data-swipe]), input, textarea, select, [data-no-swipe]')) return true;
  while (el && el !== root) {
    if (el instanceof HTMLElement && el.scrollWidth > el.clientWidth + 1) {
      const ox = getComputedStyle(el).overflowX;
      if (ox === 'auto' || ox === 'scroll') return true;
    }
    el = el.parentElement;
  }
  return false;
}

export function swipe(node: HTMLElement, handlers: { left: () => void; right: () => void }) {
  let h = handlers;
  let start: { x: number; y: number; t: number } | null = null;
  const down = (e: TouchEvent) => {
    start = e.touches.length === 1 && !blocked(e.target, node) ? { x: e.touches[0].clientX, y: e.touches[0].clientY, t: e.timeStamp } : null;
  };
  const up = (e: TouchEvent) => {
    if (!start) return;
    const p = e.changedTouches[0];
    const dx = p.clientX - start.x;
    const dy = p.clientY - start.y;
    const quick = e.timeStamp - start.t < MAX_MS;
    start = null;
    if (!quick || Math.abs(dx) < MIN_DX || Math.abs(dx) < 1.8 * Math.abs(dy)) return;
    if (dx < 0) h.left();
    else h.right();
  };
  const cancel = () => (start = null);
  node.addEventListener('touchstart', down, { passive: true });
  node.addEventListener('touchend', up, { passive: true });
  node.addEventListener('touchcancel', cancel, { passive: true });
  return {
    update(next: typeof handlers) {
      h = next;
    },
    destroy() {
      node.removeEventListener('touchstart', down);
      node.removeEventListener('touchend', up);
      node.removeEventListener('touchcancel', cancel);
    },
  };
}

/** Arrivée par un balayage vers la droite : la leçon précédente s'ouvre sur son dernier onglet. */
export const entry = { atEnd: false };
