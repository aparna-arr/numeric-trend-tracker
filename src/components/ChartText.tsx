import { Platform } from 'react-native';
import { Text, type TextProps } from 'react-native-svg';
import { useTextSize } from '../lib/textSize.tsx';

/** SVG text uses the system font on phones already; browsers fall back to a serif unless told. */
export function ChartText({ size = 11, ...props }: TextProps & { size?: number }) {
  const { chart } = useTextSize();
  return <Text fontFamily={Platform.OS === 'web' ? 'system-ui, sans-serif' : undefined} fontSize={chart(size)} {...props} />;
}
