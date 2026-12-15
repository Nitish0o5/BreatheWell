import { Modal, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Body, Button, Card, H1 } from '@/components/ui';
import { redFlags } from '@/content/exercises';
import { emergency } from '@/content/learn';
import { colors, radius, spacing } from '@/theme';

export function EmergencyModal({ visible, onClose }: { visible: boolean; onClose: () => void }) {
  return (
    <Modal visible={visible} animationType="slide" onRequestClose={onClose}>
      <ScrollView style={{ backgroundColor: colors.canvas }} contentContainerStyle={{ padding: spacing.lg, gap: spacing.lg }}>
        <H1>{emergency.title}</H1>
        <View style={styles.danger} accessibilityRole="alert">
          <Text style={styles.dangerText}>
            <Text style={{ fontWeight: '700' }}>Seek urgent medical care immediately</Text>
            {emergency.lead.replace('Seek urgent medical care immediately', '')}
          </Text>
        </View>
        <Card>
          {redFlags.map((r) => (
            <Body key={r}>• {r}</Body>
          ))}
        </Card>
        <Card>
          <Text style={styles.stepsTitle}>{emergency.stepsTitle}</Text>
          {emergency.steps.map((s, i) => (
            <Body key={i}>{i + 1}. {s}</Body>
          ))}
        </Card>
        <Body muted>{emergency.note}</Body>
        <Button title="Close" onPress={onClose} />
      </ScrollView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  danger: { backgroundColor: colors.dangerBg, borderRadius: radius.md, padding: spacing.md },
  dangerText: { color: colors.dangerText, fontSize: 15, lineHeight: 21 },
  stepsTitle: { fontSize: 17, fontWeight: '700', color: colors.ink },
});
