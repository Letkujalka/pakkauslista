/* Pakkauslista – reissuun lähtiessä kuitataan tavarat pakatuiksi.
   Napautus = pakattu, pitkä painallus (tai napautus Muokkaa-tilassa) = ei oteta mukaan.
   Kaikki tiedot tallennetaan selaimen localStorageen (avain KEY). */
const KEY = 'pakkauslista-v1';
const DEFAULT = {
  'Vaatteet': ['Alushousut','Sukat','T-paita','Housut','Pitkät kalsongit','Yöpaita','Paita','Uimahousut','Släpärit','Tyyny','Shortsit'],
  'Urheiluvermeet': ['Juoksukengät','Salikengät','Paita','Shortsit','Sukat','Takki'],
  'Hygienia': ['Toilettilaukku','Deodorantti','Piilolinssisetit'],
  'Elektroniikka': ['TUVE-kone','Laturi','Adapteri'],
  'Muu': ['Henkilökortti','Henkilökortti (työ)','Passi']
};
// Tavarat, jotka ovat oletuksena "ei mukaan" -tilassa (myös Nollaa palauttaa ne siihen).
// '*' = koko kategoria.
const DEFAULT_SKIP = {
  'Vaatteet': ['Pitkät kalsongit'],
  'Urheiluvermeet': '*',
  'Hygienia': ['Piilolinssisetit'],
  'Elektroniikka': ['TUVE-kone'],
  'Muu': ['Henkilökortti (työ)','Passi']
};
const VERSION = 2;
const isDefaultSkip = (cat, name) =>
  DEFAULT_SKIP[cat] === '*' || (DEFAULT_SKIP[cat] || []).includes(name);

let uid = 0;
const newId = () => Date.now().toString(36) + (uid++).toString(36);

function defaultState() {
  return {
    v: VERSION,
    cats: Object.entries(DEFAULT).map(([name, items]) => ({
      name, open: true,
      items: items.map(n => {
        const d = isDefaultSkip(name, n);
        return { id: newId(), name: n, packed: false, skip: d, defSkip: d };
      })
    }))
  };
}

// Vanhat tallennukset: merkitään oletuksena "ei mukaan" -tavarat.
function migrate(s) {
  if ((s.v || 1) < 2) {
    s.cats.forEach(c => c.items.forEach(i => {
      if (isDefaultSkip(c.name, i.name)) { i.defSkip = true; i.skip = true; i.packed = false; }
    }));
  }
  s.v = VERSION;
  return s;
}

function load() {
  try {
    const s = JSON.parse(localStorage.getItem(KEY));
    if (s && Array.isArray(s.cats)) return migrate(s);
  } catch (e) {}
  return defaultState();
}
function save() {
  try { localStorage.setItem(KEY, JSON.stringify(state)); } catch (e) {}
}

let state = load();
save();
let editMode = false;

const $ = id => document.getElementById(id);
const CHECK = '<svg viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>';
const CROSS = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round"><path d="M7 7l10 10M17 7L7 17"/></svg>';
const esc = s => s.replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));

function render() {
  const list = $('list');
  list.innerHTML = '';
  let packed = 0, skipped = 0, total = 0;

  state.cats.forEach((cat, ci) => {
    const p = cat.items.filter(i => i.packed).length;
    const s = cat.items.filter(i => i.skip).length;
    const need = cat.items.length - s;
    packed += p; skipped += s; total += cat.items.length;

    const sec = document.createElement('section');
    if (!cat.open) sec.classList.add('closed');
    const complete = cat.items.length > 0 && p === need;
    sec.innerHTML = `
      <div class="cat-head${complete ? ' done' : ''}">
        <span><span class="arrow">▾</span>${esc(cat.name)}</span>
        <span class="count">${complete ? '✓ ' : ''}${p}/${need}</span>
      </div>
      <ul>${cat.items.map(it => `
        <li data-c="${ci}" data-id="${it.id}" class="${it.packed ? 'packed' : it.skip ? 'skip' : ''}">
          <span class="check">${it.skip ? CROSS : CHECK}</span>
          <span class="name">${esc(it.name)}</span>
          <button class="del" type="button" aria-label="Poista">×</button>
        </li>`).join('')}</ul>`;
    sec.querySelector('.cat-head').onclick = () => { cat.open = !cat.open; save(); render(); };
    list.appendChild(sec);
  });

  const need = total - skipped;
  $('done').textContent = packed;
  $('total').textContent = need;
  $('skipped').textContent = skipped ? ` · ${skipped} ei mukaan` : '';
  $('fill').style.width = need ? (packed / need * 100) + '%' : '0';
  $('allDone').classList.toggle('show', total > 0 && packed === need);

  const sel = $('newCat'), prev = sel.value;
  sel.innerHTML = state.cats.map((c, i) => `<option value="${i}">${esc(c.name)}</option>`).join('')
    + '<option value="new">+ Uusi kategoria</option>';
  if (prev && sel.querySelector(`option[value="${prev}"]`)) sel.value = prev;
}

