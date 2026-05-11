/* ============================================================
   app.js – Sneat HTML/CSS/JS Core
   Hash-based router + shared UI (sidebar, topbar, theme)
============================================================ */

'use strict';

/* ── State ─────────────────────────────────────────────── */
const State = {
  theme: localStorage.getItem('theme') || 'light',
  currentRoute: '',
};

/* ── Helpers ────────────────────────────────────────────── */
const $ = (sel, ctx = document) => ctx.querySelector(sel);
const $$ = (sel, ctx = document) => [...ctx.querySelectorAll(sel)];

function el(tag, attrs = {}, ...children) {
  const node = document.createElement(tag);
  Object.entries(attrs).forEach(([k, v]) => {
    if (k === 'class') node.className = v;
    else if (k === 'html')  node.innerHTML = v;
    else node.setAttribute(k, v);
  });
  children.flat().forEach(c => node.append(typeof c === 'string' ? document.createTextNode(c) : c));
  return node;
}

function formatAmount(n) {
  return n > 0 ? `+$${Math.abs(n).toFixed(2)}` : `-$${Math.abs(n).toFixed(2)}`;
}

/* ── Theme ──────────────────────────────────────────────── */
function applyTheme() {
  document.body.classList.toggle('dark-theme', State.theme === 'dark');
  const btn = $('#theme-toggle');
  if (btn) btn.innerHTML = State.theme === 'dark'
    ? '<i class="bx bx-sun"></i>'
    : '<i class="bx bx-moon"></i>';
}

function toggleTheme() {
  State.theme = State.theme === 'dark' ? 'light' : 'dark';
  localStorage.setItem('theme', State.theme);
  applyTheme();
}

/* ── Sidebar ────────────────────────────────────────────── */
function buildSidebar() {
  const nav = [
    { title: 'Dashboard',        icon: 'bx bx-home',            route: 'dashboard' },
    { title: 'Account Settings', icon: 'bx bx-cog',             route: 'account-settings' },
    { section: 'Pages' },
    { title: 'Login',            icon: 'bx bx-log-in',          route: 'login', blank: true },
    { title: 'Register',         icon: 'bx bx-user-plus',       route: 'register', blank: true },
    { section: 'User Interface' },
    { title: 'Typography',       icon: 'bx bx-text',            route: 'typography' },
    { title: 'Icons',            icon: 'bx bx-show',            route: 'icons' },
    { title: 'Cards',            icon: 'bx bx-credit-card',     route: 'cards' },
    { title: 'Tables',           icon: 'bx bx-table',           route: 'tables' },
    { title: 'Form Layouts',     icon: 'bx bxs-layout',         route: 'form-layouts' },
  ];

  const ul = el('ul', { class: 'nav-list' });
  nav.forEach(item => {
    if (item.section) {
      ul.append(el('li', { class: 'nav-section-title', html: item.section }));
      return;
    }
    const href = item.blank ? `#${item.route}` : `#${item.route}`;
    const a = el('a', { href, 'data-route': item.route },
      el('i', { class: item.icon }),
      el('span', {}, item.title)
    );
    const li = el('li', { class: 'nav-item' });
    li.append(a);
    ul.append(li);
  });

  return ul;
}

function highlightNav(route) {
  $$('.nav-item a').forEach(a => {
    a.classList.toggle('active', a.dataset.route === route);
  });
}

/* ── User Profile Dropdown ──────────────────────────────── */
function initDropdown() {
  const toggle = $('#user-avatar-btn');
  const menu   = $('#user-dropdown');
  if (!toggle || !menu) return;
  toggle.addEventListener('click', e => {
    e.stopPropagation();
    menu.classList.toggle('open');
  });
  document.addEventListener('click', () => menu.classList.remove('open'));
}

/* ── Sidebar Toggle (desktop collapse + mobile slide) ────── */
let sidebarCollapsed = false;

