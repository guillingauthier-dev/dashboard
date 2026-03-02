/* ── Données initiales ────────────────────────────────────── */
const STORAGE_KEY = 'portfolio_actions';

const DEMO_DATA = [
  { id: 1, nom: 'Apple Inc.',   ticker: 'AAPL', prixAchat: 145.00, prixActuel: 172.50, quantite: 10, dividende: 0.96,  pourcentage: null },
  { id: 2, nom: 'TotalEnergies',ticker: 'TTE',  prixAchat: 52.40,  prixActuel: 61.30,  quantite: 20, dividende: 3.14,  pourcentage: null },
  { id: 3, nom: 'LVMH',         ticker: 'MC',   prixAchat: 720.00, prixActuel: 695.00, quantite: 2,  dividende: 13.00, pourcentage: null },
];

/* ── State ────────────────────────────────────────────────── */
let actions = loadData();
let editingId = null;     // null = mode ajout
let deleteTargetId = null;

/* ── Persistence ──────────────────────────────────────────── */
function loadData() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) return JSON.parse(raw);
  } catch (_) {}
  return DEMO_DATA;
}

function saveData() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(actions));
}

/* ── Helpers ──────────────────────────────────────────────── */
function nextId() {
  return actions.length ? Math.max(...actions.map(a => a.id)) + 1 : 1;
}

function fmt(n, decimals = 2) {
  return n.toLocaleString('fr-FR', { minimumFractionDigits: decimals, maximumFractionDigits: decimals });
}

function fmtEur(n) { return fmt(n) + ' €'; }

function montantTotal(a) {
  return a.prixActuel * a.quantite;
}

function plusValue(a) {
  return (a.prixActuel - a.prixAchat) * a.quantite;
}

function totalPortefeuille() {
  return actions.reduce((s, a) => s + montantTotal(a), 0);
}

function totalInvesti() {
  return actions.reduce((s, a) => s + a.prixAchat * a.quantite, 0);
}

function totalDividendes() {
  return actions.reduce((s, a) => s + (a.dividende || 0) * a.quantite, 0);
}

function pctPortefeuille(a) {
  if (a.pourcentage !== null && a.pourcentage !== undefined && a.pourcentage !== '') {
    return parseFloat(a.pourcentage);
  }
  const total = totalPortefeuille();
  if (!total) return 0;
  return (montantTotal(a) / total) * 100;
}

/* ── Pilotage Stats ───────────────────────────────────────── */
function updateStats() {
  document.getElementById('stat-total-actions').textContent = actions.length;
  document.getElementById('stat-prix-achat').textContent    = fmtEur(totalInvesti());
  document.getElementById('stat-montant-total').textContent = fmtEur(totalPortefeuille());
  document.getElementById('stat-dividendes').textContent    = fmtEur(totalDividendes());
}

/* ── Table ────────────────────────────────────────────────── */
function renderTable() {
  const query = (document.getElementById('search-input').value || '').toLowerCase();
  const tbody  = document.getElementById('table-body');
  const empty  = document.getElementById('empty-state');

  const filtered = actions.filter(a =>
    a.nom.toLowerCase().includes(query) || a.ticker.toLowerCase().includes(query)
  );

  if (!filtered.length) {
    tbody.innerHTML = '';
    empty.style.display = 'flex';
    return;
  }
  empty.style.display = 'none';

  tbody.innerHTML = filtered.map(a => {
    const total  = montantTotal(a);
    const pv     = plusValue(a);
    const pct    = pctPortefeuille(a);
    const pvPct  = a.prixAchat ? ((a.prixActuel - a.prixAchat) / a.prixAchat) * 100 : 0;
    const pvCls  = pv > 0 ? 'value-positive' : pv < 0 ? 'value-negative' : 'value-neutral';
    const badgeCls = pv > 0 ? 'pos' : pv < 0 ? 'neg' : 'neu';
    const arrow  = pv > 0 ? '▲' : pv < 0 ? '▼' : '–';

    return `<tr>
      <td><span class="stock-name">${esc(a.nom)}</span></td>
      <td><span class="stock-ticker">${esc(a.ticker)}</span></td>
      <td>${fmtEur(a.prixAchat)}</td>
      <td>${fmtEur(a.prixActuel)}</td>
      <td>${fmt(a.quantite, 0)}</td>
      <td><strong>${fmtEur(total)}</strong></td>
      <td>${a.dividende ? fmtEur(a.dividende) : '–'}</td>
      <td>
        <span class="badge-pct ${badgeCls}">
          ${fmt(pct)} %
        </span>
      </td>
      <td>
        <span class="${pvCls}">${arrow} ${fmtEur(Math.abs(pv))} <small>(${pvPct >= 0 ? '+' : ''}${fmt(pvPct)} %)</small></span>
      </td>
      <td>
        <div class="actions-cell">
          <button class="btn-icon" title="Modifier" onclick="openEditModal(${a.id})">
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"></path>
              <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"></path>
            </svg>
          </button>
          <button class="btn-icon delete" title="Supprimer" onclick="confirmDelete(${a.id})">
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <polyline points="3 6 5 6 21 6"></polyline>
              <path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"></path>
              <path d="M10 11v6M14 11v6"></path>
              <path d="M9 6V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2"></path>
            </svg>
          </button>
        </div>
      </td>
    </tr>`;
  }).join('');
}

