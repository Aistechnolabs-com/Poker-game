/* ============================================================
   dashboard.js – Dashboard page (ApexCharts driven)
============================================================ */

registerRoute('dashboard', function(container) {
  container.innerHTML = `
  <div class="row" id="dashboard-root">

    <!-- Congratulations -->
    <div class="col col-8">
      <div class="congrats-card card">
        <div class="congrats-card-inner">
          <div class="congrats-card-body">
            <div class="congrats-card-title">Congratulations John! 🎉</div>
            <p class="congrats-card-text">
              You have done 72% 🤩 more sales today.<br>
              Check your new raising badge in your profile.
            </p>
            <button class="btn btn-secondary btn-sm">View Badges</button>
          </div>
          <div class="congrats-card-image">
            <img src="assets/images/cards/illustration-john-light.png"
                 id="john-illustration" alt="John illustration"/>
          </div>
        </div>
      </div>
    </div>

    <!-- Stat Cards -->
    <div class="col col-4">
      <div class="row stat-cols">
        <div class="col col-6">
          <div class="stat-card">
            <div class="stat-card-icon"><img src="assets/images/cards/chart-success.png" alt="profit"/></div>
            <div class="stat-card-title">Profit</div>
            <div class="stat-card-value">$12,628</div>
            <div class="stat-card-change positive">▲ 72.80%</div>
          </div>
        </div>
        <div class="col col-6">
          <div class="stat-card">
            <div class="stat-card-icon"><img src="assets/images/cards/wallet-info.png" alt="sales"/></div>
            <div class="stat-card-title">Sales</div>
            <div class="stat-card-value">$4,679</div>
            <div class="stat-card-change positive">▲ 28.42%</div>
          </div>
        </div>
      </div>
    </div>

    <!-- Total Revenue Chart -->
    <div class="col col-8">
      <div class="card">
        <div class="card-header">
          <div><div class="card-title">Total Revenue</div></div>
        </div>
        <div class="card-body-nb">
          <div id="total-revenue-chart"></div>
          <div style="display:flex;gap:1.5rem;padding:0 1rem 1rem;flex-wrap:wrap;">
            <div style="display:flex;align-items:center;gap:.6rem;">
              <div style="width:2.25rem;height:2.25rem;background:var(--primary-light);border-radius:6px;display:flex;align-items:center;justify-content:center;">
                <i class="bx bx-dollar" style="color:var(--primary);font-size:1.1rem;"></i>
              </div>
              <div><div class="fs-xs text-disabled">2025</div><div class="fw-600">$32.5k</div></div>
            </div>
            <div style="display:flex;align-items:center;gap:.6rem;">
              <div style="width:2.25rem;height:2.25rem;background:rgba(0,207,232,.12);border-radius:6px;display:flex;align-items:center;justify-content:center;">
                <i class="bx bx-wallet" style="color:var(--info);font-size:1.1rem;"></i>
              </div>
              <div><div class="fs-xs text-disabled">2024</div><div class="fw-600">$41.2k</div></div>
            </div>
          </div>
        </div>
      </div>
    </div>

    <!-- Right column: Stat + Profit -->
    <div class="col col-4">
      <div class="row stat-cols">
        <div class="col col-6">
          <div class="stat-card">
            <div class="stat-card-icon"><img src="assets/images/cards/paypal-error.png" alt="payments"/></div>
            <div class="stat-card-title">Payments</div>
            <div class="stat-card-value">$2,468</div>
            <div class="stat-card-change negative">▼ 14.82%</div>
          </div>
        </div>
        <div class="col col-6">
          <div class="stat-card">
            <div class="stat-card-icon"><img src="assets/images/cards/credit-card-primary.png" alt="transactions"/></div>
            <div class="stat-card-title">Transactions</div>
            <div class="stat-card-value">$14,857</div>
            <div class="stat-card-change positive">▲ 28.14%</div>
          </div>
        </div>
        <div class="col col-12">
          <div class="card">
            <div class="card-body" style="display:flex;justify-content:space-between;align-items:center;gap:.5rem;">
              <div>
                <h6 style="font-size:.95rem;font-weight:600;margin-bottom:.35rem;">Profile Report</h6>
                <span class="chip chip-warning">Year 2022</span>
                <div style="margin-top:.75rem;">
                  <div class="text-success fs-sm fw-600">▲ 68.2%</div>
                  <div style="font-size:1.2rem;font-weight:700;">$84,686k</div>
                </div>
              </div>
              <div id="profit-sparkline"></div>
            </div>
          </div>
        </div>
      </div>
    </div>

    <!-- Order Statistics -->
    <div class="col col-4">
      <div class="card">
        <div class="card-header">
          <div>
            <div class="card-title">Order Statistics</div>
            <div class="card-subtitle">42.82k Total Sales</div>
          </div>
        </div>
        <div class="card-body">
          <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:.75rem;">
            <div>
              <div style="font-size:1.6rem;font-weight:700;">8,258</div>
              <div class="fs-sm text-disabled">Total Orders</div>
            </div>
            <div id="orders-donut"></div>
          </div>
          <ul class="order-list">
            <li class="order-item">
              <div class="order-icon primary"><i class="bx bx-mobile-alt"></i></div>
              <div class="order-meta">
                <div class="order-title">Electronic</div>
                <div class="order-subtitle">Mobile, Earbuds, TV</div>
              </div>
              <div class="order-amount">82.5k</div>
            </li>
            <li class="order-item">
              <div class="order-icon success"><i class="bx bx-closet"></i></div>
              <div class="order-meta">
                <div class="order-title">Fashion</div>
                <div class="order-subtitle">Tshirt, Jeans, Shoes</div>
              </div>
              <div class="order-amount">23.8k</div>
            </li>
            <li class="order-item">
              <div class="order-icon info"><i class="bx bx-home"></i></div>
              <div class="order-meta">
                <div class="order-title">Decor</div>
                <div class="order-subtitle">Fine Art, Dining</div>
              </div>
              <div class="order-amount">849</div>
            </li>
            <li class="order-item">
              <div class="order-icon secondary"><i class="bx bx-football"></i></div>
              <div class="order-meta">
                <div class="order-title">Sports</div>
                <div class="order-subtitle">Football, Cricket Kit</div>
              </div>
              <div class="order-amount">99</div>
            </li>
          </ul>
        </div>
      </div>
    </div>

    <!-- Finance Tabs -->
    <div class="col col-4">
      <div class="card">
        <div class="card-body" style="padding-bottom:.5rem;">
          <div class="tabs" id="finance-tabs">
            <button class="tab-btn active" data-tab="income">Income</button>
            <button class="tab-btn" data-tab="expenses">Expenses</button>
            <button class="tab-btn" data-tab="profit">Profit</button>
          </div>
        </div>
        <div class="finance-header" id="finance-header"></div>
        <div class="card-body-nb">
          <div id="finance-chart"></div>
        </div>
        <div class="finance-footer" id="finance-footer"></div>
      </div>
    </div>

    <!-- Transactions -->
    <div class="col col-4">
      <div class="card">
        <div class="card-header"><div class="card-title">Transactions</div></div>
        <div class="card-body">
          <ul class="transaction-list" id="transaction-list"></ul>
        </div>
      </div>
    </div>

  </div>`;

  // Render charts after DOM is ready
  requestAnimationFrame(() => {
    renderTotalRevenueChart();
    renderOrdersDonut();
    renderProfitSparkline();
    renderFinanceChart('income');
    renderTransactions();
    initFinanceTabs();
    updateJohnIllustration();
  });
});

