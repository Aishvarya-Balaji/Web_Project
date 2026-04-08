//Local storage
function getUsers() {
  return JSON.parse(localStorage.getItem('sdesk_users') || '{}');
}
function saveUsers(u) {
  localStorage.setItem('sdesk_users', JSON.stringify(u));
}
function getCurrentUser() {
  return localStorage.getItem('sdesk_current') || null;
}
function setCurrentUser(email) {
  localStorage.setItem('sdesk_current', email);
}
function clearCurrentUser() {
  localStorage.removeItem('sdesk_current');
}
// Per-user 
function getUserData(key) {
  const email = getCurrentUser();
  if (!email) return null;
  const raw = localStorage.getItem('sdesk_data_' + email + '_' + key);
  return raw ? JSON.parse(raw) : null;
}
function setUserData(key, value) {
  const email = getCurrentUser();
  if (!email) return;
  localStorage.setItem('sdesk_data_' + email + '_' + key, JSON.stringify(value));
}
//login validation
function isValidEmail(email) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim());
}
function isValidPassword(pw) {
  return pw.length >= 6;
}
//login
function switchTab(tab) {
  document.querySelectorAll('.tab-btn').forEach(b => b.classList.remove('active'));
  document.querySelector(`[onclick="switchTab('${tab}')"]`).classList.add('active');
  document.getElementById('login-form').classList.toggle('hidden', tab !== 'login');
  document.getElementById('signup-form').classList.toggle('hidden', tab !== 'signup');
  clearAuthMessages();
}

function showAuthError(msg) {
  const el = document.getElementById('auth-error');
  el.textContent = msg;
  el.classList.remove('hidden');
  document.getElementById('auth-success').classList.add('hidden');
}
function showAuthSuccess(msg) {
  const el = document.getElementById('auth-success');
  el.textContent = msg;
  el.classList.remove('hidden');
  document.getElementById('auth-error').classList.add('hidden');
}
function clearAuthMessages() {
  document.getElementById('auth-error').classList.add('hidden');
  document.getElementById('auth-success').classList.add('hidden');
}

function handleSignup() {
  const name  = document.getElementById('signup-name').value.trim();
  const email = document.getElementById('signup-email').value.trim();
  const pw    = document.getElementById('signup-password').value;

  if (!name)              return showAuthError('Please enter your name.');
  if (!isValidEmail(email)) return showAuthError('Enter a valid email address.');
  if (!isValidPassword(pw)) return showAuthError('Password must be at least 6 characters.');

  const users = getUsers();
  if (users[email])       return showAuthError('An account with this email already exists.');

  users[email] = { name, password: pw };
  saveUsers(users);
  showAuthSuccess('Account created! You can now login.');
  setTimeout(() => switchTab('login'), 1200);
}

function handleLogin() {
  const email = document.getElementById('login-email').value.trim();
  const pw    = document.getElementById('login-password').value;

  if (!isValidEmail(email)) return showAuthError('Enter a valid email address.');
  if (!pw)                  return showAuthError('Please enter your password.');

  const users = getUsers();
  if (!users[email])           return showAuthError('No account found with this email.');
  if (users[email].password !== pw) return showAuthError('Incorrect password.');

  setCurrentUser(email);
  launchApp(users[email].name);
}

