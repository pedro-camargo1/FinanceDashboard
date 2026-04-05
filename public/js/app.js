// ── State ────────────────────────────────────────────────────────────────
const API = 'http://localhost:3847/api';
let state = { transactions: [], goals: [], fixedBills: [] };
let editingTxId = null;
let currentType = 'income';

// Chart instances (keep refs to destroy/recreate)
let chartMonthly = null, chartCategory = null;
let chartAnalyticsCat = null, chartEvolution = null;

// ── Utilities ─────────────────────────────────────────────────────────────
const fmt = v => new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(v);
const fmtPct = v => v.toFixed(1) + '%';
const today = () => new Date().toISOString().split('T')[0];

function getMonthLabel(ym) {
  const [y, m] = ym.split('-');
  const months = ['Jan','Fev','Mar','Abr','Mai','Jun','Jul','Ago','Set','Out','Nov','Dez'];
  return `${months[parseInt(m)-1]}/${y}`;
}

function getMonthKey(dateStr) {
  return dateStr.substring(0, 7); // "YYYY-MM"
}

function getAvailableMonths() {
  const keys = [...new Set(state.transactions.map(t => getMonthKey(t.date)))].sort().reverse();
  return keys;
}

function getCurrentMonth() {
  return today().substring(0, 7);
}

function txForMonth(ym) {
  return state.transactions.filter(t => getMonthKey(t.date) === ym);
}

function sumType(txs, type) {
  return txs.filter(t => t.type === type).reduce((a, t) => a + t.amount, 0);
}

function getCategoryColor(cat) {
  const map = {
    'Moradia':      '#4f8ef7',
    'Alimentação':  '#f59e0b',
    'Transporte':   '#8b5cf6',
    'Saúde':        '#22d3a0',
    'Lazer':        '#f05252',
    'Tecnologia':   '#06b6d4',
    'Vestuário':    '#ec4899',
    'Educação':     '#84cc16',
    'Utilidades':   '#fb923c',
    'Salário':      '#22d3a0',
    'Freelance':    '#4f8ef7',
    'Investimentos':'#f59e0b',
    'Extra':        '#a78bfa',
    'Outros':       '#6b7280',
  };
  return map[cat] || '#6b7280';
}

function getCategoryIcon(cat) {
  const map = {
    'Moradia':'🏠','Alimentação':'🍕','Transporte':'🚗','Saúde':'💊',
    'Lazer':'🎮','Tecnologia':'💻','Vestuário':'👕','Educação':'📚',
    'Utilidades':'⚡','Salário':'💼','Freelance':'🧑‍💻','Investimentos':'📈',
    'Extra':'🎁','Outros':'📦',
  };
  return map[cat] || '📦';
}

// ── Toast ─────────────────────────────────────────────────────────────────
function showToast(msg, type = 'success') {
  const t = document.getElementById('toast');
  t.textContent = msg;
  t.className = `toast ${type} show`;
  setTimeout(() => t.classList.remove('show'), 3000);
}

// ── API ───────────────────────────────────────────────────────────────────
async function apiGet(path) {
  const r = await fetch(API + path);
  return r.json();
}
async function apiPost(path, body) {
  const r = await fetch(API + path, { method: 'POST', headers: {'Content-Type':'application/json'}, body: JSON.stringify(body) });
  return r.json();
}
async function apiPut(path, body) {
  const r = await fetch(API + path, { method: 'PUT', headers: {'Content-Type':'application/json'}, body: JSON.stringify(body) });
  return r.json();
}
async function apiDelete(path) {
  const r = await fetch(API + path, { method: 'DELETE' });
  return r.json();
}

async function loadAll() {
  const [tx, goals, bills] = await Promise.all([
    apiGet('/transactions'),
    apiGet('/goals'),
    apiGet('/fixed-bills'),
  ]);
  state.transactions = tx;
  state.goals = goals;
  state.fixedBills = bills;
}

