import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useQueryClient } from '@tanstack/react-query';
import { authApi } from '@/api/auth';
import { errorMessage } from '@/api/client';
import { AppText, Button, Screen, TextField } from '@/components';
import { useSession } from '@/stores/session';
import { spacing } from '@/theme';

/**
 * Sign in, or create an account.
 * A guest who creates an account keeps everything they've added.
 */
export default function Login() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const params = useLocalSearchParams<{ mode?: string }>();
  const user = useSession((s) => s.user);
  const isGuest = !!user?.isGuest;
  const [mode, setMode] = useState<'signin' | 'register'>(params.mode === 'register' ? 'register' : 'signin');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const registering = mode === 'register';

  const submit = async (): Promise<void> => {
    setError(null);
    if (!/^\S+@\S+\.\S+$/.test(email.trim())) return setError('Enter a valid email address.');
    if (registering && password.length < 8) return setError('Use at least 8 characters for your password.');
    if (!password) return setError('Enter your password.');

    setBusy(true);
    try {
      const body = { email: email.trim().toLowerCase(), password, ...(name.trim() ? { name: name.trim() } : {}) };
      const result = registering
        ? isGuest
          ? await authApi.upgrade(body)
          : await authApi.register(body)
        : await authApi.login(body);
      queryClient.clear();
      await useSession.getState().setSession(result.token, result.user);
      router.replace(result.user.onboardingComplete ? '/pantry' : '/onboarding');
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      setBusy(false);
    }
  };

  return (
    <Screen
      title={registering ? 'Create account' : 'Sign in'}
      edges={[]}
      footer={
        <>
          <Button label={registering ? 'Create account' : 'Sign in'} loading={busy} onPress={() => void submit()} />
          <Button
            label={registering ? 'I already have an account' : 'Create an account instead'}
            variant="ghost"
            onPress={() => {
              setError(null);
              setMode(registering ? 'signin' : 'register');
            }}
          />
        </>
      }
    >
      <View style={styles.body}>
        {registering && isGuest ? (
          <AppText color="muted">Your pantry, recipes and list stay with you, and you can sign in on any phone.</AppText>
        ) : null}
        {!registering && isGuest ? (
          <AppText color="muted">
            Signing in to another account replaces what you've added as a guest on this phone.
          </AppText>
        ) : null}
        {registering ? (
          <TextField label="Name (optional)" value={name} onChangeText={setName} autoComplete="name" />
        ) : null}
        <TextField
          label="Email"
          value={email}
          onChangeText={setEmail}
          autoCapitalize="none"
          autoComplete="email"
          keyboardType="email-address"
          textContentType="emailAddress"
        />
        <TextField
          label="Password"
          value={password}
          onChangeText={setPassword}
          secureTextEntry
          autoComplete={registering ? 'new-password' : 'current-password'}
          textContentType={registering ? 'newPassword' : 'password'}
          onSubmitEditing={() => void submit()}
        />
        {error ? (
          <AppText color="danger" accessibilityLiveRegion="polite">
            {error}
          </AppText>
        ) : null}
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  body: { paddingHorizontal: spacing.lg, gap: spacing.lg },
});
