import type { ReactNode } from 'react';
import {
  ActivityIndicator, Platform, Pressable, RefreshControl, ScrollView, StyleSheet, Text, TextInput, View,
  type TextInputProps,
} from 'react-native';
import { colors, radius, spacing } from '@/theme';

export function Screen({
  children, onRefresh, refreshing,
}: { children: ReactNode; onRefresh?: () => void; refreshing?: boolean }) {
  return (
    <ScrollView
      style={{ backgroundColor: colors.canvas }}
      contentContainerStyle={styles.screen}
      keyboardShouldPersistTaps="handled"
      refreshControl={
        onRefresh ? (
          <RefreshControl refreshing={!!refreshing} onRefresh={onRefresh} colors={[colors.teal700]} tintColor={colors.teal700} />
        ) : undefined
      }
    >
      {children}
    </ScrollView>
  );
}

export function Card({ children, tone = 'default' }: { children: ReactNode; tone?: 'default' | 'hero' | 'soft' }) {
  return <View style={[styles.card, tone === 'hero' && styles.cardHero, tone === 'soft' && styles.cardSoft]}>{children}</View>;
}

export function H1({ children, light }: { children: ReactNode; light?: boolean }) {
  return <Text style={[styles.h1, light && { color: '#fff' }]} accessibilityRole="header">{children}</Text>;
}

export function SectionTitle({ children, right }: { children: ReactNode; right?: ReactNode }) {
  return (
    <View style={styles.sectionRow}>
      <Text style={styles.sectionTitle} accessibilityRole="header">{children}</Text>
      {right}
    </View>
  );
}

export function Body({ children, muted, light }: { children: ReactNode; muted?: boolean; light?: boolean }) {
  return (
    <Text style={[styles.body, muted && { color: colors.inkMuted }, light && { color: 'rgba(255,255,255,0.9)' }]}>
      {children}
    </Text>
  );
}

type BadgeTone = 'teal' | 'success' | 'warn' | 'danger' | 'neutral';
const badgeTones: Record<BadgeTone, { bg: string; fg: string }> = {
  teal: { bg: colors.teal100, fg: colors.teal900 },
  success: { bg: colors.successBg, fg: colors.successText },
  warn: { bg: colors.warnBg, fg: colors.warnText },
  danger: { bg: colors.dangerBg, fg: colors.dangerText },
  neutral: { bg: colors.subtle, fg: colors.inkSecondary },
};

export function Badge({ children, tone = 'neutral' }: { children: ReactNode; tone?: BadgeTone }) {
  const t = badgeTones[tone];
  return <Text style={[styles.badge, { backgroundColor: t.bg, color: t.fg }]}>{children}</Text>;
}

export function ProgressBar({ pct, label }: { pct: number; label: string }) {
  const clamped = Math.max(0, Math.min(100, pct));
  return (
    <View
      style={styles.track}
      accessible
      accessibilityRole="progressbar"
      accessibilityLabel={label}
      accessibilityValue={{ min: 0, max: 100, now: clamped }}
    >
      <View style={[styles.fill, { width: `${clamped}%`, backgroundColor: clamped >= 100 ? colors.successText : colors.teal600 }]} />
    </View>
  );
}

type ButtonVariant = 'primary' | 'secondary' | 'hero' | 'heroGhost' | 'danger';

export function Button({
  title, onPress, busy, variant = 'primary',
}: { title: string; onPress: () => void; busy?: boolean; variant?: ButtonVariant }) {
  const v = buttonVariants[variant];
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={title}
      accessibilityState={{ disabled: !!busy, busy: !!busy }}
      disabled={busy}
      onPress={onPress}
      android_ripple={{ color: 'rgba(0,0,0,0.12)' }}
      style={({ pressed }) => [styles.button, v.container, pressed && Platform.OS !== 'android' && { opacity: 0.85 }]}
    >
      {busy ? <ActivityIndicator color={v.text} /> : <Text style={[styles.buttonText, { color: v.text }]}>{title}</Text>}
    </Pressable>
  );
}

const buttonVariants: Record<ButtonVariant, { container: object; text: string }> = {
  primary: { container: { backgroundColor: colors.teal700 }, text: '#fff' },
  secondary: { container: { backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border }, text: colors.teal700 },
  hero: { container: { backgroundColor: '#fff' }, text: colors.teal900 },
  heroGhost: { container: { backgroundColor: 'rgba(255,255,255,0.16)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.35)' }, text: '#fff' },
  danger: { container: { backgroundColor: colors.dangerText }, text: '#fff' },
};

export function Field({ label, ...props }: { label: string } & TextInputProps) {
  return (
    <View style={{ gap: spacing.xs }}>
      <Text style={styles.label}>{label}</Text>
      <TextInput accessibilityLabel={label} placeholderTextColor={colors.inkMuted} style={styles.input} {...props} />
    </View>
  );
}

export function ErrorText({ children }: { children?: string | null }) {
  if (!children) return null;
  return <Text style={styles.error} accessibilityLiveRegion="polite">{children}</Text>;
}

const styles = StyleSheet.create({
  screen: { padding: spacing.lg, gap: spacing.lg, flexGrow: 1, paddingBottom: spacing.xl * 2 },
  card: {
    backgroundColor: colors.surface, borderRadius: radius.lg, padding: spacing.lg, gap: spacing.sm,
    borderWidth: 1, borderColor: colors.border, elevation: 1,
  },
  cardHero: { backgroundColor: colors.teal900, borderColor: colors.teal900, gap: spacing.md, padding: spacing.xl, elevation: 3 },
  cardSoft: { backgroundColor: colors.teal50, borderColor: colors.teal100 },
  h1: { fontSize: 26, fontWeight: '800', color: colors.teal900, letterSpacing: -0.3 },
  sectionRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: spacing.sm },
  sectionTitle: { fontSize: 18, fontWeight: '700', color: colors.ink },
  body: { fontSize: 16, lineHeight: 23, color: colors.ink },
  badge: {
    fontSize: 12, fontWeight: '700', paddingHorizontal: spacing.md, paddingVertical: 5, borderRadius: 999,
    overflow: 'hidden', textTransform: 'capitalize', alignSelf: 'flex-start',
  },
  track: { height: 12, backgroundColor: colors.subtle, borderRadius: 6, overflow: 'hidden' },
  fill: { height: 12, borderRadius: 6 },
  button: {
    minHeight: 52, borderRadius: radius.md, alignItems: 'center', justifyContent: 'center',
    paddingHorizontal: spacing.lg, overflow: 'hidden',
  },
  buttonText: { fontSize: 16, fontWeight: '700' },
  label: { fontSize: 14, fontWeight: '600', color: colors.inkSecondary },
  input: {
    minHeight: 52, borderWidth: 1, borderColor: colors.border, borderRadius: radius.md, paddingHorizontal: spacing.md,
    fontSize: 16, color: colors.ink, backgroundColor: colors.surface,
  },
  error: { color: colors.dangerText, backgroundColor: colors.dangerBg, padding: spacing.md, borderRadius: radius.md, fontSize: 14, lineHeight: 20 },
});
