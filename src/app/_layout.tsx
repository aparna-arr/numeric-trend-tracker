import { DarkTheme, DefaultTheme, Stack, ThemeProvider } from 'expo-router';
import { SQLiteProvider } from 'expo-sqlite';
import { StatusBar } from 'expo-status-bar';
import { Text, View } from 'react-native';
import { DataProvider } from '../lib/data.tsx';
import { migrate } from '../lib/db.ts';
import { useTheme } from '../lib/theme.ts';

export default function RootLayout() {
  const theme = useTheme();
  const base = theme.dark ? DarkTheme : DefaultTheme;
  const navigation = {
    ...base,
    colors: { ...base.colors, primary: theme.text, background: theme.page, card: theme.page, text: theme.text, border: theme.grid },
  };
  return (
    <ThemeProvider value={navigation}>
      <StatusBar style="auto" />
      <SQLiteProvider databaseName="trends.db" onInit={migrate}>
        <DataProvider>
          <Stack screenOptions={{ headerTransparent: false, headerShadowVisible: false, headerBackButtonDisplayMode: 'minimal' }}>
            <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
            <Stack.Screen name="field/[id]" />
            <Stack.Screen name="field-form" options={{ presentation: 'modal' }} />
            <Stack.Screen name="log" options={{ presentation: 'modal' }} />
          </Stack>
        </DataProvider>
      </SQLiteProvider>
    </ThemeProvider>
  );
}

export function ErrorBoundary({ error }: { error: Error }) {
  return (
    <View style={{ flex: 1, justifyContent: 'center', padding: 24, gap: 8, backgroundColor: '#ffffff' }}>
      <Text style={{ fontSize: 20, fontWeight: '600' }}>Something went wrong</Text>
      <Text>Your entries are still saved on this device. Close the app and open it again.</Text>
      <Text style={{ color: '#666666' }}>{error.message}</Text>
    </View>
  );
}
