import { useEffect, useState, useCallback } from 'react';
import { Link, useParams } from 'react-router-dom';
import client from '../api/client';

const STATUS_STYLES = {
  waiting: 'bg-black/5 text-[var(--color-slate)]',
  serving: 'bg-[var(--color-amber)]/15 text-[var(--color-amber-dim)]',
  served: 'bg-[var(--color-success)]/10 text-[var(--color-success)]',
  cancelled: 'bg-[var(--color-danger)]/10 text-[var(--color-danger)]',
};

export default function QueueDetail() {
  const { id } = useParams();
  const [queue, setQueue] = useState(null);
  const [tokens, setTokens] = useState([]);
  const [personName, setPersonName] = useState('');
  const [busyId, setBusyId] = useState(null);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    const [{ data: q }, { data: t }] = await Promise.all([
      client.get(`/queues/${id}`),
      client.get(`/queues/${id}/tokens`),
    ]);
    setQueue(q);
    setTokens(t);
  }, [id]);

  useEffect(() => {
    load();
  }, [load]);

  const waiting = tokens.filter((t) => t.status === 'waiting').sort((a, b) => a.position - b.position);
  const serving = tokens.find((t) => t.status === 'serving');
  const history = tokens.filter((t) => t.status === 'served' || t.status === 'cancelled');
  const topWaiting = waiting[0];

  async function withBusy(id, fn) {
    setBusyId(id);
    setError('');
    try {
      await fn();
      await load();
    } catch (err) {
      setError(err.response?.data?.error || 'Action failed');
    } finally {
      setBusyId(null);
    }
  }

  async function handleAddToken(e) {
    e.preventDefault();
    if (!personName.trim()) return;
    await withBusy('add', async () => {
      await client.post(`/queues/${id}/tokens`, { person_name: personName.trim() });
      setPersonName('');
    });
  }

  async function handleCallNext() {
    if (!topWaiting) return;
    await withBusy(topWaiting.id, () => client.post(`/tokens/${topWaiting.id}/serve`));
  }

  async function handleComplete(tokenId) {
    await withBusy(tokenId, () => client.post(`/tokens/${tokenId}/complete`));
  }

  async function handleMove(tokenId, direction) {
    await withBusy(tokenId, () => client.patch(`/tokens/${tokenId}/move`, { direction }));
  }

  async function handleCancel(tokenId) {
    await withBusy(tokenId, () => client.delete(`/tokens/${tokenId}`));
  }

  if (!queue) return <div className="max-w-6xl mx-auto px-6 py-10 text-[var(--color-slate)]">Loading…</div>;

  return (
    <div className="max-w-6xl mx-auto px-6 py-10">
      <Link to="/" className="text-sm text-[var(--color-slate)] hover:text-[var(--color-ink)]">
        ← All queues
      </Link>
      <h1 className="font-display text-3xl font-semibold text-[var(--color-ink)] mt-2 mb-8">{queue.name}</h1>

      {error && (
        <p className="text-sm text-[var(--color-danger)] bg-[var(--color-danger)]/10 rounded-md px-3 py-2 mb-6 max-w-xl">
          {error}
        </p>
      )}

      <div className="grid lg:grid-cols-[1fr_320px] gap-8">
        {/* Main token list */}
        <div>
          <h2 className="font-display font-semibold text-lg mb-3 text-[var(--color-ink)]">
            Waiting ({waiting.length})
          </h2>
          {waiting.length === 0 ? (
            <div className="border border-dashed border-black/15 rounded-xl p-8 text-center text-[var(--color-slate)] mb-8">
              No one waiting. Add a token using the panel on the right.
            </div>
          ) : (
            <ul className="space-y-3 mb-10">
              {waiting.map((t, i) => (
                <li
                  key={t.id}
                  className="ticket-stub flex items-center gap-4 bg-[var(--color-paper-card)] border border-black/5 rounded-xl px-5 py-3.5 shadow-sm"
                >
                  <span className="font-mono text-lg font-semibold text-[var(--color-ink)] w-14">
                    #{t.token_number}
                  </span>
                  <div className="flex-1">
                    <p className="font-medium text-[var(--color-ink)]">{t.person_name}</p>
                    <span className={`inline-block text-[11px] px-2 py-0.5 rounded-full mt-1 ${STATUS_STYLES.waiting}`}>
                      {i === 0 ? 'next in line' : `position ${i + 1}`}
                    </span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <button
                      disabled={i === 0 || busyId === t.id}
                      onClick={() => handleMove(t.id, 'up')}
                      className="w-8 h-8 rounded-md border border-black/10 hover:bg-black/5 disabled:opacity-30 transition-colors"
                      title="Move up"
                    >
                      ↑
                    </button>
                    <button
                      disabled={i === waiting.length - 1 || busyId === t.id}
                      onClick={() => handleMove(t.id, 'down')}
                      className="w-8 h-8 rounded-md border border-black/10 hover:bg-black/5 disabled:opacity-30 transition-colors"
                      title="Move down"
                    >
                      ↓
                    </button>
                    <button
                      disabled={busyId === t.id}
                      onClick={() => handleCancel(t.id)}
                      className="ml-2 text-xs text-[var(--color-slate)] hover:text-[var(--color-danger)] transition-colors"
                    >
                      Cancel
                    </button>
                  </div>
                </li>
              ))}
            </ul>
          )}

          {history.length > 0 && (
            <>
              <h2 className="font-display font-semibold text-lg mb-3 text-[var(--color-ink)]">History</h2>
              <ul className="space-y-2">
                {history.slice(0, 10).map((t) => (
                  <li
                    key={t.id}
                    className="flex items-center gap-4 px-5 py-2.5 rounded-lg border border-black/5 text-sm"
                  >
                    <span className="font-mono w-14 text-[var(--color-slate)]">#{t.token_number}</span>
                    <span className="flex-1 text-[var(--color-ink)]">{t.person_name}</span>
                    <span className={`text-[11px] px-2 py-0.5 rounded-full ${STATUS_STYLES[t.status]}`}>
                      {t.status}
                    </span>
                  </li>
                ))}
              </ul>
            </>
          )}
        </div>

        {/* Sidebar: now serving + add token */}
        <div className="space-y-6">
          <div className="bg-[var(--color-board)] rounded-xl p-5">
            <p className="font-mono text-[11px] text-white/40 tracking-widest mb-2">NOW SERVING</p>
            <p className="font-mono text-4xl font-semibold text-[var(--color-amber)] led-glow mb-1">
              {serving ? `#${serving.token_number}` : '—'}
            </p>
            <p className="text-white/70 text-sm mb-4 min-h-[1.25rem]">{serving ? serving.person_name : 'No one currently being served'}</p>
            {serving ? (
              <button
                onClick={() => handleComplete(serving.id)}
                disabled={busyId === serving.id}
                className="w-full py-2 rounded-lg bg-[var(--color-success)] text-white text-sm font-medium hover:opacity-90 transition-opacity disabled:opacity-50"
              >
                Mark completed
              </button>
            ) : (
              <button
                onClick={handleCallNext}
                disabled={!topWaiting || busyId === topWaiting?.id}
                className="w-full py-2 rounded-lg bg-[var(--color-amber)] text-[var(--color-ink)] text-sm font-semibold hover:opacity-90 transition-opacity disabled:opacity-40"
              >
                {topWaiting ? `Call #${topWaiting.token_number}` : 'No one waiting'}
              </button>
            )}
          </div>

          <div className="bg-[var(--color-paper-card)] border border-black/5 rounded-xl p-5">
            <h3 className="font-display font-semibold text-[var(--color-ink)] mb-3">Add a token</h3>
            <form onSubmit={handleAddToken} className="space-y-3">
              <input
                type="text"
                value={personName}
                onChange={(e) => setPersonName(e.target.value)}
                placeholder="Person's name"
                className="w-full px-3.5 py-2.5 rounded-lg border border-black/10 bg-white focus:outline-none focus:ring-2 focus:ring-[var(--color-amber)]"
              />
              <button
                type="submit"
                disabled={busyId === 'add'}
                className="w-full py-2.5 rounded-lg bg-[var(--color-ink)] text-white font-medium hover:bg-black transition-colors disabled:opacity-50"
              >
                + Add to queue
              </button>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
}
