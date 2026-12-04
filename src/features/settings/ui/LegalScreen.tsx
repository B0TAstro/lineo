import { useEffect } from 'react';
import { BackHandler, ScrollView, StyleSheet, Text, View } from 'react-native';
import Animated from 'react-native-reanimated';
import { SafeAreaView } from 'react-native-safe-area-context';

import { fadeIn, fadeOut } from '@/shared/ui/motion';
import { ScreenHeader } from '@/shared/ui/ScreenHeader';
import { ScreenTitle } from '@/shared/ui/ScreenTitle';
import { SectionLabel } from '@/shared/ui/SectionLabel';
import { colors, space, type } from '@/shared/ui/theme';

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
        <ScreenHeader back={{ label: 'Retour aux paramètres', onPress: onClose }} />
        <ScrollView contentContainerStyle={styles.content}>
          <ScreenTitle section="Lineo" title={text.title} />
          <Text style={styles.updated}>{text.updated}</Text>
          {text.sections.map((section) => (
            <View key={section.heading} style={styles.section}>
              <SectionLabel tone="accent" accessibilityRole="header">
                {section.heading}
              </SectionLabel>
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
  content: {
    paddingHorizontal: space.l,
    paddingTop: space.l,
    paddingBottom: space.xxl,
    gap: space.l,
  },
  updated: { ...type.detail, color: colors.textDim, marginTop: -space.m },
  section: { gap: space.s },
  paragraph: { ...type.body, lineHeight: 24, color: colors.text },
});