// ── Month filter dropdowns ─────────────────────────────────────────────────
function populateMonthFilters() {
  const months = getAvailableMonths();
  const cur = getCurrentMonth();

  const selectors = ['dashMonthFilter', 'filterMonth', 'analyticsMonth'];
  selectors.forEach(id => {
    const el = document.getElementById(id);
    if (!el) return;
    const all = id === 'filterMonth' ? '<option value="">Todos os meses</option>' : '';
    el.innerHTML = all + months.map(m =>
      `<option value="${m}" ${m === cur ? 'selected' : ''}>${getMonthLabel(m)}</option>`
    ).join('');
  });

  // Category filter
  const cats = [...new Set(state.transactions.map(t => t.category))].sort();
  const catEl = document.getElementById('filterCategory');
  if (catEl) {
    catEl.innerHTML = '<option value="">Todas</option>' +
      cats.map(c => `<option value="${c}">${getCategoryIcon(c)} ${c}</option>`).join('');
  }
}

// ── SIDEBAR date ──────────────────────────────────────────────────────────
function updateSidebarDate() {
  const months = ['Janeiro','Fevereiro','Março','Abril','Maio','Junho','Julho','Agosto','Setembro','Outubro','Novembro','Dezembro'];
  const now = new Date();
  document.getElementById('sidebarMonth').textContent = months[now.getMonth()];
  document.getElementById('topbarDate').textContent = now.toLocaleDateString('pt-BR', { weekday:'short', day:'2-digit', month:'short', year:'numeric' });
}

// ── DASHBOARD ─────────────────────────────────────────────────────────────
function renderDashboard() {
  const ym = document.getElementById('dashMonthFilter').value || getCurrentMonth();
  const txs = txForMonth(ym);
  const allTxs = state.transactions;

  const income  = sumType(txs, 'income');
  const expense = sumType(txs, 'expense');
  const result  = income - expense;
  const totalBalance = sumType(allTxs, 'income') - sumType(allTxs, 'expense');

  document.getElementById('dashPeriodLabel').textContent = `Período: ${getMonthLabel(ym)}`;
  document.getElementById('kpiBalance').textContent  = fmt(totalBalance);
  document.getElementById('kpiIncome').textContent   = fmt(income);
  document.getElementById('kpiExpense').textContent  = fmt(expense);
  document.getElementById('kpiResult').textContent   = fmt(result);
  document.getElementById('kpiResult').className = `kpi-value ${result >= 0 ? 'green' : 'red'}`;

  const savingRate = income > 0 ? ((result / income) * 100).toFixed(1) : '0.0';
  document.getElementById('kpiResultNote').textContent = `Taxa de poupança: ${savingRate}%`;

  // Recent table (last 8 of selected month)
  const recent = [...txs].sort((a,b) => b.date.localeCompare(a.date)).slice(0,8);
  const tbody = document.getElementById('recentTable');
  if (recent.length === 0) {
    tbody.innerHTML = `<tr><td colspan="4" style="text-align:center;padding:20px;color:var(--text-muted)">Nenhum lançamento neste mês</td></tr>`;
  } else {
    tbody.innerHTML = recent.map(t => `
      <tr>
        <td>${t.description}</td>
        <td><span class="cat-chip">${getCategoryIcon(t.category)} ${t.category}</span></td>
        <td class="text-muted text-mono">${formatDate(t.date)}</td>
        <td class="${t.type==='income'?'text-green':'text-red'} text-mono" style="font-weight:600">
          ${t.type==='income'?'+':'-'}${fmt(t.amount)}
        </td>
      </tr>`).join('');
  }

  // Top spending bars
  const expenseByCat = {};
  txs.filter(t => t.type === 'expense').forEach(t => {
    expenseByCat[t.category] = (expenseByCat[t.category] || 0) + t.amount;
  });
  const sorted = Object.entries(expenseByCat).sort((a,b) => b[1]-a[1]).slice(0,6);
  const maxVal = sorted[0]?.[1] || 1;
  const barsEl = document.getElementById('topSpendingBars');
  if (sorted.length === 0) {
    barsEl.innerHTML = `<div class="empty-state"><div class="empty-icon">📊</div><p>Nenhuma despesa neste mês</p></div>`;
  } else {
    barsEl.innerHTML = sorted.map(([cat, val]) => `
      <div class="spend-bar-row">
        <span class="spend-bar-label">${getCategoryIcon(cat)} ${cat}</span>
        <div class="spend-bar-track">
          <div class="spend-bar-fill" style="width:${(val/maxVal*100).toFixed(1)}%;background:${getCategoryColor(cat)}"></div>
        </div>
        <span class="spend-bar-value">${fmt(val)}</span>
      </div>`).join('');
  }

  renderCharts(ym);
}

