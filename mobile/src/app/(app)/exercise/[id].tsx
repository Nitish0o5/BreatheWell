import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { activateKeepAwakeAsync, deactivateKeepAwake } from 'expo-keep-awake';
import { router, Stack, useLocalSearchParams } from 'expo-router';
import * as Speech from 'expo-speech';
import { useCallback, useEffect, useRef, useState } from 'react';
import { Alert, Animated, Easing, Pressable, StyleSheet, Text, View } from 'react-native';
import { api } from '@/api/client';
import { Body, Button, Card, ErrorText, Screen } from '@/components/ui';
import { findExercise, text, type Exercise } from '@/content/exercises';
import { colors, radius, spacing } from '@/theme';
import { localDateString } from '@/utils/date';

const mmss = (sec: number) => {
  const s = Math.max(0, Math.floor(sec));
  return `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
};

/**
 * Wall-clock stopwatch. Elapsed time is computed from timestamps, not by counting interval ticks,
 * so it stays correct when the app is backgrounded or the screen turns off.
 */
function useClock() {
  const acc = useRef(0);
  const startedAt = useRef<number | null>(null);
  const [now, setNow] = useState(Date.now());
  const [running, setRunning] = useState(false);

  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 250);
    return () => clearInterval(id);
  }, []);

  const elapsedMs = acc.current + (startedAt.current ? now - startedAt.current : 0);
  const start = useCallback(() => {
    startedAt.current = Date.now();
    setRunning(true);
  }, []);
  const pause = useCallback(() => {
    if (startedAt.current) acc.current += Date.now() - startedAt.current;
    startedAt.current = null;
    setRunning(false);
  }, []);
  const reset = useCallback(() => {
    acc.current = 0;
    startedAt.current = null;
    setRunning(false);
  }, []);
  return { now, running, elapsedSec: Math.floor(elapsedMs / 1000), start, pause, reset };
}

export default function ExercisePlayerRoute() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const ex = findExercise(String(id));
  if (!ex) {
    return (
      <Screen>
        <ErrorText>Exercise not found.</ErrorText>
      </Screen>
    );
  }
  return <Player ex={ex} />;
}

type Status = 'completed' | 'stopped_early';
const FEELINGS = [
  { id: 'comfortable', label: 'Comfortable' },
  { id: 'tired', label: 'Tired' },
  { id: 'breathless', label: 'Breathless' },
  { id: 'stopped', label: 'Need to stop' },
];

function Player({ ex }: { ex: Exercise }) {
  const queryClient = useQueryClient();
  const clock = useClock();
  const { elapsedSec, running, now } = clock;
  const { data } = useQuery({ queryKey: ['dashboard'], queryFn: api.dashboard });
  const audio = data?.patient.audio_cues ?? true;
  const finished = useRef(false);

  const speak = useCallback(
    (t: string) => {
      if (!audio) return;
      Speech.stop();
      Speech.speak(t, { rate: 0.92 });
    },
    [audio],
  );

  // Screen stays on during a session; speech stops when leaving.
  useEffect(() => {
    if (running) void activateKeepAwakeAsync('exercise');
    else void deactivateKeepAwake('exercise');
    return () => {
      void deactivateKeepAwake('exercise');
    };
  }, [running]);
  useEffect(
    () => () => {
      void Speech.stop();
    },
    [],
  );

  // ---- per-mode state ----
  const [targetSec, setTargetSec] = useState(ex.defaultSeconds || 300);
  const [intraBorg, setIntraBorg] = useState(3);
  const [feeling, setFeeling] = useState('comfortable');
  const [phase, setPhase] = useState({ idx: 0, cycle: 1, start: 0 }); // ACBT
  const [set, setSet] = useState(1);
  const [rep, setRep] = useState(0);
  const [restEndsAt, setRestEndsAt] = useState<number | null>(null);
  const workSec = useRef(0); // strength: 6s per rep + 30s per completed rest (same estimate as the web app)

  const targetSets = ex.targetSets || 2;
  const targetReps = ex.targetReps || 10;
  const restRemaining = restEndsAt ? Math.max(0, Math.ceil((restEndsAt - now) / 1000)) : 0;

  const log = useMutation({
    mutationFn: (body: Record<string, unknown>) => api.logExercise(body),
    onSuccess: async (_d, vars) => {
      await queryClient.invalidateQueries({ queryKey: ['dashboard'] });
      Alert.alert(
        vars.status === 'completed' ? `${ex.title} logged as completed!` : `${ex.title} paused & logged safely.`,
      );
      router.back();
    },
    onError: () => {
      finished.current = false; // allow the patient to try again
    },
  });

  const finish = useCallback(
    (status: Status, o: { set?: number; rep?: number } = {}) => {
      if (finished.current) return;
      finished.current = true;
      clock.pause();
      const isStrength = ex.mode === 'strength_reps';
      const elapsed = isStrength ? workSec.current : elapsedSec;
      const repNow = o.rep ?? rep;
      log.mutate({
        category: ex.category,
        exercise_id: ex.id,
        exercise_title: ex.title,
        duration_seconds: Math.max(30, elapsed || 120),
        sets_completed: ex.targetSets ? (o.set ?? set) : 1,
        reps_completed: ex.targetReps ? repNow || ex.targetReps : 0,
        // Only walking asks the patient for a breathlessness rating; never record one they didn't give.
        borg_post: ex.mode === 'walking_timer' ? intraBorg : null,
        feeling: ex.mode === 'walking_timer' ? feeling : 'comfortable',
        status,
        completed_date: localDateString(),
      });
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [ex, elapsedSec, rep, set, intraBorg, feeling, log.mutate],
  );

  // ---- breathing pacer (phase derived from elapsed time) ----
  const inhale = ex.inhaleSec ?? 0;
  const hold = ex.holdSec ?? 0;
  const exhale = ex.exhaleSec ?? 0;
  const cycleLen = inhale + hold + exhale;
  const pos = cycleLen ? elapsedSec % cycleLen : 0;
  const pacerKind = !running && elapsedSec === 0 ? 'ready' : pos < inhale ? 'inhale' : pos < inhale + hold ? 'hold' : 'exhale';
  const pacerLabel = { ready: 'Ready', inhale: 'Inhale', hold: 'Hold', exhale: 'Exhale' }[pacerKind];
  const pacerCue =
    pacerKind === 'ready'
      ? 'Press Start exercise when you are seated or standing safely.'
      : pacerKind === 'inhale'
        ? `Breathe in gently through your nose (${inhale}s)`
        : pacerKind === 'hold'
          ? 'Hold softly without straining'
          : `Blow out slowly through pursed lips (${exhale}s)`;

  const scale = useRef(new Animated.Value(0.75)).current;
  useEffect(() => {
    if (ex.mode !== 'breathing_pacer') return;
    if (!running) {
      scale.stopAnimation();
      return;
    }
    if (pacerKind === 'inhale') {
      Animated.timing(scale, { toValue: 1, duration: inhale * 1000, easing: Easing.inOut(Easing.ease), useNativeDriver: true }).start();
    } else if (pacerKind === 'exhale') {
      Animated.timing(scale, { toValue: 0.75, duration: exhale * 1000, easing: Easing.inOut(Easing.ease), useNativeDriver: true }).start();
    }
    speak(pacerLabel);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pacerKind, running]);

  // ---- per-second logic: completion, ACBT phase advance, rest end ----
  useEffect(() => {
    if (!running) return;
    if ((ex.mode === 'breathing_pacer' || ex.mode === 'walking_timer') && elapsedSec >= targetSec) {
      if (ex.mode === 'walking_timer') speak('Walking session complete. Great job.');
      finish('completed');
      return;
    }
    if (ex.mode === 'acbt_cycle' && ex.phases) {
      const phases = ex.phases;
      setPhase((p) => {
        let { idx, cycle, start } = p;
        let changed = false;
        while (elapsedSec - start >= phases[idx].durationSec) {
          start += phases[idx].durationSec;
          idx = (idx + 1) % phases.length;
          if (idx === 0) cycle += 1;
          changed = true;
        }
        return changed ? { idx, cycle, start } : p;
      });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [elapsedSec, running]);

  useEffect(() => {
    if (ex.mode === 'acbt_cycle' && running && ex.phases) speak(ex.phases[phase.idx].name);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phase.idx, running]);

  useEffect(() => {
    if (restEndsAt && restRemaining <= 0) {
      setRestEndsAt(null);
      workSec.current += 30;
      setSet((s) => s + 1);
      setRep(0);
      speak(`Begin set ${set + 1}.`);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [restRemaining, restEndsAt]);

  const toggle = () => {
    if (running) clock.pause();
    else {
      if (ex.mode === 'walking_timer') speak('Starting your walking session. Maintain a comfortable pace.');
      clock.start();
    }
  };

  const addRep = () => {
    const next = rep + 1;
    workSec.current += 6;
    setRep(next);
    if (next >= targetReps) {
      if (set < targetSets) {
        setRestEndsAt(Date.now() + 30000);
        speak('Set complete. Rest for 30 seconds.');
      } else {
        finish('completed', { rep: next, set });
      }
    }
  };

  const nextStage = () => {
    if (!ex.phases) return;
    setPhase((p) => {
      const idx = (p.idx + 1) % ex.phases!.length;
      return { idx, cycle: idx === 0 ? p.cycle + 1 : p.cycle, start: elapsedSec };
    });
  };

  const busy = log.isPending;
  const toggleLabel = running
    ? ex.mode === 'acbt_cycle' ? 'Pause Cycle' : 'Pause'
    : elapsedSec > 0
      ? ex.mode === 'acbt_cycle' ? 'Resume Cycle' : 'Resume'
      : ex.mode === 'walking_timer' ? 'Start Walk' : text.start;

  return (
    <Screen>
      <Stack.Screen options={{ title: ex.title }} />
      <Text style={styles.meta}>{ex.durationLabel} · {ex.level}</Text>

      {/* Stage */}
      {ex.mode === 'breathing_pacer' && (
        <Card>
          <View style={styles.stage}>
            <Animated.View style={[styles.ring, { transform: [{ scale }] }]}>
              <Text style={styles.ringBig}>{pacerLabel}</Text>
              <Text style={styles.ringSmall}>{mmss(elapsedSec)} / {mmss(targetSec)}</Text>
            </Animated.View>
            <Body>{pacerCue}</Body>
          </View>
        </Card>
      )}

      {ex.mode === 'acbt_cycle' && ex.phases && (
        <Card>
          <View style={styles.stage}>
            <Text style={styles.meta}>Cycle {phase.cycle} · Stage {phase.idx + 1} of {ex.phases.length}</Text>
            <View style={styles.ring}>
              <Text style={styles.ringName}>{ex.phases[phase.idx].name}</Text>
              <Text style={styles.ringBig}>{mmss(ex.phases[phase.idx].durationSec - (elapsedSec - phase.start))}</Text>
            </View>
            <Body>{ex.phases[phase.idx].cue}</Body>
          </View>
        </Card>
      )}

      {ex.mode === 'walking_timer' && (
        <Card>
          <View style={styles.stage}>
            <Text style={styles.meta}>Your prescribed walking session</Text>
            <View style={styles.row}>
              {[300, 600, 900].map((s) => (
                <Pressable
                  key={s}
                  disabled={running}
                  accessibilityRole="radio"
                  accessibilityState={{ selected: targetSec === s, disabled: running }}
                  onPress={() => { setTargetSec(s); clock.reset(); }}
                  style={[styles.chip, targetSec === s && styles.chipOn, running && { opacity: 0.5 }]}
                >
                  <Text style={[styles.chipText, targetSec === s && { color: '#fff' }]}>{s / 60} min</Text>
                </Pressable>
              ))}
            </View>
            <Text style={styles.bigTime}>{mmss(Math.max(0, targetSec - elapsedSec))}</Text>
            <Text style={styles.meta}>Time remaining</Text>
            <View style={styles.bar} accessibilityRole="progressbar">
              <View style={[styles.barFill, { width: `${Math.min(100, (elapsedSec / targetSec) * 100)}%` }]} />
            </View>
          </View>
          <Text style={styles.groupTitle}>Intra-session Breathlessness (Borg Score: {intraBorg}/10)</Text>
          <View style={styles.row}>
            {Array.from({ length: 11 }, (_, n) => (
              <Pressable
                key={n}
                accessibilityRole="radio"
                accessibilityLabel={`Borg ${n}`}
                accessibilityState={{ selected: intraBorg === n }}
                onPress={() => {
                  setIntraBorg(n);
                  if (n >= 7) Alert.alert('High Borg rating (7+). Please slow down or pause to recover.');
                }}
                style={[styles.borg, intraBorg === n && styles.chipOn]}
              >
                <Text style={[styles.chipText, intraBorg === n && { color: '#fff' }]}>{n}</Text>
              </Pressable>
            ))}
          </View>
          <Text style={styles.groupTitle}>How are you feeling?</Text>
          <View style={styles.row}>
            {FEELINGS.map((f) => (
              <Pressable
                key={f.id}
                accessibilityRole="radio"
                accessibilityState={{ selected: feeling === f.id }}
                onPress={() => {
                  setFeeling(f.id);
                  if (f.id === 'stopped') finish('stopped_early');
                }}
                style={[styles.chip, feeling === f.id && styles.chipOn]}
              >
                <Text style={[styles.chipText, feeling === f.id && { color: '#fff' }]}>{f.label}</Text>
              </Pressable>
            ))}
          </View>
        </Card>
      )}

      {ex.mode === 'strength_reps' && (
        <Card>
          <View style={styles.stage}>
            <Text style={styles.meta}>{targetReps} reps · {targetSets} sets · {ex.level}</Text>
            <View style={styles.ring}>
              <Text style={styles.ringSmall}>Set {set} of {targetSets}</Text>
              <Text style={styles.bigTime}>{restRemaining > 0 ? `${restRemaining}s` : `${rep}/${targetReps}`}</Text>
              <Text style={styles.ringSmall}>{restRemaining > 0 ? 'Rest & breathe' : 'Repetitions'}</Text>
            </View>
            <Body>
              {restRemaining > 0
                ? 'Take calm pursed-lip breaths before your next set.'
                : 'Exhale gently on effort, move smoothly without rushing.'}
            </Body>
          </View>
        </Card>
      )}

      <ErrorText>{log.error?.message}</ErrorText>

      {/* Controls */}
      {ex.mode === 'strength_reps' ? (
        <Button title="+1 Rep Completed" onPress={addRep} busy={busy || restRemaining > 0} />
      ) : (
        <Button title={toggleLabel} onPress={toggle} busy={busy} />
      )}
      {ex.mode === 'acbt_cycle' && <Button title="Next Stage →" variant="secondary" onPress={nextStage} busy={busy} />}
      {ex.mode === 'walking_timer' ? (
        <Button
          title="Stop & Log"
          variant="secondary"
          busy={busy}
          onPress={() => { clock.pause(); finish(elapsedSec >= targetSec * 0.6 ? 'completed' : 'stopped_early'); }}
        />
      ) : (
        <Button title={text.markCompleted} variant="secondary" busy={busy} onPress={() => finish('completed')} />
      )}

      <Card>
        <Text style={styles.groupTitle}>Instructions</Text>
        {ex.instructions.map((s, i) => (
          <Body key={i}>{i + 1}. {s}</Body>
        ))}
      </Card>
      {/* Video slot: render only when approvedVideo(ex) is non-null (see content/exercises.ts). */}

      <View style={styles.warn} accessibilityRole="alert">
        <Text style={styles.warnText}>
          <Text style={{ fontWeight: '700' }}>{text.safetyTitle}:</Text> {text.safetyBody}
        </Text>
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  meta: { fontSize: 13, color: colors.inkMuted, textAlign: 'center' },
  stage: { alignItems: 'center', gap: spacing.md },
  ring: {
    width: 220, height: 220, borderRadius: 110, backgroundColor: colors.teal100, borderWidth: 4, borderColor: colors.teal600,
    alignItems: 'center', justifyContent: 'center', padding: spacing.md,
  },
  ringBig: { fontSize: 28, fontWeight: '800', color: colors.teal900, textAlign: 'center' },
  ringName: { fontSize: 16, fontWeight: '700', color: colors.teal900, textAlign: 'center' },
  ringSmall: { fontSize: 14, color: colors.inkSecondary },
  bigTime: { fontSize: 44, fontWeight: '800', color: colors.teal900 },
  bar: { height: 10, alignSelf: 'stretch', backgroundColor: colors.subtle, borderRadius: 5, overflow: 'hidden' },
  barFill: { height: 10, backgroundColor: colors.teal700 },
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm, justifyContent: 'center' },
  chip: {
    minHeight: 44, justifyContent: 'center', paddingHorizontal: spacing.md,
    borderRadius: radius.md, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.surface,
  },
  chipOn: { backgroundColor: colors.teal700, borderColor: colors.teal700 },
  chipText: { fontSize: 14, fontWeight: '600', color: colors.ink },
  borg: {
    width: 44, height: 48, justifyContent: 'center', alignItems: 'center',
    borderRadius: radius.md, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.surface,
  },
  groupTitle: { fontSize: 16, fontWeight: '700', color: colors.ink },
  warn: { backgroundColor: colors.warnBg, borderRadius: radius.md, padding: spacing.md },
  warnText: { color: colors.warnText, fontSize: 14, lineHeight: 20 },
});
