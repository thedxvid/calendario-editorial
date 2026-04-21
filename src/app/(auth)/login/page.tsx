'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { createClient } from '@/lib/supabase/client';
import { toast } from 'sonner';

type Mode = 'password' | 'magic';

export default function LoginPage() {
  const router = useRouter();
  const [mode, setMode] = useState<Mode>('password');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [sent, setSent] = useState(false);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!email.trim()) return;
    setLoading(true);
    const supabase = createClient();

    if (mode === 'password') {
      const { error } = await supabase.auth.signInWithPassword({
        email: email.trim(),
        password,
      });
      setLoading(false);
      if (error) {
        toast.error(error.message);
        return;
      }
      router.push('/calendar');
      router.refresh();
      return;
    }

    const { error } = await supabase.auth.signInWithOtp({
      email: email.trim(),
      options: {
        emailRedirectTo: `${window.location.origin}/api/auth/callback`,
      },
    });
    setLoading(false);
    if (error) {
      toast.error(error.message);
      return;
    }
    setSent(true);
  }

  return (
    <main
      style={{
        minHeight: '100vh',
        display: 'grid',
        placeItems: 'center',
        padding: 24,
      }}
    >
      <div
        style={{
          width: '100%',
          maxWidth: 400,
          background: 'var(--surface)',
          border: '1px solid var(--border)',
          borderRadius: 'var(--radius-lg)',
          padding: 32,
          boxShadow: 'var(--shadow-md)',
        }}
      >
        <h1 style={{ fontSize: 28, fontWeight: 700, margin: '0 0 8px' }}>
          Calendário Editorial
        </h1>
        <p style={{ color: 'var(--text-muted)', fontSize: 14, margin: '0 0 20px' }}>
          {mode === 'password' ? 'Entre com email e senha.' : 'Entre com seu email para receber o link mágico.'}
        </p>

        <div
          role="tablist"
          style={{
            display: 'flex',
            gap: 4,
            background: 'var(--surface-3)',
            padding: 4,
            borderRadius: 'var(--radius-md)',
            marginBottom: 20,
          }}
        >
          {(['password', 'magic'] as Mode[]).map((m) => (
            <button
              key={m}
              type="button"
              onClick={() => {
                setMode(m);
                setSent(false);
              }}
              style={{
                flex: 1,
                padding: '6px 10px',
                background: mode === m ? 'var(--surface)' : 'transparent',
                color: mode === m ? 'var(--text)' : 'var(--text-muted)',
                border: 'none',
                borderRadius: 'var(--radius-sm)',
                fontSize: 12,
                fontWeight: 600,
                cursor: 'pointer',
                boxShadow: mode === m ? 'var(--shadow-sm)' : 'none',
              }}
            >
              {m === 'password' ? 'Senha' : 'Link mágico'}
            </button>
          ))}
        </div>

        {sent ? (
          <div
            style={{
              padding: 16,
              background: 'var(--coda-orange-soft)',
              borderRadius: 'var(--radius-md)',
              fontSize: 14,
              lineHeight: 1.5,
            }}
          >
            Link enviado para <strong>{email}</strong>. Cheque sua caixa de entrada.
          </div>
        ) : (
          <form onSubmit={handleSubmit}>
            <input
              type="email"
              required
              placeholder="seu@email.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              style={loginInput()}
            />
            {mode === 'password' && (
              <input
                type="password"
                required
                placeholder="Senha"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                style={{ ...loginInput(), marginTop: 10 }}
              />
            )}
            <button
              type="submit"
              disabled={loading}
              style={{
                width: '100%',
                padding: '12px 14px',
                background: 'var(--coda-orange)',
                color: '#fff',
                border: 'none',
                borderRadius: 'var(--radius-md)',
                fontSize: 15,
                fontWeight: 600,
                cursor: loading ? 'wait' : 'pointer',
                opacity: loading ? 0.6 : 1,
                marginTop: 12,
              }}
            >
              {loading ? 'Entrando…' : mode === 'password' ? 'Entrar' : 'Enviar link mágico'}
            </button>
          </form>
        )}
      </div>
    </main>
  );
}

function loginInput(): React.CSSProperties {
  return {
    width: '100%',
    padding: '12px 14px',
    border: '1px solid var(--border)',
    borderRadius: 'var(--radius-md)',
    fontSize: 15,
    outline: 'none',
  };
}
