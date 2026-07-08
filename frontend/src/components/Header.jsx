import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function Header() {
  const { manager, logout } = useAuth();
  const navigate = useNavigate();

  if (!manager) return null;

  return (
    <header className="bg-[var(--color-ink)] text-white">
      <div className="max-w-6xl mx-auto px-6 h-16 flex items-center justify-between">
        <Link to="/" className="flex items-center gap-2 font-display font-semibold text-lg tracking-tight">
          <span className="inline-block w-2.5 h-2.5 rounded-full bg-[var(--color-amber)]" />
          QueueBoard
        </Link>
        <nav className="flex items-center gap-6 text-sm font-medium">
          <Link to="/" className="hover:text-[var(--color-amber)] transition-colors">
            Queues
          </Link>
          <Link to="/dashboard" className="hover:text-[var(--color-amber)] transition-colors">
            Dashboard
          </Link>
          <span className="text-white/40">|</span>
          <span className="text-white/70">{manager.name}</span>
          <button
            onClick={() => {
              logout();
              navigate('/login');
            }}
            className="px-3 py-1.5 rounded-md border border-white/20 hover:border-[var(--color-amber)] hover:text-[var(--color-amber)] transition-colors"
          >
            Log out
          </button>
        </nav>
      </div>
    </header>
  );
}
