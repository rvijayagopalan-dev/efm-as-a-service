'use client';

export default function SignOutButton() {
  const signOut = async () => {
    try {
      await fetch('/api/auth/logout', { method: 'POST' });
    } finally {
      window.location.replace('/login');
    }
  };
  return (
    <button onClick={signOut} className="text-xs text-slate-400 hover:text-white transition-colors">
      Sign out
    </button>
  );
}
