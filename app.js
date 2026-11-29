import { CONVERTERS, DEFAULT_ORDER, byId, formatNumber } from './converters.js';
import { mgPerUnit } from './calc.js';

const KEY = 'unitrows.v1';

function load() {
  try {
    const raw = JSON.parse(localStorage.getItem(KEY) || 'null');
    if (raw && Array.isArray(raw.order)) {
      const order = raw.order.filter((id) => byId(id));
      if (order.length) return { order, swapped: raw.swapped || {} };
    }
  } catch { /* fall through to defaults */ }
  return { order: DEFAULT_ORDER.slice(), swapped: {} };
}

const state = load();

function save() {
  localStorage.setItem(KEY, JSON.stringify({ order: state.order, swapped: state.swapped }));
}

function parseNum(text) {
  if (text === '') return null;
  const n = Number(text.replace(',', '.'));
  return Number.isFinite(n) ? n : null;
}

const list = document.getElementById('rows');
const addlist = document.getElementById('addlist');

function unitsOf(c, id) {
  return state.swapped[id] ? { a: c.b, b: c.a } : { a: c.a, b: c.b };
}

// direction helpers honoring the swap flag
function toB(c, id, x) { return state.swapped[id] ? c.b2a(x) : c.a2b(x); }
function toA(c, id, y) { return state.swapped[id] ? c.a2b(y) : c.b2a(y); }

function render() {
  list.innerHTML = '';
  state.order.forEach((id, i) => {
    const c = byId(id);
    const { a, b } = unitsOf(c, id);
    const li = document.createElement('li');
    li.className = 'row';
    li.dataset.id = id;

    const grip = document.createElement('button');
    grip.className = 'grip';
    grip.type = 'button';
    grip.textContent = '⠿';
    grip.setAttribute('aria-label', `Reorder ${c.label}`);

    const name = document.createElement('div');
    name.className = 'rowname';
    const num = document.createElement('span');
    num.className = 'order';
    num.textContent = String(i + 1);
    const swap = document.createElement('button');
    swap.className = 'swap';
    swap.type = 'button';
    swap.textContent = '⇄';
    swap.setAttribute('aria-label', `${a} ↔ ${b}`);
    swap.title = `Swap ${a} and ${b} for this row`;
    name.append(num, swap);

    const remove = document.createElement('button');
    remove.className = 'remove';
    remove.type = 'button';
    remove.textContent = '×';
    remove.setAttribute('aria-label', `Remove ${c.label}`);

    const copy = document.createElement('button');
    copy.className = 'copy';
    copy.type = 'button';
    copy.textContent = '⧉';
    copy.setAttribute('aria-label', `Copy result for ${c.label}`);

    const left = field(a, 'left');
    const right = field(b, 'right');

    swap.addEventListener('click', () => {
      state.swapped[id] = !state.swapped[id];
      save();
      render();
    });

    remove.addEventListener('click', () => {
      state.order = state.order.filter((x) => x !== id);
      save();
      render();
      renderAddList();
    });

    grip.addEventListener('pointerdown', (e) => startDrag(e, li, grip));

    li.append(grip, name, left.el, right.el, copy, remove);
    connectPair(li, left, right, id, copy);
    list.append(li);
  });
  renderAddList();
}

function field(unit, side) {
  const wrap = document.createElement('div');
  wrap.className = side === 'right' ? 'fields right' : 'fields';
  const label = document.createElement('label');
  label.textContent = unit;
  const input = document.createElement('input');
  input.inputMode = 'decimal';
  input.autocapitalize = 'off';
  input.setAttribute('aria-label', unit);
  wrap.append(label, input);
  return { el: wrap, input, unit };
}

function connectPair(li, left, right, id, copy) {
  const c = byId(id);
  let lastSide = null; // which box the user last typed into

  left.input.addEventListener('input', () => {
    lastSide = 'left';
    const v = parseNum(left.input.value);
    right.input.value = v === null ? '' : formatNumber(toB(c, id, v));
  });
  right.input.addEventListener('input', () => {
    lastSide = 'right';
    const v = parseNum(right.input.value);
    left.input.value = v === null ? '' : formatNumber(toA(c, id, v));
  });

  copy.addEventListener('click', async () => {
    const resultInput = lastSide === 'left' ? right.input : lastSide === 'right' ? left.input : null;
    const text = resultInput ? resultInput.value : right.input.value || left.input.value;
    if (!text) return;
    flash(copy, await copyText(text));
  });
}

