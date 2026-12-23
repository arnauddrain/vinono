import { useState, type FormEvent } from 'react';
import { api, errorMessage } from '../api';
import { Button, ErrorMessage, Field, TextInput } from '../ui';

export function LoginPage() {
  const [user, setUser] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string>();
  const [sending, setSending] = useState(false);

  async function submit(event: FormEvent) {
    event.preventDefault();
    setSending(true);
    try {
      await api.login({ user, password });
      // Reload so every screen fetches its data again with the new session.
      window.location.reload();
    } catch (e) {
      setError(errorMessage(e));
      setSending(false);
    }
  }

  return (
    <div className="mx-auto flex min-h-dvh max-w-md flex-col justify-center gap-8 px-5 py-10">
      <div className="flex flex-col items-center gap-3">
        <img src="/logo.svg" alt="" className="size-24" />
        <h1 className="text-4xl font-bold text-wine-800">Vinono</h1>
      </div>
      <form
        onSubmit={(e) => void submit(e)}
        className="flex flex-col gap-4 rounded-2xl bg-white p-6 shadow-sm"
      >
        <Field label="Identifiant">
          <TextInput
            name="username"
            autoComplete="username"
            autoCapitalize="none"
            required
            value={user}
            onChange={(e) => setUser(e.target.value)}
          />
        </Field>
        <Field label="Mot de passe">
          <TextInput
            name="password"
            type="password"
            autoComplete="current-password"
            required
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />
        </Field>
        {error && <ErrorMessage>{error}</ErrorMessage>}
        <Button type="submit" disabled={sending}>
          {sending ? 'Connexion…' : 'Se connecter'}
        </Button>
      </form>
    </div>
  );
}
