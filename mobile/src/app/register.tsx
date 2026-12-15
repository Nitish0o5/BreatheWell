import { Link } from 'expo-router';
import { useState } from 'react';
import { ApiError } from '@/api/client';
import { useAuth } from '@/auth/AuthContext';
import { BrandHeader } from '@/components/BrandHeader';
import { Body, Button, Card, ErrorText, Field, Screen } from '@/components/ui';

export default function Register() {
  const { register } = useAuth();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const submit = async () => {
    setBusy(true);
    setError(null);
    try {
      // consent is sent explicitly: the server defaults a missing value to "accepted".
      // TODO: replace with a real consent screen once the notice text is supplied by the product owner.
      await register({ name, email, password, consent_accepted: true });
    } catch (e) {
      setError(e instanceof ApiError ? e.message : 'Something went wrong.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <Screen>
      <BrandHeader title="Create your account" />
      <Card>
        <Field label="Full name" value={name} onChangeText={setName} autoComplete="name" />
        <Field label="Email" value={email} onChangeText={setEmail} autoCapitalize="none" keyboardType="email-address" autoComplete="email" />
        <Field label="Password or PIN (min. 4 characters)" value={password} onChangeText={setPassword} secureTextEntry />
        <ErrorText>{error}</ErrorText>
        <Button title="Create account" onPress={submit} busy={busy} />
      </Card>
      <Link href="/sign-in"><Body>Already registered? Sign in</Body></Link>
    </Screen>
  );
}
