import { EXAMPLES, SKILLS, skillSessions, summary, validSession } from './model.mjs';

const byId = id => document.getElementById(id);
const refs = Object.fromEntries(['session-form', 'date', 'skill', 'attempted', 'landed', 'note', 'filter',
  'mine', 'demo', 'source-note', 'rate', 'count', 'attempts-stat', 'chart', 'chart-empty',
  'history', 'history-empty', 'history-badge', 'announce'].map(id => [id, byId(id)]));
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
    row.append(time, details, node('span', s.landed + ' / ' + s.attempted + ' on target', 'result'));
    return row;
  }));
}

for (const mode of ['mine', 'demo']) refs[mode].addEventListener('click', () => {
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
    id: globalThis.crypto?.randomUUID?.() ?? String(Date.now()),
    date: refs.date.value, skill: refs.skill.value, attempted: refs.attempted.valueAsNumber,
    landed: refs.landed.valueAsNumber, note: refs.note.value.trim(),
  };
  if (!validSession(session)) {
    refs.announce.textContent = 'This session could not be saved. Check the date and counts.';
    return;
  }
  sessions = [session, ...sessions];
  try {
    localStorage.setItem(key, JSON.stringify(sessions));
    storageWarning = '';
  } catch {
    storageWarning = ' Browser storage is unavailable; this entry will be lost on reload.';
  }
  refs.landed.value = '';
  refs.note.value = '';
  refs.filter.value = session.skill;
  source = 'mine';
  render();
  refs.announce.textContent = SKILLS[session.skill] + ' session logged.' + storageWarning;
});

render();
