// ─── Data ───────────────────────────────────────────────
const ALL_CHAPTERS = {
  math: [
    "Sets, Relations & Functions",
    "Trigonometry",
    "Quadratic Equations",
    "Sequences & Series",
    "Straight Lines",
    "Circles",
    "Permutation & Combination",
    "Binomial Theorem",
    "Limits & Derivatives",
    "Statistics & Probability"
  ],
  phy: [
    "Units & Dimensions",
    "Kinematics (1D & 2D)",
    "Laws of Motion",
    "Work, Energy & Power",
    "Rotational Motion",
    "Gravitation",
    "Properties of Solids & Liquids",
    "Thermodynamics",
    "Kinetic Theory of Gases",
    "Oscillations & Waves"
  ],
  chem: [
    "Some Basic Concepts of Chemistry",
    "Structure of Atom",
    "Classification of Elements",
    "Chemical Bonding",
    "States of Matter",
    "Thermodynamics",
    "Equilibrium",
    "Redox Reactions",
    "Hydrogen & s-Block Elements",
    "Organic Chemistry — Basics"
  ]
};

const ROADMAP = [
  { title: "Class 11 syllabus", sub: "Full NCERT — Physics, Chemistry, Math", status: "active" },
  { title: "RD Sharma + HC Verma", sub: "Chapter-wise problem solving", status: "active" },
  { title: "Class 12 syllabus", sub: "Starts April 2027", status: "pending" },
  { title: "PYQ — 10 years", sub: "Chapter-wise JEE Mains papers", status: "pending" },
  { title: "30+ Mock tests", sub: "Full mocks before exam", status: "pending" },
  { title: "JEE Mains 2027", sub: "Target: 97+ percentile", status: "pending" }
];

const JEE_DATE = new Date("2028-01-15");

// ─── State ──────────────────────────────────────────────
function getState() {
  try { return JSON.parse(localStorage.getItem("jeetrack_state")) || {}; }
  catch (e) { return {}; }
}

function saveState(s) {
  try { localStorage.setItem("jeetrack_state", JSON.stringify(s)); }
  catch (e) {}
}

let state = getState();
if (!state.quests)       state.quests       = {};
if (!state.chapters)     state.chapters     = {};
if (!state.streak)       state.streak       = [];
if (!state.testScores)   state.testScores   = [];
if (!state.reminderTime) state.reminderTime = "08:00";

["math","phy","chem"].forEach(s => {
  if (!state.chapters[s]) state.chapters[s] = {};
});

const today = new Date().toISOString().split("T")[0];
let activeTab = "math";
let reminderTimeout = null;

// ─── Helpers ────────────────────────────────────────────
function showToast(msg) {
  const t = document.getElementById("toast");
  t.textContent = msg;
  t.classList.add("show");
  setTimeout(() => t.classList.remove("show"), 2800);
}

function calcStreak() {
  let count = 0;
  const now = new Date();
  for (let i = 0; i < 365; i++) {
    const d = new Date(now);
    d.setDate(d.getDate() - i);
    const ds = d.toISOString().split("T")[0];
    if (state.streak.includes(ds)) count++;
    else break;
  }
  return count;
}

function totalChapsDone() {
  let done = 0;
  ["math","phy","chem"].forEach(s => {
    done += Object.values(state.chapters[s] || {}).filter(Boolean).length;
  });
  return done;
}

function totalChaps() {
  return ALL_CHAPTERS.math.length + ALL_CHAPTERS.phy.length + ALL_CHAPTERS.chem.length;
}

// ─── Notifications ──────────────────────────────────────
function requestNotifications() {
  if (!("Notification" in window)) {
    showToast("Browser does not support notifications");
    return;
  }
  Notification.requestPermission().then(permission => {
    if (permission === "granted") {
      showToast("Notifications enabled!");
      updateNotifUI(true);
      scheduleReminder();
      scheduleWeeklyTestReminder();
      new Notification("JEETrack", {
        body: "Notifications enabled. Let's crack JEE! 🔥"
      });
    } else {
      showToast("Permission denied — enable in browser settings");
    }
  });
}

function updateNotifUI(on) {
  const badge = document.getElementById("notif-badge");
  const btn   = document.getElementById("notif-btn");
  if (on) {
    badge.textContent = "on";
    badge.style.color = "var(--accent3)";
    btn.textContent = "Notifications enabled";
  }
}

function sendNotification(title, body) {
  if (Notification.permission === "granted") {
    new Notification(title, { body });
  }
}

function testNotification() {
  if (Notification.permission !== "granted") {
    showToast("Enable notifications first!");
    return;
  }
  const tq = state.quests[today] || { math: 0, phy: 0, chem: 0 };
  const total = (tq.math || 0) + (tq.phy || 0) + (tq.chem || 0);
  sendNotification("JEETrack — Daily Quest", "You've solved " + total + "/30 questions today. Keep going! 💪");
  showToast("Test notification sent!");
}

