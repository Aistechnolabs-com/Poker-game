/* ============================================================
   auth.js – Login & Register pages (blank layout)
============================================================ */

/* ─── Shared logo SVG ─── */
const logoSVG = `
  <svg width="32" height="32" viewBox="0 0 32 32" fill="none">
    <rect width="32" height="32" rx="8" fill="#7367F0"/>
    <path d="M8 24L16 8l8 16" stroke="#fff" stroke-width="2.5"
          stroke-linecap="round" stroke-linejoin="round"/>
    <circle cx="16" cy="16" r="3" fill="#fff"/>
  </svg>`;

const socialButtons = `
  <div class="auth-providers">
    <button class="auth-provider-btn facebook" aria-label="Login with Facebook">
      <i class="bx bxl-facebook"></i>
    </button>
    <button class="auth-provider-btn twitter" aria-label="Login with Twitter">
      <i class="bx bxl-twitter"></i>
    </button>
    <button class="auth-provider-btn github" aria-label="Login with GitHub">
      <i class="bx bxl-github"></i>
    </button>
  </div>`;

/* ─── Login Page ─── */
registerRoute('login', function(body) {
  body.innerHTML = `
    <div class="auth-wrapper">
      <div class="auth-card">
        <a class="auth-logo" href="#dashboard">
          ${logoSVG}
          <span class="auth-logo-text">sneat</span>
        </a>
        <h1 class="auth-title">Welcome to sneat! 👋🏻</h1>
        <p class="auth-subtitle">Please sign-in to your account and start the adventure</p>

        <form id="login-form" novalidate>
          <!-- Email -->
          <div class="form-group" id="l-email-group">
            <label for="l-email">Email</label>
            <input class="form-control" id="l-email" type="email"
                   placeholder="johndoe@email.com" autofocus autocomplete="email"/>
            <div class="form-error">Enter a valid email address.</div>
          </div>

          <!-- Password -->
          <div class="form-group" id="l-pw-group">
            <label for="l-pw">Password</label>
            <div class="input-right-icon">
              <input class="form-control" id="l-pw" type="password"
                     placeholder="············" autocomplete="current-password"/>
              <button type="button" class="toggle-pw" data-target="l-pw" aria-label="Show password">
                <i class="bx bx-show"></i>
              </button>
            </div>
            <div class="form-error">Password is required.</div>
          </div>

          <!-- Remember + Forgot -->
          <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:1rem;flex-wrap:wrap;gap:.5rem;">
            <label class="form-check">
              <input type="checkbox" id="l-remember"/>
              <span>Remember me</span>
            </label>
            <a href="#" class="text-primary" style="font-size:.875rem;">Forgot Password?</a>
          </div>

          <button class="btn btn-primary btn-block" type="submit">Login</button>
        </form>

        <p class="auth-footer-text">
          New on our platform?
          <a href="#register">Create an account</a>
        </p>

        <div class="auth-divider">or</div>
        ${socialButtons}
      </div>
    </div>`;

  // Apply saved theme
  applyTheme();

  // Validation
  const form = document.getElementById('login-form');
  form && form.addEventListener('submit', e => {
    e.preventDefault();
    const email = document.getElementById('l-email')?.value.trim();
    const pw    = document.getElementById('l-pw')?.value;
    let ok = true;

    const emailGroup = document.getElementById('l-email-group');
    const pwGroup    = document.getElementById('l-pw-group');

    const emailOk = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
    emailGroup && emailGroup.classList.toggle('has-error', !emailOk);
    if (!emailOk) ok = false;

    const pwOk = pw && pw.length > 0;
    pwGroup && pwGroup.classList.toggle('has-error', !pwOk);
    if (!pwOk) ok = false;

    if (ok) {
      // Successful login → navigate to dashboard
      location.hash = '#dashboard';
    }
  });

  // Password toggle
  document.querySelectorAll('.toggle-pw').forEach(btn => {
    btn.addEventListener('click', () => {
      const inp = document.getElementById(btn.dataset.target);
      if (!inp) return;
      inp.type = inp.type === 'text' ? 'password' : 'text';
      const icon = btn.querySelector('i');
      if (icon) icon.className = inp.type === 'text' ? 'bx bx-hide' : 'bx bx-show';
    });
  });
});

