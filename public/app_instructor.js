(() => {
  async function refresh() {
    const res = await fetch('/api/dashboard');
    const data = await res.json();
    const c = document.getElementById('cheating');
    c.innerHTML = `<h3>Cheating likelihood</h3>` + data.cheating.map(s=>`<div style="padding:6px 0"><strong>${s.studentId}</strong><div class="meta">score: ${s.score}</div></div>`).join('');
    const q = document.getElementById('questions');
    q.innerHTML = `<h3>Question difficulty</h3>` + data.questions.map(q=>`<div style="padding:6px 0">Q${q.questionId}: <strong>${(q.difficulty*100).toFixed(1)}%</strong> incorrect</div>`).join('');

    // compute simple mastery per question across students (from students.latestAnswers)
    const mastery = {};
    data.questions.forEach(q => mastery[q.questionId] = { correct:0, total:0 });
    data.students.forEach(st => {
      const answers = st.latestAnswers || {};
      Object.keys(answers).forEach(qid => {
        if (!mastery[qid]) mastery[qid] = {correct:0,total:0};
        mastery[qid].total += 1;
        // need to compare to correct answer - but dashboard doesn't include correct answers for now
        // show just answered rate
        if (answers[qid] !== undefined) mastery[qid].correct += 1;
      });
    });

    const s = document.getElementById('students');
    s.innerHTML = `<h3>Students</h3>` + data.students.map(st=>`<div style="padding:6px 0"><strong>${st.studentId}</strong><div class="meta">blurs: ${st.blurCount}</div></div>`).join('');
  }

  document.getElementById('refresh').addEventListener('click', refresh);
  refresh();
})();
