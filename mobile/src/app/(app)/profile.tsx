import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { ActivityIndicator, Alert, Modal, Pressable, ScrollView, StyleSheet, Switch, Text, TextInput, View } from 'react-native';
import { api } from '@/api/client';
import type { Dashboard, Patient } from '@/api/types';
import { useAuth } from '@/auth/AuthContext';
import { Body, Button, Card, ErrorText, Field, H1, Screen } from '@/components/ui';
import { legal } from '@/content/legal';
import { colors, radius, spacing } from '@/theme';

type Legal = keyof typeof legal;

const initials = (name: string) => {
  const parts = name.trim().split(/\s+/);
  return ((parts[0]?.[0] ?? 'B') + (parts.length > 1 ? parts[parts.length - 1][0] : parts[0]?.[1] ?? 'W')).toUpperCase();
};

function Segmented<T extends string>({ value, options, onChange }: {
  value: T; options: { id: T; label: string }[]; onChange: (v: T) => void;
}) {
  return (
    <View style={styles.row}>
      {options.map((o) => (
        <Pressable
          key={o.id}
          accessibilityRole="radio"
          accessibilityState={{ selected: value === o.id }}
          onPress={() => onChange(o.id)}
          style={[styles.chip, value === o.id && styles.chipOn]}
        >
          <Text style={[styles.chipText, value === o.id && { color: '#fff' }]}>{o.label}</Text>
        </Pressable>
      ))}
    </View>
  );
}

function SettingRow({ title, sub, children }: { title: string; sub: string; children: React.ReactNode }) {
  return (
    <View style={styles.setting}>
      <View>
        <Text style={styles.settingTitle}>{title}</Text>
        <Text style={styles.settingSub}>{sub}</Text>
      </View>
      {children}
    </View>
  );
}

function useSaveProfile() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (patch: Record<string, unknown>) => api.updateProfile(patch),
    onSuccess: (res) => {
      queryClient.setQueryData<Dashboard>(['dashboard'], (d) => (d ? { ...d, patient: res.patient } : d));
    },
  });
}

function PersonalForm({ p }: { p: Patient }) {
  const save = useSaveProfile();
  const [name, setName] = useState(p.name);
  const [age, setAge] = useState(String(p.age));
  const [goal, setGoal] = useState(String(p.weekly_goal));
  const [height, setHeight] = useState(String(p.height_cm));
  const [weight, setWeight] = useState(String(p.weight_kg));
  const [diag, setDiag] = useState(p.diagnosis);
  const [error, setError] = useState<string | null>(null);

  const submit = () => {
    const n = { age: Number(age), goal: Number(goal), height: Number(height), weight: Number(weight) };
    // Same ranges the server enforces; show an error instead of letting it silently clamp.
    if (!name.trim()) return setError('Name cannot be empty.');
    if (!Number.isInteger(n.age) || n.age < 18 || n.age > 115) return setError('Age must be between 18 and 115.');
    if (!Number.isInteger(n.goal) || n.goal < 1 || n.goal > 7) return setError('Weekly goal must be between 1 and 7 sessions.');
    if (!(n.height >= 100 && n.height <= 240)) return setError('Height must be between 100 and 240 cm.');
    if (!(n.weight >= 25 && n.weight <= 250)) return setError('Weight must be between 25 and 250 kg.');
    setError(null);
    save.mutate(
      { name: name.trim(), age: n.age, weekly_goal: n.goal, height_cm: n.height, weight_kg: n.weight, diagnosis: diag },
      { onSuccess: () => Alert.alert('Personal profile updated!'), onError: (e) => setError(e.message) },
    );
  };

  return (
    <Card>
      <View style={styles.head}>
        <View style={styles.avatar}><Text style={styles.avatarText}>{initials(p.name)}</Text></View>
        <View style={{ flex: 1 }}>
          <Text style={styles.name}>{p.name}</Text>
          <Body muted>{p.diagnosis} · BMI {p.bmi ?? '—'}</Body>
        </View>
      </View>
      <Field label="Full Name" value={name} onChangeText={setName} autoComplete="name" />
      <View style={styles.pair}>
        <View style={{ flex: 1 }}><Field label="Age" value={age} onChangeText={setAge} keyboardType="number-pad" /></View>
        <View style={{ flex: 1 }}><Field label="Weekly Session Goal" value={goal} onChangeText={setGoal} keyboardType="number-pad" /></View>
      </View>
      <View style={styles.pair}>
        <View style={{ flex: 1 }}><Field label="Height (cm)" value={height} onChangeText={setHeight} keyboardType="decimal-pad" /></View>
        <View style={{ flex: 1 }}><Field label="Weight (kg)" value={weight} onChangeText={setWeight} keyboardType="decimal-pad" /></View>
      </View>
      <Field label="Diagnosis" value={diag} onChangeText={setDiag} />
      <ErrorText>{error}</ErrorText>
      <Button title="Save Personal Information" busy={save.isPending} onPress={submit} />
    </Card>
  );
}

