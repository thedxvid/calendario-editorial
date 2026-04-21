'use client';

export function SignoutButton() {
  return (
    <form action="/api/auth/signout" method="POST">
      <button
        type="submit"
        style={{
          width: '100%',
          padding: '8px 12px',
          background: 'transparent',
          border: '1px solid var(--border)',
          borderRadius: 'var(--radius-sm)',
          color: 'var(--text-muted)',
          fontSize: 13,
          cursor: 'pointer',
          textAlign: 'left',
        }}
      >
        Sair
      </button>
    </form>
  );
}
