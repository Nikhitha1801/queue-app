const express = require('express');
const db = require('../db/init');
const { authenticate } = require('../middleware/auth');

const router = express.Router();
router.use(authenticate);

// Helper: confirm the queue belongs to the logged-in manager
function getOwnedQueue(queueId, managerId) {
  return db.prepare('SELECT * FROM queues WHERE id = ? AND manager_id = ?').get(queueId, managerId);
}

// Helper: fetch a token and confirm the parent queue belongs to the manager
function getOwnedToken(tokenId, managerId) {
  return db
    .prepare(
      `SELECT tokens.* FROM tokens
       JOIN queues ON queues.id = tokens.queue_id
       WHERE tokens.id = ? AND queues.manager_id = ?`
    )
    .get(tokenId, managerId);
}

// List tokens for a queue, ordered: serving first, then waiting by position, then served/cancelled
router.get('/queues/:queueId/tokens', (req, res) => {
  const queue = getOwnedQueue(req.params.queueId, req.managerId);
  if (!queue) return res.status(404).json({ error: 'Queue not found' });

  const tokens = db
    .prepare(
      `SELECT * FROM tokens WHERE queue_id = ?
       ORDER BY
         CASE status WHEN 'serving' THEN 0 WHEN 'waiting' THEN 1 ELSE 2 END,
         position ASC,
         created_at DESC`
    )
    .all(queue.id);
  res.json(tokens);
});

// Add a new token to a queue
router.post('/queues/:queueId/tokens', (req, res) => {
  const queue = getOwnedQueue(req.params.queueId, req.managerId);
  if (!queue) return res.status(404).json({ error: 'Queue not found' });

  const { person_name } = req.body;
  if (!person_name || !person_name.trim()) {
    return res.status(400).json({ error: 'Person name is required' });
  }

  const maxTokenNum = db
    .prepare('SELECT COALESCE(MAX(token_number), 0) AS m FROM tokens WHERE queue_id = ?')
    .get(queue.id).m;
  const maxPosition = db
    .prepare("SELECT COALESCE(MAX(position), 0) AS m FROM tokens WHERE queue_id = ? AND status = 'waiting'")
    .get(queue.id).m;

  const result = db
    .prepare(
      `INSERT INTO tokens (queue_id, token_number, person_name, position, status)
       VALUES (?, ?, ?, ?, 'waiting')`
    )
    .run(queue.id, maxTokenNum + 1, person_name.trim(), maxPosition + 1);

  const token = db.prepare('SELECT * FROM tokens WHERE id = ?').get(result.lastInsertRowid);
  res.status(201).json(token);
});

// Move a token up or down within the waiting list
router.patch('/tokens/:id/move', (req, res) => {
  const token = getOwnedToken(req.params.id, req.managerId);
  if (!token) return res.status(404).json({ error: 'Token not found' });
  if (token.status !== 'waiting') {
    return res.status(400).json({ error: 'Only waiting tokens can be reordered' });
  }

  const { direction } = req.body; // 'up' or 'down'
  if (!['up', 'down'].includes(direction)) {
    return res.status(400).json({ error: "Direction must be 'up' or 'down'" });
  }

  const comparator = direction === 'up' ? '<' : '>';
  const order = direction === 'up' ? 'DESC' : 'ASC';
  const neighbor = db
    .prepare(
      `SELECT * FROM tokens WHERE queue_id = ? AND status = 'waiting' AND position ${comparator} ?
       ORDER BY position ${order} LIMIT 1`
    )
    .get(token.queue_id, token.position);

  if (!neighbor) {
    return res.status(400).json({ error: `Token is already at the ${direction === 'up' ? 'top' : 'bottom'}` });
  }

  const swap = db.transaction(() => {
    db.prepare('UPDATE tokens SET position = ? WHERE id = ?').run(neighbor.position, token.id);
    db.prepare('UPDATE tokens SET position = ? WHERE id = ?').run(token.position, neighbor.id);
  });
  swap();

  res.json({ success: true });
});

// Assign the token at the top of the queue for service
router.post('/tokens/:id/serve', (req, res) => {
  const token = getOwnedToken(req.params.id, req.managerId);
  if (!token) return res.status(404).json({ error: 'Token not found' });
  if (token.status !== 'waiting') {
    return res.status(400).json({ error: 'Only waiting tokens can be called for service' });
  }

  db.prepare("UPDATE tokens SET status = 'serving', called_at = datetime('now') WHERE id = ?").run(token.id);
  const updated = db.prepare('SELECT * FROM tokens WHERE id = ?').get(token.id);
  res.json(updated);
});

// Mark the currently-serving token as completed
router.post('/tokens/:id/complete', (req, res) => {
  const token = getOwnedToken(req.params.id, req.managerId);
  if (!token) return res.status(404).json({ error: 'Token not found' });
  if (token.status !== 'serving') {
    return res.status(400).json({ error: 'Only a token currently being served can be completed' });
  }

  db.prepare("UPDATE tokens SET status = 'served', completed_at = datetime('now') WHERE id = ?").run(token.id);
  const updated = db.prepare('SELECT * FROM tokens WHERE id = ?').get(token.id);
  res.json(updated);
});

// Cancel a token
router.delete('/tokens/:id', (req, res) => {
  const token = getOwnedToken(req.params.id, req.managerId);
  if (!token) return res.status(404).json({ error: 'Token not found' });
  if (['served', 'cancelled'].includes(token.status)) {
    return res.status(400).json({ error: 'Token is already finalized' });
  }

  db.prepare("UPDATE tokens SET status = 'cancelled', completed_at = datetime('now') WHERE id = ?").run(token.id);
  res.json({ success: true });
});

module.exports = router;