function handleLogout() {
  clearCurrentUser();
  document.getElementById('app-screen').classList.add('hidden');
  document.getElementById('auth-screen').classList.remove('hidden');
  clearAuthMessages();
  document.getElementById('login-email').value = '';
  document.getElementById('login-password').value = '';
}
//app opening
function launchApp(name) {
  document.getElementById('auth-screen').classList.add('hidden');
  document.getElementById('app-screen').classList.remove('hidden');
  document.getElementById('user-greeting').textContent = 'Hi, ' + name.split(' ')[0];
  navigate('dashboard');
}
// Auto-login if previously logged in
window.addEventListener('DOMContentLoaded', () => {
  const email = getCurrentUser();
  if (email) {
    const users = getUsers();
    if (users[email]) {
      launchApp(users[email].name);
    } else {
      clearCurrentUser();
    }
  }
});
//navigation
function navigate(page) {
  document.querySelectorAll('.nav-item').forEach(n => n.classList.remove('active'));
  const navEl = document.getElementById('nav-' + page);
  if (navEl) navEl.classList.add('active');

  const main = document.getElementById('main-content');

  if (page === 'dashboard')  { main.innerHTML = renderDashboard(); initDashboard(); }
  if (page === 'todo')       { main.innerHTML = renderTodo(); initTodo(); }
  if (page === 'marks')      { main.innerHTML = renderMarks(); initMarks(); }
  if (page === 'planner')    { main.innerHTML = renderPlanner(); initPlanner(); }
}
//dashboard page
function renderDashboard() {
  return `
    <div class="page-header">
      <h2>Dashboard</h2>
      <p>Here's a quick overview of your progress</p>
    </div>

    <p class="dash-quote">"Believe you can and you are halfway there." — Theodore Roosevelt</p>

    <div class="dashboard-grid">
      <!-- Left column: Task Completion + Exam Countdown -->
      <div style="display:flex;flex-direction:column;gap:20px;">
        <div class="card">
          <div class="card-title">📋 Task Completion</div>
          <div class="circle-wrap">
            <div class="circle-chart-container">
              <svg viewBox="0 0 120 120" width="160" height="160">
                <circle class="circle-bg" cx="60" cy="60" r="50"/>
                <circle class="circle-progress" id="circle-prog" cx="60" cy="60" r="50"
                  stroke-dasharray="314"
                  stroke-dashoffset="314"/>
              </svg>
              <div class="circle-label">
                <span class="circle-percent" id="circle-pct">0%</span>
                <span class="circle-sub">completed</span>
              </div>
            </div>
            <div class="task-stat-row">
              <div class="stat-pill done">
                <span class="stat-num" id="dash-done">0</span>
                Done
              </div>
              <div class="stat-pill pending">
                <span class="stat-num" id="dash-pending">0</span>
                Pending
              </div>
            </div>
          </div>
        </div>
        <div class="card">
          <div class="card-title">🎓 Upcoming Exams</div>
          <div id="dash-exams"></div>
        </div>
      </div>

      <!-- Right column: Subject Performance + Study Sessions -->
      <div style="display:flex;flex-direction:column;gap:20px;">
        <div class="card">
          <div class="card-title">📊 Subject Performance</div>
          <div class="subjects-status" id="dash-subjects"></div>
        </div>
        <div class="card">
          <div class="card-title">📅 This Week's Study Sessions</div>
          <div class="task-stat-row">
            <div class="stat-pill done">
              <span class="stat-num" id="dash-plan-done">0</span>
              Completed
            </div>
            <div class="stat-pill pending">
              <span class="stat-num" id="dash-plan-left">0</span>
              Remaining
            </div>
          </div>
        </div>
      </div>
    </div>
  `;
}

function initDashboard() {
  // Task stats
  const todos = getUserData('todos') || [];
  const done = todos.filter(t => t.done).length;
  const total = todos.length;
  const pct = total === 0 ? 0 : Math.round((done / total) * 100);

  document.getElementById('dash-done').textContent = done;
  document.getElementById('dash-pending').textContent = total - done;
  document.getElementById('circle-pct').textContent = pct + '%';

  // Animate circle
  const circumference = 314;
  const offset = circumference - (pct / 100) * circumference;
  setTimeout(() => {
    const prog = document.getElementById('circle-prog');
    if (prog) prog.style.strokeDashoffset = offset;
  }, 100);

  // Subject status
  const subjects = getUserData('subjects') || [];
  const allMarks  = getUserData('marks') || {};
  const container = document.getElementById('dash-subjects');

  if (subjects.length === 0) {
    container.innerHTML = '<div class="empty-state">No subjects added yet.<br>Go to Marks Tracker to add subjects.</div>';
    return;
  }

  let html = '';
  subjects.forEach(sub => {
    const marks = allMarks[sub] || [];
    let badge = '';
    if (marks.length < 2) {
      badge = '<span class="badge new">Not enough data</span>';
    } else {
      const last  = marks[marks.length - 1].percentage;
      const prev  = marks[marks.length - 2].percentage;
      if (last > prev)       badge = '<span class="badge improved">▲ Improved</span>';
      else if (last < prev)  badge = '<span class="badge dropped">▼ Dropped</span>';
      else                   badge = '<span class="badge same">→ Same</span>';
    }
    html += `<div class="subject-row"><span class="sub-name">${escHtml(sub)}</span>${badge}</div>`;
  });
  container.innerHTML = html;

  // Planner stats — THIS WEEK ONLY
  const allSessions = getUserData('planner') || [];
  const now = new Date();
  const startOfWeek = new Date(now);
  startOfWeek.setHours(0,0,0,0);
  startOfWeek.setDate(now.getDate() - now.getDay()); // Sunday
  const endOfWeek = new Date(startOfWeek);
  endOfWeek.setDate(startOfWeek.getDate() + 6);
  endOfWeek.setHours(23,59,59,999);

  const weekSessions = allSessions.filter(s => {
    if (s.type === 'exam') return false; // exclude exams from session count
    const d = new Date(s.date + 'T00:00:00');
    return d >= startOfWeek && d <= endOfWeek;
  });
  const planDone = weekSessions.filter(s => s.done).length;
  const planLeft = weekSessions.filter(s => !s.done).length;
  document.getElementById('dash-plan-done').textContent = planDone;
  document.getElementById('dash-plan-left').textContent = planLeft;

  // Upcoming exams — next 30 days
  const today = new Date(); today.setHours(0,0,0,0);
  const in30 = new Date(today); in30.setDate(today.getDate() + 30);
  const exams = allSessions
    .filter(s => s.type === 'exam')
    .filter(s => { const d = new Date(s.date+'T00:00:00'); return d >= today && d <= in30; })
    .sort((a,b) => a.date.localeCompare(b.date));

  const examContainer = document.getElementById('dash-exams');
  if (exams.length === 0) {
    examContainer.innerHTML = '<div class="empty-state">No upcoming exams in the next 30 days.</div>';
  } else {
    examContainer.innerHTML = exams.map(e => {
      const d = new Date(e.date+'T00:00:00');
      const daysLeft = Math.round((d - today) / (1000*60*60*24));
      const label = daysLeft === 0 ? '🔴 Today!' : daysLeft === 1 ? '🟠 Tomorrow' : `🟡 ${daysLeft} days left`;
      return `<div class="subject-row">
        <div>
          <span class="sub-name">${escHtml(e.subject)}</span>
          <span style="font-size:0.78rem;color:var(--text-muted);margin-left:6px;">${escHtml(e.examName||'')}</span>
        </div>
        <span class="badge ${daysLeft<=1?'dropped':daysLeft<=5?'same':'new'}">${label}</span>
      </div>`;
    }).join('');
  }
}
// TO-DO
let todoFilter = 'all';

