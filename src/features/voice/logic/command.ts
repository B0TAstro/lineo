/**
 * The word that marks a deliberate correction rather than a normal call. It is
 * in the Vosk French lexicon (checked against the model, not assumed), and the
 * only command word in the grammar: one word keeps the grammar small.
 *
 * An explicit command is a second way to corroborate a long jump, next to the
 * spoken games count. It matters most during the FIRST game, where there is no
 * games count yet and a long jump would otherwise be impossible by voice.
 */
export const COMMAND_SPOKEN = 'correction';

export interface Command {
  rest: string[];
}

export function splitCommand(tokens: string[]): Command | null {
  const first = tokens[0];
  if (first !== COMMAND_SPOKEN) return null;

  const rest = tokens.slice(1);
  // A command on its own says nothing about the score.
  if (rest.length === 0) return null;

  return { rest };
}
