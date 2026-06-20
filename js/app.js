/* =============================================
   app.js — Personal Dashboard
   Features: Greeting, Focus Timer, To-Do List,
             Quick Links, Dark Mode, Duplicate
             Prevention, Task Sorting
   ============================================= */

/* ── Utility ────────────────────────────────── */
function $(id) { return document.getElementById(id); }

function saveLS(key, value) {
  localStorage.setItem(key, JSON.stringify(value));
}

function loadLS(key, fallback) {
  const raw = localStorage.getItem(key);
  return raw !== null ? JSON.parse(raw) : fallback;
}

/* =============================================
   1. GREETING & CLOCK
   ============================================= */
function updateGreeting() {
  const now = new Date();
  const hour = now.getHours();

  let greeting;
  if (hour >= 5 && hour < 12)       greeting = "Good Morning! ☀️";
  else if (hour >= 12 && hour < 17) greeting = "Good Afternoon! 🌤️";
  else if (hour >= 17 && hour < 21) greeting = "Good Evening! 🌇";
  else                               greeting = "Good Night! 🌙";

  $("greeting-text").textContent = greeting;

  const options = {
    weekday: "long", year: "numeric",
    month: "long",  day: "numeric",
    hour: "2-digit", minute: "2-digit", second: "2-digit"
  };
  $("datetime-text").textContent = now.toLocaleDateString(undefined, options);
}

updateGreeting();
setInterval(updateGreeting, 1000);

/* =============================================
   2. FOCUS TIMER (25 minutes)
   ============================================= */
const TIMER_DURATION = 25 * 60; // seconds

let timerSeconds = TIMER_DURATION;
let timerInterval = null;
let timerRunning = false;

function formatTime(s) {
  const m = Math.floor(s / 60).toString().padStart(2, "0");
  const sec = (s % 60).toString().padStart(2, "0");
  return `${m}:${sec}`;
}

const RING_CIRCUMFERENCE = 2 * Math.PI * 70; // r=70 → ≈ 439.82

function renderTimer() {
  $("timer-display").textContent = formatTime(timerSeconds);
  // Update SVG progress ring
  const ring = $("timer-ring-progress");
  if (ring) {
    const progress = timerSeconds / TIMER_DURATION;
    ring.style.strokeDashoffset = RING_CIRCUMFERENCE * (1 - progress);
  }
}

function setTimerStatus(msg) {
  $("timer-status").textContent = msg;
}

function startTimer() {
  if (timerRunning) return;
  timerRunning = true;
  $("timer-display").classList.add("running");
  setTimerStatus("Focusing… stay on task!");

  timerInterval = setInterval(() => {
    timerSeconds--;
    renderTimer();
    if (timerSeconds <= 0) {
      clearInterval(timerInterval);
      timerRunning = false;
      $("timer-display").classList.remove("running");
      timerSeconds = 0;
      renderTimer();
      setTimerStatus("🎉 Session complete! Take a break.");
      // Browser notification if permitted
      if (Notification.permission === "granted") {
        new Notification("Focus Session Complete!", {
          body: "Great work! Time for a break.",
          icon: ""
        });
      }
    }
  }, 1000);
}

function pauseTimer() {
  if (!timerRunning) return;
  clearInterval(timerInterval);
  timerRunning = false;
  $("timer-display").classList.remove("running");
  setTimerStatus("Paused");
}

function resetTimer() {
  clearInterval(timerInterval);
  timerRunning = false;
  timerSeconds = TIMER_DURATION;
  $("timer-display").classList.remove("running");
  renderTimer();
  setTimerStatus("Ready to focus");
}

$("timer-start").addEventListener("click", () => {
  // Request notification permission on first start
  if (Notification.permission === "default") {
    Notification.requestPermission();
  }
  startTimer();
});
$("timer-stop").addEventListener("click", pauseTimer);
$("timer-reset").addEventListener("click", resetTimer);

renderTimer();

/* =============================================
   3. TO-DO LIST
   ============================================= */
let todos = loadLS("todos", []);
let editingId = null;

function genId() {
  return Date.now().toString(36) + Math.random().toString(36).slice(2);
}

