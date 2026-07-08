import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function Login() {
  const [mode, setMode] = useState('login'); // 'login' | 'register'
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const { login, register } = useAuth();
  const navigate = useNavigate();

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      if (mode === 'login') {
        await login(email, password);
      } else {
        await register(name, email, password);
      }
      navigate('/');
    } catch (err) {
      setError(err.response?.data?.error || 'Something went wrong. Please try again.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen grid md:grid-cols-2">
      {/* Board panel */}
      <div className="hidden md:flex flex-col justify-between bg-[var(--color-board)] text-white p-12 relative overflow-hidden">
        <div className="absolute inset-0 opacity-[0.04] bg-[repeating-linear-gradient(0deg,transparent,transparent_2px,white_2px,white_3px)]" />
        <div className="relative">
          <div className="flex items-center gap-2 font-display font-semibold text-xl">
            <span className="inline-block w-3 h-3 rounded-full bg-[var(--color-amber)]" />
            QueueBoard
          </div>
        </div>
        <div className="relative">
          <p className="font-mono text-sm text-white/50 mb-3 tracking-widest">NOW SERVING</p>
          <div className="font-mono text-8xl font-semibold text-[var(--color-amber)] led-glow">A-042</div>
          <p className="mt-6 text-white/60 max-w-sm">
            Run every queue &mdash; clinics, service counters, support desks &mdash; from one board.
            Call the next token, track wait times, and keep things moving.
          </p>
        </div>
        <div className="relative font-mono text-xs text-white/30">Queue Manager Console</div>
      </div>

      {/* Form panel */}
      <div className="flex items-center justify-center p-8 bg-[var(--color-paper)]">
        <div className="w-full max-w-sm">
          <h1 className="font-display text-2xl font-semibold text-[var(--color-ink)] mb-1">
            {mode === 'login' ? 'Welcome back' : 'Create your account'}
          </h1>
          <p className="text-[var(--color-slate)] text-sm mb-8">
            {mode === 'login'
              ? 'Log in to manage your queues.'
              : 'Set up a manager account to start creating queues.'}
          </p>

          <form onSubmit={handleSubmit} className="space-y-4">
            {mode === 'register' && (
              <div>
                <label className="block text-sm font-medium text-[var(--color-ink)] mb-1.5">Your name</label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-lg border border-black/10 bg-[var(--color-paper-card)] focus:outline-none focus:ring-2 focus:ring-[var(--color-amber)]"
                  placeholder="Priya Sharma"
                />
              </div>
            )}
            <div>
              <label className="block text-sm font-medium text-[var(--color-ink)] mb-1.5">Email</label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-lg border border-black/10 bg-[var(--color-paper-card)] focus:outline-none focus:ring-2 focus:ring-[var(--color-amber)]"
                placeholder="you@example.com"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-[var(--color-ink)] mb-1.5">Password</label>
              <input
                type="password"
                required
                minLength={6}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-lg border border-black/10 bg-[var(--color-paper-card)] focus:outline-none focus:ring-2 focus:ring-[var(--color-amber)]"
                placeholder="At least 6 characters"
              />
            </div>

            {error && (
              <p className="text-sm text-[var(--color-danger)] bg-[var(--color-danger)]/10 rounded-md px-3 py-2">
                {error}
              </p>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full py-2.5 rounded-lg bg-[var(--color-ink)] text-white font-medium hover:bg-black transition-colors disabled:opacity-50"
            >
              {loading ? 'Please wait…' : mode === 'login' ? 'Log in' : 'Create account'}
            </button>
          </form>

          <button
            onClick={() => {
              setMode(mode === 'login' ? 'register' : 'login');
              setError('');
            }}
            className="mt-6 text-sm text-[var(--color-slate)] hover:text-[var(--color-ink)] transition-colors"
          >
            {mode === 'login' ? "Don't have an account? Create one" : 'Already have an account? Log in'}
          </button>
        </div>
      </div>
    </div>
  );
}