function renderTodo() {
  return `
    <div class="page-header">
      <h2>To-Do List</h2>
      <p>Stay on top of your tasks</p>
    </div>
    <div class="card">
      <div class="todo-add-form">
        <div class="todo-form-row">
          <div class="input-group" style="flex:2;margin-bottom:0">
            <label>Task Name</label>
            <input type="text" id="todo-input" placeholder="e.g. Complete assignment..." />
          </div>
          <div class="input-group" style="flex:1;margin-bottom:0">
            <label>Due Date</label>
            <input type="date" id="todo-due" />
          </div>
          <button class="add-btn" style="align-self:flex-end" onclick="addTodo()">+ Add</button>
        </div>
      </div>
      <div class="todo-filter-row">
        <button class="filter-btn ${todoFilter==='all'?'active':''}" onclick="setTodoFilter('all')">All</button>
        <button class="filter-btn ${todoFilter==='pending'?'active':''}" onclick="setTodoFilter('pending')">Pending</button>
        <button class="filter-btn ${todoFilter==='done'?'active':''}" onclick="setTodoFilter('done')">Completed</button>
        <button class="filter-btn ${todoFilter==='overdue'?'active':''}" onclick="setTodoFilter('overdue')">Overdue</button>
      </div>
      <div class="todo-list" id="todo-list"></div>
    </div>
  `;
}

function initTodo() {
  // Set default due date to tomorrow
  const tomorrow = new Date();
  tomorrow.setDate(tomorrow.getDate() + 1);
  const el = document.getElementById('todo-due');
  if (el) el.value = tomorrow.toISOString().split('T')[0];
  renderTodoList();
}

function setTodoFilter(f) {
  todoFilter = f;
  document.querySelectorAll('.filter-btn').forEach(b => b.classList.remove('active'));
  event.target.classList.add('active');
  renderTodoList();
}

function getDaysLeft(dueDateStr) {
  if (!dueDateStr) return null;
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const due = new Date(dueDateStr);
  due.setHours(0, 0, 0, 0);
  return Math.round((due - today) / (1000 * 60 * 60 * 24));
}

function formatDueLabel(dueDateStr, done) {
  if (!dueDateStr) return '';
  const days = getDaysLeft(dueDateStr);
  const due = new Date(dueDateStr);
  const formatted = due.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });

  if (done) return `<span class="due-tag due-done">Due: ${formatted}</span>`;
  if (days < 0)  return `<span class="due-tag due-overdue">⚠ Overdue by ${Math.abs(days)} day${Math.abs(days)!==1?'s':''}</span>`;
  if (days === 0) return `<span class="due-tag due-today">⏰ Due Today!</span>`;
  if (days === 1) return `<span class="due-tag due-soon">Due Tomorrow</span>`;
  if (days <= 3)  return `<span class="due-tag due-soon">⏳ ${days} days left</span>`;
  return `<span class="due-tag due-normal">📅 ${days} days left · ${formatted}</span>`;
}

function addTodo() {
  const text = document.getElementById('todo-input').value.trim();
  const due  = document.getElementById('todo-due').value;

  if (!text) { alert('Please enter a task name.'); return; }
  if (!due)  { alert('Please select a due date.'); return; }

  const todos = getUserData('todos') || [];
  todos.push({ id: Date.now(), text, due, done: false });
  setUserData('todos', todos);
  document.getElementById('todo-input').value = '';
  renderTodoList();
}

