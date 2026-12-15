import { Stack } from 'expo-router';
import { colors } from '@/theme';

export default function ExerciseStack() {
  return (
    <Stack
      screenOptions={{
        headerStyle: { backgroundColor: colors.surface },
        headerTitleStyle: { color: colors.teal900 },
        headerTintColor: colors.teal700,
      }}
    >
      <Stack.Screen name="index" options={{ title: 'Exercise' }} />
      <Stack.Screen name="[id]" options={{ title: 'Exercise' }} />
    </Stack>
  );
}
