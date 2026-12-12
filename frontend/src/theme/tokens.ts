/**
 * Design tokens: the only place colors, sizes and spacing are defined.
 * Screens and components read these instead of hard-coding values.
 */

export interface Colors {
  background: string;
  surface: string;
  text: string;
  muted: string;
  primary: string;
  /** Text/icon color on top of a primary button. */
  onPrimary: string;
  warning: string;
  danger: string;
  border: string;
}

export const lightColors: Colors = {
  background: '#F7F8F7',
  surface: '#FFFFFF',
  text: '#17211C',
  muted: '#5C6961',
  primary: '#1F6F4A',
  onPrimary: '#FFFFFF',
  warning: '#8F5600',
  danger: '#B3261E',
  border: '#E1E6E3',
};

export const darkColors: Colors = {
  background: '#101412',
  surface: '#1A201D',
  text: '#EDF2EF',
  muted: '#A3B0A8',
  primary: '#6FCF9F',
  // On dark mode, text on a primary button uses the dark background so it stays readable.
  onPrimary: '#101412',
  warning: '#F0B458',
  danger: '#FF8A80',
  border: '#2A322E',
};

export const fontSize = { title: 28, body: 17, secondary: 14 } as const;

export const spacing = { xs: 4, sm: 8, md: 12, lg: 16, xl: 24, xxl: 32 } as const;

export const radius = { row: 12, sheet: 24 } as const;

/** Smallest comfortable touch target. */
export const touch = 48;
