import { Redirect } from 'expo-router';
import { useMe } from '@/api/auth';
import { Button, ErrorState, LoadingState, Screen } from '@/components';
import { errorMessage } from '@/api/client';
import { useSession } from '@/stores/session';

/** Decides where to start: onboarding for new people, the pantry for everyone else. */
export default function Index() {
  const ready = useSession((s) => s.ready);
  const token = useSession((s) => s.token);
  const me = useMe();

  if (!ready) return <LoadingState />;
  if (!token) return <Redirect href="/onboarding" />;
  if (me.isPending) return <LoadingState />;
  if (me.isError) {
    return (
      <Screen scroll={false}>
        <ErrorState message={errorMessage(me.error)} onRetry={() => void me.refetch()} />
        <Button label="Sign out" variant="ghost" onPress={() => void useSession.getState().signOut()} />
      </Screen>
    );
  }
  if (!me.data.onboardingComplete) return <Redirect href="/onboarding" />;
  return <Redirect href="/pantry" />;
}
