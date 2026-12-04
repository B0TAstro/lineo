import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { useReducedMotion } from 'react-native-reanimated';

import { useOrientation } from '@/shared/native/orientation';
import { colors } from '@/shared/ui/theme';

export default function RootLayout() {
  useOrientation('portrait');
  // « Reduce motion » on: screens fade instead of sliding
  const still = useReducedMotion();
  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <StatusBar style="light" />
      <Stack
        screenOptions={{
          headerShown: false,
          contentStyle: { backgroundColor: colors.bg },
          animation: still ? 'fade' : 'slide_from_right',
        }}
      >
        {/* Joining and the settings come up from below, the menus go sideways */}
        <Stack.Screen name="join" options={{ animation: still ? 'fade' : 'slide_from_bottom' }} />
        <Stack.Screen
          name="settings"
          options={{ animation: still ? 'fade' : 'slide_from_bottom' }}
        />
        {/* A fade hides the turn to landscape */}
        <Stack.Screen name="match" options={{ gestureEnabled: false, animation: 'fade' }} />
      </Stack>
    </GestureHandlerRootView>
  );
}
