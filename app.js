/* ===== Escala Mercadinho Olindense ===== */
'use strict';

const LS_KEY = 'escalaOlindense.v2';
const $ = s => document.querySelector(s);
const $$ = s => [...document.querySelectorAll(s)];

const DLET = ['D', 'S', 'T', 'Q', 'Q', 'S', 'S'];
const DNAME = ['domingo', 'segunda', 'terça', 'quarta', 'quinta', 'sexta', 'sábado'];
const MESES = ['janeiro','fevereiro','março','abril','maio','junho','julho','agosto','setembro','outubro','novembro','dezembro'];

const SPECIAL = [
  { id: 'folga',  name: 'Folga',  short: '—',  special: true, color: '#EFE3CB', text: '#8a7a5a' },
  { id: 'ferias', name: 'Férias', short: 'FE', special: true, color: '#5C060B', text: '#FFC55B' },
];
const ROLES = ['Caixa', 'Gerente', 'Embalagem', 'Seção', 'Salão', 'Açougue', 'Frios e verduras', 'Conferente', 'Limpeza', 'CEASA'];
const COVER_ROLES = ['Caixa', 'Açougue', 'Gerente'];
const PERIODS = { manha: 'Manhã', tarde: 'Tarde', integral: 'Dia todo' };
const SWATCH_COLORS = ['#FFC55B', '#F0A93B', '#E4572E', '#B5101A', '#7A0A10', '#3D9B6C', '#4A7FD4', '#8A5CB8'];
const HOLIDAY_CLOSE = '13:00';
const HOLIDAY_START = '07:20';

const HOLIDAY_LABEL = { closed: 'Loja fechada', short: 'Aberto até 13h', full: 'Aberto o dia todo' };
const CLOSED_SHIFT = { name: HOLIDAY_LABEL.closed, short: 'F', special: true, color: '#E2E6E4', text: '#264638' };
const validHolidayMode = mode => Object.prototype.hasOwnProperty.call(HOLIDAY_LABEL, mode);
/* ---------- feriados ---------- */
function easterDate(y) {
  const a = y % 19, b = Math.floor(y / 100), c = y % 100, d = Math.floor(b / 4), e = b % 4;
  const f = Math.floor((b + 8) / 25), g = Math.floor((b - f + 1) / 3);
  const h = (19 * a + b - d - g + 15) % 30, i = Math.floor(c / 4), k = c % 4;
  const l = (32 + 2 * e + 2 * i - h - k) % 7, mm = Math.floor((a + 11 * h + 22 * l) / 451);
  return new Date(y, Math.floor((h + l - 7 * mm + 114) / 31) - 1, (h + l - 7 * mm + 114) % 31 + 1);
}
function dayKey(y, m, d) { return monthKey(y, m) + '-' + String(d).padStart(2, '0'); }
function nationalHolidays(y) {
  const out = {};
  const add = (m, d, n) => { out[dayKey(y, m, d)] = n; };
  add(1, 1, 'Confraternização Universal'); add(4, 21, 'Tiradentes'); add(5, 1, 'Dia do Trabalho');
  add(9, 7, 'Independência'); add(10, 12, 'Nossa Senhora Aparecida'); add(11, 2, 'Finados');
  add(11, 15, 'Proclamação da República'); add(11, 20, 'Consciência Negra'); add(12, 25, 'Natal');
  const e = easterDate(y);
  const off = (days, name) => { const dt = new Date(y, e.getMonth(), e.getDate() + days); out[dayKey(dt.getFullYear(), dt.getMonth() + 1, dt.getDate())] = name; };
  off(-48, 'Carnaval'); off(-47, 'Carnaval'); off(-2, 'Sexta-feira Santa'); off(60, 'Corpus Christi');
  return out;
}
function holidayInfo(y, m, d) {
  const k = dayKey(y, m, d);
  const custom = state.holidays || {};
  if (k in custom) {
    const v = custom[k];
    if (v === '' || v == null) return null;
    if (typeof v === 'string') return { name: v, mode: 'short' };
    return { name: v.n || 'Feriado', mode: validHolidayMode(v.mode) ? v.mode : v.c === false ? 'full' : 'short' };
  }
  const n = nationalHolidays(y)[k];
  return n ? { name: n, mode: 'short' } : null;
}
function holidayOf(y, m, d) { const h = holidayInfo(y, m, d); return h ? h.name : null; }
/* true quando o feriado encurta o dia (loja abre 7h20 e fecha às 13h) */
function holidayShort(y, m, d) { const h = holidayInfo(y, m, d); return h?.mode === 'short'; }
function holidayClosed(y, m, d) { return holidayInfo(y, m, d)?.mode === 'closed'; }
// Horário da loja é uma camada sobre a escala: reabrir o feriado revela os turnos que já estavam salvos.
function visibleSid(row, y, m, d) { const sid = row[d]; return !sid || sid === 'ferias' || !holidayClosed(y, m, d) ? sid : null; }
function defaultCoverage() {
  return [
    { id: uid(), role: 'Caixa', period: 'manha', min: 2 },
    { id: uid(), role: 'Caixa', period: 'tarde', min: 3 },
    { id: uid(), role: 'Gerente', period: 'manha', min: 1 },
    { id: uid(), role: 'Gerente', period: 'tarde', min: 1 },
    { id: uid(), role: 'Açougue', period: 'manha', min: 1 },
    { id: uid(), role: 'Açougue', period: 'tarde', min: 1 },
    { id: uid(), role: 'Embalagem', period: 'manha', min: 1 },
    { id: uid(), role: 'Embalagem', also: 'Caixa', period: 'manha', min: 1 },
    { id: uid(), role: 'Embalagem', period: 'tarde', min: 1 },
  ];
}

/* regras de domingo: cada pessoa conta em uma vaga só; total = mínimo de pessoas trabalhando */
const SUNDAY_DEFAULT = { total: 10, roles: [
  { role: 'Caixa', min: 3 }, { role: 'Embalagem', min: 2 }, { role: 'Salão', min: 2 },
  { role: 'Açougue', min: 2 }, { role: 'Frios e verduras', min: 1 } ] };
const SUN_PLURALS = { 'Caixa': 'caixas', 'Açougue': 'açougueiros', 'Frios e verduras': 'balcões de frios' };
const SUN_LABEL = { 'Caixa': 'caixa', 'Embalagem': 'embalagem', 'Salão': 'salão', 'Açougue': 'açougueiro', 'Frios e verduras': 'balcão de frios' };
function sunRules() { return state.sunday || SUNDAY_DEFAULT; }
function isWork(sid) { return !!sid && sid !== 'folga' && sid !== 'ferias'; }
function ruleFolks(r) { return state.employees.filter(e => e.roles.includes(r.role) && (!r.also || e.roles.includes(r.also))); }
function ruleLabel(r) { return r.also ? `${r.role} que também abre o ${r.also.toLowerCase()} 2` : r.role; }
function sundayMatch(emps) {
  const slots = [];
  sunRules().roles.forEach(sr => { for (let i = 0; i < sr.min; i++) slots.push(sr.role); });
  const ms = new Array(slots.length).fill(-1);
  function tryE(ei, seen) {
    for (let k = 0; k < slots.length; k++) {
      if (seen[k] || !emps[ei].roles.includes(slots[k])) continue;
      seen[k] = true;
      if (ms[k] < 0 || tryE(ms[k], seen)) { ms[k] = ei; return true; }
    }
    return false;
  }
  emps.forEach((_, i) => tryE(i, new Array(slots.length).fill(false)));
  const short = {};
  slots.forEach((r, k) => { if (ms[k] < 0) short[r] = (short[r] || 0) + 1; });
  return { short, filled: ms.filter(x => x >= 0).length, slots: slots.length };
}

/* ---------- equipe real (periods: vazio = qualquer turno) ---------- */
const TEAM = [
  ['Ana Laurindo',  ['Seção', 'Embalagem'], ['integral'], [], 'Vem de manhã, almoço longo (3h) e sai no fechamento', null, 180],
  ['Ana Etelvino',  ['Caixa', 'Gerente', 'Embalagem'], ['tarde'], [], 'Só vai à tarde'],
  ['Paula',         ['Gerente', 'Embalagem'], ['integral'], [], 'Vem de manhã e sai no fechamento da loja. Almoço de 2h40', null, 160],
  ['Gabi',          ['Gerente', 'Embalagem', 'Caixa'], ['manha'], [], 'Só de manhã, vai embora às 13h. Folga fixa sábado e domingo', null, null, [6, 0]],
  ['Maria da Luz',  ['Caixa'], ['integral'], [], 'Chega na abertura e sai no fechamento'],
  ['Luciano',       ['Caixa', 'Embalagem'], ['tarde'], ['manha'], 'Chega à tarde; às vezes de manhã, substituindo a Maria da Luz'],
  ['Jéssica',       ['Caixa', 'Embalagem'], ['tarde'], [], 'Só chega à tarde'],
  ['Lara',          ['Caixa', 'Embalagem'], ['manha'], [], 'Só de manhã'],
  ['Matheus',       ['Embalagem', 'Caixa'], ['manha'], [], 'Só de manhã'],
  ['Mauricinho',    ['Açougue'], []],
  ['Maurício',      ['Frios e verduras'], ['integral'], [], 'Abre e fecha a loja. Viaja depois de fechar no 1º e no 3º domingo: folga seg a qua, volta na quinta', { sundays: [1, 3], off: 3 }],
  ['André',         ['Açougue', 'Salão'], []],
  ['Carlos',        ['Açougue', 'Salão', 'Seção', 'Frios e verduras'], []],
  ['Uilton',        ['Limpeza', 'Salão'], []],
  ['Gilson',        ['Limpeza'], []],
  ['Dorgival',      ['Salão'], []],
  ['Anderson',      ['Salão', 'Seção', 'Conferente', 'Frios e verduras'], []],
  ['Rogério',       ['Seção', 'Salão', 'Conferente'], []],
  ['Luan',          ['Frios e verduras', 'Seção', 'Salão', 'CEASA'], [], [], 'CEASA de vez em quando'],
  ['Marcos',        ['Açougue'], []],
  ['Ninha',         ['Embalagem'], ['integral'], [], 'Só embala. Vem de manhã, almoço longo (3h), sai no fechamento', null, 180],
];