function toggleTodo(id) {
  const todos = getUserData('todos') || [];
  const item = todos.find(t => t.id === id);
  if (item) item.done = !item.done;
  setUserData('todos', todos);
  renderTodoList();
}

function deleteTodo(id) {
  let todos = getUserData('todos') || [];
  todos = todos.filter(t => t.id !== id);
  setUserData('todos', todos);
  renderTodoList();
}

function renderTodoList() {
  const todos = getUserData('todos') || [];
  const container = document.getElementById('todo-list');
  if (!container) return;

  let filtered = todos;
  if (todoFilter === 'pending') filtered = todos.filter(t => !t.done);
  if (todoFilter === 'done')    filtered = todos.filter(t => t.done);
  if (todoFilter === 'overdue') filtered = todos.filter(t => !t.done && getDaysLeft(t.due) < 0);

  // Sort: overdue first, then by due date ascending, done tasks last
  filtered = filtered.slice().sort((a, b) => {
    if (a.done !== b.done) return a.done ? 1 : -1;
    return new Date(a.due) - new Date(b.due);
  });

  if (filtered.length === 0) {
    container.innerHTML = '<div class="empty-state">No tasks here yet!</div>';
    return;
  }

  container.innerHTML = filtered.map(t => `
    <div class="todo-item ${t.done ? 'done' : ''} ${!t.done && getDaysLeft(t.due) < 0 ? 'overdue' : ''}">
      <div class="todo-check ${t.done ? 'checked' : ''}" onclick="toggleTodo(${t.id})">
        ${t.done ? '✓' : ''}
      </div>
      <div class="todo-body">
        <span class="todo-text">${escHtml(t.text)}</span>
        ${formatDueLabel(t.due, t.done)}
      </div>
      <button class="todo-del" onclick="deleteTodo(${t.id})">✕</button>
    </div>
  `).join('');
}
// MARKS TRACKER
let selectedSubject = null;

function renderMarks() {
  return `
    <div class="page-header">
      <h2>Marks Tracker</h2>
      <p>Track your marks per subject and see your progress</p>
    </div>
    <div class="marks-layout">
      <!-- Subjects List -->
      <div class="card">
        <div class="card-title">📚 Subjects</div>
        <div class="subject-input-row">
          <input type="text" id="subject-input" placeholder="Subject name..." onkeydown="if(event.key==='Enter') addSubject()" />
          <button class="add-btn" onclick="addSubject()">+</button>
        </div>
        <div class="subject-list" id="subject-list"></div>
      </div>

      <!-- Marks Entry -->
      <div class="card" id="marks-detail-card">
        <div class="select-subject-hint">
          <span>📖</span>
          <p>Select a subject to view and add marks</p>
        </div>
      </div>
    </div>
  `;
}

function initMarks() {
  selectedSubject = null;
  renderSubjectList();
}

function addSubject() {
  const input = document.getElementById('subject-input');
  const name = input.value.trim();
  if (!name) return;

  const subjects = getUserData('subjects') || [];
  if (subjects.includes(name)) {
    alert('Subject already exists!');
    return;
  }
  subjects.push(name);
  setUserData('subjects', subjects);
  input.value = '';
  renderSubjectList();
}

function deleteSubject(name) {
  if (!confirm(`Delete subject "${name}" and all its marks?`)) return;
  let subjects = getUserData('subjects') || [];
  subjects = subjects.filter(s => s !== name);
  setUserData('subjects', subjects);
  const allMarks = getUserData('marks') || {};
  delete allMarks[name];
  setUserData('marks', allMarks);
  if (selectedSubject === name) selectedSubject = null;
  renderSubjectList();
  document.getElementById('marks-detail-card').innerHTML = `
    <div class="select-subject-hint"><span>📖</span><p>Select a subject to view and add marks</p></div>`;
}

function selectSubject(name) {
  selectedSubject = name;
  renderSubjectList();
  renderMarksDetail();
}

function renderSubjectList() {
  const subjects = getUserData('subjects') || [];
  const container = document.getElementById('subject-list');
  if (!container) return;

  if (subjects.length === 0) {
    container.innerHTML = '<div class="empty-state">No subjects yet. Add one above!</div>';
    return;
  }

  container.innerHTML = subjects.map(s => `
    <div class="subject-item ${s === selectedSubject ? 'selected' : ''}" onclick="selectSubject('${escHtml(s)}')">
      <span>${escHtml(s)}</span>
      <button class="subject-item-del" onclick="event.stopPropagation(); deleteSubject('${escHtml(s)}')">✕</button>
    </div>
  `).join('');
}