// ── CHARTS ────────────────────────────────────────────────────────────────
const CHART_DEFAULTS = {
  color: '#8b96b0',
  font: { family: 'DM Sans', size: 12 },
};

function chartDefaults() {
  Chart.defaults.color = CHART_DEFAULTS.color;
  Chart.defaults.font  = CHART_DEFAULTS.font;
}

function destroyChart(ref) { if (ref) { ref.destroy(); } return null; }

function renderCharts(ym) {
  chartDefaults();
  renderMonthlyChart(ym);
  renderCategoryChart(ym);
}

function renderMonthlyChart(selectedYm) {
  chartMonthly = destroyChart(chartMonthly);

  const months = getAvailableMonths().reverse().slice(-4);
  const labels = months.map(getMonthLabel);
  const incomes  = months.map(m => sumType(txForMonth(m), 'income'));
  const expenses = months.map(m => sumType(txForMonth(m), 'expense'));

  const ctx = document.getElementById('chartMonthly').getContext('2d');
  chartMonthly = new Chart(ctx, {
    type: 'bar',
    data: {
      labels,
      datasets: [
        { label: 'Receitas', data: incomes,  backgroundColor: 'rgba(34,211,160,0.7)', borderRadius: 5, borderSkipped: false },
        { label: 'Despesas', data: expenses, backgroundColor: 'rgba(240,82,82,0.7)',  borderRadius: 5, borderSkipped: false },
      ]
    },
    options: {
      responsive: true, maintainAspectRatio: false,
      plugins: { legend: { position: 'top', labels: { boxWidth: 12, padding: 14 } } },
      scales: {
        x: { grid: { color: 'rgba(30,37,53,0.8)' }, ticks: { color: '#8b96b0' } },
        y: { grid: { color: 'rgba(30,37,53,0.8)' }, ticks: { color: '#8b96b0', callback: v => 'R$' + (v/1000).toFixed(0) + 'k' } },
      }
    }
  });
}

function renderCategoryChart(ym) {
  chartCategory = destroyChart(chartCategory);

  const txs = txForMonth(ym);
  const expByCat = {};
  txs.filter(t => t.type === 'expense').forEach(t => {
    expByCat[t.category] = (expByCat[t.category] || 0) + t.amount;
  });

  const entries = Object.entries(expByCat).sort((a,b) => b[1]-a[1]);
  if (entries.length === 0) return;

  const ctx = document.getElementById('chartCategory').getContext('2d');
  chartCategory = new Chart(ctx, {
    type: 'doughnut',
    data: {
      labels: entries.map(([c]) => `${getCategoryIcon(c)} ${c}`),
      datasets: [{
        data: entries.map(([,v]) => v),
        backgroundColor: entries.map(([c]) => getCategoryColor(c)),
        borderWidth: 2, borderColor: '#161a22',
        hoverOffset: 8,
      }]
    },
    options: {
      responsive: true, maintainAspectRatio: false,
      cutout: '65%',
      plugins: {
        legend: { position: 'right', labels: { boxWidth: 12, padding: 10, font: { size: 11 } } },
        tooltip: { callbacks: { label: ctx => ` ${fmt(ctx.raw)}` } }
      }
    }
  });
}