/* ── John illustration (theme-aware) ─── */
function updateJohnIllustration() {
  const img = document.getElementById('john-illustration');
  if (!img) return;
  img.src = State.theme === 'dark'
    ? 'assets/images/cards/illustration-john-dark.png'
    : 'assets/images/cards/illustration-john-light.png';
}

/* ── Total Revenue Bar+Radial ─── */
function renderTotalRevenueChart() {
  const el = document.getElementById('total-revenue-chart');
  if (!el || typeof ApexCharts === 'undefined') return;

  const chart = new ApexCharts(el, {
    chart: { type: 'bar', height: 300, stacked: true, toolbar: { show: false }, parentHeightOffset: 0 },
    series: [
      { name: '2025', data: [18, 7, 15, 29, 18, 12, 9] },
      { name: '2024', data: [-13, -18, -9, -14, -5, -17, -15] },
    ],
    colors: ['#696CFF', '#03C3EC'],
    dataLabels: { enabled: false },
    stroke: { width: 6, lineCap: 'round', colors: ['#fff'] },
    legend: { position: 'top', horizontalAlign: 'left' },
    plotOptions: { bar: { borderRadius: 8, columnWidth: '32%' } },
    xaxis: {
      categories: ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul'],
      axisBorder: { show: false }, axisTicks: { show: false },
    },
    grid: { borderColor: 'rgba(47,43,61,.08)' },
    states: { hover: { filter: { type: 'none' } }, active: { filter: { type: 'none' } } },
  });
  chart.render();
}

