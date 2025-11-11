const path = require('path');
const express = require('express');
const helmet = require('helmet');
const cors = require('cors');
const db = require('./db');

const app = express();
app.use(helmet());
app.use(cors());
app.use(express.json());

app.use(express.static(path.join(__dirname, 'public')));

// Simple API: questions
app.get('/api/questions', (req, res) => {
  const questions = db.getQuestions();
  res.json({ questions });
});

// Record student events (tab switch, visibility, timing, answer events)
app.post('/api/event', (req, res) => {
  const ev = req.body;
  if (!ev || !ev.type || !ev.studentId) return res.status(400).json({ error: 'invalid' });
  db.insertEvent(ev);
  res.json({ ok: true });
});

// Submit final answers
app.post('/api/submit', (req, res) => {
  const { studentId, answers } = req.body;
  if (!studentId || !answers) return res.status(400).json({ error: 'invalid' });
  db.insertSubmission(studentId, answers);
  res.json({ ok: true });
});

// Dashboard analytics
app.get('/api/dashboard', (req, res) => {
  const analytics = db.computeAnalytics();
  res.json(analytics);
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log(`Server listening on ${PORT}`));