// ── TRANSACTIONS ─────────────────────────────────────────────────────────
function renderTransactions() {
  const filterMonth    = document.getElementById('filterMonth').value;
  const filterType     = document.getElementById('filterType').value;
  const filterCategory = document.getElementById('filterCategory').value;
  const filterSearch   = document.getElementById('filterSearch').value.toLowerCase();

  let filtered = state.transactions.filter(t => {
    if (filterMonth    && getMonthKey(t.date) !== filterMonth) return false;
    if (filterType     && t.type !== filterType)               return false;
    if (filterCategory && t.category !== filterCategory)       return false;
    if (filterSearch   && !t.description.toLowerCase().includes(filterSearch)) return false;
    return true;
  }).sort((a,b) => b.date.localeCompare(a.date));

  const income  = sumType(filtered, 'income');
  const expense = sumType(filtered, 'expense');
  const balance = income - expense;

  document.getElementById('txCount').textContent    = `${filtered.length} registros`;
  document.getElementById('filterIncome').textContent  = fmt(income);
  document.getElementById('filterExpense').textContent = fmt(expense);
  document.getElementById('filterBalance').textContent = fmt(balance);
  document.getElementById('filterBalance').className = `kpi-value ${balance >= 0 ? 'green' : 'red'}`;

  const tbody = document.getElementById('txTable');
  if (filtered.length === 0) {
    tbody.innerHTML = `<tr><td colspan="8"><div class="empty-state"><div class="empty-icon">🔍</div><p>Nenhum lançamento encontrado</p></div></td></tr>`;
    return;
  }

  tbody.innerHTML = filtered.map(t => `
    <tr>
      <td><span class="badge badge-${t.type}">${t.type==='income'?'📥 Receita':'📤 Despesa'}</span></td>
      <td style="max-width:180px;overflow:hidden;text-overflow:ellipsis">${t.description}</td>
      <td><span class="cat-chip">${getCategoryIcon(t.category)} ${t.category}</span></td>
      <td class="text-mono text-muted">${formatDate(t.date)}</td>
      <td style="max-width:150px;overflow:hidden;text-overflow:ellipsis;color:var(--text-muted);font-size:12px">${t.note||'—'}</td>
      <td>
        ${t.recurrent ? '<span class="badge badge-recurrent">🔁 Fixo</span>' : ''}
        ${t.installment ? `<span class="badge badge-installment">📋 ${t.installmentCurrent}/${t.installmentTotal}</span>` : ''}
      </td>
      <td class="${t.type==='income'?'text-green':'text-red'} text-mono" style="font-weight:700;white-space:nowrap">
        ${t.type==='income'?'+':'-'}${fmt(t.amount)}
      </td>
      <td>
        <div style="display:flex;gap:6px">
          <button class="btn btn-ghost btn-sm" onclick="editTransaction('${t.id}')">✏️</button>
          <button class="btn btn-danger btn-sm" onclick="deleteTransaction('${t.id}')">🗑️</button>
        </div>
      </td>
    </tr>`).join('');
}

function formatDate(d) {
  const [y,m,day] = d.split('-');
  return `${day}/${m}/${y}`;
}

function clearFilters() {
  document.getElementById('filterMonth').value = '';
  document.getElementById('filterType').value = '';
  document.getElementById('filterCategory').value = '';
  document.getElementById('filterSearch').value = '';
  renderTransactions();
}

// ── ADD / EDIT TRANSACTION ────────────────────────────────────────────────
function openAddModal(prefillType = null) {
  editingTxId = null;
  document.getElementById('modalAddTitle').textContent = 'Novo Lançamento';
  document.getElementById('txAmount').value = '';
  document.getElementById('txDate').value = today();
  document.getElementById('txDescription').value = '';
  document.getElementById('txNote').value = '';
  document.getElementById('txRecurrent').checked = false;
  document.getElementById('txInstallment').checked = false;
  document.getElementById('installmentFields').style.display = 'none';
  setType(prefillType || 'expense');
  document.getElementById('txAmount').focus();
  document.getElementById('modalAdd').classList.add('open');
}


