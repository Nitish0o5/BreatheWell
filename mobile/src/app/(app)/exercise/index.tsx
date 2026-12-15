import { useQuery } from '@tanstack/react-query';
import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { api } from '@/api/client';
import { Body, Button, Card, H1, Screen } from '@/components/ui';
import { categories, text } from '@/content/exercises';
import { colors, radius, spacing } from '@/theme';

export default function ExerciseHub() {
  const { cat } = useLocalSearchParams<{ cat?: string }>();
  const [selected, setSelected] = useState<string>('all');
  // Home's quick-access tiles pass ?cat=… ; the tab stays mounted, so react to changes.
  useEffect(() => {
    if (cat && (cat === 'all' || categories.some((c) => c.id === cat))) setSelected(cat);
  }, [cat]);
  const { data } = useQuery({ queryKey: ['dashboard'], queryFn: api.dashboard });
  const doneToday = new Set((data?.today_exercises ?? []).map((l) => l.exercise_id));
  const shown = selected === 'all' ? categories : categories.filter((c) => c.id === selected);

  return (
    <Screen>
      <View>
        <H1>{text.programme}</H1>
        <Body muted>{text.chooseCategory}</Body>
      </View>

      <View style={styles.chips}>
        {[{ id: 'all', title: `All (${categories.length})` }, ...categories].map((c) => (
          <Pressable
            key={c.id}
            accessibilityRole="radio"
            accessibilityState={{ selected: selected === c.id }}
            onPress={() => setSelected(c.id)}
            style={[styles.chip, selected === c.id && styles.chipOn]}
          >
            <Text style={[styles.chipText, selected === c.id && { color: '#fff' }]}>{c.title}</Text>
          </Pressable>
        ))}
      </View>

      {shown.flatMap((cat) =>
        cat.exercises.map((ex) => {
          const done = doneToday.has(ex.id);
          return (
            <Card key={ex.id}>
              <View style={styles.badges}>
                <Text style={styles.badge}>{cat.title}</Text>
                <Text style={[styles.badge, done && styles.badgeDone]}>{done ? 'Done today ✓' : ex.level}</Text>
              </View>
              <Text style={styles.title}>{ex.title}</Text>
              <Body muted>{ex.subtitle}</Body>
              <Body muted>{ex.durationLabel}</Body>
              <Button
                title={done ? 'Practice Again' : text.start}
                onPress={() => router.push({ pathname: '/exercise/[id]', params: { id: ex.id } })}
              />
            </Card>
          );
        }),
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  chip: {
    minHeight: 44, justifyContent: 'center', paddingHorizontal: spacing.md,
    borderRadius: radius.md, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.surface,
  },
  chipOn: { backgroundColor: colors.teal700, borderColor: colors.teal700 },
  chipText: { fontSize: 14, fontWeight: '600', color: colors.ink },
  badges: { flexDirection: 'row', justifyContent: 'space-between', gap: spacing.sm },
  badge: {
    fontSize: 12, fontWeight: '600', color: colors.teal900, backgroundColor: colors.teal100,
    paddingHorizontal: spacing.sm, paddingVertical: 4, borderRadius: 999, overflow: 'hidden',
  },
  badgeDone: { color: colors.successText, backgroundColor: colors.successBg },
  title: { fontSize: 18, fontWeight: '800', color: colors.ink },
});
