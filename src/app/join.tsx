import { WelcomeScreen } from '@/features/home';
import { JoinSessionScreen } from '@/features/session';
import { useSettings } from '@/features/settings';

/** Opened by a lineo://join link too: the players' agreement comes first, then the join */
export default function JoinRoute() {
  const { accepted } = useSettings();
  return accepted ? <JoinSessionScreen /> : <WelcomeScreen />;
}
