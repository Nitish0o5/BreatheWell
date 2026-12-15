import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { Alert, Pressable, StyleSheet, Text, View } from 'react-native';
import { api } from '@/api/client';
import type { Dashboard } from '@/api/types';
import { EmergencyModal } from '@/components/EmergencyModal';
import { Body, Button, Card, ErrorText, H1, Screen } from '@/components/ui';
import { redFlags } from '@/content/exercises';
import { educationModules, learnText } from '@/content/learn';
import { colors, radius, spacing } from '@/theme';

export default function Learn() {
  const queryClient = useQueryClient();
  const { data } = useQuery({ queryKey: ['dashboard'], queryFn: api.dashboard });
  const done = new Set(data?.completed_education ?? []);
  const [open, setOpen] = useState<string | null>('understanding_copd');
  const [showEmergency, setShowEmergency] = useState(false);

  const complete = useMutation({
    mutationFn: (id: string) => api.completeEducation(id),
    onSuccess: (res) => {
      queryClient.setQueryData<Dashboard>(['dashboard'], (d) => (d ? { ...d, completed_education: res.completed_education } : d));
      Alert.alert(learnText.completedToast);
    },
  });

  return (
    <Screen>
      <Card>
        <View style={styles.between}>
          <View style={{ flex: 1 }}>
            <H1>{learnText.title}</H1>
            <Body muted>
              {learnText.subtitle} ({done.size}/{educationModules.length} completed)
            </Body>
          </View>
        </View>
      </Card>

      {educationModules.map((mod) => {
        const isOpen = open === mod.id;
        const isDone = done.has(mod.id);
        return (
          <Card key={mod.id}>
            <View style={styles.badges}>
              <Text style={styles.badge}>{mod.readTime}</Text>
              {isDone ? <Text style={[styles.badge, styles.badgeDone]}>Completed ✓</Text> : null}
            </View>
            <Text style={styles.moduleTitle}>{mod.title}</Text>
            <Body muted>{mod.summary}</Body>
            <Pressable
              accessibilityRole="button"
              accessibilityState={{ expanded: isOpen }}
              onPress={() => setOpen(isOpen ? null : mod.id)}
              style={styles.toggle}
            >
              <Text style={styles.toggleText}>{isOpen ? 'Hide' : 'Read'}</Text>
            </Pressable>
            {isOpen ? (
              <View style={styles.points}>
                {mod.points.map((p) => (
                  <Body key={p}>• {p}</Body>
                ))}
                {!isDone ? (
                  <Button
                    title={learnText.markComplete}
                    busy={complete.isPending && complete.variables === mod.id}
                    onPress={() => complete.mutate(mod.id)}
                  />
                ) : null}
              </View>
            ) : null}
          </Card>
        );
      })}
      <ErrorText>{complete.error?.message}</ErrorText>

      <View style={styles.redCard}>
        <Text style={styles.redTitle} accessibilityRole="header">⚠ {learnText.redFlagTitle}</Text>
        {redFlags.map((r) => (
          <Text key={r} style={styles.redItem}>● {r}</Text>
        ))}
        <Pressable accessibilityRole="button" onPress={() => setShowEmergency(true)} style={styles.emergencyBtn}>
          <Text style={styles.emergencyText}>{learnText.emergencyBtn}</Text>
        </Pressable>
        <Body muted>{learnText.reviewNote}</Body>
      </View>

      <EmergencyModal visible={showEmergency} onClose={() => setShowEmergency(false)} />
    </Screen>
  );
}

const styles = StyleSheet.create({
  between: { flexDirection: 'row', justifyContent: 'space-between', gap: spacing.md },
  badges: { flexDirection: 'row', gap: spacing.sm },
  badge: {
    fontSize: 12, fontWeight: '600', color: colors.inkSecondary, backgroundColor: colors.subtle,
    paddingHorizontal: spacing.sm, paddingVertical: 4, borderRadius: 999, overflow: 'hidden',
  },
  badgeDone: { color: colors.successText, backgroundColor: colors.successBg },
  moduleTitle: { fontSize: 17, fontWeight: '700', color: colors.ink },
  toggle: { minHeight: 44, justifyContent: 'center', alignSelf: 'flex-start' },
  toggleText: { fontSize: 15, fontWeight: '700', color: colors.teal700 },
  points: { gap: spacing.sm, borderTopWidth: 1, borderTopColor: colors.border, paddingTop: spacing.md },
  redCard: {
    backgroundColor: colors.dangerBg, borderRadius: radius.lg, padding: spacing.lg, gap: spacing.sm,
    borderWidth: 1, borderColor: '#f5bcbc',
  },
  redTitle: { fontSize: 17, fontWeight: '700', color: colors.dangerText },
  redItem: { fontSize: 15, lineHeight: 21, color: colors.ink },
  emergencyBtn: {
    minHeight: 52, borderRadius: radius.md, backgroundColor: colors.dangerText, alignItems: 'center',
    justifyContent: 'center', marginVertical: spacing.sm,
  },
  emergencyText: { color: '#fff', fontSize: 16, fontWeight: '700' },
});