function initSidebarToggle() {
  const sidebar = $('#app-sidebar');
  const overlay = $('#sidebar-overlay');
  const menuBtn = $('#menu-toggle');
  const main    = $('.main-content');
  if (!sidebar || !menuBtn) return;

  const isMobile = () => window.innerWidth <= 1024;

  function openMobile()  { sidebar.classList.add('open');  overlay && overlay.classList.add('open'); }
  function closeMobile() { sidebar.classList.remove('open'); overlay && overlay.classList.remove('open'); }

  function collapseDesktop() {
    sidebarCollapsed = true;
    sidebar.classList.add('collapsed');
    main && main.classList.add('sidebar-collapsed');
  }

  function expandDesktop() {
    sidebarCollapsed = false;
    sidebar.classList.remove('collapsed');
    main && main.classList.remove('sidebar-collapsed');
  }

  menuBtn.addEventListener('click', () => {
    if (isMobile()) {
      sidebar.classList.contains('open') ? closeMobile() : openMobile();
    } else {
      sidebarCollapsed ? expandDesktop() : collapseDesktop();
    }
  });

  overlay && overlay.addEventListener('click', closeMobile);

  // Auto-close mobile sidebar when a nav link is clicked
  sidebar.addEventListener('click', e => {
    if (isMobile() && e.target.closest('.nav-item a')) closeMobile();
  });

  window.addEventListener('resize', () => {
    if (!isMobile()) closeMobile();
    else expandDesktop();
  });
}

/* keep old name as alias so buildShell() call below still works */
function initMobileSidebar() { initSidebarToggle(); }

/* ── Circular Progress (SVG) ────────────────────────────── */
function circularProgress(value, size = 45, stroke = 4, color = '#7367F0') {
  const r = (size - stroke * 2) / 2;
  const circ = 2 * Math.PI * r;
  const offset = circ - (value / 100) * circ;
  const cx = size / 2, cy = size / 2;
  return `
    <div class="circular-progress" style="width:${size}px;height:${size}px;">
      <svg width="${size}" height="${size}">
        <circle cx="${cx}" cy="${cy}" r="${r}" fill="none"
          stroke="rgba(115,103,240,.15)" stroke-width="${stroke}"/>
        <circle cx="${cx}" cy="${cy}" r="${r}" fill="none"
          stroke="${color}" stroke-width="${stroke}"
          stroke-dasharray="${circ}" stroke-dashoffset="${offset}"
          stroke-linecap="round"/>
      </svg>
      <div class="circular-progress-label">${value}%</div>
    </div>`;
}