function Settings({ p }: { p: Patient }) {
  const save = useSaveProfile();
  const [time, setTime] = useState(p.reminder_time);
  const [legalOpen, setLegalOpen] = useState<Legal | null>(null);
  const apply = (patch: Record<string, unknown>) =>
    save.mutate(patch, { onError: (e) => Alert.alert('Could not save setting', e.message) });

  return (
    <Card>
      <Text style={styles.cardTitle}>Accessibility, Language & Reminders</Text>

      <SettingRow title="Language" sub="Saved to your profile. Tamil text in this app is coming soon.">
        <Segmented
          value={p.preferred_language}
          options={[{ id: 'en', label: 'English' }, { id: 'ta', label: 'தமிழ்' }]}
          onChange={(v) => apply({ preferred_language: v })}
        />
      </SettingRow>

      <SettingRow title="Accessibility Font Size" sub="Saved to your profile. This app also follows your Android font size setting.">
        <Segmented
          value={p.font_scale}
          options={[{ id: 'standard', label: 'Standard' }, { id: 'large', label: 'Large' }, { id: 'xlarge', label: 'Extra Large' }]}
          onChange={(v) => apply({ font_scale: v })}
        />
      </SettingRow>

      <View style={styles.switchRow}>
        <View style={{ flex: 1 }}>
          <Text style={styles.settingTitle}>Audio Breathing Cues</Text>
          <Text style={styles.settingSub}>Spoken inhale / exhale guidance</Text>
        </View>
        <Switch value={p.audio_cues} onValueChange={(v) => apply({ audio_cues: v })} trackColor={{ true: colors.teal600 }} accessibilityLabel="Audio breathing cues" />
      </View>

      <View style={styles.switchRow}>
        <View style={{ flex: 1 }}>
          <Text style={styles.settingTitle}>Exercise Reminders</Text>
          <Text style={styles.settingSub}>Preference saved ({p.reminder_time}). Phone notifications are not set up yet.</Text>
        </View>
        <Switch value={p.reminders_enabled} onValueChange={(v) => apply({ reminders_enabled: v })} trackColor={{ true: colors.teal600 }} accessibilityLabel="Exercise reminders" />
      </View>
      <View style={styles.pair}>
        <View style={{ flex: 1 }}>
          <Field label="Reminder time (HH:MM, 24-hour)" value={time} onChangeText={setTime} keyboardType="numbers-and-punctuation" maxLength={5} />
        </View>
        <Button
          title="Save time"
          variant="secondary"
          onPress={() => {
            if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(time)) return Alert.alert('Enter a time like 08:30.');
            apply({ reminder_time: time });
          }}
        />
      </View>

      <SettingRow title="Privacy & Consent" sub="Telerehabilitation consent active">
        <View style={styles.row}>
          {(['consent', 'privacy', 'terms'] as Legal[]).map((k) => (
            <Pressable key={k} accessibilityRole="button" onPress={() => setLegalOpen(k)} style={styles.chip}>
              <Text style={styles.chipText}>{k === 'consent' ? 'Review consent' : k === 'privacy' ? 'Privacy' : 'Terms'}</Text>
            </Pressable>
          ))}
        </View>
      </SettingRow>

      <Modal visible={legalOpen !== null} animationType="slide" onRequestClose={() => setLegalOpen(null)}>
        <ScrollView style={{ backgroundColor: colors.canvas }} contentContainerStyle={{ padding: spacing.lg, gap: spacing.lg }}>
          {legalOpen ? (
            <>
              <H1>{legal[legalOpen].title}</H1>
              <Body>{legal[legalOpen].body}</Body>
            </>
          ) : null}
          <Button title="Close" onPress={() => setLegalOpen(null)} />
        </ScrollView>
      </Modal>
    </Card>
  );
}

