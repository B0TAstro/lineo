import { router } from 'expo-router';
import { StyleSheet, Text, View } from 'react-native';
import Animated from 'react-native-reanimated';
import { SafeAreaView } from 'react-native-safe-area-context';

import { useSettings } from '@/features/settings';
import { Button } from '@/shared/ui/Button';
import { Icon, type IconName } from '@/shared/ui/Icon';
import { IconButton } from '@/shared/ui/IconButton';
import { Logo } from '@/shared/ui/Logo';
import { rise } from '@/shared/ui/motion';
import { colors, fonts, radiusCard, space, type } from '@/shared/ui/theme';

import { WelcomeScreen } from './WelcomeScreen';

/** How the app is used, in three steps: the last one, VAR, is the accent */
const TIPS: { icon: IconName; title: string; text: string; accent?: boolean }[] = [
  { icon: 'camera', title: 'Posez votre téléphone', text: 'Un à chaque fond de court.' },
  {
    icon: 'mic',
    title: 'Jouez normalement, l’app suit',
    text: 'Annoncez le score comme d’habitude, il se met à jour tout seul.',
  },
  {
    icon: 'rewind',
    title: 'Un doute ? Appuyez sur la VAR',
    text: 'Revoyez le point au ralenti et décidez ensemble.',
    accent: true,
  },
];

/** The first screen: create a session, or join one with its QR code. First launch: the agreement */
export function HomeScreen() {
  const { accepted } = useSettings();
  if (!accepted) return <WelcomeScreen />;
  return (
    <SafeAreaView style={styles.screen}>
      <View style={styles.top}>
        <IconButton
          icon="settings"
          label="Paramètres"
          variant="plain"
          onPress={() => router.push('/settings')}
        />
      </View>
      <Animated.View
        entering={rise(0)}
        style={styles.header}
        accessibilityRole="header"
        accessibilityLabel="Lineo"
      >
        <Logo height={110} />
        <Text style={styles.tagline}>la ligne a toujours raison.</Text>
      </Animated.View>

      <View style={styles.spaceAbove} />
      <View style={styles.card}>
        {TIPS.map((tip, i) => (
          <Animated.View
            key={tip.icon}
            entering={rise(i + 1)}
            style={[styles.tip, i < TIPS.length - 1 && styles.tipLine]}
          >
            <View style={[styles.tipIcon, tip.accent && styles.tipIconAccent]}>
              <Icon name={tip.icon} color={tip.accent ? colors.onAccent : colors.text} />
            </View>
            <View style={styles.tipText}>
              <Text style={styles.tipTitle}>{tip.title}</Text>
              <Text style={styles.tipBody}>{tip.text}</Text>
            </View>
          </Animated.View>
        ))}
      </View>
      <View style={styles.spaceBelow} />

      <Animated.View entering={rise(TIPS.length + 1)} style={styles.actions}>
        <Button label="Créer une session" onPress={() => router.push('/create')} />
        <Button
          label="Rejoindre une session"
          variant="secondary"
          onPress={() => router.push('/join')}
        />
      </Animated.View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.bg, paddingHorizontal: space.l },
  top: { flexDirection: 'row', justifyContent: 'flex-end', marginRight: -10 },
  header: { alignItems: 'center', marginTop: space.s },
  tagline: { ...type.body, fontSize: 17, color: colors.accent },
  // Figma keeps more air above the card than below it
  spaceAbove: { flex: 2.3 },
  spaceBelow: { flex: 1 },
  card: {
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.divider,
    borderRadius: radiusCard,
    paddingHorizontal: 18,
    paddingVertical: 6,
  },
  tip: { flexDirection: 'row', alignItems: 'center', gap: 14, paddingVertical: 12 },
  tipLine: { borderBottomWidth: 1, borderBottomColor: colors.divider },
  tipIcon: {
    width: 44,
    height: 44,
    borderRadius: 22,
    borderWidth: 1,
    borderColor: colors.borderFaint,
    alignItems: 'center',
    justifyContent: 'center',
  },
  tipIconAccent: { backgroundColor: colors.accent, borderColor: colors.accent },
  tipText: { flex: 1, gap: 2 },
  tipTitle: { fontFamily: fonts.medium, fontSize: 17, color: colors.text },
  tipBody: { fontFamily: fonts.light, fontSize: 14, lineHeight: 20, color: colors.textSoft },
  actions: { gap: 12, marginBottom: space.l },
});
