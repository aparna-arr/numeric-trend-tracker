import { Platform } from 'react-native';
import { Text, type TextProps } from 'react-native-svg';

/** SVG text uses the system font on phones already; browsers fall back to a serif unless told. */
export function ChartText(props: TextProps) {
  return <Text fontFamily={Platform.OS === 'web' ? 'system-ui, sans-serif' : undefined} fontSize={11} {...props} />;
}
