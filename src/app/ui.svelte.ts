/** État d'interface partagé entre les étapes. */
import type { Tab } from './tabs';

/** Le panneau Réglages (en bas de page) reste ouvert ou replié d'une leçon à l'autre. */
export const settingsDrawer = $state({ open: false });

/** L'onglet courant de la leçon, choisi depuis le menu « Étape » de l'en-tête. */
export const lesson = $state<{ tab: Tab }>({ tab: 'concept' });