/* ── Orders Donut ─── */
function renderOrdersDonut() {
  const el = document.getElementById('orders-donut');
  if (!el || typeof ApexCharts === 'undefined') return;
  const chart = new ApexCharts(el, {
    chart: { type: 'donut', height: 130, width: 110, sparkline: { enabled: true } },
    series: [45, 80, 20, 40],
    labels: ['Fashion', 'Electronic', 'Sports', 'Decor'],
    colors: ['#28c76f', '#7367F0', '#a8aaae', '#00cfe8'],
    dataLabels: { enabled: false },
    legend: { show: false },
    tooltip: { enabled: false },
    stroke: { width: 4, colors: ['#fff'] },
    plotOptions: {
      pie: {
        donut: {
          size: '75%',
          labels: {
            show: true,
            total: { show: true, label: 'Weekly', formatter: () => '38%', fontSize: '12px' },
            value: { fontSize: '22px', fontWeight: 700 },
          },
        },
      },
    },
    states: { hover: { filter: { type: 'none' } }, active: { filter: { type: 'none' } } },
  });
  chart.render();
}

/* ── Profit Sparkline ─── */
function renderProfitSparkline() {
  const el = document.getElementById('profit-sparkline');
  if (!el || typeof ApexCharts === 'undefined') return;
  const chart = new ApexCharts(el, {
    chart: { type: 'line', height: 100, width: 120, sparkline: { enabled: true },
      dropShadow: { enabled: true, top: 12, blur: 4, opacity: 0.15 } },
    series: [{ data: [30, 58, 35, 53, 50, 68] }],
    colors: ['#ff9f43'],
    stroke: { width: 3, curve: 'smooth', lineCap: 'round' },
    tooltip: { enabled: false },
  });
  chart.render();
}

/* ── Finance Chart ─── */
const financeData = {
  income:   { title: 'Total Income',   stats: '$459.1k', pct: 65,   amount: '6.5k', compare: '$39k',  img: 'assets/images/cards/wallet-primary.png',  data: [24,21,30,22,42,26,35,29] },
  expenses: { title: 'Total Expenses', stats: '$316.5k', pct: 27.8, amount: '7.2k', compare: '$16k',  img: 'assets/images/cards/paypal-error.png',    data: [24,21,30,25,42,26,35,29] },
  profit:   { title: 'Total Profit',   stats: '$147.9k', pct: 35.1, amount: '4.5k', compare: '$28k',  img: 'assets/images/cards/chart-success.png',   data: [24,21,30,22,42,26,35,35] },
};
let financeChart = null;