/* ---------- state ---------- */
function seedState() {
  const now = new Date();
  return {
    employees: TEAM.map(t => ({ id: uid(), name: t[0], roles: t[1], periods: t[2], extra: t[3] || [], note: t[4] || '', travel: t[5] || null, pause: t[6] != null ? t[6] : null, fixedOff: t[7] || [] })),
    shifts: [
      { id: uid(), name: 'Manhã',    short: 'M', start: '07:20', end: '13:00', pause: 0,   period: 'manha',    color: '#FFC55B', text: '#5C060B' },
      { id: uid(), name: 'Tarde',    short: 'T', start: '13:00', end: '20:00', pause: 0,   period: 'tarde',    color: '#E4572E', text: '#FFFFFF' },
      { id: uid(), name: 'Dia todo', short: 'D', start: '07:20', end: '20:00', pause: 90,  period: 'integral', color: '#B5101A', text: '#FFFFFF' },
    ],
    schedule: {},
    coverage: defaultCoverage(),
    sunday: JSON.parse(JSON.stringify(SUNDAY_DEFAULT)),
    holidays: {},
    month: monthKey(now.getFullYear(), now.getMonth() + 1),
  };
}
function uid() { return Math.random().toString(36).slice(2, 9); }
function monthKey(y, m) { return y + '-' + String(m).padStart(2, '0'); }
function load() {
  try { const s = JSON.parse(localStorage.getItem(LS_KEY)); return s && s.employees ? s : null; }
  catch (e) { return null; }
}
const AUTH_KEY = 'escalaOlindense.auth';
/* ---- cópia redundante em IndexedDB: se o navegador apagar o localStorage, restaura estado e login ---- */
const IDB_NAME = 'escalaOlindense.store';
let idbReady = false;
function idbOpen() {
  return new Promise((res, rej) => {
    try {
      const rq = indexedDB.open(IDB_NAME, 1);
      rq.onupgradeneeded = () => rq.result.createObjectStore('kv');
      rq.onsuccess = () => res(rq.result);
      rq.onerror = () => rej(rq.error);
    } catch (e) { rej(e); }
  });
}
function idbSet(key, val) {
  return idbOpen().then(db => new Promise(res => {
    const tx = db.transaction('kv', 'readwrite');
    if (val === null) tx.objectStore('kv').delete(key); else tx.objectStore('kv').put(val, key);
    tx.oncomplete = () => res(); tx.onerror = () => res();
  })).catch(() => {});
}
function idbGet(key) {
  return idbOpen().then(db => new Promise(res => {
    const rq = db.transaction('kv').objectStore('kv').get(key);
    rq.onsuccess = () => res(rq.result === undefined ? null : rq.result); rq.onerror = () => res(null);
  })).catch(() => null);
}
function mirrorState() {
  if (!idbReady) return;
  const s = localStorage.getItem(LS_KEY);
  if (s) idbSet('state', s);
  const au = localStorage.getItem(AUTH_KEY);
  if (au) idbSet('auth', au);
}
function save() { localStorage.setItem(LS_KEY, JSON.stringify(state)); mirrorState(); }
async function restoreFromMirror() {
  try { if (navigator.storage && navigator.storage.persist) navigator.storage.persist(); } catch (e) {}
  let reload = false;
  if (!localStorage.getItem(LS_KEY)) {
    const s = await idbGet('state');
    if (s) { try { localStorage.setItem(LS_KEY, s); reload = true; } catch (e) {} }
  }
  if (localStorage.getItem(AUTH_KEY) !== '1') {
    const au = await idbGet('auth');
    if (au === '1') { try { localStorage.setItem(AUTH_KEY, '1'); reload = true; } catch (e) {} }
  }
  if (reload) { location.reload(); return; }
  idbReady = true; mirrorState();
}
const restoreP = restoreFromMirror();
function logout() {
  localStorage.removeItem(AUTH_KEY);
  idbSet('auth', null).then(() => location.reload());
}

let state = load() || seedState();
state.employees.forEach(e => { if (!e.roles) e.roles = e.role ? [e.role] : []; if (!e.periods) e.periods = []; if (!e.extra) e.extra = []; if (e.pause === undefined) e.pause = null; if (!e.fixedOff) e.fixedOff = []; });
if (!Array.isArray(state.history)) state.history = [];

/* migração: Maurício (abre e fecha; viaja no 1º e 3º domingo) */
if ((state.rev || 0) < 2) {
  state.employees.forEach(e => {
    if (e.name === 'Maurício' && !e.travel) {
      e.travel = { sundays: [1, 3], off: 3 }; e.periods = ['integral'];
      e.note = 'Abre e fecha a loja. Viaja depois de fechar no 1º e no 3º domingo: folga seg a qua, volta na quinta';
    }
  });
  state.rev = 2; save();
}
/* migração: horário real da loja, 7h20 às 20h */
if (state.rev < 3) {
  state.shifts.forEach(sh => {
    if (sh.name === 'Manhã' && sh.start === '07:00' && sh.end === '13:00') sh.start = '07:20';
    if (sh.name === 'Tarde' && sh.start === '13:00' && sh.end === '19:00') sh.end = '20:00';
    if (sh.name === 'Dia todo' && sh.start === '07:00' && sh.end === '19:00') { sh.start = '07:20'; sh.end = '20:00'; }
  });
  state.rev = 3; save();
}
/* migração: almoço por pessoa (geral 1h a 2h; Dia todo usa 1h30 por padrão) */
if (state.rev < 4) {
  state.shifts.forEach(sh => { if (sh.name === 'Dia todo' && sh.pause === 120) sh.pause = 90; });
  const set = (n, o) => { const e = state.employees.find(x => x.name === n); if (e) Object.assign(e, o); };
  set('Ninha', { pause: 180 });
  set('Paula', { pause: 160 });
  set('Ana Laurindo', { pause: 180, periods: ['integral'], note: 'Vem de manhã, almoço longo (3h) e sai no fechamento' });
  state.rev = 4; save();
}
/* migração: histórico de escalas geradas */
/* (rev 6 aplicado depois da rev 5, abaixo) */
/* migração: Gabi folga fixa sábado e domingo */
if (state.rev < 5) {
  const g = state.employees.find(x => x.name === 'Gabi');
  if (g) { g.fixedOff = [6, 0]; if (!/Folga fixa/.test(g.note || '')) g.note = (g.note ? g.note + '. ' : '') + 'Folga fixa sábado e domingo'; }
  state.rev = 5; save();
}
if (state.rev < 6) { state.history = state.history || []; state.rev = 6; save(); }
/* migração: cobertura mínima por turno + feriados */
if (state.rev < 7) {
  if (!Array.isArray(state.coverage) || !state.coverage.length) state.coverage = defaultCoverage();
  if (!state.holidays) state.holidays = {};
  state.rev = 7; save();
}
/* migração: Ana Etelvino só vai à tarde (Ana Laurindo segue dia todo, rev 4) */
if (state.rev < 8) {
  const et = state.employees.find(x => x.name === 'Ana Etelvino');
  if (et) {
    et.periods = ['tarde'];
    et.extra = [];
    if (!/tarde/i.test(et.note || '')) et.note = (et.note ? et.note + '. ' : '') + 'Só vai à tarde';
  }
  const al = state.employees.find(x => x.name === 'Ana Laurindo');
  if (al && !(al.periods || []).includes('integral')) al.periods = ['integral'];
  state.rev = 8; save();
}
/* migração: feriados ganham a opção de fechar às 13h ou não (valores antigos seguem válidos) */
if (state.rev < 9) {
  state.holidays = state.holidays || {};
  state.rev = 9; save();
}
/* (rev 10: antes zerava a escala; agora não mexe em nada) */
if (state.rev < 10) {
  /* sem apagar nada: a escala e o histórico do usuário nunca são zerados por atualização (só pelo botão Limpar) */
  state.rev = 10; save();
}
// dias de folga forçados por viagem neste mês (inclui o que vem do fim do mês anterior)
/* migração rev 11: regras reais de cobertura (caixa 2 de manhã + embalagem que abre o caixa 2, 3 caixas no pico, domingo) */
if (state.rev < 11) {
  state.coverage = Array.isArray(state.coverage) ? state.coverage : defaultCoverage();
  const cm = state.coverage.find(r => r.role === 'Caixa' && r.period === 'manha' && !r.also);
  if (cm) cm.min = Math.max(cm.min, 2); else state.coverage.push({ id: uid(), role: 'Caixa', period: 'manha', min: 2 });
  const ct = state.coverage.find(r => r.role === 'Caixa' && r.period === 'tarde' && !r.also);
  if (ct) ct.min = Math.max(ct.min, 3); else state.coverage.push({ id: uid(), role: 'Caixa', period: 'tarde', min: 3 });
  if (!state.coverage.some(r => r.also === 'Caixa')) state.coverage.push({ id: uid(), role: 'Embalagem', also: 'Caixa', period: 'manha', min: 1 });
  state.sunday = JSON.parse(JSON.stringify(SUNDAY_DEFAULT));
  state.rev = 11; save();
}
function travelPlan(e, y, m) {
  const t = e.travel; const res = { work: [], off: [] };
  if (!t) return res;
  for (const [yy, mm] of [[m === 1 ? y - 1 : y, m === 1 ? 12 : m - 1], [y, m]]) {
    const dim = daysInMonth(yy, mm); let nth = 0;
    for (let d = 1; d <= dim; d++) {
      if (weekday(yy, mm, d) !== 0) continue;
      nth++;
      if (!t.sundays.includes(nth)) continue;
      if (yy === y && mm === m) res.work.push(d);
      for (let k = 1; k <= t.off; k++) {
        const dt = new Date(yy, mm - 1, d + k);
        if (dt.getFullYear() === y && dt.getMonth() + 1 === m) res.off.push(dt.getDate());
      }
    }
  }
  return res;
}
function fmtPause(m) { const h = Math.floor(m / 60), r = m % 60; return h + 'h' + (r ? String(r).padStart(2, '0') : ''); }
function rolesText(e) { return e.roles.join(' • ') || 'Geral'; }
function periodOf(sh) {
  if (sh.period) return sh.period;
  const s = Number(sh.start.split(':')[0]), en = Number(sh.end.split(':')[0]);
  if (s >= 12) return 'tarde';
  if (en <= 14) return 'manha';
  return 'integral';
}
function okShift(e, sh) { return !e.periods.length || e.periods.includes(periodOf(sh)); }
function usualShift(e, sh) { return okShift(e, sh); }
function permitted(e, sh) { return okShift(e, sh) || (e.extra || []).includes(periodOf(sh)); }
/* em feriado que fecha às 13h todo mundo que trabalha vem cedo, sem alerta de disponibilidade */
function permittedOn(e, sh, y, m, d) { return holidayShort(y, m, d) ? true : permitted(e, sh); }
function coversOn(e, sid, period, hol) {
  if (!sid || sid === 'folga' || sid === 'ferias') return false;
  const sh = shiftById(sid);
  if (!sh) return false;
  if (hol) return true; // em feriado todo turno vira 7h20-13h
  const p = periodOf(sh);
  return p === period || p === 'integral';
}
function availText(e) {
  if (!e.periods.length) return 'qualquer turno';
  let t = e.periods.map(p => PERIODS[p].toLowerCase()).join(' + ');
  if (e.extra && e.extra.length) t += ' (às vezes ' + e.extra.map(p => PERIODS[p].toLowerCase()).join(', ') + ')';
  return t;
}

/* ---------- helpers ---------- */
function allShiftTypes() { return [...state.shifts, ...SPECIAL]; }
function shiftById(id) { return allShiftTypes().find(s => s.id === id); }
function monthParts() { const [y, m] = state.month.split('-').map(Number); return { y, m }; }
function daysInMonth(y, m) { return new Date(y, m, 0).getDate(); }
function weekday(y, m, d) { return new Date(y, m - 1, d).getDay(); }
function fmtHour(t) { return t.replace(':', 'h').replace(/h00$/, 'h'); }
function hoursOf(sh, e, y, m, d) {
  if (y !== undefined && holidayShort(y, m, d)) {
    // feriado que fecha às 13h: 7h20 às 13h, sem descontar pausa
    const [h1, m1] = HOLIDAY_START.split(':').map(Number);
    const [h2, m2] = HOLIDAY_CLOSE.split(':').map(Number);
    return ((h2 * 60 + m2) - (h1 * 60 + m1)) / 60;
  }
  const [h1, m1] = sh.start.split(':').map(Number);
  const [h2, m2] = sh.end.split(':').map(Number);
  let mins = (h2 * 60 + m2) - (h1 * 60 + m1);
  if (mins <= 0) mins += 24 * 60;
  const p = (sh.pause && e && e.pause != null) ? e.pause : (sh.pause || 0);
  return Math.max(0, mins - p) / 60;
}
/* horário exibido para um dia (feriado que fecha às 13h encurta tudo para 7h20-13h) */
function shiftHoursText(sh, y, m, d) {
  if (y !== undefined && holidayShort(y, m, d)) return fmtHour(HOLIDAY_START) + '–' + fmtHour(HOLIDAY_CLOSE);
  return fmtHour(sh.start) + '–' + fmtHour(sh.end);
}
function monthSched() { return state.schedule[state.month] || {}; }
function weeksOfMonth(y, m) {
  const dim = daysInMonth(y, m);
  const weeks = [];
  let start = 1;
  while (start <= dim) {
    let end = start;
    while (end + 1 <= dim && weekday(y, m, end + 1) !== 1) end++;
    weeks.push({ start, end });
    start = end + 1;
  }
  return weeks;
}
function esc(s) { return String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])); }
function toast(msg) {
  const t = $('#toast');
  t.textContent = msg;
  t.classList.add('show');
  clearTimeout(toast._h);
  toast._h = setTimeout(() => t.classList.remove('show'), 2400);
}