/* ─── Register Page ─── */
registerRoute('register', function(body) {
  body.innerHTML = `
    <div class="auth-wrapper">
      <div class="auth-card">
        <a class="auth-logo" href="#dashboard">
          ${logoSVG}
          <span class="auth-logo-text">sneat</span>
        </a>
        <h1 class="auth-title">Adventure starts here 🚀</h1>
        <p class="auth-subtitle">Make your app management easy and fun!</p>

        <form id="reg-form" novalidate>
          <!-- Username -->
          <div class="form-group" id="r-user-group">
            <label for="r-user">Username</label>
            <input class="form-control" id="r-user" type="text" placeholder="Johndoe" autofocus/>
            <div class="form-error">Username is required.</div>
          </div>

          <!-- Email -->
          <div class="form-group" id="r-email-group">
            <label for="r-email">Email</label>
            <input class="form-control" id="r-email" type="email" placeholder="johndoe@email.com"/>
            <div class="form-error">Enter a valid email address.</div>
          </div>

          <!-- Password -->
          <div class="form-group" id="r-pw-group">
            <label for="r-pw">Password</label>
            <div class="input-right-icon">
              <input class="form-control" id="r-pw" type="password" placeholder="············"/>
              <button type="button" class="toggle-pw" data-target="r-pw" aria-label="Show password">
                <i class="bx bx-show"></i>
              </button>
            </div>
            <div class="form-error">Password must be at least 6 characters.</div>
          </div>

          <!-- Privacy Policy -->
          <div class="form-group">
            <label class="form-check">
              <input type="checkbox" id="r-policy"/>
              <span>
                I agree to
                <a href="#" class="text-primary">privacy policy &amp; terms</a>
              </span>
            </label>
          </div>

          <button class="btn btn-primary btn-block" type="submit">Sign up</button>
        </form>

        <p class="auth-footer-text">
          Already have an account?
          <a href="#login">Sign in instead</a>
        </p>

        <div class="auth-divider">or</div>
        ${socialButtons}
      </div>
    </div>`;

  applyTheme();

  // Validation
  const form = document.getElementById('reg-form');
  form && form.addEventListener('submit', e => {
    e.preventDefault();
    const user  = document.getElementById('r-user')?.value.trim();
    const email = document.getElementById('r-email')?.value.trim();
    const pw    = document.getElementById('r-pw')?.value;
    let ok = true;

    const emailOk = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
    document.getElementById('r-user-group')?.classList.toggle('has-error', !user);
    document.getElementById('r-email-group')?.classList.toggle('has-error', !emailOk);
    document.getElementById('r-pw-group')?.classList.toggle('has-error', pw.length < 6);

    if (!user || !emailOk || pw.length < 6) ok = false;
    if (ok) location.hash = '#dashboard';
  });

  document.querySelectorAll('.toggle-pw').forEach(btn => {
    btn.addEventListener('click', () => {
      const inp = document.getElementById(btn.dataset.target);
      if (!inp) return;
      inp.type = inp.type === 'text' ? 'password' : 'text';
      const icon = btn.querySelector('i');
      if (icon) icon.className = inp.type === 'text' ? 'bx bx-hide' : 'bx bx-show';
    });
  });
});

/* ─── Account Settings (placeholder) ─── */
registerRoute('account-settings', function(container) {
  container.innerHTML = `
    <div class="row">
      <div class="col col-12">
        <div class="card">
          <div class="card-header"><div class="card-title">Account Settings</div></div>
          <div class="card-body">
            <div class="row">
              <div class="col col-6">
                <div class="form-group">
                  <label for="as-fn">First Name</label>
                  <input class="form-control" id="as-fn" type="text" value="John" placeholder="First Name"/>
                </div>
              </div>
              <div class="col col-6">
                <div class="form-group">
                  <label for="as-ln">Last Name</label>
                  <input class="form-control" id="as-ln" type="text" value="Doe" placeholder="Last Name"/>
                </div>
              </div>
              <div class="col col-6">
                <div class="form-group">
                  <label for="as-email">Email</label>
                  <input class="form-control" id="as-email" type="email" value="johndoe@example.com"/>
                </div>
              </div>
              <div class="col col-6">
                <div class="form-group">
                  <label for="as-phone">Phone</label>
                  <input class="form-control" id="as-phone" type="tel" value="+1 234 567 890"/>
                </div>
              </div>
              <div class="col col-12">
                <div style="display:flex;gap:1rem;margin-top:.5rem;">
                  <button class="btn btn-primary" onclick="alert('Settings saved!')">Save Changes</button>
                  <button class="btn btn-secondary" type="reset">Reset</button>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>`;
});

/* ─── Other placeholder routes ─── */
['typography','icons','cards'].forEach(name => {
  registerRoute(name, function(container) {
    container.innerHTML = `
      <div class="card">
        <div class="card-header"><div class="card-title" style="text-transform:capitalize;">${name}</div></div>
        <div class="card-body">
          <p style="color:var(--text-secondary);">
            This page is a placeholder for the <strong>${name}</strong> section.
            Full content would be added here following the same pattern as other pages.
          </p>
        </div>
      </div>`;
  });
});