function itemOf(li) {
  const cat = state.cats[li.dataset.c];
  return { cat, idx: cat.items.findIndex(i => i.id === li.dataset.id) };
}

// Napautus: pakattu / ei pakattu. Pitkä painallus: ei mukaan / takaisin listalle.
// Androidin selaimet (myös Firefox) aloittavat noin 0,5 s kohdalla oman pitkän
// painalluksen ja keskeyttävät kosketuksen, joten oma ajastin on lyhyempi ja
// lisäksi selaimen oma pitkä painallus (contextmenu) tulkitaan samoin.
const LONG_PRESS_MS = 350;
let press = null;
let lastLong = { id: null, at: 0 };
const list = $('list');

function toggleSkip(li) {
  const id = li.dataset.id;
  if (lastLong.id === id && Date.now() - lastLong.at < 1000) return; // sama painallus kahdesti
  lastLong = { id, at: Date.now() };
  const { cat, idx } = itemOf(li);
  const it = cat.items[idx];
  it.skip = !it.skip;
  if (it.skip) it.packed = false;
  if (navigator.vibrate) navigator.vibrate(30);
  save(); render();
}

function cancelPress() {
  if (press) clearTimeout(press.timer);
  press = null;
}

list.addEventListener('pointerdown', e => {
  const li = e.target.closest('li');
  if (!li || editMode || e.target.closest('.del')) return;
  cancelPress();
  press = {
    li, x: e.clientX, y: e.clientY, long: false,
    timer: setTimeout(() => { press.long = true; toggleSkip(li); }, LONG_PRESS_MS)
  };
});
list.addEventListener('pointermove', e => {
  if (press && !press.long && Math.hypot(e.clientX - press.x, e.clientY - press.y) > 12) cancelPress();
});
list.addEventListener('pointercancel', () => { if (press) clearTimeout(press.timer); });
list.addEventListener('pointerup', e => {
  if (!press) return;
  clearTimeout(press.timer);
  const li = press.li, long = press.long;
  press = null;
  if (long || e.target.closest('li') !== li) return;
  const { cat, idx } = itemOf(li);
  const it = cat.items[idx];
  if (it.skip) it.skip = false;
  else it.packed = !it.packed;
  save(); render();
});
list.addEventListener('contextmenu', e => {
  const li = e.target.closest('li');
  if (!li) return;
  e.preventDefault();
  if (editMode) return;
  if (press) { clearTimeout(press.timer); if (press.long) return; press.long = true; }
  toggleSkip(li);
});

list.addEventListener('click', e => {
  const li = e.target.closest('li');
  if (!li) return;
  if (!e.target.closest('.del')) {
    if (editMode) { lastLong.id = null; toggleSkip(li); }
    return;
  }
  const { cat, idx } = itemOf(li);
  if (!confirm(`Poistetaanko "${cat.items[idx].name}"?`)) return;
  cat.items.splice(idx, 1);
  if (!cat.items.length && confirm(`Kategoria "${cat.name}" on tyhjä. Poistetaanko se?`)) {
    state.cats.splice(li.dataset.c, 1);
  }
  save(); render();
});

$('addForm').addEventListener('submit', e => {
  e.preventDefault();
  const name = $('newName').value.trim();
  if (!name) return;
  let ci = $('newCat').value;
  if (ci === 'new') {
    const cn = (prompt('Uuden kategorian nimi:') || '').trim();
    if (!cn) return;
    state.cats.push({ name: cn, open: true, items: [] });
    ci = state.cats.length - 1;
  }
  const cat = state.cats[ci];
  cat.items.push({ id: newId(), name, packed: false, skip: false });
  cat.open = true;
  $('newName').value = '';
  save(); render();
  $('newCat').value = String(ci);
});

$('newCat').addEventListener('change', e => {
  if (e.target.value === 'new' && !$('newName').value.trim()) $('newName').focus();
});

$('editBtn').onclick = () => {
  editMode = !editMode;
  document.body.classList.toggle('edit', editMode);
  $('editBtn').classList.toggle('on', editMode);
  $('editBtn').textContent = editMode ? 'Valmis' : 'Muokkaa';
  $('hint').textContent = editMode
    ? 'Napauta = ei mukaan / takaisin · × = poista tavara'
    : 'Napauta = pakattu · pitkä painallus = ei mukaan';
};

$('resetBtn').onclick = () => {
  if (!confirm('Tyhjennetäänkö kuittaukset seuraavaa reissua varten? "Ei mukaan" -merkinnät palaavat oletuksiin.')) return;
  state.cats.forEach(c => c.items.forEach(i => { i.packed = false; i.skip = !!i.defSkip; }));
  save(); render();
};

render();