/* ── Shell HTML Builder ─────────────────────────────────── */
function buildShell() {
  document.body.innerHTML = `
    <div class="sidebar-overlay" id="sidebar-overlay"></div>
    <div class="app-wrapper">
      <aside class="sidebar" id="app-sidebar">
        <a class="sidebar-logo" href="#dashboard">
          <svg width="28" height="28" viewBox="0 0 32 32" fill="none">
            <rect width="32" height="32" rx="8" fill="#7367F0"/>
            <path d="M8 24L16 8l8 16" stroke="#fff" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/>
            <circle cx="16" cy="16" r="3" fill="#fff"/>
          </svg>
          <span class="sidebar-logo-text">sneat</span>
        </a>
        <nav id="sidebar-nav"></nav>
        <div class="sidebar-upgrade">
          <a href="https://themeselection.com" target="_blank" rel="noopener">
            <img src="assets/images/pro/upgrade-banner-light.png" alt="Upgrade" id="upgrade-banner"/>
          </a>
        </div>
      </aside>
      <div class="main-content">
        <div class="topbar-wrapper">
          <header class="topbar">
            <div class="topbar-left">
              <button class="icon-btn" id="menu-toggle" aria-label="Toggle menu">
                <i class="bx bx-menu"></i>
              </button>
              <div class="search-trigger">
                <button class="icon-btn" aria-label="Search"><i class="bx bx-search"></i></button>
                <span class="d-none d-md-flex align-center text-disabled">
                  Search <span class="meta-key ms-2">⌘K</span>
                </span>
              </div>
            </div>
            <div class="topbar-right">
              <a class="icon-btn" href="https://github.com/themeselection/sneat-vuetify-vuejs-admin-template-free"
                 target="_blank" rel="noopener" aria-label="GitHub">
                <i class="bx bxl-github"></i>
              </a>
              <button class="icon-btn" aria-label="Notifications"><i class="bx bx-bell"></i></button>
              <button class="icon-btn" id="theme-toggle" aria-label="Toggle theme">
                <i class="bx bx-moon"></i>
              </button>
              <div class="user-profile">
                <div class="user-avatar" id="user-avatar-btn">
                  <img src="assets/images/avatars/avatar-1.png" alt="User avatar"/>
                  <span class="online-dot"></span>
                </div>
                <div class="dropdown-menu" id="user-dropdown">
                  <div class="dropdown-user-header">
                    <div class="user-avatar-sm">
                      <img src="assets/images/avatars/avatar-1.png" alt="avatar"/>
                      <span class="online-dot"></span>
                    </div>
                    <div>
                      <div class="dropdown-user-name">John Doe</div>
                      <div class="dropdown-user-role">Admin</div>
                    </div>
                  </div>
                  <div class="dropdown-divider"></div>
                  <a class="dropdown-item" href="#account-settings">
                    <i class="bx bx-user"></i> Profile
                  </a>
                  <a class="dropdown-item" href="#account-settings">
                    <i class="bx bx-cog"></i> Settings
                  </a>
                  <a class="dropdown-item" href="#">
                    <i class="bx bx-dollar"></i> Pricing
                  </a>
                  <a class="dropdown-item" href="#">
                    <i class="bx bx-help-circle"></i> FAQ
                  </a>
                  <div class="dropdown-divider"></div>
                  <a class="dropdown-item" href="#login">
                    <i class="bx bx-log-out"></i> Logout
                  </a>
                </div>
              </div>
            </div>
          </header>
        </div>
        <main class="page-content" id="page-container"></main>
        <footer class="app-footer">
          <span>© 2024 <a href="https://themeselection.com" target="_blank">ThemeSelection</a></span>
          <span>Made with ❤️ – converted to plain HTML/CSS/JS</span>
        </footer>
      </div>
    </div>`;

  // Populate sidebar nav
  $('#sidebar-nav').append(buildSidebar());

  // Wire up events
  applyTheme();
  initDropdown();
  initMobileSidebar();
  $('#theme-toggle').addEventListener('click', toggleTheme);
}

/* ── Router ─────────────────────────────────────────────── */
const routes = {};

function registerRoute(name, renderFn) {
  routes[name] = renderFn;
}

function navigate(route) {
  if (!route) route = 'dashboard';
  State.currentRoute = route;

  // Auth pages use blank layout
  const authPages = ['login', 'register'];
  if (authPages.includes(route)) {
    document.body.innerHTML = '';
    const fn = routes[route];
    if (fn) { fn(document.body); return; }
  }

  // Ensure shell is built
  if (!$('#page-container')) buildShell();
  highlightNav(route);

  const container = $('#page-container');
  if (!container) return;
  container.innerHTML = '';

  const fn = routes[route];
  if (fn) {
    fn(container);
  } else {
    container.innerHTML = `
      <div style="text-align:center;padding:4rem 1rem">
        <h1 style="font-size:5rem;font-weight:800;color:var(--primary)">404</h1>
        <p style="font-size:1.1rem;color:var(--text-secondary);margin:.5rem 0 1.5rem">
          Page not found
        </p>
        <a class="btn btn-primary" href="#dashboard">Go to Dashboard</a>
      </div>`;
  }

  // Update upgrade banner for theme
  const banner = $('#upgrade-banner');
  if (banner) banner.src = State.theme === 'dark'
    ? 'assets/images/pro/upgrade-banner-dark.png'
    : 'assets/images/pro/upgrade-banner-light.png';
}

function initRouter() {
  function resolve() {
    const hash = location.hash.replace('#', '') || 'dashboard';
    navigate(hash);
  }
  window.addEventListener('hashchange', resolve);
  resolve();
}

/* ── Boot ───────────────────────────────────────────────── */
document.addEventListener('DOMContentLoaded', initRouter);

/* ── Expose helpers for page modules ─────────────────────── */
window.circularProgress = circularProgress;
window.State = State;
window.applyTheme = applyTheme;
window.registerRoute = registerRoute;
