import {
  COURSE_COLORS,
  DAY_NAMES_FULL,
  DAY_NAMES_SHORT,
  addDays,
  createSampleState,
  diffDays,
  formatDate,
  formatMinutes,
  formatReadableDate,
  formatShortDate,
  getTodayStr,
  getWeekStart,
  isoDayOfWeek,
  loadState,
  parseDate,
  saveState,
  uid,
} from './store.js';
import { generateSchedule } from './scheduler.js';
import {
  getSyncStatus,
  initSync,
  loadSupabaseConfig,
  pullLatestState,
  pushStateNow,
  saveSupabaseConfig,
  scheduleCloudPush,
  setSyncStatusListener,
  signInWithEmail,
  signOutCloud,
  signUpWithEmail,
} from './sync.js';

// ---------- İkonlar (çevrimdışı uyumlu SVG) ----------
const ICONS = {
  sun: '<svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M4.93 4.93l1.41 1.41m11.32 11.32 1.41 1.41M2 12h2m16 0h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41"/></svg>',
  calendar: '<svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="4" width="18" height="18" rx="2"/><path d="M16 2v4M8 2v4M3 10h18"/></svg>',
  'check-square': '<svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m9 11 3 3L22 4"/><path d="M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11"/></svg>',
  repeat: '<svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m17 2 4 4-4 4"/><path d="M3 11v-1a4 4 0 0 1 4-4h14"/><path d="m7 22-4-4 4-4"/><path d="M21 13v1a4 4 0 0 1-4 4H3"/></svg>',
  settings: '<svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09a1.65 1.65 0 0 0-1-1.51 1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09a1.65 1.65 0 0 0 1.51-1 1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33h.01a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51h.01a1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82v.01a1.65 1.65 0 0 0 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"/></svg>',
  plus: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><path d="M12 5v14M5 12h14"/></svg>',
  refresh: '<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 12a9 9 0 0 0-9-9 9.75 9.75 0 0 0-6.74 2.74L3 8"/><path d="M3 3v5h5"/><path d="M3 12a9 9 0 0 0 9 9 9.75 9.75 0 0 0 6.74-2.74L21 16"/><path d="M16 16h5v5"/></svg>',
  play: '<svg width="15" height="15" viewBox="0 0 24 24" fill="currentColor"><polygon points="6 4 20 12 6 20 6 4"/></svg>',
  check: '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="m20 6-11 11-5-5"/></svg>',
  x: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M18 6 6 18M6 6l12 12"/></svg>',
  alert: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3Z"/><path d="M12 9v4M12 17h.01"/></svg>',
  trash: '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 6h18M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/></svg>',
  edit: '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 20h9"/><path d="M16.5 3.5a2.12 2.12 0 0 1 3 3L7 19l-4 1 1-4Z"/></svg>',
  chevLeft: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><path d="m15 18-6-6 6-6"/></svg>',
  chevRight: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><path d="m9 18 6-6-6-6"/></svg>',
  skip: '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><polygon points="5 4 15 12 5 20 5 4"/><line x1="19" y1="5" x2="19" y2="19"/></svg>',
};

const PRIORITY_LABEL = { high: 'Yüksek', medium: 'Orta', low: 'Düşük' };

