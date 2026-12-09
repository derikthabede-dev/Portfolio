import { GraphTheme, ThemeKey } from '../types';
import { circuitTheme } from './circuit';
import { constellationTheme } from './constellation';
import { holoTheme } from './holo';
import { orbitalTheme } from './orbital';
import { quantumTheme } from './quantum';

/** All available looks, in the order they appear in the admin "Look" menu. */
export const THEMES: readonly GraphTheme[] = [quantumTheme, constellationTheme, orbitalTheme, holoTheme, circuitTheme];

export const DEFAULT_THEME: ThemeKey = 'quantum';

/** Finds a look by its key; falls back to Quantum Sphere if the key is unknown. */
export function themeFor(key: string | null | undefined): GraphTheme {
  return THEMES.find(theme => theme.key === key) ?? quantumTheme;
}