function esc(str) {
  const d = document.createElement('div');
  d.textContent = str;
  return d.innerHTML;
}

/* ── Modal ouverture ──────────────────────────────────────── */
function openAddModal() {
  editingId = null;
  document.getElementById('modal-title').textContent = 'Ajouter une action';
  document.getElementById('modal-form').reset();
  document.getElementById('summary-montant').textContent = '0,00 €';
  document.getElementById('summary-plusvalue').textContent = '0,00 €';
  document.getElementById('summary-plusvalue').className = 'neutral';
  document.getElementById('modal-overlay').style.display = 'flex';
}

function openEditModal(id) {
  const a = actions.find(x => x.id === id);
  if (!a) return;
  editingId = id;
  document.getElementById('modal-title').textContent = 'Modifier l\'action';
  document.getElementById('field-id').value          = a.id;
  document.getElementById('field-nom').value         = a.nom;
  document.getElementById('field-ticker').value      = a.ticker;
  document.getElementById('field-prix-achat').value  = a.prixAchat;
  document.getElementById('field-prix-actuel').value = a.prixActuel;
  document.getElementById('field-quantite').value    = a.quantite;
  document.getElementById('field-dividende').value   = a.dividende || '';
  document.getElementById('field-pourcentage').value = a.pourcentage !== null ? a.pourcentage : '';
  updateFormSummary();
  document.getElementById('modal-overlay').style.display = 'flex';
}

function closeModal(e) {
  if (e && e.target !== document.getElementById('modal-overlay')) return;
  document.getElementById('modal-overlay').style.display = 'none';
}

/* ── Résumé en temps réel dans le formulaire ──────────────── */
function updateFormSummary() {
  const prixAchat  = parseFloat(document.getElementById('field-prix-achat').value)  || 0;
  const prixActuel = parseFloat(document.getElementById('field-prix-actuel').value) || 0;
  const quantite   = parseFloat(document.getElementById('field-quantite').value)    || 0;
  const montant    = prixActuel * quantite;
  const pv         = (prixActuel - prixAchat) * quantite;

  document.getElementById('summary-montant').textContent = fmtEur(montant);

  const pvEl = document.getElementById('summary-plusvalue');
  const sign = pv > 0 ? '+' : '';
  pvEl.textContent = sign + fmtEur(pv);
  pvEl.className = pv > 0 ? 'value-positive' : pv < 0 ? 'value-negative' : 'neutral';
}

['field-prix-achat', 'field-prix-actuel', 'field-quantite'].forEach(id => {
  document.getElementById(id)?.addEventListener('input', updateFormSummary);
});

/* ── Sauvegarde ───────────────────────────────────────────── */
function saveAction(e) {
  e.preventDefault();

  const entry = {
    id:          editingId || nextId(),
    nom:         document.getElementById('field-nom').value.trim(),
    ticker:      document.getElementById('field-ticker').value.trim().toUpperCase(),
    prixAchat:   parseFloat(document.getElementById('field-prix-achat').value),
    prixActuel:  parseFloat(document.getElementById('field-prix-actuel').value),
    quantite:    parseFloat(document.getElementById('field-quantite').value),
    dividende:   parseFloat(document.getElementById('field-dividende').value) || 0,
    pourcentage: document.getElementById('field-pourcentage').value !== ''
                   ? parseFloat(document.getElementById('field-pourcentage').value)
                   : null,
  };

  if (editingId !== null) {
    const idx = actions.findIndex(a => a.id === editingId);
    if (idx !== -1) actions[idx] = entry;
    showToast('Action mise à jour avec succès');
  } else {
    actions.push(entry);
    showToast('Action ajoutée avec succès');
  }

  saveData();
  closeModal();
  refresh();
}

/* ── Suppression ──────────────────────────────────────────── */
function confirmDelete(id) {
  const a = actions.find(x => x.id === id);
  if (!a) return;
  deleteTargetId = id;
  document.getElementById('confirm-name').textContent = `${a.nom} (${a.ticker})`;
  document.getElementById('confirm-overlay').style.display = 'flex';
  document.getElementById('confirm-delete-btn').onclick = () => deleteAction(id);
}

function closeConfirm(e) {
  if (e && e.target !== document.getElementById('confirm-overlay')) return;
  document.getElementById('confirm-overlay').style.display = 'none';
}

function deleteAction(id) {
  actions = actions.filter(a => a.id !== id);
  saveData();
  closeConfirm();
  showToast('Action supprimée');
  refresh();
}

/* ── Toast ────────────────────────────────────────────────── */
function showToast(msg) {
  const t = document.getElementById('toast');
  t.textContent = msg;
  t.classList.add('show');
  setTimeout(() => t.classList.remove('show'), 2800);
}

/* ── Fermeture modale avec Escape ─────────────────────────── */
document.addEventListener('keydown', e => {
  if (e.key === 'Escape') {
    closeModal();
    closeConfirm();
  }
});

/* ── Refresh global ───────────────────────────────────────── */
function refresh() {
  updateStats();
  renderTable();
}

/* ── Init ─────────────────────────────────────────────────── */
refresh();
