/* ===== Escala Mercadinho Olindense ===== */
'use strict';

const LS_KEY = 'escalaOlindense.v1';
const $ = s => document.querySelector(s);
const $$ = s => [...document.querySelectorAll(s)];

const DLET = ['D', 'S', 'T', 'Q', 'Q', 'S', 'S'];
const DNAME = ['domingo', 'segunda', 'terça', 'quarta', 'quinta', 'sexta', 'sábado'];
const MESES = ['janeiro','fevereiro','março','abril','maio','junho','julho','agosto','setembro','outubro','novembro','dezembro'];

const SPECIAL = [
  { id: 'folga',  name: 'Folga',  short: '—',  special: true, color: '#EFE3CB', text: '#8a7a5a' },
  { id: 'ferias', name: 'Férias', short: 'FE', special: true, color: '#5C060B', text: '#FFC55B' },
];
const ROLES = ['Caixa', 'Balcão', 'Reposição', 'Açougue', 'Padaria', 'Estoque', 'Frios', 'Gerente'];
const SWATCH_COLORS = ['#FFC55B', '#F0A93B', '#E4572E', '#B5101A', '#7A0A10', '#3D9B6C', '#4A7FD4', '#8A5CB8'];

/* ---------- state ---------- */
function seedState() {
  const now = new Date();
  return {
    employees: [
      { id: uid(), name: 'Sandra', role: 'Caixa' },
      { id: uid(), name: 'Paulo',  role: 'Caixa' },
      { id: uid(), name: 'Lúcia',  role: 'Balcão' },
      { id: uid(), name: 'Jorge',  role: 'Reposição' },
      { id: uid(), name: 'Marta',  role: 'Padaria' },
      { id: uid(), name: 'Rafa',   role: 'Açougue' },
    ],
    shifts: [
      { id: uid(), name: 'Manhã',      short: 'M', start: '07:00', end: '15:00', color: '#FFC55B', text: '#5C060B' },
      { id: uid(), name: 'Tarde',      short: 'T', start: '12:00', end: '20:00', color: '#E4572E', text: '#FFFFFF' },
      { id: uid(), name: 'Fechamento', short: 'F', start: '13:00', end: '21:00', color: '#B5101A', text: '#FFFFFF' },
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

/* ---------- helpers ---------- */
function allShiftTypes() { return [...state.shifts, ...SPECIAL]; }
function shiftById(id) { return allShiftTypes().find(s => s.id === id); }
function monthParts() { const [y, m] = state.month.split('-').map(Number); return { y, m }; }
function daysInMonth(y, m) { return new Date(y, m, 0).getDate(); }
function weekday(y, m, d) { return new Date(y, m - 1, d).getDay(); }
function fmtHour(t) { return t.replace(':', 'h').replace(/h00$/, 'h'); }
function hoursOf(sh) {
  const [h1, m1] = sh.start.split(':').map(Number);
  const [h2, m2] = sh.end.split(':').map(Number);
  let mins = (h2 * 60 + m2) - (h1 * 60 + m1);
  if (mins <= 0) mins += 24 * 60;
  return mins / 60;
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
    html += `<tr><th><span class="ename">${esc(e.name)}</span><span class="erole">${esc(e.role)}</span></th>`;
    const row = (sched[e.id]) || {};
    for (let d = 1; d <= dim; d++) {
      const wd = weekday(y, m, d);
      const sid = row[d];
      const sh = sid ? shiftById(sid) : null;
      const isToday = isThisMonth && d === today.getDate();
      if (sh) {
        html += `<td class="${wd === 0 ? 'sunday' : ''}" data-emp="${e.id}" data-day="${d}" title="${esc(sh.name)}">
          <div class="cell" style="background:${sh.color};color:${sh.text};${isToday ? 'outline:3px solid #2B0A0C;outline-offset:-3px;' : ''}">${esc(sh.short)}</div></td>`;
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
    const sub = s.special ? (s.id === 'folga' ? 'dia de descanso' : 'período de férias')
                          : `${fmtHour(s.start)} às ${fmtHour(s.end)} • ${hoursOf(s)}h`;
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
function renderRoles() {
  const custom = [...new Set(state.employees.map(e => e.role))].filter(r => !ROLES.includes(r));
  $('#empRole').innerHTML =
    [...ROLES, ...custom].map(r => `<option>${esc(r)}</option>`).join('') +
    '<option value="__custom">Outra função…</option>';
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
      <div class="card-info"><div class="t1">${esc(e.name)}</div><div class="t2">${esc(e.role)} • ${worked} dias neste mês</div></div>
      <div class="card-actions">
        <button class="mini-btn" data-act="edit-emp" data-id="${e.id}">Editar</button>
        <button class="mini-btn danger" data-act="del-emp" data-id="${e.id}">✕</button>
      </div></div>`;
  }).join('');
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
      <div class="t2">${fmtHour(s.start)} às ${fmtHour(s.end)} • ${hoursOf(s)}h por dia</div></div>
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
        if (sh) { worked++; hours += hoursOf(sh); workDays.push(d); if (weekday(y, m, d) === 0) sunWork++; }
      }
    }
    // warnings: week without folga
    weeks.forEach((wk, i) => {
      let hasOff = false;
      for (let d = wk.start; d <= wk.end; d++) if (row[d] === 'folga' || row[d] === 'ferias') { hasOff = true; break; }
      if (!hasOff && wk.end - wk.start >= 3 && Object.keys(row).length)
        warns.push(`${e.name} fica sem folga na semana de ${wk.start} a ${wk.end}.`);
    });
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
        if (sid && sid !== 'folga' && sid !== 'ferias') { const sh = shiftById(sid); if (sh) h += hoursOf(sh); }
      }
      if (h > 44) warns.push(`${e.name} passa de 44h na semana de ${wk.start} a ${wk.end} (${Math.round(h * 10) / 10}h).`);
    });

    return `<div class="card person-card">
      <div class="avatar">${esc(e.name[0] || '?').toUpperCase()}</div>
      <div class="card-info"><div class="t1">${esc(e.name)}</div><div class="t2">${esc(e.role)}</div>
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
function runGen() {
  const shiftIds = $$('#genShifts input:checked').map(i => i.value);
  if (!shiftIds.length) { toast('Escolha pelo menos um turno.'); return; }
  const { y, m } = monthParts();
  const dim = daysInMonth(y, m);
  const weeks = weeksOfMonth(y, m);
  const sundayRot = $('#genSunday').checked;
  const overwrite = $('#genOverwrite').checked;
  const old = state.schedule[state.month] || {};
  const n = Math.max(1, state.employees.length);
  const out = {};

  state.employees.forEach((e, i) => {
    const map = overwrite ? {} : { ...(old[e.id] || {}) };
    weeks.forEach((wk, wi) => {
      const need = genPattern === '5x2' ? 2 : 1;
      const days = [];
      for (let d = wk.start; d <= wk.end; d++) days.push(d);
      // choose folga weekdays
      let off1 = (i + wi) % 7;
      if (sundayRot && (wi + i) % Math.max(2, Math.ceil(n / 2)) === 0) off1 = 0;
      const offs = [off1];
      if (need === 2) offs.push((off1 + 3) % 7);
      // assign
      days.forEach(d => {
        if (!overwrite && map[d]) return; // keep manual edits
        const wd = weekday(y, m, d);
        if (offs.includes(wd) && offs.length <= days.length) map[d] = 'folga';
        else map[d] = shiftIds[(i + wi) % shiftIds.length];
      });
    });
    out[e.id] = map;
  });

  state.schedule[state.month] = out;
  save();
  $('#genBackdrop').hidden = true;
  renderMonth();
  toast('Escala gerada. Ajuste o que quiser, dia a dia.');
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
    html += `<tr><td class="l">${esc(e.name)}<br><small>${esc(e.role)}</small></td>`;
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
  $('#empRole').addEventListener('change', ev => {
    $('#customRoleRow').hidden = ev.target.value !== '__custom';
  });
  $('#empForm').addEventListener('submit', ev => {
    ev.preventDefault();
    const name = $('#empName').value.trim();
    if (!name) return;
    let role = $('#empRole').value;
    if (role === '__custom') {
      role = $('#empRoleCustom').value.trim() || 'Geral';
      $('#empRoleCustom').value = '';
    }
    state.employees.push({ id: uid(), name, role });
    save();
    $('#empName').value = '';
    renderRoles(); renderTeam(); renderGrid(); renderSummary();
    toast(name + ' entrou para a equipe.');
  });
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
      const name = prompt('Nome:', e.name);
      if (name === null) return;
      const role = prompt('Função:', e.role);
      e.name = name.trim() || e.name;
      if (role !== null) e.role = role.trim() || e.role;
      save(); renderRoles(); renderTeam(); renderGrid(); renderSummary();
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
  $('#genRun').addEventListener('click', runGen);
  $('#genCancel').addEventListener('click', () => { $('#genBackdrop').hidden = true; });
  $('#genBackdrop').addEventListener('click', ev => { if (ev.target === ev.currentTarget) ev.currentTarget.hidden = true; });

  // copy / print
  $('#copyBtn').addEventListener('click', copySchedule);
  $('#printBtn').addEventListener('click', printSchedule);

  // ios modal
  $('#iosOk').addEventListener('click', () => { $('#iosBackdrop').hidden = true; });
  $('#iosBackdrop').addEventListener('click', ev => { if (ev.target === ev.currentTarget) ev.currentTarget.hidden = true; });
});
