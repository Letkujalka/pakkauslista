/* Pakkauslista – reissuun lähtiessä kuitataan tavarat pakatuiksi.
   Kaikki tiedot tallennetaan selaimen localStorageen (avain KEY). */
const KEY = 'pakkauslista-v1';
const DEFAULT = {
  'Vaatteet': ['Alushousut','Sukat','T-paita','Housut','Pitkät kalsongit','Yöpaita','Paita','Uimahousut','Släpärit','Tyyny','Shortsit'],
  'Urheiluvermeet': ['Juoksukengät','Salikengät','Paita','Shortsit','Sukat','Takki'],
  'Hygienia': ['Toilettilaukku','Deodorantti','Piilolinssisetit'],
  'Elektroniikka': ['TUVE-kone','Laturi','Adapteri'],
  'Muu': ['Henkilökortti','Henkilökortti (työ)','Passi']
};

let uid = 0;
const newId = () => Date.now().toString(36) + (uid++).toString(36);

function defaultState() {
  return {
    cats: Object.entries(DEFAULT).map(([name, items]) => ({
      name, open: true,
      items: items.map(n => ({ id: newId(), name: n, packed: false }))
    }))
  };
}

function load() {
  try {
    const s = JSON.parse(localStorage.getItem(KEY));
    if (s && Array.isArray(s.cats)) return s;
  } catch (e) {}
  return defaultState();
}
function save() {
  try { localStorage.setItem(KEY, JSON.stringify(state)); } catch (e) {}
}

let state = load();
let editMode = false;

const $ = id => document.getElementById(id);
const CHECK = '<svg viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>';
const esc = s => s.replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));

function render() {
  const list = $('list');
  list.innerHTML = '';
  let done = 0, total = 0;

  state.cats.forEach((cat, ci) => {
    const packed = cat.items.filter(i => i.packed).length;
    done += packed; total += cat.items.length;

    const sec = document.createElement('section');
    if (!cat.open) sec.classList.add('closed');
    const complete = cat.items.length > 0 && packed === cat.items.length;
    sec.innerHTML = `
      <div class="cat-head${complete ? ' done' : ''}">
        <span><span class="arrow">▾</span>${esc(cat.name)}</span>
        <span class="count">${complete ? '✓ ' : ''}${packed}/${cat.items.length}</span>
      </div>
      <ul>${cat.items.map(it => `
        <li data-c="${ci}" data-id="${it.id}" class="${it.packed ? 'packed' : ''}">
          <span class="check">${CHECK}</span>
          <span class="name">${esc(it.name)}</span>
          <button class="del" type="button" aria-label="Poista">×</button>
        </li>`).join('')}</ul>`;
    sec.querySelector('.cat-head').onclick = () => { cat.open = !cat.open; save(); render(); };
    list.appendChild(sec);
  });

  $('done').textContent = done;
  $('total').textContent = total;
  $('fill').style.width = total ? (done / total * 100) + '%' : '0';
  $('allDone').classList.toggle('show', total > 0 && done === total);

  const sel = $('newCat'), prev = sel.value;
  sel.innerHTML = state.cats.map((c, i) => `<option value="${i}">${esc(c.name)}</option>`).join('')
    + '<option value="new">+ Uusi kategoria</option>';
  if (prev && sel.querySelector(`option[value="${prev}"]`)) sel.value = prev;
}

$('list').addEventListener('click', e => {
  const li = e.target.closest('li');
  if (!li) return;
  const cat = state.cats[li.dataset.c];
  const idx = cat.items.findIndex(i => i.id === li.dataset.id);
  if (e.target.closest('.del')) {
    if (confirm(`Poistetaanko "${cat.items[idx].name}"?`)) {
      cat.items.splice(idx, 1);
      if (!cat.items.length && confirm(`Kategoria "${cat.name}" on tyhjä. Poistetaanko se?`)) {
        state.cats.splice(li.dataset.c, 1);
      }
      save(); render();
    }
    return;
  }
  if (editMode) return;
  cat.items[idx].packed = !cat.items[idx].packed;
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
  cat.items.push({ id: newId(), name, packed: false });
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
};

$('resetBtn').onclick = () => {
  if (!confirm('Tyhjennetäänkö kaikki kuittaukset seuraavaa reissua varten?')) return;
  state.cats.forEach(c => c.items.forEach(i => i.packed = false));
  save(); render();
};

render();
