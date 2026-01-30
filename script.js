/* Stretch Snacks — tiny routine generator + timer (no deps) */

const $ = (sel) => document.querySelector(sel);
const stepsEl = $("#steps");
const vibeEl = $("#vibe");
const lengthEl = $("#length");
const timeEl = $("#time");
const soundEl = $("#sound");
const noveltyBadgeEl = $("#noveltyBadge");

const btnNew = $("#new");
const btnStart = $("#start");
const btnPause = $("#pause");
const btnReset = $("#reset");
const btnCopy = $("#copy");
const btnDownload = $("#download");

const BEEP = (() => {
  // tiny beep using WebAudio (no files)
  let ctx = null;
  const beep = (freq = 660, ms = 110) => {
    if (!soundEl.checked) return;
    if (!ctx) ctx = new (window.AudioContext || window.webkitAudioContext)();
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.type = "sine";
    o.frequency.value = freq;
    g.gain.value = 0.05;
    o.connect(g);
    g.connect(ctx.destination);
    o.start();
    setTimeout(() => { o.stop(); }, ms);
  };
  return { beep };
})();

const MOVES = {
  focus: [
    { name: "Neck reset", meta: "Slowly look left → center → right. Then ear-to-shoulder each side." },
    { name: "Wrist & forearm", meta: "Palm down: gently pull fingers back. Switch sides." },
    { name: "Eye break", meta: "Look 20ft away. Blink slowly. Unclench jaw." },
    { name: "Shoulder rolls", meta: "5 slow rolls back, 5 forward. Keep ribs down." },
    { name: "Box breath", meta: "In 4s → hold 4s → out 4s → hold 4s." },
  ],
  chill: [
    { name: "Side bend", meta: "Reach overhead, breathe into your side ribs. Swap." },
    { name: "Chest opener", meta: "Hands behind back (or doorway). Lift gently, no pain." },
    { name: "Ankle circles", meta: "One foot up. Slow circles both directions. Swap." },
    { name: "Seated twist", meta: "Turn gently. Keep hips heavy. Swap sides." },
    { name: "Jaw & face relax", meta: "Open/close slowly. Massage cheeks. Tongue on palate." },
  ],
  posture: [
    { name: "Chin tuck", meta: "Make a double-chin (gentle). Hold 3s × 5." },
    { name: "Wall angels (imaginary)", meta: "Elbows back, squeeze shoulder blades down & together." },
    { name: "Hip hinge", meta: "Stand, soft knees, hinge at hips, flat back. Return." },
    { name: "Glute squeeze", meta: "Squeeze glutes 2s × 8. Don’t arch lower back." },
    { name: "Scapular retraction", meta: "Pull shoulder blades into back pockets. Breathe." },
  ],
  energy: [
    { name: "March in place", meta: "Lift knees a bit. Swing arms. Breathe through nose." },
    { name: "Calf pumps", meta: "Rise up and down slowly. Feel calves + circulation." },
    { name: "Reach & pull", meta: "Reach up, then pull elbows down like starting a lawnmower." },
    { name: "Shake-out", meta: "Shake arms, shoulders, hands. Then legs." },
    { name: "Power posture", meta: "Stand tall, hands on hips, 3 deep breaths." },
  ],
};

let routine = [];
let totalSeconds = 60;
let remaining = 60;
let stepIndex = 0;
let tickTimer = null;
let running = false;

function formatTime(s){
  const m = Math.floor(s/60).toString().padStart(2,"0");
  const ss = Math.floor(s%60).toString().padStart(2,"0");
  return `${m}:${ss}`;
}

function shuffle(arr){
  const a = arr.slice();
  for (let i=a.length-1;i>0;i--){
    const j = Math.floor(Math.random()*(i+1));
    [a[i],a[j]]=[a[j],a[i]];
  }
  return a;
}

function buildRoutine(){
  const vibe = vibeEl.value;
  totalSeconds = parseInt(lengthEl.value, 10);
  remaining = totalSeconds;
  stepIndex = 0;
  running = false;
  if (tickTimer) clearInterval(tickTimer);
  tickTimer = null;

  const pool = shuffle(MOVES[vibe]);

  // split total time into 3–5 steps depending on length
  const targetSteps = totalSeconds <= 60 ? 3 : totalSeconds <= 90 ? 4 : 5;
  routine = pool.slice(0, targetSteps);

  renderSteps();
  updateTimeUI();
  setButtons();
  markActiveStep();
  renderNoveltyBadge(vibe);
}

function stepSeconds(){
  return Math.floor(totalSeconds / Math.max(1, routine.length));
}

function renderSteps(){
  stepsEl.innerHTML = "";
  const per = stepSeconds();
  routine.forEach((s, idx) => {
    const li = document.createElement("li");
    li.className = "step";
    li.dataset.idx = String(idx);
    li.innerHTML = `
      <div class="name">${escapeHtml(s.name)} <span class="meta">· ~${per}s</span></div>
      <div class="meta">${escapeHtml(s.meta)}</div>
    `;
    stepsEl.appendChild(li);
  });
}

