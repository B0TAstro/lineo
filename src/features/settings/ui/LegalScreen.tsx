import { useEffect } from 'react';
import { BackHandler, ScrollView, StyleSheet, Text, View } from 'react-native';
import Animated from 'react-native-reanimated';
import { SafeAreaView } from 'react-native-safe-area-context';

import { IconButton } from '@/shared/ui/IconButton';
import { fadeIn, fadeOut } from '@/shared/ui/motion';
import { ScreenTitle } from '@/shared/ui/ScreenTitle';
import { colors, fonts, space, type } from '@/shared/ui/theme';

import type { LegalText } from '../logic/legal';

/**
 * The terms of use or the privacy policy, over the settings. An overlay rather than a route: the
 * settings are also opened over a match, which must stay where it is
 */
export function LegalScreen({ text, onClose }: { text: LegalText; onClose: () => void }) {
  // Android's back button closes the text, not the screen under it (over a match: the match)
  useEffect(() => {
    const back = BackHandler.addEventListener('hardwareBackPress', () => {
      onClose();
      return true;
    });
    return () => back.remove();
  }, [onClose]);

  return (
    <Animated.View
      entering={fadeIn}
      exiting={fadeOut}
      style={styles.overlay}
      // VoiceOver stays in the text: the settings behind are hidden from it (TalkBack: see the settings)
      accessibilityViewIsModal
    >
      <SafeAreaView style={styles.screen}>
        <View style={styles.header}>
          <IconButton icon="back" label="Retour aux paramètres" variant="plain" onPress={onClose} />
        </View>
        <ScrollView contentContainerStyle={styles.content}>
          <ScreenTitle section="Lineo" title={text.title} />
          <Text style={styles.updated}>{text.updated}</Text>
          {text.sections.map((section) => (
            <View key={section.heading} style={styles.section}>
              <Text style={styles.heading} accessibilityRole="header">
                {section.heading}
              </Text>
              {section.paragraphs.map((paragraph, i) => (
                <Text key={i} style={styles.paragraph}>
                  {paragraph}
                </Text>
              ))}
            </View>
          ))}
        </ScrollView>
      </SafeAreaView>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  overlay: { ...StyleSheet.absoluteFill, backgroundColor: colors.bg },
  screen: { flex: 1 },
  header: { flexDirection: 'row', paddingHorizontal: 12 },
  content: { paddingHorizontal: space.l, paddingTop: space.l, paddingBottom: 48, gap: space.l },
  updated: { fontFamily: fonts.light, fontSize: 13, color: colors.textDim, marginTop: -space.m },
  section: { gap: space.s },
  heading: { ...type.section, color: colors.accent },
  paragraph: { ...type.body, lineHeight: 24, color: colors.text },
});