function addMark() {
  const examName  = document.getElementById('exam-name-input').value.trim();
  const obtained  = parseFloat(document.getElementById('mark-obtained').value);
  const total     = parseFloat(document.getElementById('mark-total').value);

  if (!examName)              { alert('Please enter the exam name.'); return; }
  if (isNaN(obtained) || obtained < 0) { alert('Please enter a valid obtained marks value.'); return; }
  if (isNaN(total) || total <= 0)      { alert('Please enter a valid total marks value.'); return; }
  if (obtained > total)                { alert('Obtained marks cannot exceed total marks.'); return; }

  const percentage = parseFloat(((obtained / total) * 100).toFixed(2));

  const allMarks = getUserData('marks') || {};
  if (!allMarks[selectedSubject]) allMarks[selectedSubject] = [];

  allMarks[selectedSubject].push({
    id: Date.now(),
    examName,
    obtained,
    total,
    percentage,
    date: new Date().toLocaleDateString('en-IN', { day:'numeric', month:'short', year:'numeric' })
  });
  setUserData('marks', allMarks);

  document.getElementById('exam-name-input').value = '';
  document.getElementById('mark-obtained').value = '';
  document.getElementById('mark-total').value = '';
  renderMarksDetail();
}

function deleteMark(id) {
  const allMarks = getUserData('marks') || {};
  allMarks[selectedSubject] = (allMarks[selectedSubject] || []).filter(m => m.id !== id);
  setUserData('marks', allMarks);
  renderMarksDetail();
}

function renderMarksDetail() {
  const card = document.getElementById('marks-detail-card');
  if (!selectedSubject) return;

  const allMarks = getUserData('marks') || {};
  const marks = allMarks[selectedSubject] || [];

  // Summary: compare last two percentages (ignore first)
  let summaryHtml = '';
  if (marks.length >= 2) {
    const last = marks[marks.length - 1].percentage;
    const prev = marks[marks.length - 2].percentage;
    const diff = (last - prev).toFixed(2);
    if (last > prev) {
      summaryHtml = `<div class="badge improved" style="display:inline-block;margin-bottom:14px;">▲ Improved by ${diff}%</div>`;
    } else if (last < prev) {
      summaryHtml = `<div class="badge dropped" style="display:inline-block;margin-bottom:14px;">▼ Dropped by ${Math.abs(diff)}%</div>`;
    } else {
      summaryHtml = `<div class="badge same" style="display:inline-block;margin-bottom:14px;">→ Same as last time</div>`;
    }
  }

  card.innerHTML = `
    <div class="card-title">📝 ${escHtml(selectedSubject)}</div>
    ${summaryHtml}
    <div class="marks-entry">
      <div class="marks-add-form">
        <div class="marks-form-row">
          <div class="input-group" style="flex:2;margin-bottom:0">
            <label>Exam Name</label>
            <input type="text" id="exam-name-input" placeholder="e.g. Unit Test 1, Midterm..." />
          </div>
          <div class="input-group" style="flex:1;margin-bottom:0">
            <label>Obtained</label>
            <input type="number" id="mark-obtained" placeholder="e.g. 78" min="0" />
          </div>
          <div class="input-group" style="flex:1;margin-bottom:0">
            <label>Out of</label>
            <input type="number" id="mark-total" placeholder="e.g. 100" min="1" />
          </div>
          <button class="add-btn" style="align-self:flex-end" onclick="addMark()">Add</button>
        </div>
      </div>
      <div class="marks-history" id="marks-history">
        ${marks.length === 0
          ? '<div class="empty-state">No marks added yet. Add your first exam result above!</div>'
          : marks.slice().reverse().map((m, i) => {
              const realIdx = marks.length - 1 - i;
              let changeHtml = '';
              if (realIdx === 0) {
                changeHtml = '<span class="mark-change first">1st entry</span>';
              } else {
                const prevPct = marks[realIdx - 1].percentage;
                const diff = (m.percentage - prevPct).toFixed(2);
                if (m.percentage > prevPct) {
                  changeHtml = `<span class="mark-change up">▲ +${diff}%</span>`;
                } else if (m.percentage < prevPct) {
                  changeHtml = `<span class="mark-change down">▼ ${diff}%</span>`;
                } else {
                  changeHtml = `<span class="mark-change" style="background:#f1f5f9;color:#64748b">→ No change</span>`;
                }
              }
              return `
                <div class="mark-row">
                  <div class="mark-main">
                    <span class="mark-exam-name">${escHtml(m.examName)}</span>
                    <span class="mark-info">${m.date}</span>
                  </div>
                  <div class="mark-scores">
                    <span class="mark-value">${m.obtained}/${m.total}</span>
                    <span class="mark-pct">${m.percentage}%</span>
                  </div>
                  ${changeHtml}
                  <button class="mark-del" onclick="deleteMark(${m.id})">✕</button>
                </div>`;
            }).join('')
        }
      </div>
    </div>
  `;
}

