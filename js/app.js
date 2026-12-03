// Wickline prototype interactions (uses Bootstrap's JS API)
(() => {
  const OZ_TO_G = 28.3495;
  const toast = bootstrap.Toast.getOrCreateInstance(document.getElementById('appToast'));
  const notify = (msg) => {
    document.getElementById('toastMsg').textContent = msg;
    toast.show();
  };

  // --- Jump between tabs from in-screen buttons (data-goto="pour") ---
  document.querySelectorAll('[data-goto]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const tab = document.getElementById('tab-' + btn.dataset.goto);
      bootstrap.Tab.getOrCreateInstance(tab).show();
    });
  });

  // --- Dark mode via Bootstrap color modes ---
  const root = document.documentElement;
  const themeBtn = document.getElementById('themeToggle');
  const setTheme = (mode) => {
    root.setAttribute('data-bs-theme', mode);
    themeBtn.querySelector('i').className = mode === 'dark' ? 'bi bi-sun' : 'bi bi-moon-stars';
    try { localStorage.setItem('wl-theme', mode); } catch (e) { /* storage unavailable */ }
  };
  let saved = null;
  try { saved = localStorage.getItem('wl-theme'); } catch (e) { /* ignore */ }
  setTheme(saved || (matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'));
  themeBtn.addEventListener('click', () => setTheme(root.getAttribute('data-bs-theme') === 'dark' ? 'light' : 'dark'));

  // --- Pour calculator ---
  const form = document.getElementById('pourForm');
  const els = {
    wax: document.getElementById('wax'),
    count: document.getElementById('count'),
    load: document.getElementById('load'),
    loadOut: document.getElementById('loadOut'),
    waxOut: document.getElementById('waxOut'),
    foOut: document.getElementById('foOut'),
    totalOut: document.getElementById('totalOut'),
  };

  function calc() {
    const size = Number(form.querySelector('input[name="size"]:checked').value);
    const count = Math.max(0, Number(els.count.value) || 0);
    const density = Number(els.wax.value);
    const load = Number(els.load.value) / 100;

    // Fill weight = vessel volume (fl oz) x wax density, in grams.
    // Fragrance is a % of wax weight, so wax = total / (1 + load).
    const total = size * density * OZ_TO_G * count;
    const wax = total / (1 + load);
    const fo = total - wax;

    els.loadOut.textContent = els.load.value + '%';
    els.waxOut.textContent = Math.round(wax).toLocaleString();
    els.foOut.textContent = Math.round(fo).toLocaleString();
    els.totalOut.textContent = Math.round(total).toLocaleString();
    return { size, count, load: els.load.value };
  }
  form.addEventListener('input', calc);
  calc();

  form.addEventListener('submit', (e) => {
    e.preventDefault();
    if (!form.checkValidity()) {
      form.classList.add('was-validated');
      return;
    }
    const { size, count, load } = calc();
    const name = document.getElementById('scent').value.trim();
    addBatch(name, count, size, load, els.wax.options[els.wax.selectedIndex].text);
    form.classList.remove('was-validated');
    document.getElementById('scent').value = '';
    bootstrap.Tab.getOrCreateInstance(document.getElementById('tab-batches')).show();
    notify(`${name} logged: ${count} × ${size} oz. Cure starts today.`);
  });

  let batchId = 3;
  function addBatch(name, count, size, load, wax) {
    batchId += 1;
    const id = 'b' + batchId;
    const today = new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
    const item = document.createElement('div');
    item.className = 'accordion-item';
    item.innerHTML = `
      <h3 class="accordion-header">
        <button class="accordion-button collapsed" type="button" data-bs-toggle="collapse" data-bs-target="#${id}" aria-expanded="false" aria-controls="${id}">
          <span class="swatch swatch-sm me-2" style="--swatch:#f0c987" aria-hidden="true"></span>
          <span class="batch-name"></span> <span class="badge text-bg-primary ms-auto me-2">New</span>
        </button>
      </h3>
      <div id="${id}" class="accordion-collapse collapse" data-bs-parent="#batchList">
        <div class="accordion-body small">
          <dl class="row mb-0">
            <dt class="col-5">Poured</dt><dd class="col-7">${today}</dd>
            <dt class="col-5">Vessels</dt><dd class="col-7">${count} × ${size} oz</dd>
            <dt class="col-5">Load</dt><dd class="col-7">${load}%</dd>
            <dt class="col-5">Wax</dt><dd class="col-7">${wax}</dd>
          </dl>
        </div>
      </div>`;
    item.querySelector('.batch-name').textContent = name; // user text set safely
    document.getElementById('batchList').prepend(item);
    bootstrap.Collapse.getOrCreateInstance(document.getElementById(id)).show();
  }

  // --- Burn test save ---
  document.getElementById('saveBurn').addEventListener('click', () => notify('Burn test saved to batch notes.'));

  // --- Supply search filter ---
  const items = [...document.querySelectorAll('.stock-item')];
  document.getElementById('stockSearch').addEventListener('input', (e) => {
    const q = e.target.value.toLowerCase().trim();
    let shown = 0;
    items.forEach((li) => {
      const match = li.dataset.name.includes(q);
      li.classList.toggle('d-none', !match);
      if (match) shown += 1;
    });
    document.getElementById('noStock').classList.toggle('d-none', shown > 0);
  });
})();
