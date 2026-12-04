import { router } from 'expo-router';
import { useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import Animated from 'react-native-reanimated';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Button } from '@/shared/ui/Button';
import { slideIn } from '@/shared/ui/motion';
import { ScreenHeader } from '@/shared/ui/ScreenHeader';
import { ScreenTitle } from '@/shared/ui/ScreenTitle';
import { TextField } from '@/shared/ui/TextField';
import { colors, space, type } from '@/shared/ui/theme';
import { DEFAULT_FORM, type SetupForm } from '@/sports/tennis';

import { Choice } from './components/Choice';
import { DoublesTeams } from './components/DoublesTeams';
import { Field } from './components/Field';
import { Steps } from './components/Steps';
import { DEFAULT_DOUBLES, type DoublesDraft, teamsReady } from '../logic/doublesDraft';
import { encodeForm } from '../logic/setup';
import { type MatchFormat, toForm } from '../logic/toForm';
import { newSession } from '../newSession';

const STEPS = ['Type de match', 'Le terrain', 'Les joueurs'] as const;

/** Three short steps, everything prefilled: the first point is filmed in under a minute */
export function CreateSessionScreen() {
  const [form, setForm] = useState<SetupForm>(DEFAULT_FORM);
  const [step, setStep] = useState(0);
  // The next step comes in from the right, going back brings the one before from the left
  const [from, setFrom] = useState<'right' | 'left'>('right');
  const goTo = (next: number) => {
    setFrom(next > step ? 'right' : 'left');
    setStep(next);
  };
  const [format, setFormat] = useState<MatchFormat>({ doubles: false, bestOf: 3 });
  const [doubles, setDoubles] = useState<DoublesDraft>(DEFAULT_DOUBLES);
  const update = (patch: Partial<SetupForm>) => setForm((previous) => ({ ...previous, ...patch }));
  const last = step === STEPS.length - 1;
  // Doubles: two players in each team before the match can start
  const blocked = last && format.doubles && !teamsReady(doubles);
  // The key is worked out from the phrase: a fraction of a second, during which « Créer » waits
  const [creating, setCreating] = useState(false);

  const back = () => (step > 0 ? goTo(step - 1) : router.back());
  const create = async () => {
    setCreating(true);
    const { phrase, sessionId, key } = await newSession();
    router.replace({
      pathname: '/match',
      params: {
        role: 'host',
        s: sessionId,
        k: key,
        p: phrase,
        form: encodeForm(toForm(form, format, doubles)),
      },
    });
  };

  return (
    <SafeAreaView style={styles.screen}>
      <ScreenHeader back={{ onPress: back }} close={{ onPress: () => router.back() }} />

      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        <ScreenTitle
          section={`Nouvelle session · ${step + 1}/${STEPS.length}`}
          title={step === 2 && format.doubles ? 'Les équipes' : (STEPS[step] ?? '')}
        />

        <Animated.View key={step} entering={slideIn(from)}>
          {step === 0 && (
            <View style={styles.fields}>
              <Field label="Format">
                <Choice
                  options={[
                    { value: false, label: 'Simple' },
                    { value: true, label: 'Double' },
                  ]}
                  value={format.doubles}
                  onChange={(doubles) => setFormat({ ...format, doubles })}
                />
              </Field>
              <Field label="Nombre de sets">
                <Choice
                  options={[
                    { value: '3', label: '3 sets' },
                    { value: '5', label: '5 sets' },
                  ]}
                  value={String(format.bestOf)}
                  onChange={(bestOf) => setFormat({ ...format, bestOf: bestOf === '5' ? 5 : 3 })}
                />
              </Field>
              <Field label="Dernier set">
                <Choice
                  options={[
                    { value: true, label: 'Super tie-break' },
                    { value: false, label: 'Set normal' },
                  ]}
                  value={form.superTieBreak}
                  onChange={(superTieBreak) => update({ superTieBreak })}
                />
              </Field>
              <Field label="À 40-40">
                <Choice
                  options={[
                    { value: false, label: 'Avantage' },
                    { value: true, label: 'Point décisif' },
                  ]}
                  value={form.noAd}
                  onChange={(noAd) => update({ noAd })}
                />
              </Field>
            </View>
          )}

          {step === 1 && (
            <View style={styles.fields}>
              <Field label="Lieu">
                <Choice
                  options={[
                    { value: 'indoor', label: 'Intérieur' },
                    { value: 'outdoor', label: 'Extérieur' },
                  ]}
                  value={form.court.place}
                  onChange={(place) => update({ court: { ...form.court, place } })}
                />
              </Field>
              <Field label="Surface">
                <Choice
                  options={[
                    { value: 'grass', label: 'Gazon' },
                    { value: 'hard', label: 'Dur' },
                    { value: 'dirt', label: 'Terre battue' },
                  ]}
                  value={form.court.surface}
                  onChange={(surface) => update({ court: { ...form.court, surface } })}
                />
              </Field>
              <Text style={styles.hint}>
                Ces informations aident l&apos;app à régler la détection selon la lumière et la
                couleur du sol.
              </Text>
            </View>
          )}

          {step === 2 && format.doubles && <DoublesTeams draft={doubles} onChange={setDoubles} />}

          {step === 2 && !format.doubles && (
            <View style={styles.fields}>
              <Field label="Joueurs">
                <View style={styles.names}>
                  <TextField
                    value={form.nameA}
                    onChangeText={(nameA) => update({ nameA })}
                    placeholder="Prénom ou initiales"
                    maxLength={16}
                  />
                  <TextField
                    value={form.nameB}
                    onChangeText={(nameB) => update({ nameB })}
                    placeholder="Prénom ou initiales"
                    maxLength={16}
                  />
                </View>
              </Field>
              <Field label="Premier serveur">
                <Choice
                  options={[
                    { value: 'A', label: form.nameA || 'Joueur A' },
                    { value: 'B', label: form.nameB || 'Joueur B' },
                  ]}
                  value={form.firstServer}
                  onChange={(firstServer) => update({ firstServer })}
                />
              </Field>
              <Text style={styles.hint}>
                Prénoms ou initiales uniquement. Rien n&apos;est enregistré après le match.
              </Text>
            </View>
          )}
        </Animated.View>
      </ScrollView>

      <View style={styles.footer}>
        <Steps count={STEPS.length} current={step} />
        <View style={styles.buttons}>
          {step > 0 && (
            <Button label="Retour" variant="ghost" onPress={back} style={styles.backButton} />
          )}
          <Button
            label={last ? (creating ? '…' : 'Créer') : 'Suivant'}
            disabled={creating || blocked}
            onPress={last ? () => void create() : () => goTo(step + 1)}
            style={styles.nextButton}
          />
        </View>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.bg },
  content: { paddingHorizontal: space.l, paddingTop: space.l, gap: space.xl },
  fields: { gap: space.l },
  names: { gap: space.sm },
  hint: { ...type.hint, color: colors.textSoft },
  footer: { paddingHorizontal: space.l, paddingBottom: space.l, gap: space.xl },
  buttons: { flexDirection: 'row', gap: space.sm },
  backButton: { width: 112 },
  nextButton: { flex: 1 },
});
