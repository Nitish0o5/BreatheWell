import { MaterialIcons } from '@expo/vector-icons';
import { useQuery } from '@tanstack/react-query';
import { router } from 'expo-router';
import { useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';
import { api } from '@/api/client';
import { EmergencyModal } from '@/components/EmergencyModal';
import { Badge, Body, Button, Card, ErrorText, H1, ProgressBar, Screen, SectionTitle } from '@/components/ui';
import { colors, radius, spacing } from '@/theme';

type IconName = React.ComponentProps<typeof MaterialIcons>['name'];

function greeting(): string {
  const h = new Date().getHours();
  return h < 12 ? 'Good morning' : h < 17 ? 'Good afternoon' : 'Good evening';
}

function Stat({ value, label }: { value: string; label: string }) {
  return (
    <View style={styles.stat} accessible accessibilityLabel={`${label}: ${value}`}>
      <Text style={styles.statValue}>{value}</Text>
      <Text style={styles.statLabel}>{label}</Text>
    </View>
  );
}

function Tile({ icon, title, sub, onPress }: { icon: IconName; title: string; sub: string; onPress: () => void }) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${title}. ${sub}`}
      onPress={onPress}
      android_ripple={{ color: colors.teal100 }}
      style={styles.tile}
    >
      <View style={styles.tileIcon}>
        <MaterialIcons name={icon} size={24} color={colors.teal700} />
      </View>
      <Text style={styles.tileTitle}>{title}</Text>
      <Text style={styles.tileSub}>{sub}</Text>
    </Pressable>
  );
}

export default function Home() {
  const { data, error, isLoading, isRefetching, refetch } = useQuery({ queryKey: ['dashboard'], queryFn: api.dashboard });
  const [showEmergency, setShowEmergency] = useState(false);

  if (isLoading) return <Screen><ActivityIndicator size="large" color={colors.teal700} style={{ marginTop: spacing.xl * 2 }} /></Screen>;
  if (error || !data) {
    return (
      <Screen>
        <ErrorText>{error?.message ?? 'Could not load your dashboard.'}</ErrorText>
        <Button title="Try again" onPress={() => void refetch()} />
      </Screen>
    );
  }

  const pct = Math.min(100, Math.round((data.weekly_sessions / Math.max(1, data.weekly_goal)) * 100));
  const c = data.today_checkin;
  const statusTone = !c ? 'neutral' : c.breathing_status === 'usual' ? 'success' : c.breathing_status === 'worse' ? 'warn' : 'danger';

  return (
    <Screen onRefresh={() => void refetch()} refreshing={isRefetching}>
      <View>
        <Text style={styles.greet}>{greeting()}</Text>
        <H1>{data.patient.name.split(' ')[0]}</H1>
      </View>

      <Card tone="hero">
        <Text style={styles.heroMeta}>20 minutes · Prescribed Daily Plan</Text>
        <Text style={styles.heroTitle}>Today's rehabilitation</Text>
        <Body light>Let's complete your prescribed daily pulmonary exercises safely at your own pace.</Body>
        <Button
          variant="hero"
          title="Start today's session"
          onPress={() => router.push({ pathname: '/exercise/[id]', params: { id: 'pursed_lip' } })}
        />
        <Button
          variant="heroGhost"
          title={c ? 'Check-in Logged ✓' : 'Complete daily check-in'}
          onPress={() => router.navigate('/checkin')}
        />
      </Card>

      <Card>
        <SectionTitle right={<Badge tone={pct >= 100 ? 'success' : 'teal'}>{pct}%</Badge>}>Your weekly progress</SectionTitle>
        <Body muted>{data.weekly_sessions} of {data.weekly_goal} sessions completed</Body>
        <ProgressBar pct={pct} label={`Weekly progress ${pct} percent`} />
        <View style={styles.stats}>
          <Stat value={String(data.today_exercises.length)} label="Today" />
          <Stat value={`${data.streak_days}d`} label="Streak" />
          <Stat value={data.avg_borg === null ? '—' : String(data.avg_borg)} label="Avg Borg" />
        </View>
        <Button variant="secondary" title="View detailed progress" onPress={() => router.navigate('/progress')} />
      </Card>

      <Card tone={c ? 'default' : 'soft'}>
        <SectionTitle right={<Badge tone={statusTone}>{c ? c.breathing_status.toUpperCase() : 'PENDING'}</Badge>}>
          Today's Clinical Status
        </SectionTitle>
        {c ? (
          <Body muted>
            Borg Score: {c.borg_score}/10 · Fatigue: {c.fatigue}{'\n'}Readiness: {c.ready_to_exercise}
          </Body>
        ) : (
          <>
            <Body muted>Complete your 30-second symptom check-in before starting today's exercises.</Body>
            <Button variant="secondary" title="Log Daily Check-in" onPress={() => router.navigate('/checkin')} />
          </>
        )}
      </Card>

      <SectionTitle right={<Badge tone="teal">{data.patient.diagnosis}</Badge>}>Quick access</SectionTitle>
      <View style={styles.grid}>
        <Tile icon="air" title="Breathing" sub="Learn PLB & control techniques"
          onPress={() => router.navigate({ pathname: '/exercise', params: { cat: 'breathing' } })} />
        <Tile icon="directions-walk" title="Exercise" sub="ACBT, walking & strength"
          onPress={() => router.navigate({ pathname: '/exercise', params: { cat: 'all' } })} />
        <Tile icon="favorite" title="Daily check-in" sub="Report Borg & symptoms" onPress={() => router.navigate('/checkin')} />
        <Tile icon="menu-book" title="Learn" sub="COPD education & safety plan" onPress={() => router.navigate('/learn')} />
      </View>

      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Emergency help"
        onPress={() => setShowEmergency(true)}
        android_ripple={{ color: 'rgba(0,0,0,0.12)' }}
        style={styles.emergency}
      >
        <MaterialIcons name="warning" size={22} color="#fff" />
        <Text style={styles.emergencyText}>Emergency Help</Text>
      </Pressable>

      <EmergencyModal visible={showEmergency} onClose={() => setShowEmergency(false)} />
    </Screen>
  );
}

const styles = StyleSheet.create({
  greet: { fontSize: 15, color: colors.inkSecondary, fontWeight: '600' },
  heroMeta: { fontSize: 13, color: 'rgba(255,255,255,0.8)', fontWeight: '600' },
  heroTitle: { fontSize: 24, fontWeight: '800', color: '#fff' },
  stats: { flexDirection: 'row', gap: spacing.sm },
  stat: { flex: 1, backgroundColor: colors.canvas, borderRadius: radius.md, paddingVertical: spacing.md, alignItems: 'center' },
  statValue: { fontSize: 20, fontWeight: '800', color: colors.teal900 },
  statLabel: { fontSize: 12, color: colors.inkMuted },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.md },
  tile: {
    flexBasis: '47%', flexGrow: 1, backgroundColor: colors.surface, borderRadius: radius.lg, padding: spacing.lg,
    borderWidth: 1, borderColor: colors.border, gap: spacing.xs, minHeight: 130, overflow: 'hidden', elevation: 1,
  },
  tileIcon: {
    width: 44, height: 44, borderRadius: 22, backgroundColor: colors.teal50, alignItems: 'center',
    justifyContent: 'center', marginBottom: spacing.xs,
  },
  tileTitle: { fontSize: 16, fontWeight: '700', color: colors.ink },
  tileSub: { fontSize: 13, color: colors.inkMuted, lineHeight: 18 },
  emergency: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: spacing.sm, minHeight: 56,
    borderRadius: radius.md, backgroundColor: colors.dangerText, overflow: 'hidden',
  },
  emergencyText: { color: '#fff', fontSize: 16, fontWeight: '700' },
});