function esc(value) {
  return String(value ?? '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

function hydrateStaticIcons() {
  document.querySelectorAll('[data-icon]').forEach((el) => {
    const name = el.getAttribute('data-icon');
    if (ICONS[name]) el.innerHTML = ICONS[name];
  });
}

// ---------- Uygulama Durumu ----------
let state = loadState();
let currentTab = 'today';
let calendarMode = 'week'; // 'week' | 'month'
let calendarAnchor = getTodayStr();
let selectedMonthDate = getTodayStr();
let taskFilter = 'active'; // 'all' | 'active' | 'risk' | 'done'
let timerInterval = null;
let activeTimer = null;

function applyTheme() {
  document.documentElement.setAttribute('data-theme', state.theme || 'dark');
}

function applyRemoteState(remoteState) {
  state = { ...createSampleState(), ...remoteState };
  saveState(state);
  applyTheme();
  updateBadges();
  renderCurrentView();
}

function persistAndReplan(notifyMsg = '') {
  const result = generateSchedule(state);
  state.blocks = result.blocks;
  state.warnings = result.warnings;
  state.lastGeneratedAt = result.lastGeneratedAt;
  saveState(state);
  scheduleCloudPush(state);
  updateBadges();
  renderCurrentView();
  if (notifyMsg) showToast(notifyMsg);
}

function persistOnly(notifyMsg = '') {
  saveState(state);
  scheduleCloudPush(state);
  updateBadges();
  renderCurrentView();
  if (notifyMsg) showToast(notifyMsg);
}

function getCourse(courseId) {
  return state.courses.find((c) => c.id === courseId) || { name: 'Genel', color: '#64748b' };
}

function dueLabel(dueDate) {
  const diff = diffDays(getTodayStr(), dueDate);
  if (diff < 0) return { text: `${Math.abs(diff)} gün gecikti`, cls: 'pill-high' };
  if (diff === 0) return { text: 'Bugün teslim', cls: 'pill-high' };
  if (diff === 1) return { text: 'Yarın teslim', cls: 'pill-medium' };
  if (diff <= 3) return { text: `${diff} gün kaldı`, cls: 'pill-medium' };
  return { text: `${diff} gün kaldı`, cls: 'pill-low' };
}

function showToast(msg) {
  const container = document.getElementById('toastContainer');
  const el = document.createElement('div');
  el.className = 'toast';
  el.textContent = msg;
  container.appendChild(el);
  setTimeout(() => {
    el.style.opacity = '0';
    el.style.transition = 'opacity 0.25s';
    setTimeout(() => el.remove(), 260);
  }, 2600);
}

function updateBadges() {
  const today = getTodayStr();
  const todayPending = state.blocks.filter((b) => b.date === today && b.status === 'planned').length;
  const activeTasks = state.tasks.filter((t) => t.status !== 'done').length;

  const bt = document.getElementById('badgeToday');
  const btk = document.getElementById('badgeTasks');
  if (bt) {
    bt.hidden = todayPending === 0;
    bt.textContent = todayPending;
  }
  if (btk) {
    btk.hidden = activeTasks === 0;
    btk.textContent = activeTasks;
  }

  const info = document.getElementById('lastSyncInfo');
  if (info) {
    const sync = getSyncStatus();
    if (sync.mode === 'connected' || sync.mode === 'syncing') {
      info.textContent = `Bulut: ${sync.message}`;
    } else if (state.lastGeneratedAt) {
      const t = new Date(state.lastGeneratedAt).toLocaleTimeString('tr-TR', {
        hour: '2-digit',
        minute: '2-digit',
      });
      info.textContent = `Son planlama: ${t}`;
    }
  }
}

// ---------- Modal ----------
function openModal(title, html, onReady) {
  document.getElementById('modalTitle').textContent = title;
  const body = document.getElementById('modalBody');
  body.innerHTML = html;
  document.getElementById('modalBackdrop').hidden = false;
  if (onReady) onReady(body);
}

function closeModal() {
  stopTimerInterval();
  document.getElementById('modalBackdrop').hidden = true;
}

// ---------- Sekme Değiştirme ----------
function switchTab(tab) {
  currentTab = tab;
  document.querySelectorAll('[data-tab]').forEach((el) => {
    el.classList.toggle('active', el.getAttribute('data-tab') === tab);
  });
  renderCurrentView();
  window.scrollTo({ top: 0, behavior: 'instant' });
}

function renderCurrentView() {
  const root = document.getElementById('viewContainer');
  if (currentTab === 'today') renderToday(root);
  else if (currentTab === 'calendar') renderCalendar(root);
  else if (currentTab === 'tasks') renderTasks(root);
  else if (currentTab === 'routines') renderRoutines(root);
  else if (currentTab === 'settings') renderSettings(root);
}

// ---------- Blok Durum İşlemleri ----------
function toggleBlockDone(blockId) {
  const blk = state.blocks.find((b) => b.id === blockId);
  if (!blk) return;

  const wasDone = blk.status === 'done';
  blk.status = wasDone ? 'planned' : 'done';

  // Ödev bloğuysa ödevin kalan süresini güncelle
  if (blk.sourceType === 'task') {
    const task = state.tasks.find((t) => t.id === blk.sourceId);
    if (task) {
      if (!wasDone) {
        task.remainingMinutes = Math.max(0, task.remainingMinutes - blk.durationMinutes);
        if (task.remainingMinutes === 0) task.status = 'done';
        else task.status = 'in_progress';
      } else {
        task.remainingMinutes = Math.min(task.estimatedMinutes, task.remainingMinutes + blk.durationMinutes);
        task.status = task.remainingMinutes === task.estimatedMinutes ? 'todo' : 'in_progress';
      }
    }
  }

  if (!wasDone) {
    state.logs.push({
      id: uid('log'),
      blockId: blk.id,
      title: blk.title,
      actualMinutes: blk.durationMinutes,
      finishedAt: new Date().toISOString(),
    });
    showToast(`Tamamlandı: ${blk.title} (+${blk.durationMinutes} dk)`);
  }

  persistOnly();
}

function skipBlock(blockId) {
  const blk = state.blocks.find((b) => b.id === blockId);
  if (!blk) return;
  blk.status = blk.status === 'skipped' ? 'planned' : 'skipped';
  persistAndReplan(blk.status === 'skipped' ? 'Atlandı ve kalan günlere göre yeniden planlandı.' : 'Tekrar plana alındı.');
}

// ---------- GÖRÜNÜM 1: BUGÜN ----------
function renderToday(root) {
  const today = getTodayStr();
  const blocks = state.blocks.filter((b) => b.date === today);
  const doneMins = blocks.filter((b) => b.status === 'done').reduce((s, b) => s + b.durationMinutes, 0);
  const totalMins = blocks.filter((b) => b.status !== 'skipped').reduce((s, b) => s + b.durationMinutes, 0);
  const capMins = state.availability[isoDayOfWeek(today)] ?? 120;
  const pct = totalMins > 0 ? Math.min(100, Math.round((doneMins / totalMins) * 100)) : 0;

  const upcomingCount = state.tasks.filter(
    (t) => t.status !== 'done' && diffDays(today, t.dueDate) <= 3
  ).length;

  const warningsHtml =
    state.warnings && state.warnings.length > 0
      ? `
      <div class="alert alert-warning">
        <span class="alert-icon">${ICONS.alert}</span>
        <div>
          <strong>Dikkat: Yetişme riski olan ödevler var</strong>
          <ul class="alert-list">
            ${state.warnings
              .map((w) =>
                w.type === 'overdue'
                  ? `<li><strong>${esc(w.title)}</strong> — teslim tarihi geçti (${formatShortDate(w.dueDate)}, ${formatMinutes(w.minutes)} kaldı).</li>`
                  : `<li><strong>${esc(w.title)}</strong> — ${formatShortDate(w.dueDate)} tarihine kadar <strong>${formatMinutes(w.minutes)}</strong> boş süreye sığmadı. Günlük çalışma süreni artırabilirsin.</li>`
              )
              .join('')}
          </ul>
        </div>
      </div>`
      : '';

  const blockCards =
    blocks.length === 0
      ? `
      <div class="empty-state">
        <strong>Bugün için planlanmış çalışma yok 🎉</strong>
        <div>Yeni bir ödev veya haftalık rutin eklediğinde programın otomatik hazırlanır.</div>
        <button class="btn btn-primary" id="emptyAddTask">${ICONS.plus} Ödev Ekle</button>
      </div>`
      : blocks
          .map((b) => {
            const crs = getCourse(b.courseId);
            const isDone = b.status === 'done';
            const isSkipped = b.status === 'skipped';
            const kindPill =
              b.sourceType === 'routine'
                ? `<span class="pill pill-routine">${b.routineType === 'weekly_quota' ? 'Haftalık Hedef' : 'Sabit Rutin'}</span>`
                : `<span class="pill pill-${b.priority}">${PRIORITY_LABEL[b.priority] || 'Orta'} Öncelik</span>`;

            return `
            <div class="block-card ${isDone ? 'is-done' : ''} ${isSkipped ? 'is-skipped' : ''}" style="--course-color:${esc(crs.color)}">
              <div class="block-left">
                <button class="check-circle ${isDone ? 'checked' : ''}" data-action="toggle" data-id="${b.id}" title="Tamamlandı olarak işaretle">
                  ${ICONS.check}
                </button>
                <div class="block-info">
                  <div class="block-title">${esc(b.title)}</div>
                  <div class="block-meta">
                    <span class="pill"><span class="pill-dot" style="background:${esc(crs.color)}"></span>${esc(crs.name)}</span>
                    ${kindPill}
                    <span>${formatMinutes(b.durationMinutes)}</span>
                    ${b.dueDate ? `<span>• Teslim: ${formatShortDate(b.dueDate)}</span>` : ''}
                  </div>
                </div>
              </div>
              <div class="block-actions">
                ${
                  !isDone && !isSkipped
                    ? `<button class="btn btn-soft btn-sm" data-action="timer" data-id="${b.id}">${ICONS.play} Başlat</button>`
                    : ''
                }
                ${
                  !isDone
                    ? `<button class="icon-btn sm" data-action="skip" data-id="${b.id}" title="${isSkipped ? 'Geri al' : 'Bugün atla ve ertele'}">${ICONS.skip}</button>`
                    : ''
                }
              </div>
            </div>`;
          })
          .join('');

  root.innerHTML = `
    <div class="page-head">
      <div>
        <h1 class="page-title">Bugün</h1>
        <p class="page-sub">${formatReadableDate(today)}</p>
      </div>
      <div class="head-actions">
        <button class="btn btn-soft" id="todayReplan">${ICONS.refresh} Yeniden Planla</button>
        <button class="btn btn-primary" id="todayAdd">${ICONS.plus} Ödev Ekle</button>
      </div>
    </div>

    <div class="stats-grid">
      <div class="stat-card">
        <span class="stat-label">Bugünkü İlerleme</span>
        <span class="stat-value">%${pct}</span>
        <span class="stat-meta">${formatMinutes(doneMins)} / ${formatMinutes(totalMins)}</span>
      </div>
      <div class="stat-card">
        <span class="stat-label">Günlük Kapasite</span>
        <span class="stat-value">${formatMinutes(capMins)}</span>
        <span class="stat-meta">${totalMins > capMins ? 'Kapasite aşıldı' : `${formatMinutes(capMins - totalMins)} boş`}</span>
      </div>
      <div class="stat-card">
        <span class="stat-label">Yaklaşan Teslim</span>
        <span class="stat-value">${upcomingCount}</span>
        <span class="stat-meta">Önümüzdeki 3 gün</span>
      </div>
    </div>

    <div class="card">
      <div class="card-title">
        <span>Günlük Tamamlanma</span>
        <span class="stat-meta">${blocks.filter((b) => b.status === 'done').length} / ${blocks.filter((b) => b.status !== 'skipped').length} blok</span>
      </div>
      <div class="progress-track">
        <div class="progress-fill ${pct === 100 && totalMins > 0 ? 'success' : ''}" style="width:${pct}%"></div>
      </div>
    </div>

    ${warningsHtml}

    <div class="block-list">${blockCards}</div>
  `;

  root.querySelector('#todayReplan')?.addEventListener('click', () =>
    persistAndReplan('Program güncel ödev ve rutinlere göre yeniden oluşturuldu.')
  );
  root.querySelector('#todayAdd')?.addEventListener('click', () => openTaskModal());
  root.querySelector('#emptyAddTask')?.addEventListener('click', () => openTaskModal());

  root.querySelectorAll('[data-action="toggle"]').forEach((btn) =>
    btn.addEventListener('click', () => toggleBlockDone(btn.dataset.id))
  );
  root.querySelectorAll('[data-action="skip"]').forEach((btn) =>
    btn.addEventListener('click', () => skipBlock(btn.dataset.id))
  );
  root.querySelectorAll('[data-action="timer"]').forEach((btn) =>
    btn.addEventListener('click', () => openTimerModal(btn.dataset.id))
  );
}

// ---------- GÖRÜNÜM 2: TAKVİM ----------
function renderCalendar(root) {
  const today = getTodayStr();

  const headerHtml = `
    <div class="page-head">
      <div>
        <h1 class="page-title">Takvim</h1>
        <p class="page-sub">Haftalık ve aylık otomatik çalışma programın</p>
      </div>
      <div class="head-actions">
        <div class="segmented">
          <button id="modeWeek" class="${calendarMode === 'week' ? 'active' : ''}">Haftalık</button>
          <button id="modeMonth" class="${calendarMode === 'month' ? 'active' : ''}">Aylık</button>
        </div>
      </div>
    </div>
  `;

  let bodyHtml = '';

  if (calendarMode === 'week') {
    const start = getWeekStart(calendarAnchor);
    const end = addDays(start, 6);
    const days = Array.from({ length: 7 }, (_, i) => addDays(start, i));

    bodyHtml = `
      <div class="cal-toolbar">
        <div class="cal-range-title">${formatShortDate(start)} – ${formatShortDate(end)}</div>
        <div class="head-actions">
          <button class="icon-btn sm" id="calPrev">${ICONS.chevLeft}</button>
          <button class="btn btn-soft btn-sm" id="calToday">Bugün</button>
          <button class="icon-btn sm" id="calNext">${ICONS.chevRight}</button>
        </div>
      </div>

      <div class="week-grid">
        ${days
          .map((dateStr) => {
            const dow = isoDayOfWeek(dateStr);
            const cap = state.availability[dow] ?? 120;
            const dayBlocks = state.blocks.filter((b) => b.date === dateStr && b.status !== 'skipped');
            const used = dayBlocks.reduce((s, b) => s + b.durationMinutes, 0);
            const fillPct = cap > 0 ? Math.min(100, Math.round((used / cap) * 100)) : used > 0 ? 100 : 0;
            const fillCls = used > cap ? 'danger' : fillPct > 85 ? 'warning' : '';
            const dueTasks = state.tasks.filter((t) => t.status !== 'done' && t.dueDate === dateStr);
            const dNum = parseDate(dateStr).getDate();

            return `
            <div class="day-col ${dateStr === today ? 'is-today' : ''}">
              <div class="day-col-head">
                <span class="day-col-name">${DAY_NAMES_SHORT[dow]}</span>
                <span class="day-col-num">${dNum}</span>
              </div>
              <div class="day-cap-meta">
                <span>${formatMinutes(used)}</span>
                <span>/ ${formatMinutes(cap)}</span>
              </div>
              <div class="progress-track" style="height:5px">
                <div class="progress-fill ${fillCls}" style="width:${fillPct}%"></div>
              </div>
              ${dueTasks.map((t) => `<div class="due-tag" title="Teslim: ${esc(t.title)}">📌 ${esc(t.title)}</div>`).join('')}
              ${dayBlocks
                .map((b) => {
                  const crs = getCourse(b.courseId);
                  return `
                  <button class="mini-block ${b.status === 'done' ? 'is-done' : ''}" data-cal-toggle="${b.id}" style="--course-color:${esc(crs.color)}" title="Tıklayarak tamamlandı işaretle">
                    <span class="mini-block-title">${esc(b.title)}</span>
                    <span class="mini-block-sub">${formatMinutes(b.durationMinutes)} • ${b.sourceType === 'routine' ? 'Rutin' : esc(crs.name)}</span>
                  </button>`;
                })
                .join('')}
            </div>`;
          })
          .join('')}
      </div>
    `;
  } else {
    const anchorDate = parseDate(calendarAnchor);
    const year = anchorDate.getFullYear();
    const month = anchorDate.getMonth();
    const firstOfMonth = new Date(year, month, 1);
    const firstStr = formatDate(firstOfMonth);
    const gridStart = getWeekStart(firstStr);
    const monthLabel = firstOfMonth.toLocaleDateString('tr-TR', { month: 'long', year: 'numeric' });
    const cells = Array.from({ length: 42 }, (_, i) => addDays(gridStart, i));

    const selBlocks = state.blocks.filter((b) => b.date === selectedMonthDate);
    const selDues = state.tasks.filter((t) => t.status !== 'done' && t.dueDate === selectedMonthDate);

    bodyHtml = `
      <div class="cal-toolbar">
        <div class="cal-range-title" style="text-transform:capitalize">${monthLabel}</div>
        <div class="head-actions">
          <button class="icon-btn sm" id="calPrev">${ICONS.chevLeft}</button>
          <button class="btn btn-soft btn-sm" id="calToday">Bugün</button>
          <button class="icon-btn sm" id="calNext">${ICONS.chevRight}</button>
        </div>
      </div>

      <div>
        <div class="month-grid-head">
          ${[1, 2, 3, 4, 5, 6, 7].map((d) => `<div>${DAY_NAMES_SHORT[d]}</div>`).join('')}
        </div>
        <div class="month-grid">
          ${cells
            .map((dateStr) => {
              const dt = parseDate(dateStr);
              const inMonth = dt.getMonth() === month;
              const dayBlocks = state.blocks.filter((b) => b.date === dateStr && b.status !== 'skipped');
              const hasDue = state.tasks.some((t) => t.status !== 'done' && t.dueDate === dateStr);
              const dots = dayBlocks.slice(0, 5).map((b) => getCourse(b.courseId).color);
              return `
              <button class="month-cell ${inMonth ? '' : 'other-month'} ${dateStr === today ? 'is-today' : ''} ${dateStr === selectedMonthDate ? 'is-selected' : ''}" data-month-pick="${dateStr}">
                <span class="month-num">${dt.getDate()}${hasDue ? ' 📌' : ''}</span>
                <div class="month-dots">
                  ${dots.map((c) => `<span class="month-dot" style="background:${esc(c)}"></span>`).join('')}
                </div>
                ${dayBlocks.length ? `<span class="month-count">${dayBlocks.length} blok</span>` : ''}
              </button>`;
            })
            .join('')}
        </div>
      </div>

      <div class="card">
        <div class="card-title">
          <span>${formatReadableDate(selectedMonthDate)}</span>
          <span class="stat-meta">${selBlocks.length} blok</span>
        </div>
        ${
          selDues.length
            ? `<div style="margin-bottom:10px;display:flex;flex-wrap:wrap;gap:6px">${selDues
                .map((t) => `<span class="pill pill-due">📌 Teslim: ${esc(t.title)}</span>`)
                .join('')}</div>`
            : ''
        }
        ${
          selBlocks.length === 0
            ? `<div class="stat-meta">Bu gün için planlanmış blok yok.</div>`
            : `<div class="block-list">${selBlocks
                .map((b) => {
                  const crs = getCourse(b.courseId);
                  return `
                  <div class="block-card ${b.status === 'done' ? 'is-done' : ''}" style="--course-color:${esc(crs.color)}">
                    <div class="block-left">
                      <button class="check-circle ${b.status === 'done' ? 'checked' : ''}" data-cal-toggle="${b.id}">${ICONS.check}</button>
                      <div class="block-info">
                        <div class="block-title">${esc(b.title)}</div>
                        <div class="block-meta"><span>${esc(crs.name)}</span> • <span>${formatMinutes(b.durationMinutes)}</span></div>
                      </div>
                    </div>
                  </div>`;
                })
                .join('')}</div>`
        }
      </div>
    `;
  }

  root.innerHTML = headerHtml + bodyHtml;

  root.querySelector('#modeWeek')?.addEventListener('click', () => {
    calendarMode = 'week';
    renderCurrentView();
  });
  root.querySelector('#modeMonth')?.addEventListener('click', () => {
    calendarMode = 'month';
    renderCurrentView();
  });
  root.querySelector('#calToday')?.addEventListener('click', () => {
    calendarAnchor = getTodayStr();
    selectedMonthDate = getTodayStr();
    renderCurrentView();
  });
  root.querySelector('#calPrev')?.addEventListener('click', () => {
    if (calendarMode === 'week') calendarAnchor = addDays(calendarAnchor, -7);
    else {
      const d = parseDate(calendarAnchor);
      calendarAnchor = formatDate(new Date(d.getFullYear(), d.getMonth() - 1, 1));
    }
    renderCurrentView();
  });
  root.querySelector('#calNext')?.addEventListener('click', () => {
    if (calendarMode === 'week') calendarAnchor = addDays(calendarAnchor, 7);
    else {
      const d = parseDate(calendarAnchor);
      calendarAnchor = formatDate(new Date(d.getFullYear(), d.getMonth() + 1, 1));
    }
    renderCurrentView();
  });

  root.querySelectorAll('[data-cal-toggle]').forEach((btn) =>
    btn.addEventListener('click', () => toggleBlockDone(btn.dataset.calToggle))
  );
  root.querySelectorAll('[data-month-pick]').forEach((btn) =>
    btn.addEventListener('click', () => {
      selectedMonthDate = btn.dataset.monthPick;
      renderCurrentView();
    })
  );
}

// ---------- GÖRÜNÜM 3: ÖDEVLER ----------
function renderTasks(root) {
  const riskIds = new Set((state.warnings || []).map((w) => w.taskId));
  let filtered = [...state.tasks];
  if (taskFilter === 'active') filtered = filtered.filter((t) => t.status !== 'done');
  else if (taskFilter === 'risk') filtered = filtered.filter((t) => riskIds.has(t.id) && t.status !== 'done');
  else if (taskFilter === 'done') filtered = filtered.filter((t) => t.status === 'done');

  filtered.sort((a, b) => a.dueDate.localeCompare(b.dueDate));

  const cards =
    filtered.length === 0
      ? `
      <div class="empty-state">
        <strong>Bu filtrede ödev yok</strong>
        <div>Yeni bir ödev eklediğinde otomatik olarak teslim tarihine kadar günlere bölünecek.</div>
        <button class="btn btn-primary" id="emptyTaskBtn">${ICONS.plus} Ödev Ekle</button>
      </div>`
      : `<div class="item-grid">${filtered
          .map((t) => {
            const crs = getCourse(t.courseId);
            const due = dueLabel(t.dueDate);
            const doneMins = Math.max(0, t.estimatedMinutes - t.remainingMinutes);
            const pct = t.estimatedMinutes > 0 ? Math.min(100, Math.round((doneMins / t.estimatedMinutes) * 100)) : 0;
            const isRisk = riskIds.has(t.id) && t.status !== 'done';

            return `
            <div class="entity-card ${t.status === 'done' ? 'is-done' : ''}" style="--course-color:${esc(crs.color)}">
              <div class="entity-head">
                <div>
                  <h3 class="entity-title">${esc(t.title)}</h3>
                  <div class="block-meta">
                    <span class="pill"><span class="pill-dot" style="background:${esc(crs.color)}"></span>${esc(crs.name)}</span>
                    <span class="pill pill-${t.priority}">${PRIORITY_LABEL[t.priority]}</span>
                    ${t.status !== 'done' ? `<span class="pill ${due.cls}">${due.text}</span>` : `<span class="pill pill-low">Tamamlandı</span>`}
                    ${isRisk ? `<span class="pill pill-high">Riskli</span>` : ''}
                  </div>
                </div>
                <button class="check-circle ${t.status === 'done' ? 'checked' : ''}" data-task-done="${t.id}" title="Tamamlandı">
                  ${ICONS.check}
                </button>
              </div>
              ${t.notes ? `<p class="entity-notes">${esc(t.notes)}</p>` : ''}
              <div>
                <div class="day-cap-meta" style="margin-bottom:5px">
                  <span>Kalan: ${formatMinutes(t.remainingMinutes)}</span>
                  <span>Toplam: ${formatMinutes(t.estimatedMinutes)} (%${pct})</span>
                </div>
                <div class="progress-track" style="height:6px">
                  <div class="progress-fill ${pct === 100 ? 'success' : ''}" style="width:${pct}%"></div>
                </div>
              </div>
              <div class="entity-footer">
                <span class="stat-meta">Teslim: ${formatShortDate(t.dueDate)}</span>
                <div class="head-actions">
                  <button class="icon-btn sm" data-task-edit="${t.id}" title="Düzenle">${ICONS.edit}</button>
                  <button class="icon-btn sm" data-task-del="${t.id}" title="Sil">${ICONS.trash}</button>
                </div>
              </div>
            </div>`;
          })
          .join('')}</div>`;

  root.innerHTML = `
    <div class="page-head">
      <div>
        <h1 class="page-title">Ödevler</h1>
        <p class="page-sub">Teslim tarihine göre otomatik programa dağıtılan görevlerin</p>
      </div>
      <button class="btn btn-primary" id="btnAddTaskView">${ICONS.plus} Yeni Ödev</button>
    </div>

    <div class="filter-bar">
      <button class="filter-chip ${taskFilter === 'active' ? 'active' : ''}" data-tf="active">Aktif</button>
      <button class="filter-chip ${taskFilter === 'risk' ? 'active' : ''}" data-tf="risk">Riskli (${riskIds.size})</button>
      <button class="filter-chip ${taskFilter === 'done' ? 'active' : ''}" data-tf="done">Tamamlanan</button>
      <button class="filter-chip ${taskFilter === 'all' ? 'active' : ''}" data-tf="all">Tümü</button>
    </div>

    ${cards}
  `;

  root.querySelector('#btnAddTaskView')?.addEventListener('click', () => openTaskModal());
  root.querySelector('#emptyTaskBtn')?.addEventListener('click', () => openTaskModal());
  root.querySelectorAll('[data-tf]').forEach((b) =>
    b.addEventListener('click', () => {
      taskFilter = b.dataset.tf;
      renderCurrentView();
    })
  );
  root.querySelectorAll('[data-task-done]').forEach((b) =>
    b.addEventListener('click', () => {
      const t = state.tasks.find((x) => x.id === b.dataset.taskDone);
      if (!t) return;
      if (t.status === 'done') {
        t.status = 'todo';
        t.remainingMinutes = t.estimatedMinutes;
      } else {
        t.status = 'done';
        t.remainingMinutes = 0;
      }
      persistAndReplan(t.status === 'done' ? 'Ödev tamamlandı ve takvim güncellendi.' : 'Ödev tekrar aktif edildi.');
    })
  );
  root.querySelectorAll('[data-task-edit]').forEach((b) =>
    b.addEventListener('click', () => {
      const t = state.tasks.find((x) => x.id === b.dataset.taskEdit);
      if (t) openTaskModal(t);
    })
  );
  root.querySelectorAll('[data-task-del]').forEach((b) =>
    b.addEventListener('click', () => {
      state.tasks = state.tasks.filter((x) => x.id !== b.dataset.taskDel);
      state.blocks = state.blocks.filter((bl) => !(bl.sourceType === 'task' && bl.sourceId === b.dataset.taskDel));
      persistAndReplan('Ödev silindi ve program güncellendi.');
    })
  );
}

// ---------- GÖRÜNÜM 4: RUTİNLER ----------
function renderRoutines(root) {
  const cards =
    state.routines.length === 0
      ? `
      <div class="empty-state">
        <strong>Henüz rutin eklemedin</strong>
        <div>Örn. "Pzt-Çar-Cum 30 dk Almanca" veya "Haftada 2 gün dinleme pratiği".</div>
        <button class="btn btn-primary" id="emptyRoutineBtn">${ICONS.plus} Rutin Ekle</button>
      </div>`
      : `<div class="item-grid">${state.routines
          .map((r) => {
            const crs = getCourse(r.courseId);
            return `
            <div class="entity-card ${r.active ? '' : 'is-paused'}" style="--course-color:${esc(crs.color)}">
              <div class="entity-head">
                <div>
                  <h3 class="entity-title">${esc(r.title)}</h3>
                  <div class="block-meta">
                    <span class="pill"><span class="pill-dot" style="background:${esc(crs.color)}"></span>${esc(crs.name)}</span>
                    <span class="pill pill-routine">${r.routineType === 'fixed_days' ? 'Sabit Günler' : `Haftada ${r.targetPerWeek} Gün`}</span>
                    <span>${formatMinutes(r.durationMinutes)}</span>
                  </div>
                </div>
                <label class="switch" title="Aktif / Pasif">
                  <input type="checkbox" data-rtn-toggle="${r.id}" ${r.active ? 'checked' : ''} />
                  <span class="slider"></span>
                </label>
              </div>
              ${
                r.routineType === 'fixed_days'
                  ? `<div class="day-pills">${[1, 2, 3, 4, 5, 6, 7]
                      .map((d) => `<span class="day-pill ${r.daysOfWeek?.includes(d) ? 'on' : ''}">${DAY_NAMES_SHORT[d]}</span>`)
                      .join('')}</div>`
                  : `<p class="entity-notes">Planlayıcı bu rutini her hafta en boş <strong>${r.targetPerWeek} güne</strong> otomatik yerleştirir.</p>`
              }
              <div class="entity-footer">
                <span class="stat-meta">${r.active ? 'Aktif' : 'Duraklatıldı'}</span>
                <div class="head-actions">
                  <button class="icon-btn sm" data-rtn-edit="${r.id}" title="Düzenle">${ICONS.edit}</button>
                  <button class="icon-btn sm" data-rtn-del="${r.id}" title="Sil">${ICONS.trash}</button>
                </div>
              </div>
            </div>`;
          })
          .join('')}</div>`;

  root.innerHTML = `
    <div class="page-head">
      <div>
        <h1 class="page-title">Rutinler</h1>
        <p class="page-sub">Sabit günlü ve haftalık kotalı tekrarlayan çalışmaların</p>
      </div>
      <button class="btn btn-primary" id="btnAddRoutineView">${ICONS.plus} Yeni Rutin</button>
    </div>
    ${cards}
  `;

  root.querySelector('#btnAddRoutineView')?.addEventListener('click', () => openRoutineModal());
  root.querySelector('#emptyRoutineBtn')?.addEventListener('click', () => openRoutineModal());
  root.querySelectorAll('[data-rtn-toggle]').forEach((el) =>
    el.addEventListener('change', () => {
      const r = state.routines.find((x) => x.id === el.dataset.rtnToggle);
      if (!r) return;
      r.active = el.checked;
      persistAndReplan(r.active ? 'Rutin aktif edildi.' : 'Rutin duraklatıldı.');
    })
  );
  root.querySelectorAll('[data-rtn-edit]').forEach((b) =>
    b.addEventListener('click', () => {
      const r = state.routines.find((x) => x.id === b.dataset.rtnEdit);
      if (r) openRoutineModal(r);
    })
  );
  root.querySelectorAll('[data-rtn-del]').forEach((b) =>
    b.addEventListener('click', () => {
      state.routines = state.routines.filter((x) => x.id !== b.dataset.rtnDel);
      state.blocks = state.blocks.filter((bl) => !(bl.sourceType === 'routine' && bl.sourceId === b.dataset.rtnDel));
      persistAndReplan('Rutin silindi ve program güncellendi.');
    })
  );
}

// ---------- GÖRÜNÜM 5: AYARLAR ----------
function renderSettings(root) {
  const totalLogsMins = state.logs.reduce((s, l) => s + (l.actualMinutes || 0), 0);

  root.innerHTML = `
    <div class="page-head">
      <div>
        <h1 class="page-title">Ayarlar</h1>
        <p class="page-sub">Günlük çalışma kapasiten, derslerin ve yayınlama rehberi</p>
      </div>
      <button class="btn btn-soft" id="btnToggleTheme">
        ${state.theme === 'dark' ? 'Açık Tema' : 'Koyu Tema'}
      </button>
    </div>

    <div class="settings-grid">
      <div class="card">
        <div class="card-title">
          <span>Günlük Müsait Süre</span>
          <span class="stat-meta">Değişince yeniden planlar</span>
        </div>
        ${[1, 2, 3, 4, 5, 6, 7]
          .map((d) => {
            const val = state.availability[d] ?? 120;
            return `
            <div class="avail-row">
              <span>${DAY_NAMES_FULL[d]}</span>
              <input type="range" min="0" max="360" step="15" value="${val}" data-avail-day="${d}" />
              <span class="avail-val" id="availVal_${d}">${formatMinutes(val)}</span>
            </div>`;
          })
          .join('')}
        <button class="btn btn-primary btn-block" id="btnSaveAvail" style="margin-top:14px">Kapasiteyi Kaydet & Planla</button>
      </div>

      <div class="card">
        <div class="card-title">
          <span>Dersler</span>
          <button class="btn btn-soft btn-sm" id="btnAddCourse">${ICONS.plus} Ekle</button>
        </div>
        <div class="course-list">
          ${state.courses
            .map(
              (c) => `
            <div class="course-row">
              <span class="course-left">
                <span class="color-dot" style="background:${esc(c.color)}"></span>
                ${esc(c.name)}
              </span>
              <button class="icon-btn sm" data-crs-del="${c.id}" title="Dersi sil">${ICONS.trash}</button>
            </div>`
            )
            .join('')}
        </div>
      </div>

      <div class="card">
        <div class="card-title">
          <span>Bulut Senkronizasyonu (Supabase)</span>
          <span class="pill ${getSyncStatus().mode === 'connected' ? 'pill-low' : getSyncStatus().mode === 'error' ? 'pill-high' : ''}" id="syncStatusPill">
            ${esc(getSyncStatus().message)}
          </span>
        </div>
        ${renderCloudCardBody()}
      </div>

      <div class="card">
        <div class="card-title">
          <span>Yedek & Veri Yönetimi</span>
          <span class="stat-meta">Toplam kayıtlı çalışma: ${formatMinutes(totalLogsMins)}</span>
        </div>
        <div style="display:flex;flex-wrap:wrap;gap:8px">
          <button class="btn btn-soft btn-sm" id="btnExport">Dışa Aktar (JSON)</button>
          <label class="btn btn-soft btn-sm" style="cursor:pointer">
            İçe Aktar
            <input type="file" id="importInput" accept="application/json" hidden />
          </label>
          <button class="btn btn-ghost btn-sm" id="btnResetSample">Örnek Veriyi Yükle</button>
          <button class="btn btn-danger btn-sm" id="btnClearAll">Tümünü Temizle</button>
        </div>
        <p class="stat-meta" style="margin-top:12px">
          Tüm değişikliklerin önce cihazında (çevrimdışı) saklanır; yukarıda Supabase hesabı bağladığında telefon ve bilgisayar otomatik senkronize olur.
        </p>
      </div>

      <div class="card">
        <div class="card-title"><span>Telefona Kurulum</span></div>
        <ol class="guide-steps">
          <li><strong>iPhone (Safari):</strong> Canlı linki Safari'de aç → <strong>Paylaş</strong> → <strong>Ana Ekrana Ekle</strong> seç.</li>
          <li><strong>Android (Chrome):</strong> Linki aç → sağ üst menü → <strong>Uygulamayı yükle</strong> seç.</li>
          <li><strong>Bulut Senkron:</strong> Supabase'te <code>supabase/schema.sql</code> dosyasını çalıştırıp Project URL ve Anon Key'i yukarıya yapıştır.</li>
        </ol>
      </div>
    </div>
  `;

  root.querySelector('#btnToggleTheme')?.addEventListener('click', () => {
    state.theme = state.theme === 'dark' ? 'light' : 'dark';
    applyTheme();
    persistOnly();
  });

  root.querySelectorAll('[data-avail-day]').forEach((input) => {
    input.addEventListener('input', () => {
      const d = input.dataset.availDay;
      const val = Number(input.value);
      root.querySelector(`#availVal_${d}`).textContent = formatMinutes(val);
    });
  });

  root.querySelector('#btnSaveAvail')?.addEventListener('click', () => {
    root.querySelectorAll('[data-avail-day]').forEach((input) => {
      state.availability[Number(input.dataset.availDay)] = Number(input.value);
    });
    persistAndReplan('Günlük çalışma süreleri kaydedildi ve takvim yenilendi.');
  });

  root.querySelector('#btnAddCourse')?.addEventListener('click', openCourseModal);
  root.querySelectorAll('[data-crs-del]').forEach((b) =>
    b.addEventListener('click', () => {
      state.courses = state.courses.filter((c) => c.id !== b.dataset.crsDel);
      persistOnly('Ders silindi.');
    })
  );

  root.querySelector('#btnExport')?.addEventListener('click', () => {
    const blob = new Blob([JSON.stringify(state, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `derstakvim-yedek-${getTodayStr()}.json`;
    a.click();
    URL.revokeObjectURL(url);
    showToast('Yedek dosyası indirildi.');
  });

  root.querySelector('#importInput')?.addEventListener('change', (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const imported = JSON.parse(String(reader.result));
        if (!imported || !Array.isArray(imported.tasks)) throw new Error('Geçersiz dosya');
        state = { ...createSampleState(), ...imported };
        applyTheme();
        persistAndReplan('Yedek başarıyla yüklendi.');
      } catch {
        showToast('Yedek dosyası okunamadı.');
      }
    };
    reader.readAsText(file);
  });

  root.querySelector('#btnResetSample')?.addEventListener('click', () => {
    state = createSampleState();
    applyTheme();
    persistAndReplan('Örnek ders, ödev ve rutinler yüklendi.');
  });

  root.querySelector('#btnClearAll')?.addEventListener('click', () => {
    if (!confirm('Tüm ödevlerin, rutinlerin ve geçmiş kayıtların silinecek. Emin misin?')) return;
    state.tasks = [];
    state.routines = [];
    state.blocks = [];
    state.logs = [];
    state.warnings = [];
    persistOnly('Tüm veriler temizlendi.');
  });

  bindCloudControls(root);
}

function renderCloudCardBody() {
  const cfg = loadSupabaseConfig();
  const sync = getSyncStatus();
  const hasCfg = Boolean(cfg.url && cfg.anonKey);

  if (sync.mode === 'connected' || (sync.mode === 'syncing' && sync.email)) {
    return `
      <div class="form-stack">
        <div class="stat-meta">Giriş yapıldı: <strong>${esc(sync.email || '')}</strong></div>
        <div style="display:flex;flex-wrap:wrap;gap:8px">
          <button class="btn btn-primary btn-sm" id="btnSyncNow">Şimdi Senkronize Et</button>
          <button class="btn btn-ghost btn-sm" id="btnCloudSignOut">Çıkış Yap</button>
        </div>
      </div>`;
  }

  return `
    <div class="form-stack">
      <div class="field">
        <label>Supabase Project URL</label>
        <input class="input" id="sbUrl" placeholder="https://xxxx.supabase.co" value="${esc(cfg.url)}" />
      </div>
      <div class="field">
        <label>Supabase Anon / Publishable Key</label>
        <input class="input" id="sbKey" type="password" placeholder="eyJ... veya sb_publishable_..." value="${esc(cfg.anonKey)}" />
      </div>
      <div style="display:flex;flex-wrap:wrap;gap:8px">
        <button class="btn btn-soft btn-sm" id="btnSaveSbCfg">Bağlantıyı Kaydet</button>
        ${hasCfg ? `<button class="btn btn-ghost btn-sm" id="btnClearSbCfg">Temizle</button>` : ''}
      </div>
      ${
        hasCfg
          ? `
        <hr style="border:none;border-top:1px solid var(--border);margin:4px 0" />
        <div class="form-row">
          <div class="field">
            <label>E-posta</label>
            <input class="input" id="sbEmail" type="email" placeholder="ornek@mail.com" />
          </div>
          <div class="field">
            <label>Şifre</label>
            <input class="input" id="sbPass" type="password" placeholder="En az 6 karakter" />
          </div>
        </div>
        <div style="display:flex;flex-wrap:wrap;gap:8px">
          <button class="btn btn-primary btn-sm" id="btnCloudSignIn">Giriş Yap</button>
          <button class="btn btn-soft btn-sm" id="btnCloudSignUp">Kayıt Ol</button>
        </div>`
          : `<div class="stat-meta">1) Supabase'te ücretsiz proje aç 2) <code>supabase/schema.sql</code> dosyasını SQL Editor'de çalıştır 3) Project URL ve Anon Key'i buraya yapıştır.</div>`
      }
    </div>`;
}

function bindCloudControls(root) {
  root.querySelector('#btnSaveSbCfg')?.addEventListener('click', async () => {
    const url = root.querySelector('#sbUrl').value.trim();
    const key = root.querySelector('#sbKey').value.trim();
    saveSupabaseConfig(url, key);
    if (url && key) {
      await initSync(applyRemoteState);
      showToast('Supabase bağlantısı kaydedildi.');
    } else {
      showToast('Yerel moda dönüldü.');
    }
    renderCurrentView();
  });

  root.querySelector('#btnClearSbCfg')?.addEventListener('click', () => {
    saveSupabaseConfig('', '');
    showToast('Supabase ayarları temizlendi.');
    renderCurrentView();
  });

  root.querySelector('#btnCloudSignIn')?.addEventListener('click', async () => {
    const email = root.querySelector('#sbEmail').value.trim();
    const pass = root.querySelector('#sbPass').value;
    if (!email || !pass) return showToast('E-posta ve şifre gir.');
    try {
      await signInWithEmail(email, pass);
      const pulled = await pullLatestState(applyRemoteState, {
        allowSeedPush: true,
        getLocalState: () => state,
      });
      showToast(pulled ? 'Giriş yapıldı ve buluttaki veriler yüklendi!' : 'Giriş yapıldı ve verilerin bulutla eşlendi!');
      renderCurrentView();
    } catch (err) {
      showToast(`Giriş hatası: ${err.message || err}`);
    }
  });

  root.querySelector('#btnCloudSignUp')?.addEventListener('click', async () => {
    const email = root.querySelector('#sbEmail').value.trim();
    const pass = root.querySelector('#sbPass').value;
    if (!email || pass.length < 6) return showToast('Geçerli e-posta ve en az 6 karakter şifre gir.');
    try {
      const res = await signUpWithEmail(email, pass);
      if (res.needsConfirm) {
        showToast('Kayıt oluşturuldu! E-postanı doğrulayıp giriş yapabilirsin.');
      } else {
        await pushStateNow(state);
        showToast('Kayıt tamamlandı ve verilerin buluta kaydedildi!');
      }
      renderCurrentView();
    } catch (err) {
      showToast(`Kayıt hatası: ${err.message || err}`);
    }
  });

  root.querySelector('#btnSyncNow')?.addEventListener('click', async () => {
    const pulled = await pullLatestState(applyRemoteState, {
      allowSeedPush: true,
      getLocalState: () => state,
    });
    if (!pulled) await pushStateNow(state);
    showToast('Senkronizasyon tamamlandı.');
    renderCurrentView();
  });

  root.querySelector('#btnCloudSignOut')?.addEventListener('click', async () => {
    await signOutCloud();
    showToast('Çıkış yapıldı.');
    renderCurrentView();
  });
}

// ---------- MODALLAR ----------
function openTaskModal(existing = null) {
  const isEdit = Boolean(existing);
  const defaultDue = existing?.dueDate || addDays(getTodayStr(), 3);
  const courseOpts = state.courses
    .map((c) => `<option value="${c.id}" ${existing?.courseId === c.id ? 'selected' : ''}>${esc(c.name)}</option>`)
    .join('');

  openModal(
    isEdit ? 'Ödevi Düzenle' : 'Yeni Ödev Ekle',
    `
    <form class="form-stack" id="taskForm">
      <div class="field">
        <label>Ödev / Konu Başlığı</label>
        <input class="input" name="title" required placeholder="Örn: Matematik türev soruları" value="${esc(existing?.title || '')}" />
      </div>
      <div class="form-row">
        <div class="field">
          <label>Ders</label>
          <select class="input" name="courseId">${courseOpts}</select>
        </div>
        <div class="field">
          <label>Son Teslim Tarihi</label>
          <input class="input" type="date" name="dueDate" required value="${esc(defaultDue)}" />
        </div>
      </div>
      <div class="form-row">
        <div class="field">
          <label>Tahmini Süre (dakika)</label>
          <input class="input" type="number" name="estimatedMinutes" min="15" max="1200" step="15" required value="${existing?.estimatedMinutes || 60}" />
        </div>
        <div class="field">
          <label>Öncelik</label>
          <select class="input" name="priority">
            <option value="high" ${existing?.priority === 'high' ? 'selected' : ''}>Yüksek</option>
            <option value="medium" ${!existing || existing?.priority === 'medium' ? 'selected' : ''}>Orta</option>
            <option value="low" ${existing?.priority === 'low' ? 'selected' : ''}>Düşük</option>
          </select>
        </div>
      </div>
      <div class="field">
        <label>Notlar (isteğe bağlı)</label>
        <textarea class="input" name="notes" rows="2" placeholder="Sayfa numarası, hatırlatma vb.">${esc(existing?.notes || '')}</textarea>
      </div>
      <div class="modal-actions">
        <button type="button" class="btn btn-ghost" id="modalCancel">Vazgeç</button>
        <button type="submit" class="btn btn-primary">${isEdit ? 'Güncelle & Planla' : 'Ekle & Planla'}</button>
      </div>
    </form>`,
    (body) => {
      body.querySelector('#modalCancel').addEventListener('click', closeModal);
      body.querySelector('#taskForm').addEventListener('submit', (e) => {
        e.preventDefault();
        const fd = new FormData(e.target);
        const est = Math.max(15, Number(fd.get('estimatedMinutes')) || 60);
        if (isEdit) {
          const doneSoFar = Math.max(0, existing.estimatedMinutes - existing.remainingMinutes);
          existing.title = String(fd.get('title')).trim();
          existing.courseId = String(fd.get('courseId') || '');
          existing.dueDate = String(fd.get('dueDate'));
          existing.estimatedMinutes = est;
          existing.remainingMinutes = Math.max(0, est - doneSoFar);
          existing.priority = String(fd.get('priority'));
          existing.notes = String(fd.get('notes')).trim();
          if (existing.remainingMinutes === 0) existing.status = 'done';
          else if (existing.status === 'done') existing.status = 'todo';
        } else {
          state.tasks.push({
            id: uid('tsk'),
            title: String(fd.get('title')).trim(),
            courseId: String(fd.get('courseId') || ''),
            dueDate: String(fd.get('dueDate')),
            estimatedMinutes: est,
            remainingMinutes: est,
            priority: String(fd.get('priority')),
            notes: String(fd.get('notes')).trim(),
            status: 'todo',
            createdAt: new Date().toISOString(),
          });
        }
        closeModal();
        persistAndReplan(isEdit ? 'Ödev güncellendi ve program yenilendi.' : 'Ödev eklendi ve günlere otomatik dağıtıldı.');
      });
    }
  );
}

function openRoutineModal(existing = null) {
  const isEdit = Boolean(existing);
  let rType = existing?.routineType || 'fixed_days';
  let selectedDays = new Set(existing?.daysOfWeek || [1, 3, 5]);
  const courseOpts = state.courses
    .map((c) => `<option value="${c.id}" ${existing?.courseId === c.id ? 'selected' : ''}>${esc(c.name)}</option>`)
    .join('');

  openModal(
    isEdit ? 'Rutini Düzenle' : 'Yeni Rutin Ekle',
    `
    <form class="form-stack" id="routineForm">
      <div class="field">
        <label>Rutin Başlığı</label>
        <input class="input" name="title" required placeholder="Örn: Almanca dinleme pratiği" value="${esc(existing?.title || '')}" />
      </div>
      <div class="form-row">
        <div class="field">
          <label>Ders</label>
          <select class="input" name="courseId">${courseOpts}</select>
        </div>
        <div class="field">
          <label>Süre (dakika)</label>
          <input class="input" type="number" name="durationMinutes" min="15" max="240" step="15" required value="${existing?.durationMinutes || 30}" />
        </div>
      </div>
      <div class="field">
        <label>Rutin Türü</label>
        <div class="segmented" style="width:100%;display:grid;grid-template-columns:1fr 1fr">
          <button type="button" id="rtFixed" class="${rType === 'fixed_days' ? 'active' : ''}">Sabit Günler</button>
          <button type="button" id="rtQuota" class="${rType === 'weekly_quota' ? 'active' : ''}">Haftalık Kota</button>
        </div>
      </div>
      <div class="field" id="daysField" ${rType === 'fixed_days' ? '' : 'hidden'}>
        <label>Hangi günler?</label>
        <div class="day-check-grid">
          ${[1, 2, 3, 4, 5, 6, 7]
            .map(
              (d) =>
                `<button type="button" class="day-check ${selectedDays.has(d) ? 'selected' : ''}" data-day="${d}">${DAY_NAMES_SHORT[d]}</button>`
            )
            .join('')}
        </div>
      </div>
      <div class="field" id="quotaField" ${rType === 'weekly_quota' ? '' : 'hidden'}>
        <label>Haftada kaç gün yapılsın?</label>
        <input class="input" type="number" name="targetPerWeek" min="1" max="7" value="${existing?.targetPerWeek || 2}" />
      </div>
      <div class="modal-actions">
        <button type="button" class="btn btn-ghost" id="modalCancel">Vazgeç</button>
        <button type="submit" class="btn btn-primary">${isEdit ? 'Güncelle & Planla' : 'Ekle & Planla'}</button>
      </div>
    </form>`,
    (body) => {
      const btnF = body.querySelector('#rtFixed');
      const btnQ = body.querySelector('#rtQuota');
      const fDays = body.querySelector('#daysField');
      const fQuota = body.querySelector('#quotaField');

      btnF.addEventListener('click', () => {
        rType = 'fixed_days';
        btnF.classList.add('active');
        btnQ.classList.remove('active');
        fDays.hidden = false;
        fQuota.hidden = true;
      });
      btnQ.addEventListener('click', () => {
        rType = 'weekly_quota';
        btnQ.classList.add('active');
        btnF.classList.remove('active');
        fQuota.hidden = false;
        fDays.hidden = true;
      });

      body.querySelectorAll('[data-day]').forEach((btn) =>
        btn.addEventListener('click', () => {
          const d = Number(btn.dataset.day);
          if (selectedDays.has(d)) selectedDays.delete(d);
          else selectedDays.add(d);
          btn.classList.toggle('selected');
        })
      );

      body.querySelector('#modalCancel').addEventListener('click', closeModal);
      body.querySelector('#routineForm').addEventListener('submit', (e) => {
        e.preventDefault();
        const fd = new FormData(e.target);
        if (rType === 'fixed_days' && selectedDays.size === 0) {
          showToast('Lütfen en az bir gün seç.');
          return;
        }
        const payload = {
          title: String(fd.get('title')).trim(),
          courseId: String(fd.get('courseId') || ''),
          routineType: rType,
          daysOfWeek: rType === 'fixed_days' ? [...selectedDays].sort() : [],
          targetPerWeek: rType === 'weekly_quota' ? Math.min(7, Math.max(1, Number(fd.get('targetPerWeek')) || 2)) : selectedDays.size,
          durationMinutes: Math.max(15, Number(fd.get('durationMinutes')) || 30),
          active: existing ? existing.active : true,
        };
        if (isEdit) Object.assign(existing, payload);
        else state.routines.push({ id: uid('rtn'), ...payload });
        closeModal();
        persistAndReplan(isEdit ? 'Rutin güncellendi ve program yenilendi.' : 'Rutin eklendi ve takvime yerleştirildi.');
      });
    }
  );
}

function openCourseModal() {
  let chosen = COURSE_COLORS[0];
  openModal(
    'Yeni Ders Ekle',
    `
    <form class="form-stack" id="courseForm">
      <div class="field">
        <label>Ders Adı</label>
        <input class="input" name="name" required placeholder="Örn: İngilizce" />
      </div>
      <div class="field">
        <label>Renk</label>
        <div class="color-swatches">
          ${COURSE_COLORS.map(
            (c, idx) => `<button type="button" class="swatch ${idx === 0 ? 'selected' : ''}" data-color="${c}" style="background:${c}"></button>`
          ).join('')}
        </div>
      </div>
      <div class="modal-actions">
        <button type="button" class="btn btn-ghost" id="modalCancel">Vazgeç</button>
        <button type="submit" class="btn btn-primary">Ekle</button>
      </div>
    </form>`,
    (body) => {
      body.querySelectorAll('[data-color]').forEach((sw) =>
        sw.addEventListener('click', () => {
          chosen = sw.dataset.color;
          body.querySelectorAll('[data-color]').forEach((x) => x.classList.remove('selected'));
          sw.classList.add('selected');
        })
      );
      body.querySelector('#modalCancel').addEventListener('click', closeModal);
      body.querySelector('#courseForm').addEventListener('submit', (e) => {
        e.preventDefault();
        const name = String(new FormData(e.target).get('name')).trim();
        if (!name) return;
        state.courses.push({ id: uid('crs'), name, color: chosen });
        closeModal();
        persistOnly(`${name} dersi eklendi.`);
      });
    }
  );
}

// ---------- POMODORO / ÇALIŞMA SAYACI ----------
function stopTimerInterval() {
  if (timerInterval) {
    clearInterval(timerInterval);
    timerInterval = null;
  }
}

function openTimerModal(blockId) {
  const blk = state.blocks.find((b) => b.id === blockId);
  if (!blk) return;

  activeTimer = {
    blockId: blk.id,
    totalSeconds: blk.durationMinutes * 60,
    remainingSeconds: blk.durationMinutes * 60,
    running: false,
  };

  const fmt = (sec) => {
    const m = String(Math.floor(sec / 60)).padStart(2, '0');
    const s = String(sec % 60).padStart(2, '0');
    return `${m}:${s}`;
  };

  openModal(
    'Odak Sayacı',
    `
    <div class="timer-wrap">
      <div class="timer-task">${esc(blk.title)}</div>
      <div class="timer-circle">
        <div class="timer-display" id="timerDisplay">${fmt(activeTimer.remainingSeconds)}</div>
        <div class="timer-sub" id="timerSub">Hazır</div>
      </div>
      <div class="timer-presets">
        <button type="button" class="btn btn-soft btn-sm" data-preset="25">25 dk</button>
        <button type="button" class="btn btn-soft btn-sm" data-preset="${blk.durationMinutes}">Blok (${blk.durationMinutes} dk)</button>
        <button type="button" class="btn btn-soft btn-sm" data-preset="45">45 dk</button>
      </div>
      <div class="timer-controls">
        <button type="button" class="btn btn-primary" id="timerStart">Başlat</button>
        <button type="button" class="btn btn-soft" id="timerReset">Sıfırla</button>
        <button type="button" class="btn btn-success" id="timerFinish">Bitir & Kaydet</button>
      </div>
    </div>`,
    (body) => {
      const display = body.querySelector('#timerDisplay');
      const sub = body.querySelector('#timerSub');
      const btnStart = body.querySelector('#timerStart');

      const paint = () => {
        display.textContent = fmt(activeTimer.remainingSeconds);
        sub.textContent = activeTimer.running ? 'Çalışılıyor...' : 'Duraklatıldı';
        btnStart.textContent = activeTimer.running ? 'Duraklat' : 'Başlat';
      };

      const startTick = () => {
        stopTimerInterval();
        activeTimer.running = true;
        paint();
        timerInterval = setInterval(() => {
          if (activeTimer.remainingSeconds <= 1) {
            activeTimer.remainingSeconds = 0;
            activeTimer.running = false;
            stopTimerInterval();
            paint();
            sub.textContent = 'Süre doldu! 🎉';
            return;
          }
          activeTimer.remainingSeconds -= 1;
          display.textContent = fmt(activeTimer.remainingSeconds);
        }, 1000);
      };

      btnStart.addEventListener('click', () => {
        if (activeTimer.running) {
          stopTimerInterval();
          activeTimer.running = false;
          paint();
        } else {
          startTick();
        }
      });

      body.querySelector('#timerReset').addEventListener('click', () => {
        stopTimerInterval();
        activeTimer.running = false;
        activeTimer.remainingSeconds = activeTimer.totalSeconds;
        paint();
      });

      body.querySelectorAll('[data-preset]').forEach((b) =>
        b.addEventListener('click', () => {
          stopTimerInterval();
          const mins = Number(b.dataset.preset);
          activeTimer.running = false;
          activeTimer.totalSeconds = mins * 60;
          activeTimer.remainingSeconds = mins * 60;
          paint();
        })
      );

      body.querySelector('#timerFinish').addEventListener('click', () => {
        stopTimerInterval();
        closeModal();
        toggleBlockDone(blk.id);
      });
    }
  );
}

// ---------- Başlatma ----------
function init() {
  applyTheme();
  hydrateStaticIcons();

  document.querySelectorAll('[data-tab]').forEach((el) => {
    el.addEventListener('click', () => switchTab(el.getAttribute('data-tab')));
  });

  document.getElementById('btnQuickAddDesktop')?.addEventListener('click', () => openTaskModal());
  document.getElementById('btnQuickAddMobile')?.addEventListener('click', () => openTaskModal());
  document.getElementById('btnReplanDesktop')?.addEventListener('click', () =>
    persistAndReplan('Program yeniden oluşturuldu.')
  );
  document.getElementById('btnReplanMobile')?.addEventListener('click', () =>
    persistAndReplan('Program yeniden oluşturuldu.')
  );

  document.getElementById('modalClose')?.addEventListener('click', closeModal);
  document.getElementById('modalBackdrop')?.addEventListener('click', (e) => {
    if (e.target.id === 'modalBackdrop') closeModal();
  });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && !document.getElementById('modalBackdrop').hidden) closeModal();
  });

  // İlk açılışta veya eski/boş blok varsa otomatik planla
  if (!state.blocks || state.blocks.length === 0) {
    const res = generateSchedule(state);
    state.blocks = res.blocks;
    state.warnings = res.warnings;
    state.lastGeneratedAt = res.lastGeneratedAt;
    saveState(state);
  }

  updateBadges();
  renderCurrentView();

  // Supabase bulut senkronizasyonu (ayarlıysa otomatik bağlanır)
  setSyncStatusListener((sync) => {
    updateBadges();
    const pill = document.getElementById('syncStatusPill');
    if (pill) {
      pill.textContent = sync.message;
      pill.className = `pill ${sync.mode === 'connected' ? 'pill-low' : sync.mode === 'error' ? 'pill-high' : ''}`;
    }
  });
  initSync(applyRemoteState);

  document.addEventListener('visibilitychange', () => {
    if (!document.hidden && getSyncStatus().mode === 'connected') {
      pullLatestState(applyRemoteState).catch(() => {});
    }
  });

  // Çevrimdışı PWA desteği
  if ('serviceWorker' in navigator) {
    navigator.serviceWorker.register('./sw.js').catch(() => {});
  }
}

init();