function PhysioCard({ messages }: { messages: Dashboard['physio_messages'] }) {
  const queryClient = useQueryClient();
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');
  const [urgency, setUrgency] = useState<'routine' | 'urgent'>('routine');
  const [error, setError] = useState<string | null>(null);

  const send = useMutation({
    mutationFn: () => api.sendPhysioMessage({ subject: subject.trim(), message: message.trim(), urgency }),
    onSuccess: async () => {
      setSubject('');
      setMessage('');
      setUrgency('routine');
      await queryClient.invalidateQueries({ queryKey: ['dashboard'] });
      Alert.alert('Message sent to your physiotherapy team!');
    },
    onError: (e) => setError(e.message),
  });

  const submit = () => {
    if (!subject.trim() || !message.trim()) return setError('Please provide both a subject and a message.');
    setError(null);
    send.mutate();
  };

  return (
    <Card>
      <Text style={styles.cardTitle}>Contact Physiotherapist</Text>
      <Body muted>Support & clinical assistance</Body>
      <Field label="Topic" value={subject} onChangeText={setSubject} placeholder="e.g., Breathlessness during walk" maxLength={200} />
      <View style={{ gap: spacing.xs }}>
        <Text style={styles.settingTitle}>Urgency</Text>
        <Segmented value={urgency} options={[{ id: 'routine', label: 'Routine' }, { id: 'urgent', label: 'Urgent' }]} onChange={setUrgency} />
      </View>
      <View style={{ gap: spacing.xs }}>
        <Text style={styles.settingTitle}>Message</Text>
        <TextInput
          accessibilityLabel="Message"
          style={styles.textarea}
          multiline
          maxLength={2000}
          value={message}
          onChangeText={setMessage}
          placeholder="Describe your question or symptom change..."
          placeholderTextColor={colors.inkMuted}
        />
      </View>
      <ErrorText>{error}</ErrorText>
      <Button title="Send Message to Care Team" variant="secondary" busy={send.isPending} onPress={submit} />

      {messages.slice(0, 3).map((m) => (
        <View key={m.id} style={styles.msg}>
          <View style={styles.between}>
            <Text style={styles.settingTitle}>{m.subject}</Text>
            <Text style={[styles.badge, m.urgency === 'urgent' ? styles.badgeUrgent : null]}>{m.urgency}</Text>
          </View>
          <Body muted>{m.message}</Body>
          {m.reply ? <Text style={styles.reply}>{m.reply}</Text> : null}
        </View>
      ))}
    </Card>
  );
}

export default function Profile() {
  const { signOut } = useAuth();
  const queryClient = useQueryClient();
  const { data, error, isLoading, refetch } = useQuery({ queryKey: ['dashboard'], queryFn: api.dashboard });

  const doSignOut = async () => {
    await signOut();
    queryClient.clear(); // never leave one patient's data cached for the next
  };

  if (isLoading) return <Screen><ActivityIndicator size="large" /></Screen>;

  return (
    <Screen>
      {error || !data ? (
        <>
          <ErrorText>{error?.message ?? 'Could not load your profile.'}</ErrorText>
          <Button title="Try again" onPress={() => void refetch()} />
        </>
      ) : (
        <>
          {/* key remounts the form with fresh values if the saved profile changes */}
          <PersonalForm key={JSON.stringify([data.patient.name, data.patient.age, data.patient.height_cm, data.patient.weight_kg, data.patient.diagnosis, data.patient.weekly_goal])} p={data.patient} />
          <Settings p={data.patient} />
          <PhysioCard messages={data.physio_messages} />
        </>
      )}
      <Button title="Sign out" variant="secondary" onPress={doSignOut} />
    </Screen>
  );
}

const styles = StyleSheet.create({
  head: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  avatar: { width: 52, height: 52, borderRadius: 26, backgroundColor: colors.teal700, alignItems: 'center', justifyContent: 'center' },
  avatarText: { color: '#fff', fontWeight: '700', fontSize: 18 },
  name: { fontSize: 18, fontWeight: '700', color: colors.ink },
  pair: { flexDirection: 'row', gap: spacing.md, alignItems: 'flex-end' },
  cardTitle: { fontSize: 17, fontWeight: '700', color: colors.ink },
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  chip: {
    minHeight: 44, justifyContent: 'center', paddingHorizontal: spacing.md, borderRadius: radius.md,
    borderWidth: 1, borderColor: colors.border, backgroundColor: colors.surface,
  },
  chipOn: { backgroundColor: colors.teal700, borderColor: colors.teal700 },
  chipText: { fontSize: 14, fontWeight: '600', color: colors.ink },
  setting: { gap: spacing.sm, paddingVertical: spacing.sm, borderTopWidth: 1, borderTopColor: colors.border },
  settingTitle: { fontSize: 15, fontWeight: '700', color: colors.ink },
  settingSub: { fontSize: 13, color: colors.inkMuted },
  switchRow: {
    flexDirection: 'row', alignItems: 'center', gap: spacing.md, paddingVertical: spacing.sm,
    borderTopWidth: 1, borderTopColor: colors.border,
  },
  textarea: {
    minHeight: 96, textAlignVertical: 'top', borderWidth: 1, borderColor: colors.border, borderRadius: radius.md,
    padding: spacing.md, fontSize: 16, color: colors.ink, backgroundColor: colors.surface,
  },
  msg: { backgroundColor: colors.canvas, borderRadius: radius.md, padding: spacing.md, gap: spacing.xs },
  between: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: spacing.sm },
  badge: {
    fontSize: 12, fontWeight: '600', color: colors.teal900, backgroundColor: colors.teal100,
    paddingHorizontal: spacing.sm, paddingVertical: 4, borderRadius: 999, overflow: 'hidden', textTransform: 'capitalize',
  },
  badgeUrgent: { color: colors.dangerText, backgroundColor: colors.dangerBg },
  reply: { fontSize: 13, color: colors.teal900, backgroundColor: colors.teal50, padding: spacing.sm, borderRadius: radius.md },
});