// STUDY CALENDAR
const MONTHS   = ['January','February','March','April','May','June',
                  'July','August','September','October','November','December'];
const WEEKDAYS = ['Sun','Mon','Tue','Wed','Thu','Fri','Sat'];

let plannerMonth     = new Date().getMonth();
let plannerYear      = new Date().getFullYear();
let selectedPlanDate = null;
let addMode          = 'plan'; // 'plan' or 'exam'

function fmt12(time24) {
  if (!time24) return '';
  const [h, m] = time24.split(':').map(Number);
  const ampm = h >= 12 ? 'PM' : 'AM';
  const hour = h % 12 || 12;
  return `${hour}:${String(m).padStart(2,'0')} ${ampm}`;
}

function toDateStr(y, m, d) {
  return `${y}-${String(m+1).padStart(2,'0')}-${String(d).padStart(2,'0')}`;
}

function renderPlanner() {
  const cy = new Date().getFullYear();
  let yearOpts = '';
  for (let y = cy - 3; y <= cy + 2; y++)
    yearOpts += `<option value="${y}" ${y===plannerYear?'selected':''}>${y}</option>`;

  return `
    <div class="page-header">
      <h2>Study Calendar</h2>
      <p>Click any date to add study plans or exam entries</p>
    </div>
    <div class="planner-layout">
      <!-- Calendar -->
      <div class="card cal-card">
        <div class="month-nav">
          <button class="month-btn" onclick="shiftMonth(-1)">‹</button>
          <div class="month-selectors">
            <select id="plan-month-sel" onchange="setMonthYear()">
              ${MONTHS.map((m,i)=>`<option value="${i}" ${i===plannerMonth?'selected':''}>${m}</option>`).join('')}
            </select>
            <select id="plan-year-sel" onchange="setMonthYear()">
              ${yearOpts}
            </select>
          </div>
          <button class="month-btn" onclick="shiftMonth(1)">›</button>
        </div>
        <!-- Legend -->
        <div class="cal-legend">
          <span class="legend-item"><span class="legend-dot exam-dot"></span> Exam</span>
          <span class="legend-item"><span class="legend-dot task-dot"></span> Task due</span>
          <span class="legend-item"><span class="legend-dot plan-dot"></span> Study plan</span>
        </div>
        <div class="cal-grid" id="cal-grid"></div>
      </div>
      <!-- Side panel -->
      <div id="planner-side">
        <div class="card side-hint">
          <span style="font-size:2rem">📅</span>
          <p style="color:var(--text-muted);font-size:0.9rem;margin-top:8px">Click a date to view or add plans, exams, and tasks</p>
        </div>
      </div>
    </div>
  `;
}

function initPlanner() {
  selectedPlanDate = null;
  addMode = 'plan';
  renderCalendar();
}

function setMonthYear() {
  plannerMonth = parseInt(document.getElementById('plan-month-sel').value);
  plannerYear  = parseInt(document.getElementById('plan-year-sel').value);
  selectedPlanDate = null;
  renderCalendar();
  document.getElementById('planner-side').innerHTML = `
    <div class="card side-hint">
      <span style="font-size:2rem">📅</span>
      <p style="color:var(--text-muted);font-size:0.9rem;margin-top:8px">Click a date to view or add plans, exams, and tasks</p>
    </div>`;
}

function shiftMonth(dir) {
  plannerMonth += dir;
  if (plannerMonth > 11) { plannerMonth = 0; plannerYear++; }
  if (plannerMonth < 0)  { plannerMonth = 11; plannerYear--; }
  document.getElementById('main-content').innerHTML = renderPlanner();
  initPlanner();
}

