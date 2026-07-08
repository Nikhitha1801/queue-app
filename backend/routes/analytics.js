const express = require('express');
const db = require('../db/init');
const { authenticate } = require('../middleware/auth');

const router = express.Router();
router.use(authenticate);

// Overall dashboard analytics across all of a manager's queues
router.get('/', (req, res) => {
  const managerId = req.managerId;

  const queues = db.prepare('SELECT id, name FROM queues WHERE manager_id = ?').all(managerId);
  const queueIds = queues.map((q) => q.id);

  if (queueIds.length === 0) {
    return res.json({
      summary: { total_queues: 0, total_waiting: 0, avg_wait_minutes: 0, avg_service_minutes: 0, served_today: 0 },
      per_queue: [],
      daily_trend: [],
    });
  }

  const placeholders = queueIds.map(() => '?').join(',');

  const totalWaiting = db
    .prepare(`SELECT COUNT(*) AS c FROM tokens WHERE queue_id IN (${placeholders}) AND status = 'waiting'`)
    .get(...queueIds).c;

  const avgWait = db
    .prepare(
      `SELECT AVG((julianday(called_at) - julianday(created_at)) * 24 * 60) AS avg_minutes
       FROM tokens WHERE queue_id IN (${placeholders}) AND called_at IS NOT NULL`
    )
    .get(...queueIds).avg_minutes;

  const avgService = db
    .prepare(
      `SELECT AVG((julianday(completed_at) - julianday(called_at)) * 24 * 60) AS avg_minutes
       FROM tokens WHERE queue_id IN (${placeholders}) AND status = 'served' AND completed_at IS NOT NULL AND called_at IS NOT NULL`
    )
    .get(...queueIds).avg_minutes;

  const servedToday = db
    .prepare(
      `SELECT COUNT(*) AS c FROM tokens
       WHERE queue_id IN (${placeholders}) AND status = 'served' AND date(completed_at) = date('now')`
    )
    .get(...queueIds).c;

  // Per-queue breakdown
  const perQueue = queues.map((q) => {
    const waiting = db
      .prepare("SELECT COUNT(*) AS c FROM tokens WHERE queue_id = ? AND status = 'waiting'")
      .get(q.id).c;
    const wait = db
      .prepare(
        `SELECT AVG((julianday(called_at) - julianday(created_at)) * 24 * 60) AS avg_minutes
         FROM tokens WHERE queue_id = ? AND called_at IS NOT NULL`
      )
      .get(q.id).avg_minutes;
    const totalTokens = db.prepare('SELECT COUNT(*) AS c FROM tokens WHERE queue_id = ?').get(q.id).c;
    const cancelled = db
      .prepare("SELECT COUNT(*) AS c FROM tokens WHERE queue_id = ? AND status = 'cancelled'")
      .get(q.id).c;
    return {
      queue_id: q.id,
      name: q.name,
      waiting_count: waiting,
      total_tokens: totalTokens,
      cancelled_count: cancelled,
      avg_wait_minutes: wait ? Math.round(wait * 10) / 10 : 0,
    };
  });

  // Daily trend for the last 14 days: tokens added vs. tokens served, and avg wait
  const dailyTrend = db
    .prepare(
      `SELECT date(created_at) AS day, COUNT(*) AS added
       FROM tokens WHERE queue_id IN (${placeholders}) AND created_at >= date('now', '-13 days')
       GROUP BY day`
    )
    .all(...queueIds);

  const dailyServed = db
    .prepare(
      `SELECT date(completed_at) AS day, COUNT(*) AS served,
              AVG((julianday(called_at) - julianday(created_at)) * 24 * 60) AS avg_wait
       FROM tokens WHERE queue_id IN (${placeholders}) AND status = 'served' AND completed_at >= date('now', '-13 days')
       GROUP BY day`
    )
    .all(...queueIds);

  const trendMap = {};
  for (let i = 13; i >= 0; i--) {
    const d = new Date();
    d.setDate(d.getDate() - i);
    const key = d.toISOString().slice(0, 10);
    trendMap[key] = { day: key, added: 0, served: 0, avg_wait_minutes: 0 };
  }
  dailyTrend.forEach((row) => {
    if (trendMap[row.day]) trendMap[row.day].added = row.added;
  });
  dailyServed.forEach((row) => {
    if (trendMap[row.day]) {
      trendMap[row.day].served = row.served;
      trendMap[row.day].avg_wait_minutes = row.avg_wait ? Math.round(row.avg_wait * 10) / 10 : 0;
    }
  });

  res.json({
    summary: {
      total_queues: queues.length,
      total_waiting: totalWaiting,
      avg_wait_minutes: avgWait ? Math.round(avgWait * 10) / 10 : 0,
      avg_service_minutes: avgService ? Math.round(avgService * 10) / 10 : 0,
      served_today: servedToday,
    },
    per_queue: perQueue,
    daily_trend: Object.values(trendMap),
  });
});

module.exports = router;