function scheduleReminder() {
  if (reminderTimeout) clearTimeout(reminderTimeout);
  const parts = state.reminderTime.split(":");
  const h = parseInt(parts[0]);
  const m = parseInt(parts[1]);
  const now = new Date();
  const target = new Date();
  target.setHours(h, m, 0, 0);
  if (target <= now) target.setDate(target.getDate() + 1);
  const delay = target - now;
  reminderTimeout = setTimeout(function() {
    const tq = state.quests[today] || { math: 0, phy: 0, chem: 0 };
    const total = (tq.math || 0) + (tq.phy || 0) + (tq.chem || 0);
    sendNotification("JEETrack — Time to Study!", "Daily quest: " + total + "/30 done. Open JEETrack and grind! 🎯");
    scheduleReminder();
  }, delay);
}

function setReminder() {
  const val = document.getElementById("reminder-time").value;
  if (!val) return;
  state.reminderTime = val;
  saveState(state);
  if (Notification.permission === "granted") {
    scheduleReminder();
    showToast("Reminder set for " + val + " daily!");
  } else {
    showToast("Enable notifications first!");
  }
}

// ─── Weekly Test ─────────────────────────────────────────
function scheduleWeeklyTestReminder() {
  const now = new Date();
  const day = now.getDay();
  const daysUntilSunday = day === 0 ? 7 : 7 - day;
  const nextSunday = new Date(now);
  nextSunday.setDate(now.getDate() + daysUntilSunday);
  nextSunday.setHours(9, 0, 0, 0);
  const delay = nextSunday - now;
  setTimeout(function() {
    sendNotification("JEETrack — Weekly Test!", "It's Sunday! Time for your weekly theory test. 📝");
    scheduleWeeklyTestReminder();
  }, delay);
}

function saveTestScore() {
  const val = parseInt(document.getElementById("test-score").value);
  if (isNaN(val) || val < 0 || val > 100) {
    showToast("Enter a valid score (0–100)");
    return;
  }
  state.testScores.push({ date: today, score: val });
  if (state.testScores.length > 8) state.testScores = state.testScores.slice(-8);
  saveState(state);
  document.getElementById("test-score").value = "";
  renderTestHistory();
  showToast("Score saved: " + val + "%");
}

function renderTestHistory() {
  const el = document.getElementById("test-history");
  if (!el) return;
  if (!state.testScores.length) {
    el.textContent = "No scores saved yet.";
    return;
  }
  el.innerHTML = state.testScores.slice(-4).reverse().map(function(s) {
    const col = s.score >= 70 ? "var(--accent3)" : s.score >= 50 ? "#ffd166" : "var(--phy)";
    return "<span style='margin-right:10px;'>" + s.date + ": <span style='color:" + col + ";font-weight:700;'>" + s.score + "%</span></span>";
  }).join("<br style='margin-bottom:4px;'>");
}

function renderTestCountdown() {
  const el = document.getElementById("test-countdown");
  if (!el) return;
  const now = new Date();
  const day = now.getDay();
  const daysLeft = day === 0 ? 0 : 7 - day;
  if (daysLeft === 0) {
    el.textContent = "Test day today!";
    el.style.color = "var(--accent2)";
  } else {
    el.textContent = daysLeft + " day" + (daysLeft > 1 ? "s" : "") + " to Sunday";
    el.style.color = "var(--accent3)";
  }
}

// ─── Tabs ────────────────────────────────────────────────
function switchTab(tab) {
  activeTab = tab;
  ["math","phy","chem"].forEach(function(s) {
    document.getElementById("tab-" + s).classList.toggle("active", s === tab);
  });
  renderChapters();
}