function renderCalendar() {
  const grid = document.getElementById('cal-grid');
  if (!grid) return;

  const sessions = getUserData('planner') || [];
  const todos    = getUserData('todos')   || [];
  const today    = new Date();
  const firstDay    = new Date(plannerYear, plannerMonth, 1).getDay();
  const daysInMonth = new Date(plannerYear, plannerMonth + 1, 0).getDate();

  let html = '';
  WEEKDAYS.forEach(d => { html += `<div class="cal-header-cell">${d}</div>`; });
  for (let i = 0; i < firstDay; i++) html += `<div class="cal-cell cal-empty"></div>`;

  for (let d = 1; d <= daysInMonth; d++) {
    const dateStr    = toDateStr(plannerYear, plannerMonth, d);
    const isToday    = today.getDate()===d && today.getMonth()===plannerMonth && today.getFullYear()===plannerYear;
    const isSelected = selectedPlanDate === dateStr;

    // Exams on this day
    const dayExams = sessions.filter(s => s.date === dateStr && s.type === 'exam');
    // Study plans on this day
    const dayPlans = sessions.filter(s => s.date === dateStr && s.type !== 'exam');
    // Tasks due on this day
    const dayTasks = todos.filter(t => t.due === dateStr);

    // Build cell content
    let cellContent = `<span class="cal-day-num">${d}</span>`;

    // Show exam names (max 1 visible, rest as +N)
    if (dayExams.length > 0) {
      const examLabel = dayExams[0].subject + (dayExams[0].examName ? ' · ' + dayExams[0].examName : '');
      const trimmed = examLabel.length > 16 ? examLabel.slice(0, 16) + '…' : examLabel;
      cellContent += `<span class="cal-item cal-exam-item">🎓 ${escHtml(trimmed)}</span>`;
      if (dayExams.length > 1) cellContent += `<span class="cal-item-more">+${dayExams.length-1} more</span>`;
    }
    // Show task names (max 1 visible)
    if (dayTasks.length > 0) {
      cellContent += `<span class="cal-item cal-task-item ${dayTasks[0].done?'cal-item-done':''}">✅ ${escHtml(dayTasks[0].text.length>12 ? dayTasks[0].text.slice(0,12)+'…' : dayTasks[0].text)}</span>`;
      if (dayTasks.length > 1) cellContent += `<span class="cal-item-more">+${dayTasks.length-1} task</span>`;
    }
    // Show plan dot/count
    if (dayPlans.length > 0) {
      const allDone = dayPlans.every(s => s.done);
      cellContent += `<span class="cal-dot ${allDone?'dot-done':''}">📖 ${dayPlans.length}</span>`;
    }

    html += `
      <div class="cal-cell ${isToday?'cal-today':''} ${isSelected?'cal-selected':''}"
           onclick="selectDate('${dateStr}')">
        ${cellContent}
      </div>`;
  }
  grid.innerHTML = html;
}

function selectDate(dateStr) {
  selectedPlanDate = dateStr;
  addMode = 'plan';
  renderCalendar();
  renderSidePanel();
}

function setAddMode(mode) {
  addMode = mode;
  document.querySelectorAll('.mode-btn').forEach(b => b.classList.remove('active'));
  document.getElementById('mode-btn-' + mode).classList.add('active');
  document.getElementById('form-plan').classList.toggle('hidden', mode !== 'plan');
  document.getElementById('form-exam').classList.toggle('hidden', mode !== 'exam');
}

