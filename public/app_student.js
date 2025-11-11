(() => {
  let studentId = '';
  let startTs = 0;
  let blurCount = 0;
  let questions = [];
  const totalTimeMs = 15 * 60 * 1000; // 15 min default
  let timerInterval = null;

  function sendEvent(type, payload) {
    fetch('/api/event', {method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({ studentId, type, payload })}).catch(()=>{});
  }

  async function loadQuestions() {
    const res = await fetch('/api/questions');
    const data = await res.json();
    return data.questions;
  }

  function renderQuestions(qs){
    const qwrap = document.getElementById('questions');
    qwrap.innerHTML = '';
    qs.forEach((q, idx) => {
      const div = document.createElement('div'); div.className='q';
      div.innerHTML = `<div><strong>${idx+1}. ${q.text}</strong></div>`;
      q.choices.forEach((c,i)=>{
        const inp = document.createElement('div');
        inp.innerHTML = `<label><input type="radio" name="q${q.id}" value="${i}"/> ${c}</label>`;
        div.appendChild(inp);
      });
      qwrap.appendChild(div);
    });
  }

  function startTimer(){
    const end = Date.now() + totalTimeMs;
    function update(){
      const left = Math.max(0, end - Date.now());
      const mins = Math.floor(left/60000).toString().padStart(2,'0');
      const secs = Math.floor((left%60000)/1000).toString().padStart(2,'0');
      document.getElementById('timer').textContent = `${mins}:${secs}`;
      const elapsed = Date.now() - startTs;
      const pct = Math.min(100, Math.round((elapsed / totalTimeMs) * 100));
      document.getElementById('progressBar').style.width = pct + '%';
      document.getElementById('sessionStats').textContent = `Blurs: ${blurCount} • Time elapsed: ${Math.round(elapsed/1000)}s`;
      if (left <= 0){
        clearInterval(timerInterval);
        autoSubmit();
      }
    }
    update();
    timerInterval = setInterval(update, 1000);
  }

  async function autoSubmit(){
    // collect answers and submit
    await submitAnswers(true);
  }

  async function submitAnswers(isAuto=false){
    const form = document.getElementById('examForm');
    const data = {};
    const fm = new FormData(form);
    fm.forEach((v,k)=>{ data[k.replace('q','')] = v });
    await fetch('/api/submit', {method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({ studentId, answers: data })});
    sendEvent('finish', { ts: Date.now(), duration: Date.now() - startTs, blurCount, auto: !!isAuto });
    if (!isAuto) alert('Submitted. Thank you.');
    document.getElementById('submit').disabled = true;
  }

  document.getElementById('start').addEventListener('click', async () => {
    studentId = document.getElementById('studentId').value || 'anon';
    startTs = Date.now();
    questions = await loadQuestions();
    renderQuestions(questions);
    document.getElementById('examForm').style.display='block';
    sendEvent('start', { ts: startTs });
    startTimer();
  });

  // visibility and focus tracking
  window.addEventListener('blur', () => {
    blurCount++;
    sendEvent('blur', { ts: Date.now(), blurCount });
  });
  window.addEventListener('focus', () => sendEvent('focus', { ts: Date.now() }));
  document.addEventListener('visibilitychange', () => sendEvent('visibility', { state: document.visibilityState, ts: Date.now() }));

  document.getElementById('submit').addEventListener('click', async () => submitAnswers(false));

})();
