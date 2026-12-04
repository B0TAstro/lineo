import { router } from 'expo-router';
import { useEffect } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useCameraPermission } from 'react-native-vision-camera';

import { Button } from '@/shared/ui/Button';
import { ScreenHeader } from '@/shared/ui/ScreenHeader';
import { ScreenTitle } from '@/shared/ui/ScreenTitle';
import { SectionLabel } from '@/shared/ui/SectionLabel';
import { TextField } from '@/shared/ui/TextField';
import { colors, fonts, space, type } from '@/shared/ui/theme';

import { useGuestJoin } from '../useGuestJoin';
import { usePhraseJoin } from '../usePhraseJoin';
import { useQrJoin } from '../useQrJoin';
import { ScanFrame } from './components/ScanFrame';

/**
 * Joining a session (design.md §5.3): the host's QR code, or its phrase. Also reached through
 * the lineo://join link
 */
export function JoinSessionScreen() {
  const join = useGuestJoin();
  const qr = useQrJoin(join);
  const byPhrase = usePhraseJoin(join);
  const { hasPermission, canRequestPermission, requestPermission } = useCameraPermission();

  useEffect(() => {
    if (!hasPermission && canRequestPermission) requestPermission();
  }, [hasPermission, canRequestPermission, requestPermission]);

  return (
    <SafeAreaView style={styles.screen}>
      <ScreenHeader close={{ onPress: () => router.back() }} />
      <View style={styles.content}>
        <ScreenTitle section="Session" title="Rejoindre" />

        <ScanFrame hasPermission={hasPermission} scanner={qr.scanner} />

        {qr.invalid && <Text style={styles.invalid}>Ce n’est pas un code de session Lineo.</Text>}

        <View style={styles.field}>
          <SectionLabel>Ou saisissez la phrase de session</SectionLabel>
          <TextField
            value={byPhrase.phrase}
            onChangeText={byPhrase.setPhrase}
            placeholder="XE56-JFHF-K3QB"
            autoCapitalize="characters"
            autoCorrect={false}
          />
          <Text style={styles.hint}>
            {byPhrase.phrase.length > 0 && !byPhrase.complete
              ? 'Phrase incomplète : 3 groupes de 4 caractères.'
              : 'La phrase s’affiche sous le QR code, sur le téléphone hôte.'}
          </Text>
        </View>
      </View>

      <View style={styles.footer}>
        <Button
          label={byPhrase.joining ? '…' : 'Rejoindre'}
          disabled={!byPhrase.complete || byPhrase.joining}
          onPress={byPhrase.submit}
        />
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.bg },
  content: { flex: 1, paddingHorizontal: space.l, paddingTop: space.l, gap: space.l },
  invalid: { fontFamily: fonts.light, fontSize: 15, color: colors.text },
  field: { gap: space.sm },
  hint: { ...type.hint, color: colors.textSoft },
  footer: { paddingHorizontal: space.l, paddingBottom: space.l },
});
