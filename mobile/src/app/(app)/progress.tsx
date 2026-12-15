import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { ActivityIndicator, Alert, StyleSheet, Text, View } from 'react-native';
import { api } from '@/api/client';
import type { Checkin } from '@/api/types';
import { Body, Button, Card, ErrorText, H1, Screen } from '@/components/ui';
import { colors, radius, spacing } from '@/theme';
import { exportProgressCsv } from '@/utils/exportCsv';

function Kpi({ label, value, sub }: { label: string; value: string; sub: string }) {
  return (
    <View style={styles.kpi} accessible accessibilityLabel={`${label}: ${value}. ${sub}`}>
      <Text style={styles.kpiLabel}>{label}</Text>
      <Text style={styles.kpiValue}>{value}</Text>
      <Text style={styles.kpiSub}>{sub}</Text>
    </View>
  );
}

const CHART_H = 110;

function WeeklyChart({ bars }: { bars: { day: string; sessions: number; minutes: number }[] }) {
  const max = Math.max(1, ...bars.map((b) => b.sessions));
  return (
    <View
      accessible
      accessibilityLabel={`Weekly sessions: ${bars.map((b) => `${b.day} ${b.sessions}`).join(', ')}`}
      style={styles.chart}
    >
      {bars.map((b) => (
        <View key={b.day} style={styles.col}>
          <Text style={styles.barVal}>{b.sessions}</Text>
          <View style={[styles.bar, { height: Math.max(3, (b.sessions / max) * CHART_H), backgroundColor: b.sessions ? colors.teal600 : colors.subtle }]} />
          <Text style={styles.barLabel}>{b.day}</Text>
        </View>
      ))}
    </View>
  );
}

function BorgChart({ checkins }: { checkins: Checkin[] }) {
  // Oldest -> newest, last 14 check-ins. Axis is the full 0-10 scale.
  const pts = [...checkins].slice(0, 14).reverse();
  if (pts.length === 0) return <Body muted>No check-ins yet, so there is no trend to show.</Body>;
  return (
    <View
      accessible
      accessibilityLabel={`Borg trend, oldest to newest: ${pts.map((c) => `${c.checkin_date} ${c.borg_score}`).join(', ')}`}
    >
      <View style={styles.chart}>
        <View style={[styles.band, { height: (4 / 10) * CHART_H }]} />
        {pts.map((c) => (
          <View key={c.id} style={styles.col}>
            <Text style={styles.barVal}>{c.borg_score}</Text>
            <View
              style={[
                styles.bar,
                {
                  height: Math.max(3, (c.borg_score / 10) * CHART_H),
                  backgroundColor: c.borg_score <= 3 ? colors.successText : c.borg_score <= 6 ? colors.warnText : colors.dangerText,
                },
              ]}
            />
            <Text style={styles.barLabel}>{c.checkin_date.slice(5)}</Text>
          </View>
        ))}
      </View>
    </View>
  );
}

