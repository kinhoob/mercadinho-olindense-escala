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

/* ---------- equipe real (periods: vazio = qualquer turno) ---------- */
const TEAM = [
  ['Ana Laurindo',  ['Seção', 'Embalagem'], ['integral'], [], 'Vem de manhã, almoço longo (3h) e sai no fechamento', null, 180],
  ['Ana Etelvino',  ['Caixa', 'Gerente', 'Embalagem'], []],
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
    month: monthKey(now.getFullYear(), now.getMonth() + 1),
  };
}
function uid() { return Math.random().toString(36).slice(2, 9); }
function monthKey(y, m) { return y + '-' + String(m).padStart(2, '0'); }
function load() {
  try { const s = JSON.parse(localStorage.getItem(LS_KEY)); return s && s.employees ? s : null; }
  catch (e) { return null; }
}
function save() { localStorage.setItem(LS_KEY, JSON.stringify(state)); }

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
// dias de folga forçados por viagem neste mês (inclui o que vem do fim do mês anterior)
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
function hoursOf(sh, e) {
  const [h1, m1] = sh.start.split(':').map(Number);
  const [h2, m2] = sh.end.split(':').map(Number);
  let mins = (h2 * 60 + m2) - (h1 * 60 + m1);
  if (mins <= 0) mins += 24 * 60;
  const p = (sh.pause && e && e.pause != null) ? e.pause : (sh.pause || 0);
  return Math.max(0, mins - p) / 60;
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
    html += `<th class="${wd === 0 ? 'sunday' : ''}">${DLET[wd]}<span class="dnum">${d}</span></th>`;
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
      const sid = row[d];
      const sh = sid ? shiftById(sid) : null;
      const isToday = isThisMonth && d === today.getDate();
      if (sh) {
        const bad = !sh.special && !permitted(e, sh);
        html += `<td class="${wd === 0 ? 'sunday' : ''}" data-emp="${e.id}" data-day="${d}" title="${esc(sh.name)}">
          <div class="cell" style="background:${sh.color};color:${sh.text};${isToday ? 'outline:3px solid #2B0A0C;outline-offset:-3px;' : ''}${bad ? 'box-shadow:inset 0 0 0 3px #fff, inset 0 0 0 5px #D00000;' : ''}">${esc(sh.short)}</div></td>`;
      } else {
        html += `<td class="empty ${wd === 0 ? 'sunday' : ''}" data-emp="${e.id}" data-day="${d}">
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
  $('#legend').innerHTML = html;
}

/* ---------- sheet: pick shift ---------- */
let sheetCtx = null;
function openSheet(empId, day) {
  const e = state.employees.find(x => x.id === empId);
  if (!e) return;
  sheetCtx = { empId, day };
  const { y, m } = monthParts();
  $('#sheetTitle').textContent = `${e.name} • ${DNAME[weekday(y, m, day)]} ${day}/${String(m).padStart(2, '0')}`;
  let html = '';
  for (const s of allShiftTypes()) {
    const off = !s.special && !permitted(e, s);
    const sub0 = s.special ? (s.id === 'folga' ? 'dia de descanso' : 'período de férias')
                          : `${fmtHour(s.start)} às ${fmtHour(s.end)} • ${hoursOf(s, e)}h`;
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
function renderRoles() {
  const custom = [...new Set(state.employees.flatMap(e => e.roles))].filter(r => !ROLES.includes(r));
  const sel = editingEmp ? (state.employees.find(x => x.id === editingEmp) || { roles: [] }).roles : [];
  $('#empRoles').innerHTML = [...ROLES, ...custom].map(r =>
    `<label class="rchip"><input type="checkbox" value="${esc(r)}" ${sel.includes(r) ? 'checked' : ''}><span>${esc(r)}</span></label>`).join('');
}
function renderTeam() {
  const sched = monthSched();
  const list = $('#empList');
  if (!state.employees.length) {
    list.innerHTML = '<div class="card"><div class="card-info"><div class="t1">Ninguém por aqui ainda</div><div class="t2">Adicione o primeiro funcionário acima.</div></div></div>';
    return;
  }
  list.innerHTML = state.employees.map(e => {
    const worked = Object.values(sched[e.id] || {}).filter(v => v && v !== 'folga' && v !== 'ferias').length;
    return `<div class="card person-card">
      <div class="avatar">${esc(e.name[0] || '?').toUpperCase()}</div>
      <div class="card-info"><div class="t1">${esc(e.name)}</div><div class="t2">${esc(rolesText(e))}</div>
      <div class="t2">Disponível: ${esc(availText(e))}${e.pause != null ? ' • almoço ' + esc(fmtPause(e.pause)) : ''} • ${worked} dias neste mês</div>${e.note ? `<div class="t2 enote">${esc(e.note)}</div>` : ''}</div>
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
  const sundays = [];
  for (let d = 1; d <= dim; d++) if (weekday(y, m, d) === 0) sundays.push(d);

  const cards = state.employees.map(e => {
    const row = sched[e.id] || {};
    let worked = 0, folgas = 0, ferias = 0, hours = 0;
    let sunWork = 0, sunOff = 0;
    const workDays = [];
    for (let d = 1; d <= dim; d++) {
      const sid = row[d];
      if (!sid) continue;
      if (sid === 'folga') { folgas++; if (weekday(y, m, d) === 0) sunOff++; }
      else if (sid === 'ferias') ferias++;
      else {
        const sh = shiftById(sid);
        if (sh) { worked++; hours += hoursOf(sh, e); workDays.push(d); if (weekday(y, m, d) === 0) sunWork++; }
      }
    }
    // warnings: week without folga
    weeks.forEach((wk, i) => {
      let hasOff = false;
      for (let d = wk.start; d <= wk.end; d++) if (row[d] === 'folga' || row[d] === 'ferias') { hasOff = true; break; }
      if (!hasOff && wk.end - wk.start >= 3 && Object.keys(row).length)
        warns.push(`${e.name} fica sem folga na semana de ${wk.start} a ${wk.end}.`);
    });
    // warnings: fora da disponibilidade
    const outDays = [];
    for (let d = 1; d <= dim; d++) { const sh = row[d] ? shiftById(row[d]) : null; if (sh && !sh.special && !permitted(e, sh)) outDays.push(d); }
    if (outDays.length) warns.push(`${e.name} está em turno fora da disponibilidade (${availText(e)}) nos dias ${outDays.join(', ')}.`);
    // warnings: streak > 6
    let streak = 0, best = 0;
    for (let d = 1; d <= dim; d++) {
      const sid = row[d];
      if (sid && sid !== 'folga' && sid !== 'ferias') { streak++; best = Math.max(best, streak); }
      else streak = 0;
    }
    if (best > 6) warns.push(`${e.name} tem ${best} dias seguidos de trabalho.`);
    // warnings: weekly hours > 44
    weeks.forEach(wk => {
      let h = 0;
      for (let d = wk.start; d <= wk.end; d++) {
        const sid = row[d];
        if (sid && sid !== 'folga' && sid !== 'ferias') { const sh = shiftById(sid); if (sh) h += hoursOf(sh, e); }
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
          <span class="stat">dom: ${sunWork} trabalha / ${sunOff} folga</span>
        </div></div></div>`;
  }).join('');

  // coverage warnings
  for (let d = 1; d <= dim; d++) {
    let on = 0;
    for (const e of state.employees) {
      const sid = (sched[e.id] || {})[d];
      if (sid && sid !== 'folga' && sid !== 'ferias') on++;
    }
    const anySet = state.employees.some(e => (sched[e.id] || {})[d]);
    if (anySet && on === 0) warns.push(`Dia ${d}: ninguém trabalha, todo mundo de folga.`);
  }

  // coverage by role
  for (const role of COVER_ROLES) {
    const holes = [];
    for (let d = 1; d <= dim; d++) {
      const anySet = state.employees.some(e => (sched[e.id] || {})[d]);
      if (!anySet) continue;
      const people = state.employees.filter(e => e.roles.includes(role));
      if (!people.length) break;
      const on = people.some(e => { const sid = (sched[e.id] || {})[d]; return sid && sid !== 'folga' && sid !== 'ferias'; });
      if (!on) holes.push(d);
    }
    if (holes.length) warns.push(`Sem ${role} nos dias ${holes.join(', ')}.`);
  }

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
let genPattern = '5x2';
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
function runGen(again) {
  const redo = again === true && lastGen;
  const shiftIds = redo ? lastGen.shiftIds : $$('#genShifts input:checked').map(i => i.value);
  if (!shiftIds.length) { toast('Escolha pelo menos um turno.'); return; }
  const { y, m } = monthParts();
  const dim = daysInMonth(y, m);
  const weeks = weeksOfMonth(y, m);
  const sundayRot = redo ? lastGen.sundayRot : $('#genSunday').checked;
  const overwrite = redo ? true : $('#genOverwrite').checked;
  if (redo) genPattern = lastGen.pattern;
  lastGen = { shiftIds, sundayRot, pattern: genPattern };
  const seed = Math.floor(Math.random() * 1e9);
  const rnd = mulberry(seed);
  const gShift = Math.floor(rnd() * 7);
  const prev = state.schedule[state.month];
  if (prev && Object.keys(prev).length) {
    const h = state.history.filter(x => x.month === state.month).pop();
    if (!h || JSON.stringify(h.schedule) !== JSON.stringify(prev)) pushHistory('Antes de gerar de novo (com seus ajustes)', prev);
  }
  const old = state.schedule[state.month] || {};
  const n = Math.max(1, state.employees.length);
  const out = {};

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
    let pool = shiftIds.map(id => state.shifts.find(s => s.id === id)).filter(s => s && okShift(e, s));
    if (!pool.length) pool = state.shifts.filter(s => okShift(e, s));
    if (!pool.length) { skipped.push(e.name); out[e.id] = map; return; }
    weeks.forEach((wk, wi) => {
      const need = genPattern === '5x2' ? 2 : 1;
      const days = [];
      for (let d = wk.start; d <= wk.end; d++) days.push(d);
      let off1 = (gi + wi + (i % 2) + gShift) % 7;
      if (sundayRot && (wi + gi) % Math.max(2, Math.ceil(n / 4)) === 0) off1 = 0;
      const fo = e.fixedOff || [];
      const offs = fo.length >= need ? [] : [off1];
      if (!fo.length && need === 2) offs.push((off1 + 3) % 7);
      days.forEach(d => {
        if (!overwrite && map[d]) return;
        const wd = weekday(y, m, d);
        if (fo.includes(wd) || (offs.includes(wd) && offs.length <= days.length)) map[d] = 'folga';
        else map[d] = pool[(poolOff[e.id] + wi) % pool.length].id;
      });
    });
    if (e.travel) {
      const tp = travelPlan(e, y, m);
      const offWeeks = new Set(tp.off.map(d => weeks.findIndex(w => d >= w.start && d <= w.end)));
      // semanas com folga de viagem: as outras folgas viram trabalho
      weeks.forEach((wk, wi) => {
        if (!offWeeks.has(wi)) return;
        for (let d = wk.start; d <= wk.end; d++) if (map[d] === 'folga' && !tp.off.includes(d)) map[d] = pool[0].id;
      });
      tp.work.forEach(d => { map[d] = pool[0].id; });
      tp.off.forEach(d => { map[d] = 'folga'; });
    }
    out[e.id] = map;
  });

  state.schedule[state.month] = out;
  pushHistory('Escala gerada', out);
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
    const lines = [];
    let off = 0;
    for (const e of state.employees) {
      const sid = (sched[e.id] || {})[d];
      if (!sid) continue;
      if (sid === 'folga' || sid === 'ferias') { off++; continue; }
      const sh = shiftById(sid);
      if (sh) lines.push(`• ${e.name} — ${sh.name} (${fmtHour(sh.start)}–${fmtHour(sh.end)})`);
    }
    if (!lines.length && !off) continue;
    txt += `\n*${DNAME[weekday(y, m, d)].toUpperCase()} ${String(d).padStart(2, '0')}/${String(m).padStart(2, '0')}*\n`;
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
  html += '<table><thead><tr><th class="l">Equipe</th>';
  for (let d = 1; d <= dim; d++) html += `<th>${DLET[weekday(y, m, d)]}<br>${d}</th>`;
  html += '</tr></thead><tbody>';
  for (const e of state.employees) {
    html += `<tr><td class="l">${esc(e.name)}<br><small>${esc(rolesText(e))}</small></td>`;
    for (let d = 1; d <= dim; d++) {
      const sid = (sched[e.id] || {})[d];
      const sh = sid ? shiftById(sid) : null;
      html += `<td>${sh ? esc(sh.short) : ''}</td>`;
    }
    html += '</tr>';
  }
  html += '</tbody></table><div class="plegend">';
  html += allShiftTypes().map(s => `${esc(s.short)} = ${esc(s.name)}${s.special ? '' : ` (${fmtHour(s.start)}–${fmtHour(s.end)})`}`).join(' &nbsp;•&nbsp; ');
  html += '</div>';
  $('#printArea').innerHTML = html;
  window.print();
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

/* ---------- events ---------- */
document.addEventListener('DOMContentLoaded', () => {
  // loader
  setTimeout(() => $('#loader').classList.add('done'), 1100);
  setTimeout(() => $('#loader').remove(), 2000);

  renderMonth();
  renderRoles();
  renderTeam();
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
    if (editingEmp) {
      const e = state.employees.find(x => x.id === editingEmp);
      if (e) { e.name = name; e.roles = roles; e.periods = periods; e.extra = extra; e.pause = pauseVal; }
      toast(name + ' atualizado(a).');
    } else {
      state.employees.push({ id: uid(), name, roles, periods, extra, note: '', pause: pauseVal });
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
  $('#genPattern').addEventListener('click', ev => {
    const b = ev.target.closest('.seg-btn');
    if (!b) return;
    genPattern = b.dataset.v;
    $$('#genPattern .seg-btn').forEach(x => x.classList.toggle('active', x === b));
  });
  $('#genRun').addEventListener('click', () => runGen());
  $('#regenBtn').addEventListener('click', () => {
    if (!lastGen) { openGen(); return; }
    runGen(true);
  });
  $('#histBtn').addEventListener('click', openHistory);
  $('#histList').addEventListener('click', histClick);
  $('#histClose').addEventListener('click', () => { $('#histBackdrop').hidden = true; });
  $('#histBackdrop').addEventListener('click', ev => { if (ev.target === ev.currentTarget) ev.currentTarget.hidden = true; });
  $('#genCancel').addEventListener('click', () => { $('#genBackdrop').hidden = true; });
  $('#genBackdrop').addEventListener('click', ev => { if (ev.target === ev.currentTarget) ev.currentTarget.hidden = true; });

  // copy / print
  $('#copyBtn').addEventListener('click', copySchedule);
  $('#printBtn').addEventListener('click', printSchedule);

  // ios modal
  $('#iosOk').addEventListener('click', () => { $('#iosBackdrop').hidden = true; });
  $('#iosBackdrop').addEventListener('click', ev => { if (ev.target === ev.currentTarget) ev.currentTarget.hidden = true; });
});