function editTransaction(id) {
  const t = state.transactions.find(x => x.id === id);
  if (!t) return;
  editingTxId = id;
  document.getElementById('modalAddTitle').textContent = 'Editar Lançamento';
  setType(t.type);
  document.getElementById('txAmount').value = t.amount;
  document.getElementById('txDate').value = t.date;
  document.getElementById('txDescription').value = t.description;
  document.getElementById('txCategory').value = t.category;
  document.getElementById('txNote').value = t.note || '';
  document.getElementById('txRecurrent').checked = t.recurrent;
  document.getElementById('txInstallment').checked = t.installment;
  if (t.installment) {
    document.getElementById('installmentFields').style.display = 'block';
    document.getElementById('txInstCurrent').value = t.installmentCurrent || '';
    document.getElementById('txInstTotal').value = t.installmentTotal || '';
  } else {
    document.getElementById('installmentFields').style.display = 'none';
  }
  document.getElementById('modalAdd').classList.add('open');
}

function setType(type) {
  currentType = type;
  const btnIncome  = document.getElementById('btnIncome');
  const btnExpense = document.getElementById('btnExpense');
  if (!btnIncome || !btnExpense) return;
  // Reset both first
  btnIncome.className  = '';
  btnExpense.className = '';
  // Apply active state
  if (type === 'income')  btnIncome.className  = 'active-income';
  if (type === 'expense') btnExpense.className = 'active-expense';
}

function toggleInstallment() {
  const checked = document.getElementById('txInstallment').checked;
  document.getElementById('installmentFields').style.display = checked ? 'block' : 'none';
}

async function saveTransaction() {
  const amount = parseFloat(document.getElementById('txAmount').value);
  const description = document.getElementById('txDescription').value.trim();
  const date  = document.getElementById('txDate').value;
  const category = document.getElementById('txCategory').value;
  const note  = document.getElementById('txNote').value.trim();
  const recurrent   = document.getElementById('txRecurrent').checked;
  const installment = document.getElementById('txInstallment').checked;

  if (!amount || amount <= 0) { showToast('Informe um valor válido', 'error'); return; }
  if (!description) { showToast('Informe uma descrição', 'error'); return; }
  if (!date) { showToast('Informe a data', 'error'); return; }

  const payload = {
    type: currentType, amount, description, date, category, note, recurrent, installment,
    installmentCurrent: installment ? parseInt(document.getElementById('txInstCurrent').value) : null,
    installmentTotal:   installment ? parseInt(document.getElementById('txInstTotal').value) : null,
  };

  if (editingTxId) {
    await apiPut(`/transactions/${editingTxId}`, payload);
    showToast('Lançamento atualizado!');
  } else {
    await apiPost('/transactions', payload);
    showToast('Lançamento adicionado!');
  }

  closeModal('modalAdd');
  await loadAll();
  populateMonthFilters();
  renderCurrentPage();
}

async function deleteTransaction(id) {
  if (!confirm('Remover este lançamento?')) return;
  await apiDelete(`/transactions/${id}`);
  showToast('Lançamento removido');
  await loadAll();
  populateMonthFilters();
  renderCurrentPage();
}

// ── PLANNING ──────────────────────────────────────────────────────────────
function renderPlanning() {
  renderGoals();
  renderFixedBills();
  renderForecast();
}

function renderGoals() {
  const el = document.getElementById('goalsList');
  if (state.goals.length === 0) {
    el.innerHTML = `<div class="empty-state"><div class="empty-icon">🎯</div><p>Nenhuma meta cadastrada</p></div>`;
    return;
  }
  el.innerHTML = state.goals.map(g => {
    const pct = Math.min(100, (g.current / g.target) * 100);
    const remaining = g.target - g.current;
    return `
      <div class="goal-card">
        <div class="goal-header">
          <span class="goal-name">${g.name}</span>
          <div style="display:flex;gap:8px;align-items:center">
            <span class="goal-pct">${fmtPct(pct)}</span>
            <button class="btn btn-danger btn-sm" onclick="deleteGoal('${g.id}')">🗑️</button>
          </div>
        </div>
        <div style="display:flex;justify-content:space-between;align-items:baseline">
          <span class="goal-current">${fmt(g.current)}</span>
          <span class="goal-target">meta: ${fmt(g.target)}</span>
        </div>
        <div class="progress-bar">
          <div class="progress-fill" style="width:${pct}%;background:${g.color}"></div>
        </div>
        <div class="goal-amounts">
          <span>🏁 Prazo: ${formatDate(g.deadline)}</span>
          <span>Faltam: <strong style="color:var(--text-primary)">${fmt(remaining)}</strong></span>
        </div>
      </div>`;
  }).join('');
}