export default function Progress() {
  const { data: d, error, isLoading, isRefetching, refetch } = useQuery({ queryKey: ['dashboard'], queryFn: api.dashboard });
  const [exporting, setExporting] = useState(false);

  if (isLoading) return <Screen><ActivityIndicator size="large" /></Screen>;
  if (error || !d) {
    return (
      <Screen>
        <ErrorText>{error?.message ?? 'Could not load your progress.'}</ErrorText>
        <Button title="Try again" onPress={() => void refetch()} />
      </Screen>
    );
  }

  const doExport = async () => {
    setExporting(true);
    try {
      await exportProgressCsv();
    } catch (e) {
      Alert.alert('Could not export report', e instanceof Error ? e.message : 'Something went wrong.');
    } finally {
      setExporting(false);
    }
  };

  return (
    <Screen onRefresh={() => void refetch()} refreshing={isRefetching}>
      <View>
        <H1>Rehabilitation Progress</H1>
        <Body muted>Weekly adherence, breathlessness trends, and exportable clinical log</Body>
      </View>
      <Button title="Download CSV Report" variant="secondary" busy={exporting} onPress={doExport} />

      <View style={styles.kpiRow}>
        <Kpi label="This Week" value={`${d.weekly_sessions} / ${d.weekly_goal}`} sub="Sessions completed" />
        <Kpi label="Total Rehab Time" value={`${d.total_minutes} min`} sub="Across all logged exercises" />
        <Kpi label="Average Borg Score" value={d.avg_borg === null ? '—' : String(d.avg_borg)} sub="0–10 breathlessness scale" />
        <Kpi label="Active Streak" value={`${d.streak_days} days`} sub="Check-ins or sessions" />
      </View>

      <Card>
        <Text style={styles.cardTitle}>Weekly Sessions (Mon–Sun)</Text>
        <Body muted>{d.weekly_sessions} sessions completed this week</Body>
        <WeeklyChart bars={d.weekly_bars} />
      </Card>

      <Card>
        <Text style={styles.cardTitle}>Breathlessness (Borg) Trend</Text>
        <Body muted>Shaded band indicates comfortable target zone (0–4)</Body>
        <BorgChart checkins={d.checkins} />
      </Card>

      <Card>
        <Text style={styles.cardTitle}>Completed Exercise History ({d.exercise_logs.length} logs)</Text>
        {d.exercise_logs.length === 0 ? (
          <Body muted>No exercise sessions logged yet.</Body>
        ) : (
          d.exercise_logs.map((l) => (
            <View key={l.id} style={styles.logRow}>
              <View style={{ flex: 1 }}>
                <Text style={styles.logTitle}>{l.exercise_title}</Text>
                <Text style={styles.logSub}>
                  {l.completed_date} · {l.category.replace('_', ' ')} · {Math.max(1, Math.round(l.duration_seconds / 60))} min ·
                  Post Borg {l.borg_post !== null && l.borg_post !== undefined ? `${l.borg_post}/10` : '—'}
                </Text>
              </View>
              <Text style={[styles.pill, l.status === 'completed' ? styles.pillOk : styles.pillWarn]}>
                {l.status === 'completed' ? '' : 'Stopped early · '}{l.feeling}
              </Text>
            </View>
          ))
        )}
      </Card>
    </Screen>
  );
}

const styles = StyleSheet.create({
  kpiRow: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.md },
  kpi: {
    flexBasis: '47%', flexGrow: 1, backgroundColor: colors.surface, borderRadius: radius.lg, padding: spacing.lg,
    borderWidth: 1, borderColor: colors.border, gap: 2,
  },
  kpiLabel: { fontSize: 12, fontWeight: '600', color: colors.inkMuted },
  kpiValue: { fontSize: 24, fontWeight: '800', color: colors.teal900 },
  kpiSub: { fontSize: 12, color: colors.inkSecondary },
  cardTitle: { fontSize: 17, fontWeight: '700', color: colors.ink },
  chart: { flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-between', gap: 4, height: CHART_H + 44, paddingTop: spacing.md },
  band: { position: 'absolute', left: 0, right: 0, bottom: 20, backgroundColor: colors.successBg },
  col: { flex: 1, alignItems: 'center', justifyContent: 'flex-end', gap: 2 },
  bar: { width: '70%', borderRadius: 4 },
  barVal: { fontSize: 11, color: colors.inkSecondary },
  barLabel: { fontSize: 10, color: colors.inkMuted, height: 16 },
  logRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, borderTopWidth: 1, borderTopColor: colors.border, paddingTop: spacing.sm },
  logTitle: { fontSize: 15, fontWeight: '700', color: colors.ink },
  logSub: { fontSize: 12, color: colors.inkMuted, textTransform: 'capitalize' },
  pill: { fontSize: 12, fontWeight: '600', paddingHorizontal: spacing.sm, paddingVertical: 4, borderRadius: 999, overflow: 'hidden', textTransform: 'capitalize' },
  pillOk: { color: colors.successText, backgroundColor: colors.successBg },
  pillWarn: { color: colors.warnText, backgroundColor: colors.warnBg },
});