async function copyText(text) {
  try {
    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch { /* fall through to the legacy path */ }
  const ta = document.createElement('textarea');
  ta.value = text;
  ta.style.position = 'fixed';
  ta.style.opacity = '0';
  document.body.append(ta);
  ta.select();
  let ok = false;
  try { ok = document.execCommand('copy'); } catch { /* ignore */ }
  ta.remove();
  return ok;
}

function flash(btn, ok) {
  btn.textContent = ok ? '✓' : '✕';
  clearTimeout(btn._flashTimer);
  btn._flashTimer = setTimeout(() => { btn.textContent = '⧉'; }, 1200);
}

function renderAddList() {
  addlist.innerHTML = '';
  CONVERTERS.filter((c) => !state.order.includes(c.id)).forEach((c) => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.textContent = c.label;
    btn.addEventListener('click', () => {
      state.order.push(c.id);
      save();
      render();
    });
    addlist.append(btn);
  });
}

// ---- drag reorder (pointer events so it works with touch) ----
let drag = null;

function startDrag(e, li, grip) {
  e.preventDefault();
  drag = {
    li,
    startY: e.clientY,
    startYBase: e.clientY,
    baseTop: li.getBoundingClientRect().top,
  };
  li.classList.add('dragging');
  try { grip.setPointerCapture?.(e.pointerId); } catch { /* synthetic pointer in tests */ }
  window.addEventListener('pointermove', onDragMove);
  window.addEventListener('pointerup', endDrag, { once: true });
  window.addEventListener('pointercancel', endDrag, { once: true });
}

function onDragMove(e) {
  if (!drag) return;
  const dy = e.clientY - drag.startY;
  drag.li.style.transform = `translateY(${dy}px)`;

  const y = e.clientY;
  const rows = [...list.querySelectorAll('.row')];
  const current = rows.indexOf(drag.li);

  // Find the row we should move before (null = end of list).
  let ref = null;
  for (const row of rows) {
    if (row === drag.li) continue;
    const r = row.getBoundingClientRect();
    if (y < r.top + r.height / 2) { ref = row; break; }
  }
  const target = ref ? rows.indexOf(ref) : rows.length;
  if (target === current || target === current + 1) return;

  const visualTop = drag.li.getBoundingClientRect().top;
  drag.li.style.transform = '';

  const order = state.order.slice();
  order.splice(current, 1);
  const insertAt = ref ? order.indexOf(ref.dataset.id) : order.length;
  order.splice(insertAt, 0, drag.li.dataset.id);
  state.order = order;

  list.insertBefore(drag.li, ref);

  const newBaseTop = drag.li.getBoundingClientRect().top;
  const newDy = visualTop - newBaseTop;
  drag.startY = e.clientY - newDy;
  drag.li.style.transform = `translateY(${newDy}px)`;
  renumber();
  save();
}

function renumber() {
  [...list.querySelectorAll('.row')].forEach((row, i) => {
    const num = row.querySelector('.order');
    if (num) num.textContent = String(i + 1);
  });
}

function endDrag() {
  if (!drag) return;
  drag.li.classList.remove('dragging');
  drag.li.style.transform = '';
  drag = null;
  window.removeEventListener('pointermove', onDragMove);
  save();
}

// ---- install button ----
let deferredPrompt = null;
const installBox = document.getElementById('install');
const installBtn = document.getElementById('install-btn');

window.addEventListener('beforeinstallprompt', (e) => {
  e.preventDefault();
  deferredPrompt = e;
  installBox.hidden = false;
});

installBtn.addEventListener('click', async () => {
  if (!deferredPrompt) {
    installBtn.textContent = 'Use the browser menu → Add to Home Screen';
    return;
  }
  deferredPrompt.prompt();
  const choice = await deferredPrompt.userChoice;
  if (choice.outcome === 'accepted') installBox.hidden = true;
  deferredPrompt = null;
});

// ---- service worker ----
if ('serviceWorker' in navigator) {
  navigator.serviceWorker.register('./sw.js').catch(() => {
    document.getElementById('offline').textContent = 'Offline not available (needs https or localhost)';
  });
}

// ---- reconstitution calculator ----
const calcMg = document.getElementById('calc-mg');
const calcMl = document.getElementById('calc-ml');
const calcOut = document.getElementById('calc-out');

function calcRender() {
  const mg = parseNum(calcMg.value);
  const mL = parseNum(calcMl.value);
  const per = mgPerUnit(mg, mL);
  if (per === null) {
    calcOut.textContent = 'Enter peptide mass and water volume.';
    return;
  }
  const conc = mg / mL;
  calcOut.textContent = `${formatNumber(conc)} mg/mL — one unit (tick) = ${formatNumber(per * 1000)} µg`;
}

calcMg.addEventListener('input', calcRender);
calcMl.addEventListener('input', calcRender);

render();
