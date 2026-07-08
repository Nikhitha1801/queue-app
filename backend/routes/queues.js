const express = require('express');
const db = require('../db/init');
const { authenticate } = require('../middleware/auth');

const router = express.Router();
router.use(authenticate);

function queueSummary(queue) {
  const waiting = db
    .prepare("SELECT COUNT(*) AS c FROM tokens WHERE queue_id = ? AND status = 'waiting'")
    .get(queue.id).c;
  const serving = db
    .prepare("SELECT person_name, token_number FROM tokens WHERE queue_id = ? AND status = 'serving' LIMIT 1")
    .get(queue.id);
  return { ...queue, waiting_count: waiting, now_serving: serving || null };
}

// List all queues for the logged-in manager
router.get('/', (req, res) => {
  const queues = db
    .prepare('SELECT * FROM queues WHERE manager_id = ? ORDER BY created_at DESC')
    .all(req.managerId);
  res.json(queues.map(queueSummary));
});

// Create a new queue
router.post('/', (req, res) => {
  const { name } = req.body;
  if (!name || !name.trim()) {
    return res.status(400).json({ error: 'Queue name is required' });
  }
  const result = db
    .prepare('INSERT INTO queues (manager_id, name) VALUES (?, ?)')
    .run(req.managerId, name.trim());
  const queue = db.prepare('SELECT * FROM queues WHERE id = ?').get(result.lastInsertRowid);
  res.status(201).json(queueSummary(queue));
});

// Get a single queue (with ownership check)
router.get('/:id', (req, res) => {
  const queue = db
    .prepare('SELECT * FROM queues WHERE id = ? AND manager_id = ?')
    .get(req.params.id, req.managerId);
  if (!queue) return res.status(404).json({ error: 'Queue not found' });
  res.json(queueSummary(queue));
});

// Delete a queue
router.delete('/:id', (req, res) => {
  const queue = db
    .prepare('SELECT * FROM queues WHERE id = ? AND manager_id = ?')
    .get(req.params.id, req.managerId);
  if (!queue) return res.status(404).json({ error: 'Queue not found' });
  db.prepare('DELETE FROM queues WHERE id = ?').run(req.params.id);
  res.json({ success: true });
});

module.exports = router;
