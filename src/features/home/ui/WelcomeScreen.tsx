import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Animated from 'react-native-reanimated';
import { SafeAreaView } from 'react-native-safe-area-context';

import { askCapturePermissions } from '@/features/recording';
import { appSettings } from '@/features/settings';
import { Button } from '@/shared/ui/Button';
import { Icon, type IconName } from '@/shared/ui/Icon';
import { Logo } from '@/shared/ui/Logo';
import { rise } from '@/shared/ui/motion';
import { colors, fonts, radiusCard, space, type } from '@/shared/ui/theme';

/** What the players agree to (GDPR): what is filmed, where it stays, what is kept */
const PROMISES: { icon: IconName; text: string }[] = [
  { icon: 'camera', text: 'Les points sont filmés et lus sur ce téléphone, jamais envoyés.' },
  { icon: 'mic', text: 'Le micro sert à entendre l’annonce du score, sur le téléphone.' },
  { icon: 'check', text: 'Toutes les vidéos sont supprimées à la fin du match.' },
  { icon: 'settings', text: 'Prénoms ou initiales seulement : aucun compte, aucun serveur.' },
];

/**
 * The first launch: the players agree to how the app films (GDPR), then the camera and the
 * microphone are asked, one after the other. Bluetooth and the local network are asked by the
 * system the first time a session uses them. Shown once per phone
 */
export function WelcomeScreen() {
  const [asking, setAsking] = useState(false);
  const accept = async () => {
    setAsking(true);
    await askCapturePermissions();
    appSettings.update({ accepted: true });
  };

  return (
    <SafeAreaView style={styles.screen}>
      <Animated.View entering={rise(0)} style={styles.header}>
        <Logo height={72} />
        <Text style={styles.title}>Avant de commencer</Text>
      </Animated.View>
      <View style={styles.card}>
        {PROMISES.map((promise, i) => (
          <Animated.View
            key={promise.icon}
            entering={rise(i + 1)}
            style={[styles.row, i < PROMISES.length - 1 && styles.rowLine]}
          >
            <Icon name={promise.icon} color={colors.accent} />
            <Text style={styles.text}>{promise.text}</Text>
          </Animated.View>
        ))}
      </View>
      <Text style={styles.note}>
        Tous les joueurs filmés doivent être d’accord. L’app demande ensuite la caméra et le micro.
      </Text>
      <Button
        label={asking ? '…' : 'Nous sommes d’accord'}
        disabled={asking}
        onPress={() => void accept()}
        style={styles.button}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.bg, paddingHorizontal: space.l, gap: space.l },
  header: { alignItems: 'center', gap: space.m, marginTop: space.l },
  title: { ...type.title, color: colors.text },
  card: {
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.divider,
    borderRadius: radiusCard,
    paddingHorizontal: 18,
    paddingVertical: 6,
  },
  row: { flexDirection: 'row', alignItems: 'center', gap: 14, paddingVertical: 14 },
  rowLine: { borderBottomWidth: 1, borderBottomColor: colors.divider },
  text: { flex: 1, fontFamily: fonts.light, fontSize: 15, lineHeight: 21, color: colors.text },
  note: { fontFamily: fonts.light, fontSize: 14, lineHeight: 20, color: colors.textSoft },
  button: { marginTop: 'auto', marginBottom: space.l },
});