function renderFixedBills() {
  const el = document.getElementById('fixedBillsList');
  const billIcons = {'Moradia':'🏠','Utilidades':'⚡','Saúde':'💊','Lazer':'🎮','Transporte':'🚗','Outros':'📦'};
  const total = state.fixedBills.filter(b => b.active).reduce((s,b) => s+b.amount, 0);

  el.innerHTML = state.fixedBills.map(b => `
    <div class="bill-row">
      <div class="bill-info">
        <div class="bill-icon">${billIcons[b.category]||'📦'}</div>
        <div>
          <div class="bill-name">${b.name}</div>
          <div class="bill-due">Vence dia ${b.dueDay}</div>
        </div>
      </div>
      <div style="display:flex;align-items:center;gap:10px">
        <span class="bill-amount">${fmt(b.amount)}</span>
        <button class="btn btn-danger btn-sm" onclick="deleteBill('${b.id}')">🗑️</button>
      </div>
    </div>`).join('');

  document.getElementById('fixedTotal').textContent = fmt(total);
}

function renderForecast() {
  const ym = getCurrentMonth();
  const txs = txForMonth(ym);
  const income  = sumType(txs, 'income');
  const fixedTotal = state.fixedBills.filter(b => b.active).reduce((s,b) => s+b.amount, 0);
  const free = income - fixedTotal;
  const rate = income > 0 ? ((free / income) * 100).toFixed(1) : '0.0';

  document.getElementById('forecastIncome').textContent  = fmt(income);
  document.getElementById('forecastFixed').textContent   = fmt(fixedTotal);
  document.getElementById('forecastFree').textContent    = fmt(free);
  document.getElementById('forecastFree').className = `stat-value ${free >= 0 ? 'text-green' : 'text-red'}`;
  document.getElementById('forecastRate').textContent    = `${rate}%`;
}

// Goals CRUD
function openGoalModal() {
  document.getElementById('goalName').value = '';
  document.getElementById('goalTarget').value = '';
  document.getElementById('goalCurrent').value = '0';
  document.getElementById('goalDeadline').value = '';
  document.getElementById('goalColor').value = '#22d3a0';
  document.getElementById('modalGoal').classList.add('open');
}

async function saveGoal() {
  const name    = document.getElementById('goalName').value.trim();
  const target  = parseFloat(document.getElementById('goalTarget').value);
  const current = parseFloat(document.getElementById('goalCurrent').value) || 0;
  const deadline= document.getElementById('goalDeadline').value;
  const color   = document.getElementById('goalColor').value;
  if (!name || !target || !deadline) { showToast('Preencha todos os campos', 'error'); return; }
  await apiPost('/goals', { name, target, current, deadline, color });
  showToast('Meta salva!');
  closeModal('modalGoal');
  await loadAll();
  renderPlanning();
}

async function deleteGoal(id) {
  if (!confirm('Remover esta meta?')) return;
  await apiDelete(`/goals/${id}`);
  await loadAll();
  renderPlanning();
}

// Bills CRUD
function openBillModal() {
  document.getElementById('billName').value = '';
  document.getElementById('billAmount').value = '';
  document.getElementById('billDue').value = '';
  document.getElementById('modalBill').classList.add('open');
}