/* ---------- ESCALA view ---------- */
function renderMonth() {
  const { y, m } = monthParts();
  $('#monthTitle').textContent = MESES[m - 1].replace(/^./, c => c.toUpperCase()) + ' de ' + y;
  renderGrid();
  renderLegend();
  renderSummary();
  renderTeam();
}

function renderGrid() {
  const { y, m } = monthParts();
  const dim = daysInMonth(y, m);
  const sched = monthSched();
  const today = new Date();
  const isThisMonth = state.month === monthKey(today.getFullYear(), today.getMonth() + 1);

  let html = '<thead><tr><th class="l" style="position:sticky;left:0">Equipe</th>';
  for (let d = 1; d <= dim; d++) {
    const wd = weekday(y, m, d);
    const holI = holidayInfo(y, m, d);
    html += `<th class="${wd === 0 ? 'sunday' : ''}${holI ? ' holiday' : ''}"${holI ? ` title="${esc(holI.name)} • ${HOLIDAY_LABEL[holI.mode]}"` : ''}>${DLET[wd]}<span class="dnum">${d}${holI ? ' ✦' : ''}</span></th>`;
  }
  html += '</tr></thead><tbody>';

  if (!state.employees.length) {
    html += `<tr><th>Sem equipe</th><td colspan="${dim}"><div class="cell">Adicione pessoas na aba Equipe</div></td></tr>`;
  }
  for (const e of state.employees) {
    html += `<tr><th><span class="ename">${esc(e.name)}</span><span class="erole">${esc(rolesText(e))}</span></th>`;
    const row = (sched[e.id]) || {};
    for (let d = 1; d <= dim; d++) {
      const wd = weekday(y, m, d);
      const hol = holidayOf(y, m, d) ? ' holiday' : '';
      const sid = visibleSid(row, y, m, d);
      const closed = holidayClosed(y, m, d);
      const sh = sid ? shiftById(sid) : closed ? CLOSED_SHIFT : null;
      const isToday = isThisMonth && d === today.getDate();
      if (sh) {
        const bad = !sh.special && !permittedOn(e, sh, y, m, d);
        html += `<td class="${wd === 0 ? 'sunday' : ''}${hol}" data-emp="${e.id}" data-day="${d}" title="${esc(sh.name)}">
          <div class="cell" style="background:${sh.color};color:${sh.text};${isToday ? 'outline:3px solid #2B0A0C;outline-offset:-3px;' : ''}${bad ? 'box-shadow:inset 0 0 0 3px #fff, inset 0 0 0 5px #D00000;' : ''}">${esc(sh.short)}</div></td>`;
      } else {
        html += `<td class="empty ${wd === 0 ? 'sunday' : ''}${hol}" data-emp="${e.id}" data-day="${d}">
          <div class="cell" style="${isToday ? 'outline:3px solid #2B0A0C;outline-offset:-3px;' : ''}">+</div></td>`;
      }
    }
    html += '</tr>';
  }
  html += '</tbody>';
  $('#escalaTable').innerHTML = html;
}

function renderLegend() {
  let html = '';
  for (const s of allShiftTypes()) {
    const extra = s.special ? '' : ` ${fmtHour(s.start)}–${fmtHour(s.end)}`;
    html += `<span class="chip"><span class="dot" style="background:${s.color}"></span>${esc(s.name)}${extra}</span>`;
  }
  const { y, m } = monthParts();
  if (Array.from({ length: daysInMonth(y, m) }, (_, i) => i + 1).some(d => holidayClosed(y, m, d))) {
    html += `<span class="chip"><span class="dot" style="background:${CLOSED_SHIFT.color}"></span>${HOLIDAY_LABEL.closed}</span>`;
  }
  $('#legend').innerHTML = html;
}

/* ---------- sheet: pick shift ---------- */
let sheetCtx = null;
function openSheet(empId, day) {
  const e = state.employees.find(x => x.id === empId);
  if (!e) return;
  const { y, m } = monthParts();
  if (holidayClosed(y, m, day)) { openHolidays(); toast('Loja fechada neste dia.'); return; }
  sheetCtx = { empId, day };
  $('#sheetTitle').textContent = `${e.name} • ${DNAME[weekday(y, m, day)]} ${day}/${String(m).padStart(2, '0')}`;
  let html = '';
  for (const s of allShiftTypes()) {
    const off = !s.special && !permittedOn(e, s, y, m, day);
    const sub0 = s.special ? (s.id === 'folga' ? 'dia de descanso' : 'período de férias')
                          : `${shiftHoursText(s, y, m, day).replace('–', ' às ')} • ${Math.round(hoursOf(s, e, y, m, day) * 10) / 10}h`;
    const sub = off ? sub0 + ' • fora da disponibilidade' : sub0;
    html += `<button class="opt" data-sid="${s.id}">
      <span class="dot" style="background:${s.color};color:${s.text}">${esc(s.short)}</span>
      <span>${esc(s.name)}<small>${sub}</small></span></button>`;
  }
  html += `<button class="opt" data-sid=""><span class="dot" style="background:#fff">✕</span><span>Limpar dia<small>deixar sem turno</small></span></button>`;
  $('#sheetOptions').innerHTML = html;
  $('#sheetBackdrop').hidden = false;
}
function closeSheet() { $('#sheetBackdrop').hidden = true; sheetCtx = null; }

/* ---------- EQUIPE view ---------- */
let editingEmp = null;
const EMP_SUNDAY_RULES = { three: 3, two: 2 };
function employeeSundayTarget(rule) {
  return Object.prototype.hasOwnProperty.call(EMP_SUNDAY_RULES, rule) ? EMP_SUNDAY_RULES[rule] : null;
}
function renderEmployeeFixedOff(days = []) {
  const off = new Set(days);
  $('#empFixedOff').innerHTML = [1, 2, 3, 4, 5, 6, 0].map(d => {
    const day = DNAME[d];
    return `<label class="rchip"><input type="checkbox" value="${d}" ${off.has(d) ? 'checked' : ''}><span>${day[0].toUpperCase() + day.slice(1)}</span></label>`;
  }).join('');
}
function renderRoles() {
  const custom = [...new Set(state.employees.flatMap(e => e.roles))].filter(r => !ROLES.includes(r));
  const sel = editingEmp ? (state.employees.find(x => x.id === editingEmp) || { roles: [] }).roles : [];
  $('#empRoles').innerHTML = [...ROLES, ...custom].map(r =>
    `<label class="rchip"><input type="checkbox" value="${esc(r)}" ${sel.includes(r) ? 'checked' : ''}><span>${esc(r)}</span></label>`).join('');
}
function renderTeam() {
  const { y, m } = monthParts();
  const sched = monthSched();
  const list = $('#empList');
  if (!state.employees.length) {
    list.innerHTML = '<div class="card"><div class="card-info"><div class="t1">Ninguém por aqui ainda</div><div class="t2">Adicione o primeiro funcionário acima.</div></div></div>';
    return;
  }
  list.innerHTML = state.employees.map(e => {
    const worked = Object.keys(sched[e.id] || {}).filter(d => isWork(visibleSid(sched[e.id], y, m, Number(d)))).length;
    const fixed = [1, 2, 3, 4, 5, 6, 0].filter(d => (e.fixedOff || []).includes(d)).map(d => DNAME[d]);
    const target = employeeSundayTarget(e.sundayRule);
    const rest = [fixed.length ? `Folga fixa: ${fixed.join(', ')}` : '', target === null ? '' : `Regra: ${target} domingos no mês`].filter(Boolean).join(' • ');
    return `<div class="card person-card">
      <div class="avatar">${esc(e.name[0] || '?').toUpperCase()}</div>
      <div class="card-info"><div class="t1">${esc(e.name)}</div><div class="t2">${esc(rolesText(e))}</div>
      <div class="t2">Disponível: ${esc(availText(e))}${e.pause != null ? ' • almoço ' + esc(fmtPause(e.pause)) : ''} • ${worked} dias neste mês</div>${rest ? `<div class="t2">${esc(rest)}</div>` : ''}${e.note ? `<div class="t2 enote">${esc(e.note)}</div>` : ''}</div>
      <div class="card-actions">
        <button class="mini-btn" data-act="edit-emp" data-id="${e.id}">Editar</button>
        <button class="mini-btn danger" data-act="del-emp" data-id="${e.id}">✕</button>
      </div></div>`;
  }).join('');
}
function resetEmpForm() {
  editingEmp = null;
  $('#empName').value = '';
  $('#empRoleCustom').value = '';
  $('#empPeriod').value = '';
  $('#empExtra').checked = false;
  $('#empPause').value = '';
  $('#empSundayRule').value = '';
  renderEmployeeFixedOff();
  $('#empSubmit').textContent = 'Adicionar à equipe';
  $('#empCancel').hidden = true;
  renderRoles();
}

/* ---------- TURNOS view ---------- */
let pickedColor = SWATCH_COLORS[0];
function renderSwatches() {
  $('#swatches').innerHTML = SWATCH_COLORS.map(c =>
    `<span class="swatch ${c === pickedColor ? 'sel' : ''}" data-c="${c}" style="background:${c}"></span>`).join('');
}
function textOn(hex) {
  const n = parseInt(hex.slice(1), 16);
  const r = n >> 16, g = (n >> 8) & 255, b = n & 255;
  return (r * 299 + g * 587 + b * 114) / 1000 > 140 ? '#5C060B' : '#FFFFFF';
}
function renderShifts() {
  const list = $('#shiftList');
  let html = state.shifts.map(s => `<div class="card shift-card">
      <div class="shift-dot" style="background:${s.color};color:${s.text}">${esc(s.short)}</div>
      <div class="card-info"><div class="t1">${esc(s.name)}</div>
      <div class="t2">${fmtHour(s.start)} às ${fmtHour(s.end)} • ${hoursOf(s)}h por dia${s.pause ? ' (pausa padrão ' + fmtPause(s.pause) + ')' : ''} • ${PERIODS[periodOf(s)].toLowerCase()}</div></div>
      <div class="card-actions">
        <button class="mini-btn" data-act="edit-shift" data-id="${s.id}">Editar</button>
        <button class="mini-btn danger" data-act="del-shift" data-id="${s.id}">✕</button>
      </div></div>`).join('');
  html += SPECIAL.map(s => `<div class="card shift-card" style="opacity:.75">
      <div class="shift-dot" style="background:${s.color};color:${s.text}">${esc(s.short)}</div>
      <div class="card-info"><div class="t1">${esc(s.name)}</div><div class="t2">fixo do sistema</div></div>
      </div>`).join('');
  list.innerHTML = html;
}