function renderSidePanel() {
  const side = document.getElementById('planner-side');
  if (!side || !selectedPlanDate) return;

  const subjects  = getUserData('subjects') || [];
  const sessions  = getUserData('planner') || [];
  const todos     = getUserData('todos')   || [];

  const dayPlans  = sessions.filter(s => s.date === selectedPlanDate && s.type !== 'exam')
                            .sort((a,b) => a.start.localeCompare(b.start));
  const dayExams  = sessions.filter(s => s.date === selectedPlanDate && s.type === 'exam');
  const dayTasks  = todos.filter(t => t.due === selectedPlanDate);

  const d = new Date(selectedPlanDate + 'T00:00:00');
  const displayDate = d.toLocaleDateString('en-IN', { weekday:'long', day:'numeric', month:'long', year:'numeric' });

  side.innerHTML = `
    <div class="card">
      <div class="card-title" style="margin-bottom:14px;">📅 ${displayDate}</div>

      <!-- Exams -->
      ${dayExams.length > 0 ? `
        <p class="side-section-label">🎓 Exams</p>
        <div style="display:flex;flex-direction:column;gap:6px;margin-bottom:14px;">
          ${dayExams.map(e => `
            <div class="planner-slot" style="background:#fff0f0;border:1.5px solid #fecaca;">
              <div class="slot-body">
                <div class="slot-subject" style="color:#b91c1c;">${escHtml(e.subject)}</div>
                <div class="slot-topic">${escHtml(e.examName||'')}</div>
              </div>
              <button class="todo-del" onclick="deleteSession(${e.id})">✕</button>
            </div>`).join('')}
        </div>` : ''}

      <!-- Tasks due -->
      ${dayTasks.length > 0 ? `
        <p class="side-section-label">✅ Tasks Due</p>
        <div style="display:flex;flex-direction:column;gap:6px;margin-bottom:14px;">
          ${dayTasks.map(t => `
            <div class="planner-slot ${t.done?'slot-done':''}" style="background:#f0fdf4;border:1.5px solid #bbf7d0;">
              <div class="slot-body">
                <div class="slot-subject" style="color:#15803d;${t.done?'text-decoration:line-through':''}">${escHtml(t.text)}</div>
              </div>
            </div>`).join('')}
        </div>` : ''}

      <!-- Study plans -->
      ${dayPlans.length > 0 ? `
        <p class="side-section-label">📖 Study Plans</p>
        <div style="display:flex;flex-direction:column;gap:6px;margin-bottom:14px;">
          ${dayPlans.map(s => `
            <div class="planner-slot ${s.done?'slot-done':''}">
              <div class="slot-check ${s.done?'checked':''}" onclick="toggleSession(${s.id})">${s.done?'✓':''}</div>
              <div class="slot-body">
                <div class="slot-subject">${escHtml(s.subject)}</div>
                ${s.topic?`<div class="slot-topic">${escHtml(s.topic)}</div>`:''}
                <div class="slot-time">⏱ ${fmt12(s.start)} – ${fmt12(s.end)}</div>
              </div>
              <button class="todo-del" onclick="deleteSession(${s.id})">✕</button>
            </div>`).join('')}
        </div>` : ''}

      <!-- Add form -->
      <div style="border-top:1px solid var(--border);padding-top:14px;">
        <p class="side-section-label" style="margin-bottom:10px;">➕ Add New</p>
        <!-- Mode toggle -->
        <div class="mode-toggle">
          <button class="mode-btn active" id="mode-btn-plan" onclick="setAddMode('plan')">📖 Study Plan</button>
          <button class="mode-btn" id="mode-btn-exam" onclick="setAddMode('exam')">🎓 Exam</button>
        </div>

        <!-- Study plan form -->
        <div id="form-plan" style="display:flex;flex-direction:column;gap:8px;margin-top:10px;">
          <div style="display:flex;gap:8px;">
            <div class="input-group" style="flex:1;margin-bottom:0">
              <label>Start</label>
              <input type="time" id="plan-start" value="09:00" class="side-input" />
            </div>
            <div class="input-group" style="flex:1;margin-bottom:0">
              <label>End</label>
              <input type="time" id="plan-end" value="10:00" class="side-input" />
            </div>
          </div>
          <div class="input-group" style="margin-bottom:0">
            <label>Subject</label>
            <select id="plan-subject" class="side-input">
              <option value="">-- Pick subject --</option>
              ${subjects.map(s=>`<option value="${escHtml(s)}">${escHtml(s)}</option>`).join('')}
            </select>
          </div>
          <div class="input-group" style="margin-bottom:0">
            <label>Topic / Notes</label>
            <input type="text" id="plan-topic" placeholder="e.g. Chapter 3 revision" class="side-input" />
          </div>
          <button class="add-btn" style="width:100%;" onclick="addPlannerSession()">Add Study Plan</button>
        </div>

        <!-- Exam form -->
        <div id="form-exam" class="hidden" style="display:flex;flex-direction:column;gap:8px;margin-top:10px;">
          <div class="input-group" style="margin-bottom:0">
            <label>Subject</label>
            <select id="exam-subject" class="side-input">
              <option value="">-- Pick subject --</option>
              ${subjects.map(s=>`<option value="${escHtml(s)}">${escHtml(s)}</option>`).join('')}
            </select>
          </div>
          <div class="input-group" style="margin-bottom:0">
            <label>Exam Name</label>
            <input type="text" id="exam-name" placeholder="e.g. Mid Term, Unit Test 2" class="side-input" />
          </div>
          <button class="add-btn" style="width:100%;background:#ef4444;" onclick="addExam()">Add Exam</button>
        </div>
      </div>
    </div>
  `;
}

function addPlannerSession() {
  const start   = document.getElementById('plan-start').value;
  const end     = document.getElementById('plan-end').value;
  const subject = document.getElementById('plan-subject').value;
  const topic   = document.getElementById('plan-topic').value.trim();

  if (!subject)       { alert('Please select a subject.'); return; }
  if (!start || !end) { alert('Please set start and end time.'); return; }
  if (start >= end)   { alert('End time must be after start time.'); return; }

  const sessions = getUserData('planner') || [];
  sessions.push({ id: Date.now(), type: 'plan', date: selectedPlanDate, start, end, subject, topic, done: false });
  setUserData('planner', sessions);
  renderCalendar();
  renderSidePanel();
}

function addExam() {
  const subject  = document.getElementById('exam-subject').value;
  const examName = document.getElementById('exam-name').value.trim();

  if (!subject)  { alert('Please select a subject.'); return; }
  if (!examName) { alert('Please enter an exam name.'); return; }

  const sessions = getUserData('planner') || [];
  sessions.push({ id: Date.now(), type: 'exam', date: selectedPlanDate, subject, examName });
  setUserData('planner', sessions);
  renderCalendar();
  renderSidePanel();
}

function toggleSession(id) {
  const sessions = getUserData('planner') || [];
  const s = sessions.find(s => s.id === id);
  if (s) s.done = !s.done;
  setUserData('planner', sessions);
  renderCalendar();
  renderSidePanel();
}

function deleteSession(id) {
  let sessions = getUserData('planner') || [];
  sessions = sessions.filter(s => s.id !== id);
  setUserData('planner', sessions);
  renderCalendar();
  renderSidePanel();
}
//symbols
function escHtml(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
}