async function saveBill() {
  const name     = document.getElementById('billName').value.trim();
  const amount   = parseFloat(document.getElementById('billAmount').value);
  const dueDay   = parseInt(document.getElementById('billDue').value);
  const category = document.getElementById('billCategory').value;
  if (!name || !amount || !dueDay) { showToast('Preencha todos os campos', 'error'); return; }
  await apiPost('/fixed-bills', { name, amount, dueDay, category, active: true });
  showToast('Conta fixa salva!');
  closeModal('modalBill');
  await loadAll();
  renderPlanning();
}

async function deleteBill(id) {
  if (!confirm('Remover esta conta fixa?')) return;
  await apiDelete(`/fixed-bills/${id}`);
  await loadAll();
  renderPlanning();
}

// ── ANALYTICS ─────────────────────────────────────────────────────────────
function renderAnalytics() {
  chartDefaults();
  const ym = document.getElementById('analyticsMonth').value || getCurrentMonth();
  const txs = txForMonth(ym);
  const expenses = txs.filter(t => t.type === 'expense');
  const income   = sumType(txs, 'income');
  const expense  = sumType(txs, 'expense');

  // Stats
  const avgExpense = expenses.length > 0 ? expense / expenses.length : 0;
  const topCat = getTopCategory(expenses);
  const statsEl = document.getElementById('analyticsStats');
  statsEl.innerHTML = `
    <div class="stat-row"><span class="stat-label">Total de receitas</span><span class="stat-value text-green">${fmt(income)}</span></div>
    <div class="stat-row"><span class="stat-label">Total de despesas</span><span class="stat-value text-red">${fmt(expense)}</span></div>
    <div class="stat-row"><span class="stat-label">Resultado</span><span class="stat-value ${income-expense>=0?'text-green':'text-red'}">${fmt(income-expense)}</span></div>
    <div class="stat-row"><span class="stat-label">Lançamentos no mês</span><span class="stat-value">${txs.length}</span></div>
    <div class="stat-row"><span class="stat-label">Ticket médio (despesas)</span><span class="stat-value">${fmt(avgExpense)}</span></div>
    <div class="stat-row"><span class="stat-label">Maior categoria de gasto</span><span class="stat-value">${topCat ? `${getCategoryIcon(topCat.cat)} ${topCat.cat}` : '—'}</span></div>
    <div class="stat-row"><span class="stat-label">Taxa de poupança</span><span class="stat-value text-blue">${income > 0 ? fmtPct(((income-expense)/income)*100) : '0%'}</span></div>
  `;

  // Top expenses table
  const topExpenses = [...expenses].sort((a,b) => b.amount - a.amount).slice(0,5);
  document.getElementById('topExpensesTable').innerHTML = topExpenses.map(t => `
    <tr>
      <td>${t.description}</td>
      <td><span class="cat-chip">${getCategoryIcon(t.category)} ${t.category}</span></td>
      <td class="text-red text-mono" style="font-weight:700">${fmt(t.amount)}</td>
    </tr>`).join('') || `<tr><td colspan="3" style="text-align:center;padding:20px;color:var(--text-muted)">Sem despesas</td></tr>`;

  // Category bar chart
  const byCat = {};
  expenses.forEach(t => { byCat[t.category] = (byCat[t.category]||0) + t.amount; });
  const sorted = Object.entries(byCat).sort((a,b)=>b[1]-a[1]);
  const maxV = sorted[0]?.[1] || 1;
  document.getElementById('categoryBars').innerHTML = sorted.map(([cat,val]) => `
    <div class="spend-bar-row">
      <span class="spend-bar-label">${getCategoryIcon(cat)} ${cat}</span>
      <div class="spend-bar-track">
        <div class="spend-bar-fill" style="width:${(val/maxV*100).toFixed(1)}%;background:${getCategoryColor(cat)}"></div>
      </div>
      <span class="spend-bar-value">${fmt(val)}</span>
    </div>`).join('') || '<p style="color:var(--text-muted);font-size:13px">Sem dados</p>';

  // Doughnut
  chartAnalyticsCat = destroyChart(chartAnalyticsCat);
  if (sorted.length > 0) {
    chartAnalyticsCat = new Chart(document.getElementById('chartAnalyticsCat').getContext('2d'), {
      type: 'doughnut',
      data: {
        labels: sorted.map(([c]) => `${getCategoryIcon(c)} ${c}`),
        datasets: [{ data: sorted.map(([,v])=>v), backgroundColor: sorted.map(([c])=>getCategoryColor(c)), borderWidth:2, borderColor:'#161a22', hoverOffset:8 }]
      },
      options: { responsive:true, maintainAspectRatio:false, cutout:'60%', plugins: { legend:{position:'right',labels:{boxWidth:12,padding:8,font:{size:11}}}, tooltip:{callbacks:{label:ctx=>` ${fmt(ctx.raw)}`}} } }
    });
  }

  // Evolution line
  chartEvolution = destroyChart(chartEvolution);
  const months = getAvailableMonths().reverse().slice(-5);
  chartEvolution = new Chart(document.getElementById('chartEvolution').getContext('2d'), {
    type: 'line',
    data: {
      labels: months.map(getMonthLabel),
      datasets: [
        { label: 'Receitas', data: months.map(m => sumType(txForMonth(m),'income')),  borderColor:'#22d3a0', backgroundColor:'rgba(34,211,160,0.08)', tension:0.4, fill:true, pointBackgroundColor:'#22d3a0', pointRadius:4 },
        { label: 'Despesas', data: months.map(m => sumType(txForMonth(m),'expense')), borderColor:'#f05252', backgroundColor:'rgba(240,82,82,0.08)', tension:0.4, fill:true, pointBackgroundColor:'#f05252', pointRadius:4 },
      ]
    },
    options: {
      responsive:true, maintainAspectRatio:false,
      plugins:{legend:{position:'top',labels:{boxWidth:12,padding:14}}},
      scales:{
        x:{grid:{color:'rgba(30,37,53,0.8)'},ticks:{color:'#8b96b0'}},
        y:{grid:{color:'rgba(30,37,53,0.8)'},ticks:{color:'#8b96b0',callback:v=>'R$'+(v/1000).toFixed(0)+'k'}}
      }
    }
  });
}

