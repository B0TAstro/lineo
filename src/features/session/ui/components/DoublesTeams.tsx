import { StyleSheet, Text, View } from 'react-native';

import { Chip } from '@/shared/ui/Chip';
import { SectionLabel } from '@/shared/ui/SectionLabel';
import { TextField } from '@/shared/ui/TextField';
import { colors, fonts, space } from '@/shared/ui/theme';

import {
  type DoublesDraft,
  members,
  otherFirst,
  otherTeam,
  teamsReady,
} from '../../logic/doublesDraft';

/** Step 3 of a doubles session: the two team names, who plays in which, who serves first */
export function DoublesTeams({
  draft,
  onChange,
}: {
  draft: DoublesDraft;
  onChange: (draft: DoublesDraft) => void;
}) {
  const setPlayer = (index: number, patch: Partial<DoublesDraft['players'][number]>) =>
    onChange({
      ...draft,
      players: draft.players.map((player, i) => (i === index ? { ...player, ...patch } : player)),
    });
  const playerName = (index: number) => draft.players[index]?.name || `Joueur ${index + 1}`;
  const firstTeam = draft.players[draft.firstServer]?.team ?? 'A';
  const secondTeam = otherTeam(firstTeam);
  const otherLead = otherFirst(draft);

  return (
    <View style={styles.fields}>
      <View style={styles.field}>
        <SectionLabel>Équipes</SectionLabel>
        <View style={styles.row}>
          {(['A', 'B'] as const).map((team) => (
            <TextField
              key={team}
              value={draft.teams[team]}
              onChangeText={(name) =>
                onChange({ ...draft, teams: { ...draft.teams, [team]: name } })
              }
              placeholder={`Équipe ${team}`}
              maxLength={16}
              style={styles.input}
            />
          ))}
        </View>
      </View>

      <View style={styles.field}>
        <SectionLabel>Joueurs</SectionLabel>
        <View style={styles.players}>
          {draft.players.map((player, i) => (
            <View key={i} style={styles.player}>
              <TextField
                value={player.name}
                onChangeText={(name) => setPlayer(i, { name })}
                placeholder="Prénom ou initiales"
                maxLength={16}
                style={styles.input}
              />
              <View style={styles.teamChoice}>
                {(['A', 'B'] as const).map((team) => (
                  <Chip
                    key={team}
                    label={team}
                    selected={player.team === team}
                    onPress={() => setPlayer(i, { team })}
                    style={styles.chip}
                  />
                ))}
              </View>
            </View>
          ))}
        </View>
        {!teamsReady(draft) && <Text style={styles.hint}>Deux joueurs dans chaque équipe.</Text>}
      </View>

      <View style={styles.field}>
        <SectionLabel>Premier serveur</SectionLabel>
        <View style={styles.servers}>
          {draft.players.map((_, i) => (
            <Chip
              key={i}
              label={playerName(i)}
              selected={draft.firstServer === i}
              compact
              onPress={() => onChange({ ...draft, firstServer: i })}
              style={styles.chip}
            />
          ))}
        </View>
      </View>

      <View style={styles.field}>
        <SectionLabel>
          Premier serveur · {draft.teams[secondTeam] || `Équipe ${secondTeam}`}
        </SectionLabel>
        <View style={styles.servers}>
          {members(draft, secondTeam).map((i) => (
            <Chip
              key={i}
              label={playerName(i)}
              selected={otherLead === i}
              compact
              onPress={() => onChange({ ...draft, otherServer: i })}
              style={styles.chip}
            />
          ))}
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  fields: { gap: 20 },
  field: { gap: space.sm },
  row: { flexDirection: 'row', gap: space.sm },
  input: { flex: 1, height: 52, fontFamily: fonts.regular },
  players: { gap: space.s },
  player: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  teamChoice: { width: 118, flexDirection: 'row', gap: 6 },
  servers: { flexDirection: 'row', gap: space.s },
  chip: { height: 52 },
  hint: { fontFamily: fonts.light, fontSize: 14, color: colors.warning },
});
