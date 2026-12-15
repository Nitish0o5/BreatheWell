import { MaterialIcons } from '@expo/vector-icons';
import { StyleSheet, Text, View } from 'react-native';
import { colors, spacing } from '@/theme';

export function BrandHeader({ title }: { title?: string }) {
  return (
    <View style={styles.wrap}>
      <View style={styles.logo} accessibilityElementsHidden importantForAccessibility="no">
        <MaterialIcons name="air" size={40} color="#fff" />
      </View>
      <Text style={styles.name} accessibilityRole="header">BreatheWell</Text>
      <Text style={styles.tag}>Breathe better. Move better. Live better.</Text>
      {title ? <Text style={styles.title}>{title}</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { alignItems: 'center', gap: spacing.xs, paddingTop: spacing.xl * 1.5, paddingBottom: spacing.md },
  logo: {
    width: 80, height: 80, borderRadius: 40, backgroundColor: colors.teal700, alignItems: 'center',
    justifyContent: 'center', marginBottom: spacing.sm, elevation: 3,
  },
  name: { fontSize: 30, fontWeight: '800', color: colors.teal900, letterSpacing: -0.5 },
  tag: { fontSize: 14, color: colors.inkSecondary, textAlign: 'center' },
  title: { fontSize: 18, fontWeight: '700', color: colors.ink, marginTop: spacing.md },
});
