export const SKILLS = { smash: 'Smash', volley: 'Volley', serve: 'Serve', lob: 'Lob' };

export function validSession(s) {
  if (!s || typeof s.id !== 'string' || !Object.hasOwn(SKILLS, s.skill)) return false;
  if (typeof s.date !== 'string' || !/^20[2-9][0-9]-[0-9]{2}-[0-9]{2}$/.test(s.date)) return false;
  const date = new Date(s.date + 'T12:00:00Z');
  return !Number.isNaN(date.valueOf()) && date.toISOString().slice(0, 10) === s.date &&
    Number.isInteger(s.attempted) && s.attempted >= 1 && s.attempted <= 500 &&
    Number.isInteger(s.landed) && s.landed >= 0 && s.landed <= s.attempted &&
    typeof s.note === 'string' && s.note.length <= 160;
}

export function updateSession(sessions, id, changes) {
  const current = sessions.find(session => session.id === id);
  if (!current) return sessions;
  const edited = { ...current, ...changes, id };
  if (!validSession(edited)) return sessions;
  return sessions.map(session => session.id === id ? edited : session);
}

export function skillSessions(sessions, skill) {
  return sessions.filter(s => s.skill === skill).sort((a, b) => b.date.localeCompare(a.date));
}

export function summary(sessions) {
  const attempted = sessions.reduce((sum, s) => sum + s.attempted, 0);
  const landed = sessions.reduce((sum, s) => sum + s.landed, 0);
  return { count: sessions.length, attempted, rate: attempted ? Math.round(100 * landed / attempted) : null };
}

export const EXAMPLES = [
  ['2026-06-17', 'smash', 24, 16, 'Get under the lob before accelerating.'],
  ['2026-06-13', 'smash', 20, 12, 'Aim high on the glass.'],
  ['2026-06-09', 'smash', 20, 9, 'Turn the shoulders earlier.'],
  ['2026-06-17', 'volley', 22, 16, 'Keep the backswing short.'],
  ['2026-06-13', 'volley', 18, 11, 'Split step as the ball is struck.'],
  ['2026-06-13', 'serve', 20, 15, 'Aim for a consistent first bounce.'],
  ['2026-06-09', 'serve', 20, 14, 'Move forward after contact.'],
  ['2026-06-17', 'lob', 16, 10, 'Load the legs before lifting.'],
].map(([date, skill, attempted, landed, note], index) => ({ id: 'sample-' + index, date, skill, attempted, landed, note }));