function getTopCategory(expenses) {
  const byCat = {};
  expenses.forEach(t => { byCat[t.category] = (byCat[t.category]||0) + t.amount; });
  const sorted = Object.entries(byCat).sort((a,b)=>b[1]-a[1]);
  return sorted.length > 0 ? { cat: sorted[0][0], val: sorted[0][1] } : null;
}

// ── Navigation ────────────────────────────────────────────────────────────
const PAGE_TITLES = { dashboard:'Dashboard', transactions:'Lançamentos', planning:'Metas & Contas Fixas', analytics:'Análise Financeira' };
let currentPage = 'dashboard';

function navigateTo(page) {
  document.querySelectorAll('.page').forEach(p => p.classList.remove('active'));
  document.querySelectorAll('.nav-item').forEach(n => n.classList.remove('active'));
  document.getElementById(`page-${page}`).classList.add('active');
  document.querySelector(`[data-page="${page}"]`).classList.add('active');
  document.getElementById('topbarTitle').textContent = PAGE_TITLES[page];
  currentPage = page;
  renderCurrentPage();
}

function renderCurrentPage() {
  if (currentPage === 'dashboard')    renderDashboard();
  if (currentPage === 'transactions') renderTransactions();
  if (currentPage === 'planning')     renderPlanning();
  if (currentPage === 'analytics')    renderAnalytics();
}

// ── Modals ────────────────────────────────────────────────────────────────
function closeModal(id) { document.getElementById(id).classList.remove('open'); }
document.querySelectorAll('.modal-overlay').forEach(m => {
  m.addEventListener('click', e => { if (e.target === m) m.classList.remove('open'); });
});

// ── Init ──────────────────────────────────────────────────────────────────
document.querySelectorAll('.nav-item').forEach(item => {
  item.addEventListener('click', () => navigateTo(item.dataset.page));
});

async function init() {
  updateSidebarDate();
  await loadAll();
  populateMonthFilters();
  renderDashboard();
}

init();