function showTodoError(msg) {
  const el = $("todo-error");
  el.textContent = msg;
  setTimeout(() => { el.textContent = ""; }, 2500);
}

function saveTodos() {
  saveLS("todos", todos);
}

/* Challenge: Sort Tasks */
function getSortedTodos() {
  const sort = $("todo-sort").value;
  const copy = [...todos];

  switch (sort) {
    case "newest":  return copy.reverse();
    case "oldest":  return copy;
    case "az":      return copy.sort((a, b) => a.text.localeCompare(b.text));
    case "za":      return copy.sort((a, b) => b.text.localeCompare(a.text));
    case "active":  return copy.sort((a, b) => a.done - b.done);
    case "done":    return copy.sort((a, b) => b.done - a.done);
    default:        return copy;
  }
}

function renderTodos() {
  const list = $("todo-list");
  list.innerHTML = "";

  const sorted = getSortedTodos();

  if (sorted.length === 0) {
    list.innerHTML = `<li style="color:var(--text-muted);font-size:0.875rem;text-align:center;padding:12px 0;">No tasks yet. Add one above!</li>`;
  } else {
    sorted.forEach(todo => {
      const li = document.createElement("li");
      li.className = "todo-item" + (todo.done ? " done" : "");
      li.dataset.id = todo.id;

      li.innerHTML = `
        <input type="checkbox" class="todo-check" ${todo.done ? "checked" : ""} aria-label="Mark done" />
        <span class="todo-text">${escapeHtml(todo.text)}</span>
        <div class="todo-actions">
          <button class="btn-icon todo-edit" title="Edit">✏️</button>
          <button class="btn-icon todo-delete" title="Delete">🗑️</button>
        </div>
      `;
      list.appendChild(li);
    });
  }

  const total = todos.length;
  const done  = todos.filter(t => t.done).length;
  $("todo-count").textContent = `${total} task${total !== 1 ? "s" : ""} · ${done} done`;
}

function addTodo() {
  const input = $("todo-input");
  const text = input.value.trim();

  if (!text) {
    showTodoError("Please enter a task.");
    input.focus();
    return;
  }

  /* Challenge: Prevent Duplicate Tasks */
  const duplicate = todos.some(
    t => t.text.toLowerCase() === text.toLowerCase()
  );
  if (duplicate) {
    showTodoError("Task already exists!");
    input.select();
    return;
  }

  todos.push({ id: genId(), text, done: false, createdAt: Date.now() });
  saveTodos();
  renderTodos();
  input.value = "";
  input.focus();
}

$("todo-add").addEventListener("click", addTodo);
$("todo-input").addEventListener("keydown", e => {
  if (e.key === "Enter") addTodo();
});

$("todo-sort").addEventListener("change", renderTodos);

/* Delegated event handling for list actions */
$("todo-list").addEventListener("click", e => {
  const li = e.target.closest(".todo-item");
  if (!li) return;
  const id = li.dataset.id;

  if (e.target.classList.contains("todo-check")) {
    const todo = todos.find(t => t.id === id);
    if (todo) { todo.done = e.target.checked; saveTodos(); renderTodos(); }
  }

  if (e.target.classList.contains("todo-edit")) {
    openEditModal(id);
  }

  if (e.target.classList.contains("todo-delete")) {
    deleteTodo(id);
  }
});

function deleteTodo(id) {
  todos = todos.filter(t => t.id !== id);
  saveTodos();
  renderTodos();
}

$("todo-clear-done").addEventListener("click", () => {
  todos = todos.filter(t => !t.done);
  saveTodos();
  renderTodos();
});

/* Edit Modal */
function openEditModal(id) {
  const todo = todos.find(t => t.id === id);
  if (!todo) return;
  editingId = id;
  $("edit-input").value = todo.text;
  $("edit-modal").classList.remove("hidden");
  $("edit-input").focus();
}

function closeEditModal() {
  editingId = null;
  $("edit-modal").classList.add("hidden");
}

