import { EXAMPLES, SKILLS, skillSessions, summary, updateSession, validSession } from './model.mjs';

const byId = id => document.getElementById(id);
const refs = Object.fromEntries(['session-form', 'date', 'skill', 'attempted', 'landed', 'note', 'filter',
  'mine', 'demo', 'source-note', 'rate', 'count', 'attempts-stat', 'chart', 'chart-empty',
  'history', 'history-empty', 'history-badge', 'announce', 'log-title', 'save-label', 'cancel-edit'].map(id => [id, byId(id)]));
const key = 'courtlog.sessions.v1';
let sessions = [];
let storageWarning = '';
try {
  const saved = JSON.parse(localStorage.getItem(key) ?? '[]');
  if (!Array.isArray(saved)) throw new TypeError('Invalid session storage');
  sessions = saved.filter(validSession);
} catch {
  storageWarning = ' Saved records could not be loaded from this browser.';
}
let source = sessions.length ? 'mine' : 'demo';
let editingId = null;
if (sessions.length) refs.filter.value = [...sessions].sort((a,b) => b.date.localeCompare(a.date))[0].skill;

function today() {
  const now = new Date();
  return [now.getFullYear(), String(now.getMonth() + 1).padStart(2, '0'), String(now.getDate()).padStart(2, '0')].join('-');
}
refs.date.value = today();
const dateShort = new Intl.DateTimeFormat('en-GB', { month: 'short', day: 'numeric', timeZone: 'UTC' });
const dateLong = new Intl.DateTimeFormat('en-GB', { year: 'numeric', month: 'short', day: 'numeric', timeZone: 'UTC' });

function node(tag, value, className) {
  const element = document.createElement(tag);
  if (value !== undefined) element.textContent = value;
  if (className) element.className = className;
  return element;
}
function asDate(s) { return new Date(s.date + 'T12:00:00Z'); }

function render() {
  const demo = source === 'demo';
  refs.demo.setAttribute('aria-pressed', String(demo));
  refs.mine.setAttribute('aria-pressed', String(!demo));
  refs['source-note'].textContent = demo ? 'Fictional sessions to show how progress is displayed.' :
    'Your on-target rate is weighted by the number of attempts in each session.' + storageWarning;
  refs['history-badge'].textContent = demo ? 'Fictional examples' : 'Personal log';

  const selected = skillSessions(demo ? EXAMPLES : sessions, refs.filter.value);
  const stats = summary(selected);
  refs.rate.textContent = stats.rate === null ? '—' : stats.rate + '%';
  refs.count.textContent = stats.count;
  refs['attempts-stat'].textContent = stats.attempted;
  refs['chart-empty'].hidden = selected.length > 0;
  refs['history-empty'].hidden = selected.length > 0;

  refs.chart.replaceChildren(...selected.slice(0, 5).reverse().map(s => {
    const row = node('li');
    const time = node('time', dateShort.format(asDate(s)));
    time.dateTime = s.date;
    const track = node('span', undefined, 'track');
    track.setAttribute('aria-hidden', 'true');
    const bar = node('span', undefined, 'bar');
    bar.style.cssText = 'display:block;width:' + (100 * s.landed / s.attempted) + '%';
    track.append(bar);
    row.append(time, track, node('span', Math.round(100 * s.landed / s.attempted) + '%', 'chart-value'));
    return row;
  }));

  refs.history.replaceChildren(...selected.map(s => {
    const row = node('li');
    const time = node('time', dateLong.format(asDate(s)));
    time.dateTime = s.date;
    const details = node('div');
    details.append(node('strong', SKILLS[s.skill]));
    if (s.note) details.append(node('span', s.note, 'cue'));
    const actions = node('div', undefined, 'history-actions');
    actions.append(node('span', s.landed + ' / ' + s.attempted + ' on target', 'result'));
    if (!demo) {
      const edit = node('button', 'Edit', 'edit-session');
      edit.type = 'button';
      edit.dataset.sessionId = s.id;
      edit.setAttribute('aria-label', 'Edit ' + SKILLS[s.skill] + ' session on ' + dateLong.format(asDate(s)));
      edit.addEventListener('click', () => startEdit(s));
      actions.append(edit);
    }
    row.append(time, details, actions);
    return row;
  }));
}

function startEdit(session) {
  editingId = session.id;
  for (const field of ['date', 'skill', 'attempted', 'landed', 'note']) {
    refs[field].value = session[field];
  }
  validateCounts();
  refs['log-title'].textContent = 'Edit practice session';
  refs['save-label'].textContent = 'Save changes';
  refs['cancel-edit'].hidden = false;
  refs.date.focus();
}

function stopEditing() {
  editingId = null;
  refs['session-form'].reset();
  refs.date.value = today();
  refs.landed.setCustomValidity('');
  refs['log-title'].textContent = 'Practice session';
  refs['save-label'].textContent = 'Save session';
  refs['cancel-edit'].hidden = true;
}

function focusEditButton(id) {
  [...refs.history.querySelectorAll('.edit-session')].find(button => button.dataset.sessionId === id)?.focus();
}

refs['cancel-edit'].addEventListener('click', () => {
  const id = editingId;
  stopEditing();
  focusEditButton(id);
  if (document.activeElement === document.body) refs.date.focus();
  refs.announce.textContent = 'Edit cancelled.';
});

for (const mode of ['mine', 'demo']) refs[mode].addEventListener('click', () => {
  if (mode === 'demo' && editingId !== null) stopEditing();
  source = mode; render();
});
refs.filter.addEventListener('change', render);
function validateCounts() {
  refs.landed.setCustomValidity(refs.landed.valueAsNumber > refs.attempted.valueAsNumber ?
    'On-target shots cannot exceed attempts.' : '');
}
refs.landed.addEventListener('input', validateCounts);
refs.attempted.addEventListener('input', validateCounts);
refs['session-form'].addEventListener('submit', event => {
  event.preventDefault();
  validateCounts();
  if (!refs['session-form'].reportValidity()) return;
  const session = {
    id: editingId ?? globalThis.crypto?.randomUUID?.() ?? String(Date.now()),
    date: refs.date.value, skill: refs.skill.value, attempted: refs.attempted.valueAsNumber,
    landed: refs.landed.valueAsNumber, note: refs.note.value.trim(),
  };
  if (!validSession(session)) {
    refs.announce.textContent = 'This session could not be saved. Check the date and counts.';
    return;
  }
  const isEdit = editingId !== null;
  if (isEdit) {
    // Keep the existing ID so correcting a drill never creates a second record.
    const updated = updateSession(sessions, session.id, session);
    if (updated === sessions) {
      refs.announce.textContent = 'This session is no longer available to edit.';
      return;
    }
    sessions = updated;
    stopEditing();
  } else {
    sessions = [session, ...sessions];
  }
  try {
    localStorage.setItem(key, JSON.stringify(sessions));
    storageWarning = '';
  } catch {
    storageWarning = ' Browser storage is unavailable; this entry will be lost on reload.';
  }
  if (!isEdit) {
    refs.landed.value = '';
    refs.note.value = '';
  }
  refs.filter.value = session.skill;
  source = 'mine';
  render();
  if (isEdit) focusEditButton(session.id);
  refs.announce.textContent = SKILLS[session.skill] + (isEdit ? ' session updated.' : ' session logged.') + storageWarning;
});

render();
