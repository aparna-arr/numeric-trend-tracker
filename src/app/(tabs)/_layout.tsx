import Ionicons from '@expo/vector-icons/Ionicons';
import { Tabs } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import type { ComponentProps } from 'react';
import type { ColorValue } from 'react-native';
import { useWide } from '../../lib/layout.ts';
import { useTextSize } from '../../lib/textSize.tsx';
import { useTheme } from '../../lib/theme.ts';

const icon = (name: ComponentProps<typeof Ionicons>['name']) =>
  function TabIcon({ color }: { color: ColorValue }) {
    return <Ionicons name={name} size={23} color={color as string} />;
  };

export default function TabsLayout() {
  const theme = useTheme();
  const { font, scale } = useTextSize();
  const wide = useWide();
  const insets = useSafeAreaInsets();
  return (
    <Tabs screenOptions={{ headerShadowVisible: false, headerTitleAlign: 'left', headerTitleStyle: { fontSize: font(26), fontWeight: '700' }, tabBarLabelStyle: { fontSize: font(wide ? 15 : 11) }, tabBarPosition: wide ? 'left' : 'bottom', tabBarLabelPosition: wide ? 'beside-icon' : 'below-icon', tabBarStyle: wide ? undefined : { height: 58 + (scale - 1) * 24 + insets.bottom }, tabBarActiveTintColor: wide ? theme.page : theme.text, tabBarActiveBackgroundColor: wide ? theme.text : undefined, tabBarInactiveTintColor: theme.muted }}>
      <Tabs.Screen name="index" options={{ title: 'Today', tabBarIcon: icon('today-outline') }} />
      <Tabs.Screen name="compare" options={{ title: 'Compare', tabBarIcon: icon('git-compare-outline') }} />
      <Tabs.Screen name="settings" options={{ title: 'Settings', tabBarIcon: icon('settings-outline') }} />
    </Tabs>
  );
}
