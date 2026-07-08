import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import client from '../api/client';

export default function QueuesList() {
  const [queues, setQueues] = useState([]);
  const [loading, setLoading] = useState(true);
  const [newName, setNewName] = useState('');
  const [creating, setCreating] = useState(false);
  const [error, setError] = useState('');

  async function load() {
    setLoading(true);
    const { data } = await client.get('/queues');
    setQueues(data);
    setLoading(false);
  }

  useEffect(() => {
    load();
  }, []);

  async function handleCreate(e) {
    e.preventDefault();
    if (!newName.trim()) return;
    setCreating(true);
    setError('');
    try {
      await client.post('/queues', { name: newName.trim() });
      setNewName('');
      await load();
    } catch (err) {
      setError(err.response?.data?.error || 'Could not create queue');
    } finally {
      setCreating(false);
    }
  }

  async function handleDelete(id, name) {
    if (!window.confirm(`Delete "${name}"? This removes all its tokens too.`)) return;
    await client.delete(`/queues/${id}`);
    await load();
  }

  return (
    <div className="max-w-6xl mx-auto px-6 py-10">
      <div className="flex items-end justify-between mb-8">
        <div>
          <p className="font-mono text-xs tracking-widest text-[var(--color-amber-dim)] mb-2">QUEUE MANAGER CONSOLE</p>
          <h1 className="font-display text-3xl font-semibold text-[var(--color-ink)]">Your queues</h1>
          <p className="text-[var(--color-slate)] mt-1">Create a queue, then add tokens and call them for service.</p>
        </div>
      </div>

      <form onSubmit={handleCreate} className="flex gap-3 mb-10 max-w-md">
        <input
          type="text"
          value={newName}
          onChange={(e) => setNewName(e.target.value)}
          placeholder="e.g. Clinic Front Desk"
          className="flex-1 px-3.5 py-2.5 rounded-lg border border-black/10 bg-[var(--color-paper-card)] focus:outline-none focus:ring-2 focus:ring-[var(--color-amber)]"
        />
        <button
          type="submit"
          disabled={creating}
          className="px-5 py-2.5 rounded-lg bg-[var(--color-ink)] text-white font-medium hover:bg-black transition-colors disabled:opacity-50 whitespace-nowrap"
        >
          + New queue
        </button>
      </form>
      {error && <p className="text-sm text-[var(--color-danger)] mb-6">{error}</p>}

      {loading ? (
        <p className="text-[var(--color-slate)]">Loading queues…</p>
      ) : queues.length === 0 ? (
        <div className="border border-dashed border-black/15 rounded-xl p-12 text-center">
          <div className="w-11 h-11 rounded-full bg-[var(--color-board)] flex items-center justify-center mx-auto mb-4">
            <span className="w-2 h-2 rounded-full bg-[var(--color-amber)]" />
          </div>
          <p className="text-[var(--color-slate)]">No queues yet. Create your first one above to start adding tokens.</p>
        </div>
      ) : (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {queues.map((q) => (
            <div
              key={q.id}
              className="rounded-xl bg-[var(--color-paper-card)] border border-black/5 shadow-sm hover:shadow-md transition-shadow overflow-hidden flex flex-col"
            >
              <Link to={`/queues/${q.id}`} className="p-5 flex-1">
                <h2 className="font-display font-semibold text-lg text-[var(--color-ink)] mb-3">{q.name}</h2>
                <div className="flex items-center gap-2 text-sm text-[var(--color-slate)] mb-2">
                  <span className="inline-block w-2 h-2 rounded-full bg-[var(--color-amber)]" />
                  {q.waiting_count} waiting
                </div>
                <div className="bg-[var(--color-board)] rounded-lg px-3 py-2 mt-3">
                  <p className="font-mono text-[10px] text-white/40 tracking-widest mb-0.5">NOW SERVING</p>
                  <p className="font-mono text-xl text-[var(--color-amber)] font-semibold">
                    {q.now_serving ? `#${q.now_serving.token_number} · ${q.now_serving.person_name}` : '—'}
                  </p>
                </div>
              </Link>
              <button
                onClick={() => handleDelete(q.id, q.name)}
                className="text-xs text-[var(--color-slate)] hover:text-[var(--color-danger)] border-t border-black/5 px-5 py-2.5 text-left transition-colors"
              >
                Delete queue
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