/* ---------- RESUMO view ---------- */
function renderSummary() {
  const { y, m } = monthParts();
  const dim = daysInMonth(y, m);
  const sched = monthSched();
  const weeks = weeksOfMonth(y, m);
  const warns = [];
  const closedDays = new Set();
  for (let d = 1; d <= dim; d++) if (holidayClosed(y, m, d)) closedDays.add(d);
  const sundays = [];
  for (let d = 1; d <= dim; d++) if (weekday(y, m, d) === 0) sundays.push(d);

  const cards = state.employees.map(e => {
    const row = sched[e.id] || {};
    let worked = 0, folgas = 0, ferias = 0, hours = 0;
    let sunWork = 0, sunOff = 0;
    const workDays = [];
    for (let d = 1; d <= dim; d++) {
      const sid = visibleSid(row, y, m, d);
      if (!sid) continue;
      if (sid === 'folga') { folgas++; if (weekday(y, m, d) === 0) sunOff++; }
      else if (sid === 'ferias') ferias++;
      else {
        const sh = shiftById(sid);
        if (sh) { worked++; hours += hoursOf(sh, e, y, m, d); workDays.push(d); if (weekday(y, m, d) === 0) sunWork++; }
      }
    }
    const fixed = new Set(e.fixedOff || []);
    const target = employeeSundayTarget(e.sundayRule);
    const travel = travelPlan(e, y, m);
    const openSundays = sundays.filter(d => !closedDays.has(d));
    const workedFixed = workDays.filter(d => fixed.has(weekday(y, m, d)));
    if (workedFixed.length) warns.push(`${e.name} está em dia de folga fixa em ${workedFixed.join(', ')}.`);
    const conflict = travel.work.filter(d => openSundays.includes(d) && fixed.has(0));
    if (conflict.length) warns.push(`${e.name}: a folga fixa de domingo conflita com o domingo de viagem em ${conflict.join(', ')}.`);
    if (target !== null && sunWork > target) {
      warns.push(`${e.name}: trabalha ${sunWork} domingos, acima da regra de ${target}. Confira os ajustes manuais.`);
    } else if (target === null && sunWork > 2) {
      warns.push(`${e.name}: trabalha ${sunWork} domingos e ainda não tem regra definida. Confira o cadastro.`);
    } else if (target !== null && !fixed.has(0) && sunWork < target && openSundays.length && openSundays.every(d => row[d])) {
      warns.push(`${e.name}: trabalha ${sunWork} de ${target} domingos da regra. Confira as indisponibilidades.`);
    }
    weeks.filter(wk => wk.end - wk.start === 6).forEach(wk => {
      const days = Array.from({ length: 7 }, (_, i) => wk.start + i);
      const rest = days.filter(d => closedDays.has(d) || row[d] === 'folga' || row[d] === 'ferias').length;
      if (rest < 2 && days.every(d => closedDays.has(d) || row[d]))
        warns.push(`${e.name}: ${rest} de 2 dias de folga na semana de ${wk.start} a ${wk.end}.`);
    });
    // warnings: fora da disponibilidade
    const outDays = [];
    for (let d = 1; d <= dim; d++) { const sid = visibleSid(row, y, m, d); const sh = sid ? shiftById(sid) : null; if (sh && !sh.special && !permittedOn(e, sh, y, m, d)) outDays.push(d); }
    if (outDays.length) warns.push(`${e.name} está em turno fora da disponibilidade (${availText(e)}) nos dias ${outDays.join(', ')}.`);
    // warnings: streak > 6
    let streak = 0, best = 0;
    for (let d = 1; d <= dim; d++) {
      const sid = visibleSid(row, y, m, d);
      if (sid && sid !== 'folga' && sid !== 'ferias') { streak++; best = Math.max(best, streak); }
      else streak = 0;
    }
    if (best > 6) warns.push(`${e.name} tem ${best} dias seguidos de trabalho.`);
    // warnings: weekly hours > 44
    weeks.forEach(wk => {
      let h = 0;
      for (let d = wk.start; d <= wk.end; d++) {
        const sid = visibleSid(row, y, m, d);
        if (sid && sid !== 'folga' && sid !== 'ferias') { const sh = shiftById(sid); if (sh) h += hoursOf(sh, e, y, m, d); }
      }
      if (h > 44) warns.push(`${e.name} passa de 44h na semana de ${wk.start} a ${wk.end} (${Math.round(h * 10) / 10}h).`);
    });

    return `<div class="card person-card">
      <div class="avatar">${esc(e.name[0] || '?').toUpperCase()}</div>
      <div class="card-info"><div class="t1">${esc(e.name)}</div><div class="t2">${esc(rolesText(e))}</div>
        <div class="sum-stats">
          <span class="stat">${worked} dias</span>
          <span class="stat">${folgas} folgas</span>
          ${ferias ? `<span class="stat">${ferias} férias</span>` : ''}
          <span class="stat">${Math.round(hours * 10) / 10}h no mês</span>
          <span class="stat">dom: ${sunWork} trabalha / ${sunOff} folga${fixed.has(0) ? ' • folga fixa' : target === null ? ' • regra não definida' : ` • regra: ${target}`}</span>
        </div></div></div>`;
  }).join('');

  // coverage warnings
  for (let d = 1; d <= dim; d++) {
    if (closedDays.has(d)) continue;
    let on = 0;
    for (const e of state.employees) {
      const sid = (sched[e.id] || {})[d];
      if (sid && sid !== 'folga' && sid !== 'ferias') on++;
    }
    const anySet = state.employees.some(e => (sched[e.id] || {})[d]);
    if (anySet && on === 0) warns.push(`Dia ${d}: ninguém trabalha, todo mundo de folga.`);
  }

  // cobertura mínima por turno/função
  for (const r of state.coverage || []) {
    const people = ruleFolks(r);
    if (!people.length) continue;
    const holes = [];
    for (let d = 1; d <= dim; d++) {
      if (closedDays.has(d)) continue;
      const anySet = state.employees.some(e => (sched[e.id] || {})[d]);
      if (!anySet) continue;
      const hol = holidayShort(y, m, d);
      if (hol && r.period === 'tarde') continue; // feriado que fecha às 13h não tem tarde
      const on = people.filter(e => coversOn(e, (sched[e.id] || {})[d], r.period, hol)).length;
      if (on < r.min) holes.push(on === 0 ? d : `${d} (só ${on})`);
    }
    if (holes.length) warns.push(`${ruleLabel(r)} de ${PERIODS[r.period].toLowerCase()}${r.role === 'Caixa' && r.period === 'tarde' ? ' (pico 17h–18h)' : ''} abaixo do mínimo (${r.min}) nos dias ${holes.join(', ')}.`);
  }
  // domingo: caixas, embalagem, salão, açougue, frios e total de pessoas
  const sr = sunRules();
  const sunHoles = [];
  for (const d of sundays) {
    if (closedDays.has(d)) continue;
    if (!state.employees.some(e => (sched[e.id] || {})[d])) continue;
    const working = state.employees.filter(e => isWork((sched[e.id] || {})[d]));
    const mt = sundayMatch(working);
    const parts = Object.entries(mt.short).map(([role, count]) => `${count} ${(count > 1 && SUN_PLURALS[role]) || SUN_LABEL[role] || role}`);
    const total = working.length < sr.total ? `${working.length} de ${sr.total} pessoas no total` : '';
    const details = [parts.length ? `vagas sem cobertura: ${parts.join(', ')}` : '', total].filter(Boolean);
    if (details.length) sunHoles.push(`Domingo, dia ${d}: ${details.join('; ')}.`);
  }
  sunHoles.forEach(w => warns.push(w));
  const pending = state.employees.filter(e => employeeSundayTarget(e.sundayRule) === null && !(e.fixedOff || []).includes(0));
  if (pending.length && sundays.some(d => !closedDays.has(d) && state.employees.some(e => (sched[e.id] || {})[d]))) {
    warns.push(`Regra de domingos não definida para ${pending.length} ${pending.length === 1 ? 'pessoa' : 'pessoas'}. Até preencher na aba Equipe, o gerador usa no máximo 2 domingos para esses perfis.`);
  }
  renderCoverage();

  $('#summaryList').innerHTML = cards || '<div class="card"><div class="card-info"><div class="t1">Sem equipe ainda</div></div></div>';
  const wl = $('#warnList');
  if (!Object.keys(sched).length) {
    wl.innerHTML = '<div class="warn ok">Escala deste mês ainda vazia. Toque nos dias ou use "Gerar escala".</div>';
  } else if (!warns.length) {
    wl.innerHTML = '<div class="warn ok">Tudo certo: toda semana tem folga, ninguém passa de 6 dias seguidos ou de 44h.</div>';
  } else {
    wl.innerHTML = warns.map(w => `<div class="warn">⚠ ${esc(w)}</div>`).join('');
  }
}

