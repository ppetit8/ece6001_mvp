const Database = require('better-sqlite3');
const path = require('path');

const db = new Database(path.join(__dirname, 'data.sqlite'));

// Init schema
db.prepare(`
CREATE TABLE IF NOT EXISTS questions (
  id INTEGER PRIMARY KEY,
  text TEXT,
  choices TEXT,
  answer TEXT
)
`).run();

db.prepare(`
CREATE TABLE IF NOT EXISTS events (
  id INTEGER PRIMARY KEY,
  studentId TEXT,
  type TEXT,
  payload TEXT,
  ts INTEGER
)
`).run();

db.prepare(`
CREATE TABLE IF NOT EXISTS submissions (
  id INTEGER PRIMARY KEY,
  studentId TEXT,
  answers TEXT,
  ts INTEGER
)
`).run();

// Seed a handful of questions if empty
const qcount = db.prepare('SELECT COUNT(*) as c FROM questions').get().c;
if (qcount === 0) {
  const insertQ = db.prepare('INSERT INTO questions (text, choices, answer) VALUES (?, ?, ?)');
  insertQ.run('What is 2+2?', JSON.stringify(['1','2','3','4']), '3');
  insertQ.run('Capital of France?', JSON.stringify(['Berlin','Madrid','Paris','Rome']), '2');
  insertQ.run('Which is a prime number?', JSON.stringify(['4','6','7','8']), '2');
  insertQ.run('The chemical symbol for water is?', JSON.stringify(['H2O','CO2','NaCl','O2']), '0');
  insertQ.run('Which planet is known as the Red Planet?', JSON.stringify(['Earth','Mars','Jupiter','Venus']), '1');
  insertQ.run('Who wrote "Romeo and Juliet"?', JSON.stringify(['Charles Dickens','William Shakespeare','Mark Twain','Jane Austen']), '1');
  insertQ.run('Which language is primarily used for Android apps?', JSON.stringify(['Swift','Kotlin','Ruby','C#']), '1');
}

module.exports = {
  getQuestions() {
    return db.prepare('SELECT id, text, choices FROM questions').all().map(q => ({...q, choices: JSON.parse(q.choices)}));
  },
  insertEvent(ev) {
    const stmt = db.prepare('INSERT INTO events (studentId, type, payload, ts) VALUES (?, ?, ?, ?)');
    stmt.run(ev.studentId, ev.type, JSON.stringify(ev.payload || {}), Date.now());
  },
  insertSubmission(studentId, answers) {
    const stmt = db.prepare('INSERT INTO submissions (studentId, answers, ts) VALUES (?, ?, ?)');
    stmt.run(studentId, JSON.stringify(answers), Date.now());
  },
  computeAnalytics() {
    // Basic analytics: cheating likelihood based on number of focus lost events per student,
    // question difficulty = incorrect rate, mastery = correct rate per student
    const students = db.prepare('SELECT DISTINCT studentId FROM events UNION SELECT DISTINCT studentId FROM submissions').all().map(r=>r.studentId);

    const studentStats = students.map(sid => {
      const lost = db.prepare('SELECT COUNT(*) as c FROM events WHERE studentId = ? AND type = ?').get(sid, 'blur').c;
      const submissions = db.prepare('SELECT answers FROM submissions WHERE studentId = ?').all(sid).map(r=>JSON.parse(r.answers));
      // compute latest submission
      const latest = db.prepare('SELECT answers FROM submissions WHERE studentId = ? ORDER BY ts DESC LIMIT 1').get(sid);
      const latestAnswers = latest ? JSON.parse(latest.answers) : {};
      return { studentId: sid, blurCount: lost, latestAnswers };
    });

    // question difficulty
    const questions = db.prepare('SELECT id, answer FROM questions').all();
    const qStats = questions.map(q => {
      const total = db.prepare('SELECT COUNT(*) as c FROM submissions').get().c;
      const incorrect = db.prepare('SELECT COUNT(*) as c FROM submissions WHERE json_extract(answers, ?) != ?').get(`$.${q.id}`, q.answer).c;
      const difficulty = total === 0 ? 0 : incorrect / total;
      return { questionId: q.id, difficulty };
    });

    // cheating likelihood simple score: blurCount weighted
    const cheatingScores = studentStats.map(s => ({ studentId: s.studentId, score: s.blurCount }));

    return { students: studentStats, questions: qStats, cheating: cheatingScores };
  }
};