$("edit-save").addEventListener("click", () => {
  const newText = $("edit-input").value.trim();
  if (!newText) return;

  const duplicate = todos.some(
    t => t.id !== editingId && t.text.toLowerCase() === newText.toLowerCase()
  );
  if (duplicate) {
    $("edit-input").select();
    // Show inline error inside modal
    const existing = document.querySelector(".modal-box .error-msg");
    if (!existing) {
      const err = document.createElement("p");
      err.className = "error-msg";
      err.textContent = "Task already exists!";
      $("edit-input").insertAdjacentElement("afterend", err);
      setTimeout(() => err.remove(), 2500);
    }
    return;
  }

  const todo = todos.find(t => t.id === editingId);
  if (todo) { todo.text = newText; saveTodos(); renderTodos(); }
  closeEditModal();
});

$("edit-cancel").addEventListener("click", closeEditModal);

$("edit-input").addEventListener("keydown", e => {
  if (e.key === "Enter") $("edit-save").click();
  if (e.key === "Escape") closeEditModal();
});

// Close modal on backdrop click
$("edit-modal").addEventListener("click", e => {
  if (e.target === $("edit-modal")) closeEditModal();
});

renderTodos();

/* =============================================
   4. QUICK LINKS
   ============================================= */
let links = loadLS("quicklinks", []);

function showLinkError(msg) {
  const el = $("link-error");
  el.textContent = msg;
  setTimeout(() => { el.textContent = ""; }, 2500);
}

function saveLinks() {
  saveLS("quicklinks", links);
}

function renderLinks() {
  const grid = $("links-grid");
  grid.innerHTML = "";

  if (links.length === 0) {
    grid.innerHTML = `<span style="color:var(--text-muted);font-size:0.875rem;">No links yet. Add your favourites!</span>`;
    return;
  }

  links.forEach(link => {
    const wrapper = document.createElement("div");
    wrapper.className = "link-wrapper";

    const favicon = `https://www.google.com/s2/favicons?domain=${encodeURIComponent(link.url)}&sz=16`;

    const a = document.createElement("a");
    a.href = link.url;
    a.target = "_blank";
    a.rel = "noopener noreferrer";
    a.className = "link-item";
    a.innerHTML = `<img src="${favicon}" width="16" height="16" alt="" onerror="this.style.display='none'" /> ${escapeHtml(link.label)}`;

    const del = document.createElement("button");
    del.className = "link-delete-btn";
    del.title = "Remove link";
    del.textContent = "✕";
    del.addEventListener("click", () => {
      links = links.filter(l => l.id !== link.id);
      saveLinks();
      renderLinks();
    });

    wrapper.appendChild(a);
    wrapper.appendChild(del);
    grid.appendChild(wrapper);
  });
}

function addLink() {
  const labelEl = $("link-name");
  const urlEl   = $("link-url");
  const label   = labelEl.value.trim();
  const url     = urlEl.value.trim();

  if (!label) { showLinkError("Please enter a label."); labelEl.focus(); return; }
  if (!url)   { showLinkError("Please enter a URL."); urlEl.focus(); return; }

  // Basic URL validation
  let normalized = url;
  if (!/^https?:\/\//i.test(url)) normalized = "https://" + url;
  try { new URL(normalized); } catch {
    showLinkError("Please enter a valid URL."); urlEl.focus(); return;
  }

  links.push({ id: genId(), label, url: normalized });
  saveLinks();
  renderLinks();
  labelEl.value = "";
  urlEl.value = "";
  labelEl.focus();
}

$("link-add").addEventListener("click", addLink);
$("link-url").addEventListener("keydown", e => {
  if (e.key === "Enter") addLink();
});

renderLinks();

/* =============================================
   5. DARK / LIGHT MODE  (Challenge)
   ============================================= */
const html  = document.documentElement;
const themeBtn = $("theme-toggle");

function applyTheme(theme) {
  html.setAttribute("data-theme", theme);
  themeBtn.textContent = theme === "dark" ? "☀️" : "🌙";
  saveLS("theme", theme);
}

// Load saved theme, default to dark
applyTheme(loadLS("theme", "dark"));

themeBtn.addEventListener("click", () => {
  const current = html.getAttribute("data-theme");
  applyTheme(current === "dark" ? "light" : "dark");
});

/* =============================================
   Helpers
   ============================================= */
function escapeHtml(str) {
  return str
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#039;");
}
