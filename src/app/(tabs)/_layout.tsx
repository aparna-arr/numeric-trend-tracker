import Ionicons from '@expo/vector-icons/Ionicons';
import { Tabs } from 'expo-router';
import type { ComponentProps } from 'react';
import type { ColorValue } from 'react-native';
import { useTheme } from '../../lib/theme.ts';

const icon = (name: ComponentProps<typeof Ionicons>['name']) =>
  function TabIcon({ color }: { color: ColorValue }) {
    return <Ionicons name={name} size={23} color={color as string} />;
  };

export default function TabsLayout() {
  const theme = useTheme();
  return (
    <Tabs screenOptions={{ headerShadowVisible: false, headerTitleAlign: 'left', headerTitleStyle: { fontSize: 26, fontWeight: '700' }, tabBarActiveTintColor: theme.text, tabBarInactiveTintColor: theme.muted }}>
      <Tabs.Screen name="index" options={{ title: 'Today', tabBarIcon: icon('today-outline') }} />
      <Tabs.Screen name="compare" options={{ title: 'Compare', tabBarIcon: icon('git-compare-outline') }} />
      <Tabs.Screen name="settings" options={{ title: 'Your data', tabBarIcon: icon('folder-open-outline') }} />
    </Tabs>
  );
}