/* ---------- generate ---------- */
const WEEKLY_REST_DAYS = 2;
function openGen() {
  $('#genShifts').innerHTML = state.shifts.map((s, i) =>
    `<label class="check-line"><input type="checkbox" value="${s.id}" ${i < Math.min(2, state.shifts.length) ? 'checked' : ''}> ${esc(s.name)} (${fmtHour(s.start)}–${fmtHour(s.end)})</label>`).join('') ||
    '<p class="gen-label">Cadastre turnos na aba Turnos primeiro.</p>';
  const existing = state.schedule[state.month] && Object.keys(state.schedule[state.month]).length;
  $('#genOverwrite').checked = !!existing;
  $('#genOverwrite').parentElement.style.display = existing ? 'flex' : 'none';
  $('#genBackdrop').hidden = false;
}
function mulberry(seed) { return function () { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
let lastGen = null;
/* Decide os domingos do mês juntos, sem chamar ninguém acima da regra para cobrir vaga. */
function planSundays(people, days, pools, travel, old, overwrite, rnd) {
  const assigned = new Map(people.map(e => [e.id, new Set()]));
  const can = new Map(people.map(e => [e.id, new Set()]));
  const cap = e => employeeSundayTarget(e.sundayRule) ?? 2;
  for (const e of people) for (const d of days) {
    const before = old[e.id]?.[d];
    if (before === 'ferias' || (!overwrite && before && !isWork(before))) continue;
    if (!overwrite && isWork(before)) { assigned.get(e.id).add(d); continue; }
    if (!pools.get(e.id).length || (e.fixedOff || []).includes(0) || travel.get(e.id).off.includes(d)) continue;
    if (travel.get(e.id).work.includes(d)) assigned.get(e.id).add(d);
    else can.get(e.id).add(d);
  }
  const shuffled = arr => {
    const out = [...arr];
    for (let i = out.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [out[i], out[j]] = [out[j], out[i]]; }
    return out;
  };
  // Fluxo máximo: pessoa com saldo mensal -> um domingo -> uma função daquele dia.
  // Quem já trabalha por viagem ou ajuste manual também pode ocupar uma vaga.
  const graph = [[], []];
  const node = () => graph.push([]) - 1;
  function edge(a, b, capacity) {
    const fwd = { to: b, rev: graph[b].length, capacity };
    graph[b].push({ to: a, rev: graph[a].length, capacity: 0 });
    graph[a].push(fwd);
    return fwd;
  }
  const roles = new Map(days.map(d => [d, sunRules().roles.filter(r => r.min > 0).map(r => {
    const target = node(); edge(target, 1, r.min); return { ...r, target };
  })]));
  function connect(from, e, d) {
    const distinct = node();
    const used = edge(from, distinct, 1);
    roles.get(d).filter(r => e.roles.includes(r.role)).forEach(r => edge(distinct, r.target, 1));
    return used;
  }
  people.forEach(e => assigned.get(e.id).forEach(d => connect(0, e, d)));
  const placements = [];
  for (const e of shuffled(people)) {
    const room = cap(e) - assigned.get(e.id).size;
    if (room <= 0) continue;
    const balance = node(); edge(0, balance, room);
    for (const d of shuffled(can.get(e.id))) placements.push({ e, d, used: connect(balance, e, d) });
  }
  function augment(at, seen) {
    if (at === 1) return true;
    seen.add(at);
    for (const hop of graph[at]) {
      if (hop.capacity <= 0 || seen.has(hop.to) || !augment(hop.to, seen)) continue;
      hop.capacity--; graph[hop.to][hop.rev].capacity++; return true;
    }
    return false;
  }
  while (augment(0, new Set())) { /* uma vaga preenchida por caminho */ }
  placements.forEach(({ e, d, used }) => { if (!used.capacity) assigned.get(e.id).add(d); });
  const on = new Map(days.map(d => [d, people.filter(e => assigned.get(e.id).has(d)).length]));
  const options = (e, d) => can.get(e.id).has(d) && !assigned.get(e.id).has(d) && assigned.get(e.id).size < cap(e);
  function add(e, d) { assigned.get(e.id).add(d); on.set(d, on.get(d) + 1); }
  // Primeiro completa o total diário. Depois busca os números individuais onde houver disponibilidade.
  for (const d of [...days].sort((a, b) => on.get(a) - on.get(b))) {
    while (on.get(d) < sunRules().total) {
      const e = shuffled(people).filter(e => options(e, d)).sort((a, b) => assigned.get(a.id).size - assigned.get(b.id).size)[0];
      if (!e) break;
      add(e, d);
    }
  }
  for (const e of shuffled(people)) {
    if (employeeSundayTarget(e.sundayRule) === null) continue;
    for (const d of shuffled(days).sort((a, b) => on.get(a) - on.get(b))) if (options(e, d)) add(e, d);
  }
  return assigned;
}

function runGen(again) {
  const redo = again === true && lastGen;
  const shiftIds = redo ? lastGen.shiftIds : $$('#genShifts input:checked').map(i => i.value);
  if (!shiftIds.length) { toast('Escolha pelo menos um turno.'); return; }
  const { y, m } = monthParts();
  const dim = daysInMonth(y, m);
  const weeks = weeksOfMonth(y, m);
  const overwrite = redo ? true : $('#genOverwrite').checked;
  const need = WEEKLY_REST_DAYS;
  const closedDays = new Set();
  for (let d = 1; d <= dim; d++) if (holidayClosed(y, m, d)) closedDays.add(d);
  lastGen = { shiftIds };
  const seed = Math.floor(Math.random() * 1e9);
  const rnd = mulberry(seed);
  const gShift = Math.floor(rnd() * 7);
  const prev = state.schedule[state.month];
  if (prev && Object.keys(prev).length) {
    const h = state.history.filter(x => x.month === state.month).pop();
    if (!h || JSON.stringify(h.schedule) !== JSON.stringify(prev)) pushHistory('Antes de gerar de novo (com seus ajustes)', prev);
  }
  const old = state.schedule[state.month] || {};
  const out = {};
  const pools = new Map(state.employees.map(e => {
    const selected = shiftIds.map(id => state.shifts.find(s => s.id === id)).filter(s => s && okShift(e, s));
    return [e.id, selected.length ? selected : state.shifts.filter(s => okShift(e, s))];
  }));
  const travel = new Map(state.employees.map(e => [e.id, travelPlan(e, y, m)]));
  const sundays = Array.from({ length: dim }, (_, i) => i + 1).filter(d => weekday(y, m, d) === 0 && !closedDays.has(d));
  const sundayPlan = planSundays(state.employees, sundays, pools, travel, old, overwrite, rnd);

  // posição dentro do grupo da mesma função principal (escalona as folgas)
  const groupIdx = {}, groups = {};
  state.employees.forEach(e => { const k = e.roles[0] || 'Geral'; (groups[k] = groups[k] || []).push(e.id); });
  Object.values(groups).forEach(ids => {
    for (let k = ids.length - 1; k > 0; k--) { const j = Math.floor(rnd() * (k + 1)); [ids[k], ids[j]] = [ids[j], ids[k]]; }
    ids.forEach((id, pos) => { groupIdx[id] = pos; });
  });
  const poolOff = {};
  state.employees.forEach(e => { poolOff[e.id] = Math.floor(rnd() * 8); });
  const skipped = [];
  state.employees.forEach((e, i) => {
    const gi = groupIdx[e.id];
    const map = overwrite ? {} : { ...(old[e.id] || {}) };
    const pool = pools.get(e.id);
    const fixed = new Set(e.fixedOff || []);
    const tp = travel.get(e.id);
    const sunWork = sundayPlan.get(e.id);
    if (!pool.length) { skipped.push(e.name); out[e.id] = map; return; }
    weeks.forEach((wk, wi) => {
      const days = [];
      for (let d = wk.start; d <= wk.end; d++) days.push(d);
      const off1 = (gi + wi + (i % 2) + gShift) % 7;
      const preferred = [off1, (off1 + 3) % 7, (off1 + 1) % 7, (off1 + 4) % 7, (off1 + 2) % 7, (off1 + 5) % 7, (off1 + 6) % 7];
      const offDays = new Set(days.filter(d => fixed.has(weekday(y, m, d)) || closedDays.has(d) || tp.off.includes(d) ||
        old[e.id]?.[d] === 'ferias' || (weekday(y, m, d) === 0 && !sunWork.has(d)) || (!overwrite && map[d] === 'folga')));
      // Na virada do mês, mantém o rodízio nas datas existentes sem presumir a escala do mês vizinho.
      const goal = days.length === 7 ? need : Math.max(days.length - (7 - need), Math.floor(days.length * need / 7));
      for (const wd of preferred) {
        if (offDays.size >= goal) break;
        const d = days.find(k => weekday(y, m, k) === wd);
        if (d !== undefined && !sunWork.has(d) && (overwrite || !map[d])) offDays.add(d);
      }
      days.forEach(d => {
        if (closedDays.has(d)) { if (old[e.id]?.[d]) map[d] = old[e.id][d]; return; }
        if (!overwrite && map[d]) return;
        if (old[e.id]?.[d] === 'ferias') { map[d] = 'ferias'; return; }
        map[d] = offDays.has(d) ? 'folga' : pool[tp.work.includes(d) ? 0 : (poolOff[e.id] + wi) % pool.length].id;
      });
    });
    out[e.id] = map;
  });

  // Ajuste de cobertura sem cortar o descanso do modelo escolhido.
  function tryConvert(e, d, per) {
    if (weekday(y, m, d) === 0) return false;
    const row = out[e.id];
    if (closedDays.has(d) || !row || row[d] !== 'folga' || (!overwrite && old[e.id]?.[d])) return false;
    if ((e.fixedOff || []).includes(weekday(y, m, d))) return false;
    if (travel.get(e.id).off.includes(d)) return false;
    const wk = weeks.find(w => d >= w.start && d <= w.end);
    let nf = 0;
    for (let k = wk.start; k <= wk.end; k++) if (closedDays.has(k) || row[k] === 'folga' || row[k] === 'ferias') nf++;
    if (nf <= need) return false;
    const cands = state.shifts.filter(s => permitted(e, s) && (per === 'any' || periodOf(s) === per || periodOf(s) === 'integral'));
    if (!cands.length) return false;
    const sh = cands.find(s => per !== 'any' && periodOf(s) === per) || cands.find(s => okShift(e, s)) || cands[0];
    row[d] = sh.id;
    let st = 0, best = 0;
    for (let k = 1; k <= dim; k++) { if (!closedDays.has(k) && isWork(row[k])) { st++; best = Math.max(best, st); } else st = 0; }
    if (best > 6) { row[d] = 'folga'; return false; }
    return true;
  }
  // cobertura mínima: remaneja quem já trabalha no dia para cobrir função/turno em falta (não mexe em folgas)
  for (let d = 1; d <= dim; d++) {
    if (closedDays.has(d)) continue;
    const hol = holidayShort(y, m, d);
    for (const r of state.coverage || []) {
      if (hol && r.period === 'tarde') continue;
      const people = ruleFolks(r);
      if (!people.length) continue;
      let missing = r.min - people.filter(e => coversOn(e, (out[e.id] || {})[d], r.period, hol)).length;
      if (missing <= 0) continue;
      for (const e of people) {
        if (missing <= 0) break;
        const row = out[e.id];
        if (!row || (!overwrite && old[e.id]?.[d])) continue;
        const cur = row[d];
        if (!cur || cur === 'folga' || cur === 'ferias') continue;
        if (coversOn(e, cur, r.period, hol)) continue;
        const cand = state.shifts.find(s => shiftIds.includes(s.id) && permitted(e, s) && (periodOf(s) === r.period || periodOf(s) === 'integral'))
                  || state.shifts.find(s => permitted(e, s) && (periodOf(s) === r.period || periodOf(s) === 'integral'));
        if (cand && cand.id !== cur) { row[d] = cand.id; missing--; }
      }
      // ainda falta: chama alguém da folga (se sobrar folga na semana dele)
      for (const e of people) {
        if (missing <= 0) break;
        if (tryConvert(e, d, r.period)) missing--;
      }
    }
  }

  state.schedule[state.month] = out;
  pushHistory('Escala gerada (5x2)', out);
  save();
  $('#genBackdrop').hidden = true;
  renderMonth();
  toast(skipped.length ? 'Sem turno compatível para: ' + skipped.join(', ') : 'Escala gerada. Ajuste o que quiser, dia a dia.');
}

/* ---------- histórico ---------- */
function pushHistory(label, sched) {
  const snap = JSON.parse(JSON.stringify(sched));
  const sameMonth = state.history.filter(x => x.month === state.month).length;
  state.history.push({ id: uid(), ts: Date.now(), month: state.month, label: label, n: sameMonth + 1, schedule: snap });
  if (state.history.length > 150) state.history.splice(0, state.history.length - 150);
}
function fmtTs(ts) {
  const d = new Date(ts), p = n => String(n).padStart(2, '0');
  return p(d.getDate()) + '/' + p(d.getMonth() + 1) + '/' + d.getFullYear() + ' ' + p(d.getHours()) + 'h' + p(d.getMinutes());
}
function monthLabel(mk) { const [y, m] = mk.split('-').map(Number); return MESES[m - 1] + ' de ' + y; }
function openHistory() {
  const items = state.history.slice().reverse();
  $('#histList').innerHTML = items.length ? items.map(h => {
    const cur = JSON.stringify(state.schedule[h.month] || {}) === JSON.stringify(h.schedule);
    return `<div class="hist-item" style="border:1px solid #e3d6bb;border-radius:12px;padding:10px 12px;margin-bottom:8px">
      <strong>${esc(monthLabel(h.month))} · opção ${h.n}</strong>${cur ? ' <small>(a que está na tela)</small>' : ''}<br>
      <small>${esc(h.label)} · ${fmtTs(h.ts)}</small>
      <div style="display:flex;gap:8px;margin-top:8px">
        <button class="btn btn-red" data-hrestore="${h.id}">Abrir esta</button>
        <button class="btn btn-ghost" data-hdel="${h.id}">Apagar</button>
      </div></div>`;
  }).join('') : '<p class="gen-label">Nenhuma escala gerada ainda. Cada vez que você usar "Gerar escala" ela fica guardada aqui.</p>';
  $('#histBackdrop').hidden = false;
}
function histClick(ev) {
  const r = ev.target.closest('[data-hrestore]'), d = ev.target.closest('[data-hdel]');
  if (r) {
    const h = state.history.find(x => x.id === r.dataset.hrestore);
    if (!h) return;
    const prev = state.schedule[h.month];
    if (prev && Object.keys(prev).length && JSON.stringify(prev) !== JSON.stringify(h.schedule)) {
      const last = state.history.filter(x => x.month === h.month && JSON.stringify(x.schedule) === JSON.stringify(prev)).length;
      if (!last) { const keep = state.month; state.month = h.month; pushHistory('Antes de abrir outra opção (com seus ajustes)', prev); state.month = keep; }
    }
    state.schedule[h.month] = JSON.parse(JSON.stringify(h.schedule));
    state.month = h.month; save();
    $('#histBackdrop').hidden = true; renderMonth(); switchView('escala');
    toast('Escala de ' + monthLabel(h.month) + ' (opção ' + h.n + ') aberta.');
  } else if (d) {
    if (!confirm('Apagar esta escala do histórico?')) return;
    state.history = state.history.filter(x => x.id !== d.dataset.hdel);
    save(); openHistory();
  }
}

/* ---------- copy / print ---------- */
function copySchedule() {
  const { y, m } = monthParts();
  const dim = daysInMonth(y, m);
  const sched = monthSched();
  if (!Object.keys(sched).length) { toast('Nada para copiar ainda.'); return; }
  let txt = `*ESCALA • MERCADINHO OLINDENSE*\n${MESES[m - 1]} de ${y}\n`;
  for (let d = 1; d <= dim; d++) {
    const holI = holidayInfo(y, m, d);
    const lines = [];
    let off = 0;
    for (const e of state.employees) {
      const sid = visibleSid(sched[e.id] || {}, y, m, d);
      if (!sid) continue;
      if (sid === 'folga' || sid === 'ferias') { off++; continue; }
      const sh = shiftById(sid);
      if (sh) lines.push(`• ${e.name} — ${sh.name} (${shiftHoursText(sh, y, m, d)})`);
    }
    if (!lines.length && !off && !holI) continue;
    txt += `\n*${DNAME[weekday(y, m, d)].toUpperCase()} ${String(d).padStart(2, '0')}/${String(m).padStart(2, '0')}${holI ? ' • FERIADO (' + HOLIDAY_LABEL[holI.mode] + ')' : ''}*\n`;
    txt += lines.join('\n') + (lines.length ? '\n' : '');
    if (off) txt += `(${off} de folga)\n`;
  }
  const done = () => toast('Escala copiada. Cole no WhatsApp da equipe.');
  if (navigator.clipboard && navigator.clipboard.writeText) {
    navigator.clipboard.writeText(txt).then(done).catch(() => fallbackCopy(txt, done));
  } else fallbackCopy(txt, done);
}
function fallbackCopy(txt, done) {
  const ta = document.createElement('textarea');
  ta.value = txt; document.body.appendChild(ta); ta.select();
  try { document.execCommand('copy'); done(); } catch (e) { toast('Não consegui copiar.'); }
  ta.remove();
}
function printSchedule() {
  const { y, m } = monthParts();
  const dim = daysInMonth(y, m);
  const sched = monthSched();
  let html = `<h1>Escala • Mercadinho Olindense</h1><div class="psub">${MESES[m - 1]} de ${y} — gerada em ${new Date().toLocaleDateString('pt-BR')}</div>`;
  const hols = [];
  let hasClosed = false;
  for (let d = 1; d <= dim; d++) { const h = holidayInfo(y, m, d); if (h) { hols.push(`${d}: ${h.name} (${HOLIDAY_LABEL[h.mode]})`); if (h.mode === 'closed') hasClosed = true; } }
  if (hols.length) html += `<div class="psub">Feriados — ${esc(hols.join(' • '))}</div>`;
  html += '<table><thead><tr><th class="l">Equipe</th>';
  for (let d = 1; d <= dim; d++) html += `<th>${DLET[weekday(y, m, d)]}<br>${d}${holidayOf(y, m, d) ? ' ✦' : ''}</th>`;
  html += '</tr></thead><tbody>';
  for (const e of state.employees) {
    html += `<tr><td class="l">${esc(e.name)}<br><small>${esc(rolesText(e))}</small></td>`;
    for (let d = 1; d <= dim; d++) {
      const sid = visibleSid(sched[e.id] || {}, y, m, d);
      const sh = sid ? shiftById(sid) : holidayClosed(y, m, d) ? CLOSED_SHIFT : null;
      html += `<td>${sh ? esc(sh.short) : ''}</td>`;
    }
    html += '</tr>';
  }
  html += '</tbody></table><div class="plegend">';
  html += allShiftTypes().map(s => `${esc(s.short)} = ${esc(s.name)}${s.special ? '' : ` (${fmtHour(s.start)}–${fmtHour(s.end)})`}`).join(' &nbsp;•&nbsp; ');
  if (hasClosed) html += ' &nbsp;•&nbsp; F = Loja fechada';
  html += '</div>';
  $('#printArea').innerHTML = html;
  window.print();
}

/* ---------- clipboard helper ---------- */
function writeClipboard(txt, doneMsg) {
  const done = () => toast(doneMsg);
  if (navigator.clipboard && navigator.clipboard.writeText) {
    navigator.clipboard.writeText(txt).then(done).catch(() => fallbackCopy(txt, done));
  } else fallbackCopy(txt, done);
}

/* ---------- escala individual ---------- */
function personText(e) {
  const { y, m } = monthParts();
  const dim = daysInMonth(y, m);
  const row = (monthSched()[e.id]) || {};
  let txt = `*ESCALA — ${e.name.toUpperCase()}*\n${MESES[m - 1]} de ${y} • Mercadinho Olindense\n`;
  const offs = [];
  let hours = 0;
  for (let d = 1; d <= dim; d++) {
    const sid = visibleSid(row, y, m, d);
    const dw = DNAME[weekday(y, m, d)].slice(0, 3);
    const dd = `${String(d).padStart(2, '0')}/${String(m).padStart(2, '0')}`;
    if (!sid && holidayClosed(y, m, d)) { txt += `\n${dw} ${dd} — Loja fechada (feriado)`; continue; }
    if (!sid) continue;
    if (sid === 'folga') { offs.push(d); continue; }
    if (sid === 'ferias') { txt += `\n${dw} ${dd} — Férias`; continue; }
    const sh = shiftById(sid);
    if (!sh) continue;
    const holI = holidayInfo(y, m, d);
    hours += hoursOf(sh, e, y, m, d);
    txt += `\n${dw} ${dd} — ${sh.name} (${shiftHoursText(sh, y, m, d)})${holI ? ' • feriado, ' + HOLIDAY_LABEL[holI.mode].toLowerCase() : ''}`;
  }
  if (offs.length) txt += `\n\n*Folgas:* ${offs.join(', ')}`;
  txt += `\n*Total:* ${Math.round(hours * 10) / 10}h no mês`;
  return txt;
}
function openPerson() {
  if (!state.employees.length) { toast('Sem equipe ainda.'); return; }
  $('#personList').innerHTML = state.employees.map(e => `<button class="opt" data-pcopy="${e.id}">
    <span class="dot" style="background:#7A0A10;color:#fff">${esc((e.name[0] || '?').toUpperCase())}</span>
    <span>${esc(e.name)}<small>${esc(rolesText(e))}</small></span></button>`).join('');
  $('#personBackdrop').hidden = false;
}

/* ---------- feriados ---------- */
function openHolidays() {
  renderHolidays();
  $('#holidayBackdrop').hidden = false;
}
function holidayOptions(mode) {
  return Object.entries(HOLIDAY_LABEL).map(([value, label]) =>
    `<option value="${value}"${value === mode ? ' selected' : ''}>${label}</option>`).join('');
}
function renderHolidays() {
  const { y, m } = monthParts();
  const items = [];
  for (let d = 1; d <= daysInMonth(y, m); d++) {
    const h = holidayInfo(y, m, d);
    if (h) items.push({ d, ...h });
  }
  $('#holList').innerHTML = items.length ? items.map(x => `<div class="hol-item">
    <strong>${x.d} de ${MESES[m - 1]}</strong> — ${esc(x.name)}
    <label for="holMode${x.d}" class="hol-label">Funcionamento</label>
    <select id="holMode${x.d}" data-holmode="${x.d}" aria-label="Funcionamento em ${x.d} de ${MESES[m - 1]}">${holidayOptions(x.mode)}</select>
    <button type="button" class="btn btn-ghost" data-holdel="${x.d}">Não é feriado pra loja</button>
    </div>`).join('') : '<p class="gen-label">Nenhum feriado neste mês.</p>';
}
function refreshHolidaySchedule() { save(); renderMonth(); }
function holidayChange(ev) {
  const tg = ev.target.closest('[data-holmode]');
  if (!tg || !validHolidayMode(tg.value)) return;
  const { y, m } = monthParts();
  const d = Number(tg.dataset.holmode);
  const cur = holidayInfo(y, m, d);
  if (!cur) return;
  state.holidays = state.holidays || {};
  state.holidays[dayKey(y, m, d)] = { n: cur.name, mode: tg.value };
  refreshHolidaySchedule();
  toast('Dia ' + d + ': ' + HOLIDAY_LABEL[tg.value] + '.');
}
function holidayClick(ev) {
  const del = ev.target.closest('[data-holdel]');
  if (!del) return;
  const { y, m } = monthParts();
  state.holidays = state.holidays || {};
  state.holidays[dayKey(y, m, Number(del.dataset.holdel))] = '';
  refreshHolidaySchedule(); renderHolidays();
}
function addHoliday() {
  const { y, m } = monthParts();
  const dim = daysInMonth(y, m);
  const d = Number($('#holDay').value);
  const name = $('#holName').value.trim() || 'Feriado';
  const picker = $('#holMode');
  const mode = picker ? picker.value : $('#holClose13')?.checked === false ? 'full' : 'short';
  if (!Number.isInteger(d) || d < 1 || d > dim) { toast('Dia inválido para este mês.'); return; }
  if (!validHolidayMode(mode)) return;
  state.holidays = state.holidays || {};
  state.holidays[dayKey(y, m, d)] = { n: name, mode };
  $('#holDay').value = ''; $('#holName').value = '';
  if (picker) picker.value = 'short';
  refreshHolidaySchedule(); renderHolidays();
  toast('Feriado marcado: ' + d + ' de ' + MESES[m - 1] + '.');
}

/* ---------- backup ---------- */
function exportBackup() {
  const data = JSON.stringify({ app: 'escala-olindense', rev: state.rev || 7, exportedAt: new Date().toISOString(), state }, null, 2);
  const blob = new Blob([data], { type: 'application/json' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = 'escala-olindense-backup-' + state.month + '.json';
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 4000);
  toast('Backup baixado. Guarde este arquivo.');
}
function importBackupFile(file) {
  const rd = new FileReader();
  rd.onload = () => {
    try {
      const payload = JSON.parse(rd.result);
      const st = payload && payload.state;
      if (!st || !Array.isArray(st.employees) || !Array.isArray(st.shifts)) throw new Error('bad');
      if (!confirm('Importar o backup? Isso substitui tudo o que está neste aparelho.')) return;
      localStorage.setItem(LS_KEY, JSON.stringify(st));
      location.reload();
    } catch (err) { toast('Arquivo inválido, não é um backup da escala.'); }
  };
  rd.readAsText(file);
}

/* ---------- cobertura mínima ---------- */
function renderCoverage() {
  const rules = state.coverage || [];
  $('#coverList').innerHTML = rules.length ? rules.map(r => `<div class="cover-row">
    <span><strong>${esc(ruleLabel(r))}</strong> • ${PERIODS[r.period].toLowerCase()}${r.role === 'Caixa' && r.period === 'tarde' ? ' (pico 17h–18h)' : ''} • mínimo <strong>${r.min}</strong></span>
    <button class="mini-btn danger" data-covdel="${r.id}">✕</button></div>`).join('')
    : '<p class="gen-label">Sem regra de cobertura. Adicione abaixo.</p>';
  const sr = sunRules();
  $('#coverList').innerHTML += `<div class="gen-label" style="margin:12px 0 6px"><strong>Domingo</strong> (cada pessoa conta numa vaga só)</div>` +
    sr.roles.map(x => `<div class="cover-row"><span><strong>${esc(SUN_LABEL[x.role] || x.role)}</strong> • mínimo</span>
    <input type="number" min="0" max="20" inputmode="numeric" value="${x.min}" data-sunrole="${esc(x.role)}" style="width:64px;margin:0" aria-label="Domingo ${esc(x.role)}"></div>`).join('') +
    `<div class="cover-row"><span><strong>pessoas no total</strong> • mínimo</span>
    <input type="number" min="0" max="40" inputmode="numeric" value="${sr.total}" data-suntotal="1" style="width:64px;margin:0" aria-label="Domingo total de pessoas"></div>`;
  const custom = [...new Set(state.employees.flatMap(e => e.roles))].filter(r => !ROLES.includes(r));
  $('#coverRole').innerHTML = [...ROLES, ...custom].map(r => `<option value="${esc(r)}">${esc(r)}</option>`).join('');
}
function addCoverRule() {
  const role = $('#coverRole').value;
  const period = $('#coverPeriod').value;
  const min = Math.max(1, Math.round(Number($('#coverMin').value) || 1));
  if (!role) return;
  state.coverage = state.coverage || [];
  const existing = state.coverage.find(r => r.role === role && r.period === period && !r.also);
  if (existing) existing.min = min; else state.coverage.push({ id: uid(), role, period, min });
  save(); renderCoverage(); renderSummary();
  toast('Cobertura salva: ' + role + ' de ' + PERIODS[period].toLowerCase() + ', mínimo ' + min + '.');
}

/* ---------- compartilhar (link com a escala dentro) ---------- */
function b64urlEncode(str) {
  const bytes = new TextEncoder().encode(str);
  let bin = '';
  bytes.forEach(b => { bin += String.fromCharCode(b); });
  return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}
function b64urlDecode(s) {
  s = s.replace(/-/g, '+').replace(/_/g, '/');
  const bin = atob(s);
  const bytes = Uint8Array.from(bin, c => c.charCodeAt(0));
  return new TextDecoder().decode(bytes);
}
function buildSharePayload() {
  const { y, m } = monthParts();
  const dim = daysInMonth(y, m);
  const sched = monthSched();
  const sh = state.shifts.map(s => [s.name, s.short, s.start, s.end, s.pause || 0, s.color, s.text, periodOf(s)]);
  const holMap = {};
  for (let d = 1; d <= dim; d++) { const h = holidayInfo(y, m, d); if (h) holMap[d] = [h.name, h.mode === 'closed' ? 2 : h.mode === 'short' ? 1 : 0]; }
  const tm = state.employees.map(e => {
    const row = sched[e.id] || {};
    let codes = '';
    for (let d = 1; d <= dim; d++) {
      const sid = visibleSid(row, y, m, d);
      if (!sid) codes += '.';
      else if (sid === 'folga') codes += 'F';
      else if (sid === 'ferias') codes += 'E';
      else { const i = state.shifts.findIndex(s => s.id === sid); codes += i < 0 ? '.' : i.toString(36); }
    }
    return { n: e.name, r: rolesText(e), d: codes };
  });
  return { v: 1, m: state.month, ts: Date.now(), sh, h: holMap, tm };
}
function shareLink(pIdx) {
  const base = location.origin + location.pathname;
  let h = '#e=' + b64urlEncode(JSON.stringify(buildSharePayload()));
  if (pIdx != null) h += '&p=' + pIdx;
  return base + h;
}
function openShare() {
  if (!Object.keys(monthSched()).length) { toast('Gere a escala primeiro.'); return; }
  $('#shareAll').dataset.link = shareLink(null);
  $('#shareList').innerHTML = state.employees.map((e, i) => `<div class="cover-row">
    <span><strong>${esc(e.name)}</strong></span>
    <button class="mini-btn" data-shcopy="${i}">Copiar link</button></div>`).join('');
  $('#shareBackdrop').hidden = false;
}
function parseShareHash() {
  const h = location.hash || '';
  const mt = h.match(/#e=([A-Za-z0-9\-_]+)(?:&p=(\d+))?/);
  if (!mt) return null;
  try { return { data: JSON.parse(b64urlDecode(mt[1])), p: mt[2] != null ? Number(mt[2]) : null }; }
  catch (e) { return null; }
}
function renderSharedView(data, pIdx) {
  document.title = 'Escala • Mercadinho Olindense';
  $('#main').style.display = 'none';
  const nav = $('.bottom-nav'); if (nav) nav.style.display = 'none';
  const mq = $('.marquee'); if (mq) mq.style.display = 'none';
  const [y, m] = data.m.split('-').map(Number);
  const dim = daysInMonth(y, m);
  const shifts = data.sh.map(a => ({ name: a[0], short: a[1], start: a[2], end: a[3], pause: a[4], color: a[5], text: a[6], period: a[7] }));
  const holInfo = d => {
    const v = (data.h || {})[d];
    if (v == null || v === '') return null;
    if (typeof v === 'string') return { name: v, mode: 'short' };
    return { name: v[0], mode: v[1] === 2 ? 'closed' : v[1] ? 'short' : 'full' };
  };
  const hText = (sh, d) => holInfo(d)?.mode === 'short' ? '7h20–13h' : fmtHour(sh.start) + '–' + fmtHour(sh.end);
  const hHours = (sh, d) => {
    const h = holInfo(d);
    if (h?.mode === 'short') return 5 + 40 / 60;
    const [h1, m1] = sh.start.split(':').map(Number);
    const [h2, m2] = sh.end.split(':').map(Number);
    let mins = (h2 * 60 + m2) - (h1 * 60 + m1);
    if (mins <= 0) mins += 24 * 60;
    return Math.max(0, mins - (sh.pause || 0)) / 60;
  };
  const cellOf = (t, d) => {
    const c = (t.d || '')[d - 1] || '.';
    if (holInfo(d)?.mode === 'closed' && c !== 'E') return CLOSED_SHIFT;
    if (c === '.') return null;
    if (c === 'F') return { special: true, name: 'Folga', short: '—', color: '#EFE3CB', text: '#8a7a5a' };
    if (c === 'E') return { special: true, name: 'Férias', short: 'FE', color: '#5C060B', text: '#FFC55B' };
    return shifts[parseInt(c, 36)] || null;
  };
  let html = `<div class="month-title" style="text-align:center;margin:18px 0 6px"><h1>${esc(MESES[m - 1])} de ${y}</h1>
    <div class="psub" style="color:#8a7a5a;font-size:13px">escala compartilhada • ${data.tm.length} pessoas • só leitura</div></div>`;
  html += '<div class="grid-wrap"><table class="escala"><thead><tr><th class="l" style="position:sticky;left:0">Equipe</th>';
  for (let d = 1; d <= dim; d++) {
    const wd = weekday(y, m, d);
    const hi = holInfo(d);
    html += `<th class="${wd === 0 ? 'sunday' : ''}${hi ? ' holiday' : ''}"${hi ? ` title="${esc(hi.name)} • ${HOLIDAY_LABEL[hi.mode]}"` : ''}>${DLET[wd]}<span class="dnum">${d}${hi ? ' ✦' : ''}</span></th>`;
  }
  html += '</tr></thead><tbody>';
  data.tm.forEach((t, i) => {
    html += `<tr data-sperson="${i}" style="cursor:pointer"><th><span class="ename">${esc(t.n)}</span><span class="erole">${esc(t.r)}</span></th>`;
    for (let d = 1; d <= dim; d++) {
      const sh = cellOf(t, d);
      const wd = weekday(y, m, d);
      if (sh) html += `<td class="${wd === 0 ? 'sunday' : ''}"><div class="cell" style="background:${sh.color};color:${sh.text}">${esc(sh.short)}</div></td>`;
      else html += `<td class="empty ${wd === 0 ? 'sunday' : ''}"><div class="cell"></div></td>`;
    }
    html += '</tr>';
  });
  html += '</tbody></table></div>';
  html += '<p class="hint">Toque no nome de alguém para ver só a escala dela.</p><div id="sharedDetail"></div>';
  const el = $('#sharedView');
  el.innerHTML = html;
  el.hidden = false;
  function detail(i) {
    const t = data.tm[i];
    if (!t) return;
    let dt = `<div class="card" style="margin-top:14px"><div class="card-info"><div class="t1">${esc(t.n)}</div><div class="t2">${esc(t.r)}</div><div class="t2" id="sdLines">`;
    const offs = [];
    let hours = 0, lines = '';
    for (let d = 1; d <= dim; d++) {
      const sh = cellOf(t, d);
      if (!sh) continue;
      const dw = DNAME[weekday(y, m, d)].slice(0, 3);
      const dd = String(d).padStart(2, '0') + '/' + String(m).padStart(2, '0');
      if (sh.special) { if (sh.name === 'Folga') offs.push(d); else lines += `${dw} ${dd} — ${esc(sh.name)}<br>`; continue; }
      hours += hHours(sh, d);
      lines += `${dw} ${dd} — ${esc(sh.name)} (${hText(sh, d)})${holInfo(d) ? ' • feriado, ' + HOLIDAY_LABEL[holInfo(d).mode].toLowerCase() : ''}<br>`;
    }
    dt += lines;
    if (offs.length) dt += `<strong>Folgas:</strong> ${offs.join(', ')}<br>`;
    dt += `<strong>Total:</strong> ${Math.round(hours * 10) / 10}h no mês</div></div></div>`;
    $('#sharedDetail').innerHTML = dt;
    $$('#sharedView [data-sperson]').forEach(tr => tr.style.background = Number(tr.dataset.sperson) === i ? '#fff3d9' : '');
  }
  el.addEventListener('click', ev => {
    const tr = ev.target.closest('[data-sperson]');
    if (tr) detail(Number(tr.dataset.sperson));
  });
  if (pIdx != null && data.tm[pIdx]) { detail(pIdx); setTimeout(() => $('#sharedDetail').scrollIntoView(), 300); }
}

/* ---------- nav ---------- */
function switchView(v) {
  $$('.view').forEach(el => el.classList.toggle('active', el.id === 'view-' + v));
  $$('.nav-btn').forEach(el => el.classList.toggle('active', el.dataset.view === v));
  if (v === 'resumo') renderSummary();
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

/* ---------- month nav ---------- */
function moveMonth(delta) {
  let { y, m } = monthParts();
  m += delta;
  if (m < 1) { m = 12; y--; }
  if (m > 12) { m = 1; y++; }
  state.month = monthKey(y, m);
  save();
  renderMonth();
}

/* ---------- install / pwa ---------- */
let deferredPrompt = null;
window.addEventListener('beforeinstallprompt', e => {
  e.preventDefault();
  deferredPrompt = e;
  $('#installBtn').hidden = false;
});
$('#installBtn').addEventListener('click', async () => {
  if (deferredPrompt) {
    deferredPrompt.prompt();
    await deferredPrompt.userChoice;
    deferredPrompt = null;
    $('#installBtn').hidden = true;
  } else {
    $('#iosBackdrop').hidden = false;
  }
});
if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => navigator.serviceWorker.register('./sw.js').catch(() => {}));
}

/* ---------- login ---------- */
const LOGIN_HASH = 'fd934215ec5e4474802d320d3ae3abfd83b9da0023c14cb6c25f73010b3f4de7'; // sha256('usuario:senha')
async function sha256Hex(text) {
  const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text));
  return [...new Uint8Array(buf)].map(b => b.toString(16).padStart(2, '0')).join('');
}
function setupLogin(onOk) {
  $('#loginGate').hidden = false;
  setTimeout(() => { const i = $('#loginUser'); if (i) i.focus(); }, 1150);
  $('#loginCard').addEventListener('submit', async ev => {
    ev.preventDefault();
    const u = $('#loginUser').value.trim().toLowerCase();
    const p = $('#loginPass').value;
    const h = await sha256Hex(u + ':' + p);
    if (h === LOGIN_HASH) {
      localStorage.setItem(AUTH_KEY, '1'); mirrorState();
      $('#loginGate').hidden = true;
      onOk();
    } else {
      $('#loginErr').textContent = 'Usuário ou senha errados. Tente de novo.';
      const card = $('#loginCard');
      card.classList.remove('shake'); void card.offsetWidth; card.classList.add('shake');
      $('#loginPass').value = '';
      $('#loginPass').focus();
    }
  });
}

/* ---------- events ---------- */
document.addEventListener('DOMContentLoaded', () => {
  // loader
  setTimeout(() => $('#loader').classList.add('done'), 1100);
  setTimeout(() => $('#loader').remove(), 2000);

  // link compartilhado (#e=...): modo só leitura, sem edição
  const shared = parseShareHash();
  if (shared) {
    renderSharedView(shared.data, shared.p);
    return;
  }

  // portão de login: a equipe abre os links compartilhados sem senha (branch acima);
  // quem edita a escala entra com usuário e senha
  restoreP.then(() => {
    if (!idbReady) return; // recarregando com dados restaurados
    if (localStorage.getItem(AUTH_KEY) === '1') initApp();
    else setupLogin(initApp);
  });
});

function initApp() {
  renderMonth();
  renderRoles();
  renderEmployeeFixedOff();
  renderSwatches();
  renderShifts();

  // iOS install hint (once)
  const isIOS = /iphone|ipad|ipod/i.test(navigator.userAgent);
  const standalone = window.matchMedia('(display-mode: standalone)').matches || navigator.standalone;
  if (isIOS && !standalone && !localStorage.getItem('escalaOlindense.iosHint')) {
    setTimeout(() => { $('#iosBackdrop').hidden = false; localStorage.setItem('escalaOlindense.iosHint', '1'); }, 2600);
  }

  $$('.nav-btn').forEach(b => b.addEventListener('click', () => switchView(b.dataset.view)));
  $('#prevMonth').addEventListener('click', () => moveMonth(-1));
  $('#nextMonth').addEventListener('click', () => moveMonth(1));
  $('#todayBtn').addEventListener('click', () => {
    const t = new Date();
    state.month = monthKey(t.getFullYear(), t.getMonth() + 1);
    save(); renderMonth();
  });

  $('#escalaTable').addEventListener('click', ev => {
    const td = ev.target.closest('td[data-emp]');
    if (td) openSheet(td.dataset.emp, Number(td.dataset.day));
  });

  $('#sheetOptions').addEventListener('click', ev => {
    const btn = ev.target.closest('.opt');
    if (!btn || !sheetCtx) return;
    const sid = btn.dataset.sid;
    const sched = state.schedule[state.month] = state.schedule[state.month] || {};
    const row = sched[sheetCtx.empId] = sched[sheetCtx.empId] || {};
    if (sid) row[sheetCtx.day] = sid; else delete row[sheetCtx.day];
    save(); closeSheet(); renderGrid(); renderSummary(); renderTeam();
  });
  $('#sheetBackdrop').addEventListener('click', ev => { if (ev.target === ev.currentTarget) closeSheet(); });

  // equipe
  $('#empForm').addEventListener('submit', ev => {
    ev.preventDefault();
    const name = $('#empName').value.trim();
    if (!name) return;
    const roles = $$('#empRoles input:checked').map(i => i.value);
    const cr = $('#empRoleCustom').value.trim();
    if (cr) roles.push(cr);
    const pv = $('#empPeriod').value;
    const periods = pv ? pv.split(',') : [];
    const extra = [];
    if ($('#empExtra').checked && pv === 'tarde') extra.push('manha');
    if ($('#empExtra').checked && pv === 'manha') extra.push('tarde');
    const pr = $('#empPause').value.trim();
    const pauseVal = pr === '' ? null : Math.max(0, Math.round(Number(pr)) || 0);
    const rule = $('#empSundayRule').value;
    const sundayRule = employeeSundayTarget(rule) !== null ? rule : null;
    const fixedOff = $$('#empFixedOff input:checked').map(i => Number(i.value));
    if (editingEmp) {
      const e = state.employees.find(x => x.id === editingEmp);
      if (e) Object.assign(e, { name, roles, periods, extra, pause: pauseVal, sundayRule, fixedOff });
      toast(name + ' atualizado(a).');
    } else {
      state.employees.push({ id: uid(), name, roles, periods, extra, note: '', pause: pauseVal, sundayRule, fixedOff });
      toast(name + ' entrou para a equipe.');
    }
    save();
    resetEmpForm();
    renderTeam(); renderGrid(); renderSummary();
  });
  $('#empCancel').addEventListener('click', resetEmpForm);
  $('#empList').addEventListener('click', ev => {
    const btn = ev.target.closest('[data-act]');
    if (!btn) return;
    const id = btn.dataset.id;
    const e = state.employees.find(x => x.id === id);
    if (!e) return;
    if (btn.dataset.act === 'del-emp') {
      if (!confirm(`Tirar ${e.name} da equipe? A escala dele(a) sai junto.`)) return;
      state.employees = state.employees.filter(x => x.id !== id);
      for (const mk of Object.keys(state.schedule)) delete state.schedule[mk][id];
      save(); renderRoles(); renderTeam(); renderGrid(); renderSummary();
      toast(e.name + ' saiu da equipe.');
    } else if (btn.dataset.act === 'edit-emp') {
      editingEmp = id;
      renderRoles();
      $('#empName').value = e.name;
      $('#empPeriod').value = e.periods.join(',');
      $('#empPause').value = e.pause != null ? e.pause : '';
      $('#empSundayRule').value = employeeSundayTarget(e.sundayRule) !== null ? e.sundayRule : '';
      renderEmployeeFixedOff(e.fixedOff || []);
      $('#empExtra').checked = !!(e.extra && e.extra.length);
      $('#empSubmit').textContent = 'Salvar alterações';
      $('#empCancel').hidden = false;
      $('#empForm').scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  });

  // turnos
  $('#swatches').addEventListener('click', ev => {
    const sw = ev.target.closest('.swatch');
    if (!sw) return;
    pickedColor = sw.dataset.c;
    renderSwatches();
  });
  $('#shiftForm').addEventListener('submit', ev => {
    ev.preventDefault();
    const name = $('#shiftName').value.trim();
    const short = $('#shiftShort').value.trim().toUpperCase();
    if (!name || !short) return;
    state.shifts.push({
      id: uid(), name, short,
      start: $('#shiftStart').value, end: $('#shiftEnd').value,
      pause: Number($('#shiftPause').value) || 0, period: $('#shiftPeriod').value,
      color: pickedColor, text: textOn(pickedColor),
    });
    save();
    $('#shiftName').value = ''; $('#shiftShort').value = '';
    renderShifts(); renderLegend(); renderGrid(); renderSummary();
    toast('Turno "' + name + '" criado.');
  });
  $('#shiftList').addEventListener('click', ev => {
    const btn = ev.target.closest('[data-act]');
    if (!btn) return;
    const s = state.shifts.find(x => x.id === btn.dataset.id);
    if (!s) return;
    if (btn.dataset.act === 'del-shift') {
      if (!confirm(`Apagar o turno "${s.name}"? Os dias com ele ficam vazios.`)) return;
      state.shifts = state.shifts.filter(x => x.id !== s.id);
      for (const mk of Object.keys(state.schedule))
        for (const emp of Object.keys(state.schedule[mk])) {
          const row = state.schedule[mk][emp];
          for (const d of Object.keys(row)) if (row[d] === s.id) delete row[d];
        }
      save(); renderShifts(); renderLegend(); renderGrid(); renderSummary();
    } else if (btn.dataset.act === 'edit-shift') {
      const name = prompt('Nome do turno:', s.name);
      if (name === null) return;
      const start = prompt('Início (hh:mm):', s.start);
      if (start === null) return;
      const end = prompt('Fim (hh:mm):', s.end);
      if (end === null) return;
      s.name = name.trim() || s.name;
      if (/^\d{2}:\d{2}$/.test(start)) s.start = start;
      if (/^\d{2}:\d{2}$/.test(end)) s.end = end;
      save(); renderShifts(); renderLegend(); renderGrid(); renderSummary();
    }
  });

  // generate
  $('#genBtn').addEventListener('click', openGen);
  $('#genRun').addEventListener('click', () => runGen());
  $('#regenBtn').addEventListener('click', () => {
    if (!lastGen) { openGen(); return; }
    runGen(true);
  });
  $('#clearBtn').addEventListener('click', () => {
    const sched = monthSched();
    if (!Object.keys(sched).length) { toast('A escala de ' + monthLabel(state.month) + ' já está vazia.'); return; }
    if (!confirm('Limpar toda a escala de ' + monthLabel(state.month) + '? Uma cópia fica guardada no Histórico.')) return;
    pushHistory('Antes de limpar (com seus ajustes)', sched);
    state.schedule[state.month] = {};
    save(); renderMonth();
    toast('Escala limpa. A versão anterior está no Histórico.');
  });
  $('#histBtn').addEventListener('click', openHistory);
  $('#histList').addEventListener('click', histClick);
  $('#histClose').addEventListener('click', () => { $('#histBackdrop').hidden = true; });
  $('#histBackdrop').addEventListener('click', ev => { if (ev.target === ev.currentTarget) ev.currentTarget.hidden = true; });
  $('#genCancel').addEventListener('click', () => { $('#genBackdrop').hidden = true; });
  $('#genBackdrop').addEventListener('click', ev => { if (ev.target === ev.currentTarget) ev.currentTarget.hidden = true; });

  // escala individual
  $('#personBtn').addEventListener('click', openPerson);
  $('#personList').addEventListener('click', ev => {
    const b = ev.target.closest('[data-pcopy]');
    if (!b) return;
    const e = state.employees.find(x => x.id === b.dataset.pcopy);
    if (!e) return;
    writeClipboard(personText(e), 'Escala de ' + e.name + ' copiada. Cole no privado dela.');
    $('#personBackdrop').hidden = true;
  });
  $('#personClose').addEventListener('click', () => { $('#personBackdrop').hidden = true; });
  $('#personBackdrop').addEventListener('click', ev => { if (ev.target === ev.currentTarget) ev.currentTarget.hidden = true; });

  // feriados
  $('#holidayBtn').addEventListener('click', openHolidays);
  $('#holList').addEventListener('click', holidayClick);
  $('#holList').addEventListener('change', holidayChange);
  $('#holAdd').addEventListener('click', addHoliday);
  $('#holidayClose').addEventListener('click', () => { $('#holidayBackdrop').hidden = true; });
  $('#holidayBackdrop').addEventListener('click', ev => { if (ev.target === ev.currentTarget) ev.currentTarget.hidden = true; });

  // backup
  $('#backupBtn').addEventListener('click', exportBackup);
  $('#logoutBtn').addEventListener('click', () => { if (confirm('Sair? Vai pedir a senha de novo neste aparelho. A escala e os dados continuam salvos.')) logout(); });
  $('#restoreBtn').addEventListener('click', () => $('#importFile').click());
  $('#importFile').addEventListener('change', ev => {
    if (ev.target.files && ev.target.files[0]) importBackupFile(ev.target.files[0]);
    ev.target.value = '';
  });

  // cobertura mínima
  $('#coverAdd').addEventListener('click', addCoverRule);
  $('#coverList').addEventListener('change', ev => {
    const i = ev.target.closest('[data-sunrole],[data-suntotal]');
    if (!i) return;
    state.sunday = state.sunday || JSON.parse(JSON.stringify(SUNDAY_DEFAULT));
    const v = Math.max(0, Math.round(Number(i.value) || 0));
    if (i.dataset.suntotal) state.sunday.total = v;
    else { const x = state.sunday.roles.find(r => r.role === i.dataset.sunrole); if (x) x.min = v; }
    save(); renderSummary(); toast('Regra de domingo salva.');
  });
  $('#coverList').addEventListener('click', ev => {
    const b = ev.target.closest('[data-covdel]');
    if (!b) return;
    state.coverage = (state.coverage || []).filter(r => r.id !== b.dataset.covdel);
    save(); renderCoverage(); renderSummary();
  });

  // compartilhar
  $('#shareBtn').addEventListener('click', openShare);
  $('#shareAll').addEventListener('click', ev => { writeClipboard(ev.currentTarget.dataset.link, 'Link da escala copiado. Cole no grupo da equipe.'); });
  $('#shareList').addEventListener('click', ev => {
    const b = ev.target.closest('[data-shcopy]');
    if (!b) return;
    const i = Number(b.dataset.shcopy);
    const e = state.employees[i];
    writeClipboard(shareLink(i), 'Link da escala de ' + (e ? e.name : '') + ' copiado.');
  });
  $('#shareClose').addEventListener('click', () => { $('#shareBackdrop').hidden = true; });
  $('#shareBackdrop').addEventListener('click', ev => { if (ev.target === ev.currentTarget) ev.currentTarget.hidden = true; });

  // copy / print
  $('#copyBtn').addEventListener('click', copySchedule);
  $('#printBtn').addEventListener('click', printSchedule);

  // ios modal
  $('#iosOk').addEventListener('click', () => { $('#iosBackdrop').hidden = true; });
  $('#iosBackdrop').addEventListener('click', ev => { if (ev.target === ev.currentTarget) ev.currentTarget.hidden = true; });
  }
