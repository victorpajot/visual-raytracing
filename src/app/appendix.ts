/** Les pages rangées dans « Annexes », dans l'ordre : la méthode, les opérations, les flottants, la leçon bonus OSL. */
import type { UiKey } from './i18n.svelte';
import { FLOATS, METHOD, OPERATIONS, OSL } from './router.svelte';

export const APPENDIX_PAGES: { id: string; symbol: string; title: UiKey; text: 'method' | 'operations' | 'floats' | 'osl' }[] = [
  { id: METHOD, symbol: '?', title: 'method', text: 'method' },
  { id: OPERATIONS, symbol: '∑', title: 'operationsTitle', text: 'operations' },
  { id: FLOATS, symbol: '≈', title: 'floats', text: 'floats' },
  { id: OSL, symbol: '◐', title: 'osl', text: 'osl' },
];
