import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { router } from 'expo-router';
import { useState } from 'react';
import { Alert, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { api } from '@/api/client';
import { Body, Button, Card, ErrorText, H1, Screen } from '@/components/ui';
import {
  borgDescriptions, breathingOptions, coughOptions, defaultCheckinForm, fatigueLevels,
  needsCaution, readyOptions, text, toggleCough, type CheckinForm,
} from '@/content/checkin';
import { colors, radius, spacing } from '@/theme';
import { localDateString } from '@/utils/date';

function Choice({ label, sub, selected, onPress, flex }: {
  label: string; sub?: string; selected: boolean; onPress: () => void; flex?: boolean;
}) {
  return (
    <Pressable
      accessibilityRole="radio"
      accessibilityState={{ selected }}
      onPress={onPress}
      style={[styles.choice, flex && { flexGrow: 1, flexBasis: '30%' }, selected && styles.choiceOn]}
    >
      <Text style={[styles.choiceLabel, selected && { color: '#fff' }]}>{label}</Text>
      {sub ? <Text style={[styles.choiceSub, selected && { color: '#fff' }]}>{sub}</Text> : null}
    </Pressable>
  );
}

function Group({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <View style={{ gap: spacing.sm }}>
      <Text style={styles.groupTitle}>{title}</Text>
      {children}
    </View>
  );
}

export default function Checkin() {
  const queryClient = useQueryClient();
  const [form, setForm] = useState<CheckinForm>(defaultCheckinForm);
  const set = <K extends keyof CheckinForm>(k: K, v: CheckinForm[K]) => setForm((f) => ({ ...f, [k]: v }));
  const caution = needsCaution(form);

  const { data } = useQuery({ queryKey: ['dashboard'], queryFn: api.dashboard });
  const history = data?.checkins ?? [];

  const submit = useMutation({
    mutationFn: () => api.createCheckin({ ...form, notes: form.notes.trim(), checkin_date: localDateString() }),
    onSuccess: async () => {
      const wasCaution = caution;
      setForm(defaultCheckinForm);
      await queryClient.invalidateQueries({ queryKey: ['dashboard'] });
      if (wasCaution) {
        Alert.alert(text.restTitle, text.restBody, [
          { text: 'Stay Here', style: 'cancel' },
          { text: 'Message Physiotherapist', onPress: () => router.navigate('/profile') },
        ]);
      } else {
        Alert.alert(text.saved);
      }
    },
  });

  return (
    <Screen>
      <View>
        <H1>{text.title}</H1>
        <Body muted>{text.subtitle}</Body>
      </View>

      <Card>
        <Group title={text.howBreathing}>
          <View style={styles.row}>
            {breathingOptions.map((o) => (
              <Choice key={o.id} flex label={o.label} sub={o.sub} selected={form.breathing_status === o.id}
                onPress={() => set('breathing_status', o.id)} />
            ))}
          </View>
        </Group>

        <Group title={`${text.borgTitle}: ${borgDescriptions[form.borg_score]}`}>
          <View style={styles.row}>
            {borgDescriptions.map((_, n) => (
              <Pressable
                key={n}
                accessibilityRole="radio"
                accessibilityLabel={`Borg ${borgDescriptions[n]}`}
                accessibilityState={{ selected: form.borg_score === n }}
                onPress={() => set('borg_score', n)}
                style={[styles.borg, form.borg_score === n && styles.choiceOn]}
              >
                <Text style={[styles.choiceLabel, form.borg_score === n && { color: '#fff' }]}>{n}</Text>
              </Pressable>
            ))}
          </View>
        </Group>

        <Group title={text.fatigueTitle}>
          <View style={styles.row}>
            {fatigueLevels.map((l) => (
              <Choice key={l} flex label={l.charAt(0).toUpperCase() + l.slice(1)} selected={form.fatigue === l}
                onPress={() => set('fatigue', l)} />
            ))}
          </View>
        </Group>

        <Group title={text.coughTitle}>
          <View style={styles.row}>
            {coughOptions.map((o) => (
              <Choice key={o} label={o} selected={form.cough_sputum.includes(o)}
                onPress={() => set('cough_sputum', toggleCough(form.cough_sputum, o))} />
            ))}
          </View>
        </Group>

        <Group title={text.readyTitle}>
          <View style={styles.row}>
            {readyOptions.map((o) => (
              <Choice key={o.id} flex label={o.label} selected={form.ready_to_exercise === o.id}
                onPress={() => set('ready_to_exercise', o.id)} />
            ))}
          </View>
        </Group>

        <Group title={text.notesLabel}>
          <TextInput
            accessibilityLabel={text.notesLabel}
            style={styles.notes}
            multiline
            maxLength={1000}
            value={form.notes}
            onChangeText={(v) => set('notes', v)}
            placeholder={text.notesPlaceholder}
            placeholderTextColor={colors.inkMuted}
          />
        </Group>

        {caution ? (
          <View style={styles.caution} accessibilityRole="alert">
            <Text style={styles.cautionText}>
              <Text style={{ fontWeight: '700' }}>{text.cautionTitle}</Text> {text.cautionBody}
            </Text>
          </View>
        ) : null}

        <ErrorText>{submit.error?.message}</ErrorText>
        <Button title={text.submit} busy={submit.isPending} onPress={() => submit.mutate()} />
      </Card>

      <Card>
        <Text style={styles.groupTitle}>{text.recent} ({history.length})</Text>
        {history.length === 0 ? <Body muted>{text.none}</Body> : history.slice(0, 6).map((c) => (
          <View key={c.id} style={styles.hist}>
            <Text style={styles.histHead}>{c.checkin_date} · {c.breathing_status} · Borg {c.borg_score}/10</Text>
            <Body muted>
              Fatigue: {c.fatigue} · Cough: {(c.cough_sputum || []).join(', ')}
            </Body>
            {c.notes ? <Body muted>“{c.notes}”</Body> : null}
          </View>
        ))}
      </Card>
    </Screen>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  groupTitle: { fontSize: 16, fontWeight: '700', color: colors.ink },
  choice: {
    minHeight: 48, justifyContent: 'center', alignItems: 'center', paddingHorizontal: spacing.md, paddingVertical: spacing.sm,
    borderRadius: radius.md, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.surface,
  },
  choiceOn: { backgroundColor: colors.teal700, borderColor: colors.teal700 },
  choiceLabel: { fontSize: 15, fontWeight: '600', color: colors.ink, textAlign: 'center' },
  choiceSub: { fontSize: 12, color: colors.inkMuted, textAlign: 'center' },
  borg: {
    width: 44, height: 48, justifyContent: 'center', alignItems: 'center',
    borderRadius: radius.md, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.surface,
  },
  notes: {
    minHeight: 96, textAlignVertical: 'top', borderWidth: 1, borderColor: colors.border, borderRadius: radius.md,
    padding: spacing.md, fontSize: 16, color: colors.ink, backgroundColor: colors.surface,
  },
  caution: { backgroundColor: colors.dangerBg, borderRadius: radius.md, padding: spacing.md },
  cautionText: { color: colors.dangerText, fontSize: 14, lineHeight: 20 },
  hist: { backgroundColor: colors.canvas, borderRadius: radius.md, padding: spacing.md, gap: 2 },
  histHead: { fontWeight: '700', color: colors.ink },
});
