import { useColorScheme } from 'react-native';
import { useSettings } from '../stores/settings';
import { Colors, darkColors, lightColors } from './tokens';

export interface Theme {
  colors: Colors;
  dark: boolean;
}

/** Current colors, following the user's choice or the phone's setting. */
export function useTheme(): Theme {
  const system = useColorScheme();
  const preference = useSettings((s) => s.theme);
  const dark = preference === 'system' ? system === 'dark' : preference === 'dark';
  return { colors: dark ? darkColors : lightColors, dark };
}