// ─── Render ─────────────────────────────────────────────
function render() {
  const now = new Date();

  document.getElementById("date-str").textContent = now.toLocaleDateString("en-IN", {
    weekday: "long", day: "numeric", month: "long", year: "numeric"
  });

  const daysLeft = Math.ceil((JEE_DATE - now) / (1000 * 60 * 60 * 24));
  document.getElementById("countdown").textContent = daysLeft + " days to JEE Mains 2028";
  document.getElementById("days-val").textContent = daysLeft;

  // Quests
  const tq = state.quests[today] || { math: 0, phy: 0, chem: 0 };
  ["math","phy","chem"].forEach(function(s) {
    const v = Math.min(tq[s] || 0, 10);
    document.getElementById("q-" + s).textContent = v;
    document.getElementById("qb-" + s).style.width = (v * 10) + "%";
    document.getElementById("qc-" + s).classList.toggle("done", v >= 10);
  });
  const total = Math.min((tq.math || 0) + (tq.phy || 0) + (tq.chem || 0), 30);
  document.getElementById("today-val").textContent = total + "/30";
  const doneCount = ["math","phy","chem"].filter(function(s) { return (tq[s] || 0) >= 10; }).length;
  document.getElementById("quest-badge").textContent = doneCount + " / 3 done";

  // Streak
  const streakCount = calcStreak();
  document.getElementById("streak-val").textContent = streakCount;
  document.getElementById("streak-badge").textContent = streakCount + " days 🔥";
  const days    = ["S","M","T","W","T","F","S"];
  const dayNames = ["Sun","Mon","Tue","Wed","Thu","Fri","Sat"];
  const sr = document.getElementById("streak-row");
  sr.innerHTML = "";
  for (let i = 6; i >= 0; i--) {
    const d = new Date(now); d.setDate(d.getDate() - i);
    const ds = d.toISOString().split("T")[0];
    const isToday = (i === 0);
    const isDone  = state.streak.includes(ds);
    const pill = document.createElement("div");
    pill.className = "day-pill";
    pill.innerHTML = "<div class='day-name'>" + dayNames[d.getDay()] + "</div><div class='day-dot " + (isToday ? "day-today" : isDone ? "day-done" : "day-miss") + "'>" + days[d.getDay()] + "</div>";
    sr.appendChild(pill);
  }

  // Chapters stats
  const done  = totalChapsDone();
  const total2 = totalChaps();
  document.getElementById("chap-val").textContent   = done + "/" + total2;
  document.getElementById("chap-badge").textContent = Math.round((done / total2) * 100) + "%";

  renderChapters();

  // Notif status
  if (Notification.permission === "granted") updateNotifUI(true);
  document.getElementById("reminder-time").value = state.reminderTime;

  renderTestHistory();
  renderTestCountdown();

  // Roadmap
  const rm = document.getElementById("roadmap");
  rm.innerHTML = "";
  ROADMAP.forEach(function(r, idx) {
    const isLast = idx === ROADMAP.length - 1;
    const div = document.createElement("div");
    div.className = "roadmap-item";
    div.innerHTML =
      "<div class='rm-dot-wrap'><div class='rm-dot " + r.status + "'></div>" +
      (!isLast ? "<div class='rm-line'></div>" : "") + "</div>" +
      "<div class='rm-text'><div class='rm-title'>" + r.title + "</div><div class='rm-sub'>" + r.sub + "</div></div>" +
      "<div class='rm-badge " + r.status + "'>" + r.status + "</div>";
    rm.appendChild(div);
  });
}

function renderChapters() {
  const cl = document.getElementById("chapter-list");
  cl.innerHTML = "";
  const list = ALL_CHAPTERS[activeTab];
  list.forEach(function(c, i) {
    const checked = !!state.chapters[activeTab][i];
    const li = document.createElement("li");
    li.className = "chapter-item" + (checked ? " checked" : "");
    li.innerHTML =
      "<div class='chk-box'><span class='chk-tick'>✓</span></div>" +
      "<span class='chapter-num'>" + String(i + 1).padStart(2, "0") + "</span>" +
      "<span>" + c + "</span>";
    li.onclick = function() { toggleChapter(i); };
    cl.appendChild(li);
  });
}

// ─── Actions ─────────────────────────────────────────────
function addQ(subject) {
  if (!state.quests[today]) state.quests[today] = { math: 0, phy: 0, chem: 0 };
  const tq = state.quests[today];
  if ((tq[subject] || 0) >= 10) {
    showToast("✓ " + subject + " quest already complete!");
    return;
  }
  tq[subject] = (tq[subject] || 0) + 1;
  const total = (tq.math || 0) + (tq.phy || 0) + (tq.chem || 0);
  if (total >= 1 && !state.streak.includes(today)) state.streak.push(today);
  if (tq[subject] === 10) {
    showToast("🎯 " + subject.charAt(0).toUpperCase() + subject.slice(1) + " quest complete!");
    sendNotification("JEETrack", subject.charAt(0).toUpperCase() + subject.slice(1) + " quest done! 🎯");
  } else if (total === 30) {
    showToast("🔥 All 30 questions done today!");
    sendNotification("JEETrack — All Done!", "You solved all 30 questions today. Incredible! 🔥");
  }
  saveState(state);
  render();
}

function toggleChapter(i) {
  state.chapters[activeTab][i] = !state.chapters[activeTab][i];
  if (state.chapters[activeTab][i]) showToast("✓ Chapter marked complete!");
  saveState(state);
  render();
}

// ─── Init ───────────────────────────────────────────────
render();
if (Notification.permission === "granted") {
  scheduleReminder();
  scheduleWeeklyTestReminder();
}


































































































