function escapeHtml(str){
  return String(str)
    .replaceAll("&","&amp;")
    .replaceAll("<","&lt;")
    .replaceAll(">","&gt;")
    .replaceAll('"',"&quot;");
}

function updateTimeUI(){
  timeEl.textContent = formatTime(remaining);
}

function setButtons(){
  btnStart.disabled = running;
  btnPause.disabled = !running;
  btnReset.disabled = remaining === totalSeconds && !running;
}

function markActiveStep(){
  document.querySelectorAll(".step").forEach(el => el.classList.remove("active"));
  const el = document.querySelector(`.step[data-idx="${stepIndex}"]`);
  if (el) el.classList.add("active");
}

function currentStepIndexFromTime(){
  const per = stepSeconds();
  const elapsed = totalSeconds - remaining;
  return Math.min(routine.length - 1, Math.floor(elapsed / Math.max(1, per)));
}

function start(){
  if (running) return;
  running = true;
  setButtons();

  // a first beep helps unlock audio context on some browsers
  BEEP.beep(520, 60);

  tickTimer = setInterval(() => {
    if (remaining <= 0){
      done();
      return;
    }

    remaining -= 1;
    updateTimeUI();

    const nextIdx = currentStepIndexFromTime();
    if (nextIdx !== stepIndex){
      stepIndex = nextIdx;
      markActiveStep();
      BEEP.beep(740, 90);
    }

    // 3..2..1 countdown
    if (remaining === 3) BEEP.beep(660, 70);
    if (remaining === 2) BEEP.beep(660, 70);
    if (remaining === 1) BEEP.beep(660, 70);

  }, 1000);
}

function pause(){
  if (!running) return;
  running = false;
  if (tickTimer) clearInterval(tickTimer);
  tickTimer = null;
  setButtons();
}

function reset(){
  pause();
  remaining = totalSeconds;
  stepIndex = 0;
  updateTimeUI();
  markActiveStep();
  setButtons();
}

function done(){
  pause();
  remaining = 0;
  updateTimeUI();
  markActiveStep();
  BEEP.beep(880, 140);
  setTimeout(() => BEEP.beep(660, 180), 160);
}

function routineText(){
  const vibe = vibeEl.value;
  const per = stepSeconds();
  const title = `Stretch Snacks (${vibe}) — ${totalSeconds}s`;
  const lines = routine.map((s, i) => `${i+1}. ${s.name} (~${per}s) — ${s.meta}`);
  return [title, ...lines].join("\n");
}

async function copy(){
  try{
    await navigator.clipboard.writeText(routineText());
    flashBadge("Copied routine to clipboard.");
  }catch{
    // fallback
    const ta = document.createElement("textarea");
    ta.value = routineText();
    document.body.appendChild(ta);
    ta.select();
    document.execCommand("copy");
    ta.remove();
    flashBadge("Copied routine (fallback).");
  }
}

function download(){
  const blob = new Blob([routineText()+"\n"], { type: "text/plain;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `stretch-snacks-${vibeEl.value}-${totalSeconds}s.txt`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function flashBadge(text){
  noveltyBadgeEl.textContent = text;
  noveltyBadgeEl.style.borderStyle = "solid";
  noveltyBadgeEl.style.borderColor = "rgba(124,247,198,.35)";
  setTimeout(() => {
    renderNoveltyBadge(vibeEl.value);
    noveltyBadgeEl.style.borderStyle = "dashed";
    noveltyBadgeEl.style.borderColor = "rgba(255,255,255,.18)";
  }, 1400);
}

function renderNoveltyBadge(vibe){
  const seed = Math.floor(Date.now() / (1000*60)); // changes each minute
  const hash = fnv1a(`${vibe}:${seed}`).slice(0, 8);
  noveltyBadgeEl.textContent = `Novelty stamp: ${hash} — generated locally (no tracking).`;
}

function fnv1a(str){
  let h = 0x811c9dc5;
  for (let i=0;i<str.length;i++){
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  // unsigned
  return (h >>> 0).toString(16).padStart(8,"0");
}

btnNew.addEventListener("click", buildRoutine);
btnStart.addEventListener("click", start);
btnPause.addEventListener("click", pause);
btnReset.addEventListener("click", reset);
btnCopy.addEventListener("click", copy);
btnDownload.addEventListener("click", download);

window.addEventListener("keydown", (e) => {
  if (e.target && ["INPUT","TEXTAREA","SELECT"].includes(e.target.tagName)) return;
  if (e.code === "Space"){
    e.preventDefault();
    running ? pause() : start();
  }
  if (e.key.toLowerCase() === "n") buildRoutine();
  if (e.key.toLowerCase() === "r") reset();
});

buildRoutine();
