import { StyleSheet, Text, View } from 'react-native';

import { Chip } from '@/shared/ui/Chip';
import { TextField } from '@/shared/ui/TextField';
import { colors, fonts, space, type } from '@/shared/ui/theme';

/**
 * A doubles session as it is being set: the two team names, who plays in which, and who serves
 * first for each team. The four then serve in turn: the first server, the other team's first,
 * the first server's partner, the other team's second
 */
export type DoublesDraft = {
  teams: { A: string; B: string };
  players: { name: string; team: 'A' | 'B' }[];
  /** Index in `players`: serves the first game of the match */
  firstServer: number;
  /** Index in `players`: serves first for the other team (the second game) */
  otherServer: number;
};

export const DEFAULT_DOUBLES: DoublesDraft = {
  teams: { A: 'Équipe A', B: 'Équipe B' },
  players: [
    { name: '', team: 'A' },
    { name: '', team: 'A' },
    { name: '', team: 'B' },
    { name: '', team: 'B' },
  ],
  firstServer: 0,
  otherServer: 2,
};

const other = (team: 'A' | 'B') => (team === 'A' ? 'B' : 'A');
const members = (draft: DoublesDraft, team: 'A' | 'B') =>
  draft.players.flatMap((player, index) => (player.team === team ? [index] : []));

/** Two players in each team: a doubles match can start */
export const teamsReady = (draft: DoublesDraft) =>
  members(draft, 'A').length === 2 && members(draft, 'B').length === 2;

/** Who serves first for the other team: the one picked if still in it, else its first player */
function otherFirst(draft: DoublesDraft): number | undefined {
  const team = other(draft.players[draft.firstServer]?.team ?? 'A');
  const inIt = members(draft, team);
  return inIt.includes(draft.otherServer) ? draft.otherServer : inIt[0];
}

/** Each team's players in serving order, the one who serves first for it first */
export function servingOrder(draft: DoublesDraft): { A: string[]; B: string[] } {
  const leads = [draft.firstServer, otherFirst(draft)];
  const team = (side: 'A' | 'B') => {
    const inIt = members(draft, side);
    const lead = inIt.find((index) => leads.includes(index));
    return [...inIt.filter((i) => i === lead), ...inIt.filter((i) => i !== lead)].map(
      // A blank name gets its default here, from its own place: once reordered, « Joueur 2 »
      // chosen to serve first would otherwise be renamed « Joueur 1 »
      (index) => draft.players[index]?.name.trim() || `Joueur ${index + 1}`,
    );
  };
  return { A: team('A'), B: team('B') };
}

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
  const otherTeam = other(firstTeam);
  const otherLead = otherFirst(draft);

  return (
    <View style={styles.fields}>
      <View style={styles.field}>
        <Text style={styles.label}>Équipes</Text>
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
        <Text style={styles.label}>Joueurs</Text>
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
        <Text style={styles.label}>Premier serveur</Text>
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
        <Text style={styles.label}>
          Premier serveur · {draft.teams[otherTeam] || `Équipe ${otherTeam}`}
        </Text>
        <View style={styles.servers}>
          {members(draft, otherTeam).map((i) => (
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
  field: { gap: 12 },
  label: { ...type.section, color: colors.textDim },
  row: { flexDirection: 'row', gap: 12 },
  input: { flex: 1, height: 52, fontFamily: fonts.regular },
  players: { gap: space.s },
  player: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  teamChoice: { width: 118, flexDirection: 'row', gap: 6 },
  servers: { flexDirection: 'row', gap: space.s },
  chip: { height: 52 },
  hint: { fontFamily: fonts.light, fontSize: 14, color: colors.warning },
});