function renderFinanceChart(tab) {
  const d = financeData[tab];
  // Header
  const header = document.getElementById('finance-header');
  if (header) header.innerHTML = `
    <div class="finance-icon"><img src="${d.img}" alt="${d.title}"/></div>
    <div>
      <div class="finance-label">${d.title}</div>
      <div style="display:flex;align-items:center;gap:.5rem;">
        <span class="finance-stats">${d.stats}</span>
        <span class="finance-change positive fs-sm">▲ ${d.pct}%</span>
      </div>
    </div>`;

  // Footer
  const footer = document.getElementById('finance-footer');
  if (footer) footer.innerHTML = `
    ${circularProgress(d.pct, 48, 4)}
    <div>
      <div class="finance-week-title">${tab.charAt(0).toUpperCase()+tab.slice(1)} this week</div>
      <div class="finance-week-sub">${d.compare} less than last week</div>
    </div>`;

  // Chart
  const el = document.getElementById('finance-chart');
  if (!el || typeof ApexCharts === 'undefined') return;
  if (financeChart) { financeChart.destroy(); financeChart = null; }

  financeChart = new ApexCharts(el, {
    chart: { type: 'area', height: 200, toolbar: { show: false }, parentHeightOffset: 0 },
    series: [{ data: d.data }],
    colors: ['#696CFF'],
    dataLabels: { enabled: false },
    stroke: { width: 3, curve: 'smooth' },
    fill: { type: 'gradient', gradient: { opacityFrom: .5, opacityTo: .15 } },
    xaxis: {
      categories: ['', 'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul'],
      axisBorder: { show: false }, axisTicks: { show: false },
    },
    yaxis: { show: false },
    grid: { borderColor: 'rgba(47,43,61,.08)', strokeDashArray: 4 },
    tooltip: { enabled: false },
    markers: {
      size: 6, fillColors: ['#fff'],
      strokeColors: ['#696CFF'], strokeWidth: 3,
      discrete: [{ seriesIndex: 0, dataPointIndex: d.data.length - 1, size: 7, fillColor: '#fff', strokeColor: '#696CFF' }],
    },
  });
  financeChart.render();
}

function initFinanceTabs() {
  const tabs = document.getElementById('finance-tabs');
  if (!tabs) return;
  tabs.addEventListener('click', e => {
    const btn = e.target.closest('.tab-btn');
    if (!btn) return;
    tabs.querySelectorAll('.tab-btn').forEach(b => b.classList.remove('active'));
    btn.classList.add('active');
    renderFinanceChart(btn.dataset.tab);
  });
}

/* ── Transactions ─── */
function renderTransactions() {
  const transactions = [
    { method: 'Paypal',      desc: 'Send money',   amount: +82.6,   icon: 'assets/images/cards/paypal-error.png',        color: 'error' },
    { method: 'Wallet',      desc: "Mac'D",         amount: +270.69, icon: 'assets/images/cards/wallet-primary.png',      color: 'primary' },
    { method: 'Transfer',    desc: 'Refund',        amount: +637.91, icon: 'assets/images/cards/chart-info.png',          color: 'info' },
    { method: 'Credit Card', desc: 'Ordered Food',  amount: -838.71, icon: 'assets/images/cards/credit-card-success.png', color: 'success' },
    { method: 'Wallet',      desc: 'Starbucks',     amount: +203.33, icon: 'assets/images/cards/wallet-primary.png',      color: 'primary' },
    { method: 'Mastercard',  desc: 'Ordered Food',  amount: -92.45,  icon: 'assets/images/cards/credit-card-warning.png', color: 'warning' },
  ];

  const list = document.getElementById('transaction-list');
  if (!list) return;
  list.innerHTML = transactions.map(t => `
    <li class="transaction-item">
      <div class="transaction-icon ${t.color}">
        <img src="${t.icon}" alt="${t.method}"/>
      </div>
      <div class="transaction-meta">
        <div class="transaction-method">${t.method}</div>
        <div class="transaction-desc">${t.desc}</div>
      </div>
      <div>
        <div class="transaction-amount ${t.amount > 0 ? 'plus' : 'minus'}">
          ${t.amount > 0 ? '+' : '-'}$${Math.abs(t.amount).toFixed(2)}
        </div>
        <div class="transaction-usd">USD</div>
      </div>
    </li>`).join('');
}
