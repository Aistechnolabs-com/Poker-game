/* ============================================================
   forms.js – Form Layouts page with validation
============================================================ */

registerRoute('form-layouts', function(container) {
  container.innerHTML = `
    <div class="row">

      <!-- Vertical Form -->
      <div class="col col-6">
        <div class="card">
          <div class="card-header"><div class="card-title">Vertical Form</div></div>
          <div class="card-body">
            <form id="vertical-form" novalidate>
              <div class="form-group" id="vf-name-group">
                <label for="vf-name">First Name</label>
                <input class="form-control" id="vf-name" type="text" placeholder="John"/>
                <div class="form-error">First name is required.</div>
              </div>
              <div class="form-group" id="vf-email-group">
                <label for="vf-email">Email</label>
                <input class="form-control" id="vf-email" type="email" placeholder="johndoe@example.com"/>
                <div class="form-error">Enter a valid email address.</div>
              </div>
              <div class="form-group" id="vf-mobile-group">
                <label for="vf-mobile">Mobile</label>
                <input class="form-control" id="vf-mobile" type="tel" placeholder="+1 123 456 7890"/>
                <div class="form-error">Enter a valid phone number.</div>
              </div>
              <div class="form-group" id="vf-pw-group">
                <label for="vf-pw">Password</label>
                <div class="input-right-icon">
                  <input class="form-control" id="vf-pw" type="password" placeholder="············"/>
                  <button type="button" class="toggle-pw" aria-label="Toggle password" data-target="vf-pw">
                    <i class="bx bx-show"></i>
                  </button>
                </div>
                <div class="form-error">Password must be at least 6 characters.</div>
              </div>
              <div class="form-group">
                <label class="form-check">
                  <input type="checkbox" id="vf-remember"/>
                  <span>Remember me</span>
                </label>
              </div>
              <div style="display:flex;gap:1rem;">
                <button class="btn btn-primary" type="submit">Submit</button>
                <button class="btn btn-secondary" type="reset">Reset</button>
              </div>
              <div id="vf-success" class="hidden" style="margin-top:.75rem;color:var(--success);font-weight:600;">
                ✓ Form submitted successfully!
              </div>
            </form>
          </div>
        </div>
      </div>

      <!-- Vertical Form with Icons -->
      <div class="col col-6">
        <div class="card">
          <div class="card-header"><div class="card-title">Vertical Form with Icons</div></div>
          <div class="card-body">
            <form id="icon-form" novalidate>
              <div class="form-group" id="if-name-group">
                <label for="if-name">Username</label>
                <div class="input-with-icon">
                  <i class="bx bx-user"></i>
                  <input class="form-control" id="if-name" type="text" placeholder="johndoe"/>
                </div>
                <div class="form-error">Username is required.</div>
              </div>
              <div class="form-group" id="if-email-group">
                <label for="if-email">Email</label>
                <div class="input-with-icon">
                  <i class="bx bx-envelope"></i>
                  <input class="form-control" id="if-email" type="email" placeholder="johndoe@example.com"/>
                </div>
                <div class="form-error">Enter a valid email.</div>
              </div>
              <div class="form-group" id="if-phone-group">
                <label for="if-phone">Phone</label>
                <div class="input-with-icon">
                  <i class="bx bx-phone"></i>
                  <input class="form-control" id="if-phone" type="tel" placeholder="+1 123 456 7890"/>
                </div>
                <div class="form-error">Enter a valid phone number.</div>
              </div>
              <div class="form-group" id="if-pw-group">
                <label for="if-pw">Password</label>
                <div class="input-with-icon input-right-icon">
                  <i class="bx bx-lock"></i>
                  <input class="form-control" id="if-pw" type="password" placeholder="············" style="padding-left:2.5rem;"/>
                  <button type="button" class="toggle-pw" data-target="if-pw" style="right:.75rem;">
                    <i class="bx bx-show"></i>
                  </button>
                </div>
                <div class="form-error">Password must be at least 6 characters.</div>
              </div>
              <div style="display:flex;gap:1rem;">
                <button class="btn btn-primary" type="submit">Submit</button>
                <button class="btn btn-secondary" type="reset">Reset</button>
              </div>
              <div id="if-success" class="hidden" style="margin-top:.75rem;color:var(--success);font-weight:600;">
                ✓ Form submitted successfully!
              </div>
            </form>
          </div>
        </div>
      </div>

      <!-- Horizontal Form -->
      <div class="col col-6">
        <div class="card">
          <div class="card-header"><div class="card-title">Horizontal Form</div></div>
          <div class="card-body">
            <form id="horizontal-form" class="form-horizontal" novalidate>
              <div class="form-group" id="hf-name-group">
                <label for="hf-name">First Name</label>
                <div style="flex:1;">
                  <input class="form-control" id="hf-name" type="text" placeholder="John"/>
                  <div class="form-error">First name is required.</div>
                </div>
              </div>
              <div class="form-group" id="hf-email-group">
                <label for="hf-email">Email</label>
                <div style="flex:1;">
                  <input class="form-control" id="hf-email" type="email" placeholder="johndoe@example.com"/>
                  <div class="form-error">Enter a valid email.</div>
                </div>
              </div>
              <div class="form-group" id="hf-mobile-group">
                <label for="hf-mobile">Mobile</label>
                <div style="flex:1;">
                  <input class="form-control" id="hf-mobile" type="tel" placeholder="+1 123 456 7890"/>
                  <div class="form-error">Enter a valid phone number.</div>
                </div>
              </div>
              <div class="form-group" id="hf-pw-group">
                <label for="hf-pw">Password</label>
                <div style="flex:1;">
                  <div class="input-right-icon">
                    <input class="form-control" id="hf-pw" type="password" placeholder="············"/>
                    <button type="button" class="toggle-pw" data-target="hf-pw">
                      <i class="bx bx-show"></i>
                    </button>
                  </div>
                  <div class="form-error">Password must be at least 6 characters.</div>
                </div>
              </div>
              <div class="form-group" style="align-items:center;">
                <label></label>
                <label class="form-check" style="flex:1;">
                  <input type="checkbox" id="hf-remember"/>
                  <span>Remember me</span>
                </label>
              </div>
              <div class="form-group">
                <label></label>
                <div style="flex:1;display:flex;gap:1rem;">
                  <button class="btn btn-primary" type="submit">Submit</button>
                  <button class="btn btn-secondary" type="reset">Reset</button>
                </div>
              </div>
            </form>
          </div>
        </div>
      </div>

      <!-- Multiple Column Form -->
      <div class="col col-6">
        <div class="card">
          <div class="card-header"><div class="card-title">Multiple Column</div></div>
          <div class="card-body">
            <form id="multi-form" novalidate>
              <div class="row" style="margin:0 -.5rem;">
                <div class="col col-6" style="padding:.5rem;">
                  <div class="form-group" id="mc-fn-group">
                    <label for="mc-fn">First Name</label>
                    <input class="form-control" id="mc-fn" type="text" placeholder="John"/>
                    <div class="form-error">Required.</div>
                  </div>
                </div>
                <div class="col col-6" style="padding:.5rem;">
                  <div class="form-group" id="mc-ln-group">
                    <label for="mc-ln">Last Name</label>
                    <input class="form-control" id="mc-ln" type="text" placeholder="Doe"/>
                    <div class="form-error">Required.</div>
                  </div>
                </div>
                <div class="col col-6" style="padding:.5rem;">
                  <div class="form-group" id="mc-email-group">
                    <label for="mc-email">Email</label>
                    <input class="form-control" id="mc-email" type="email" placeholder="johndoe@email.com"/>
                    <div class="form-error">Enter a valid email.</div>
                  </div>
                </div>
                <div class="col col-6" style="padding:.5rem;">
                  <div class="form-group" id="mc-city-group">
                    <label for="mc-city">City</label>
                    <input class="form-control" id="mc-city" type="text" placeholder="New York"/>
                    <div class="form-error">Required.</div>
                  </div>
                </div>
                <div class="col col-6" style="padding:.5rem;">
                  <div class="form-group" id="mc-country-group">
                    <label for="mc-country">Country</label>
                    <input class="form-control" id="mc-country" type="text" placeholder="United States"/>
                    <div class="form-error">Required.</div>
                  </div>
                </div>
                <div class="col col-6" style="padding:.5rem;">
                  <div class="form-group" id="mc-company-group">
                    <label for="mc-company">Company</label>
                    <input class="form-control" id="mc-company" type="text" placeholder="Pixinvent"/>
                    <div class="form-error">Required.</div>
                  </div>
                </div>
                <div class="col col-12" style="padding:.5rem;">
                  <div class="form-group">
                    <label class="form-check">
                      <input type="checkbox" id="mc-agree"/>
                      <span>I agree to the <a href="#">privacy policy &amp; terms</a></span>
                    </label>
                  </div>
                </div>
                <div class="col col-12" style="padding:.5rem;">
                  <div style="display:flex;gap:1rem;">
                    <button class="btn btn-primary" type="submit">Submit</button>
                    <button class="btn btn-secondary" type="reset">Reset</button>
                  </div>
                </div>
              </div>
            </form>
          </div>
        </div>
      </div>

    </div>`;

  initFormValidation();
  initPasswordToggles();
});

/* ── Validation ─────────────────────────────────────────── */
function validateEmail(v) { return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v); }
function validatePhone(v) { return /^[\+\d\s\-\(\)]{7,}$/.test(v); }

function setError(groupId, show) {
  const g = document.getElementById(groupId);
  if (g) g.classList.toggle('has-error', show);
}

function initFormValidation() {
  // Vertical form
  const vf = document.getElementById('vertical-form');
  if (vf) {
    vf.addEventListener('submit', e => {
      e.preventDefault();
      let ok = true;
      const name  = document.getElementById('vf-name')?.value.trim();
      const email = document.getElementById('vf-email')?.value.trim();
      const phone = document.getElementById('vf-mobile')?.value.trim();
      const pw    = document.getElementById('vf-pw')?.value;

      setError('vf-name-group',   !name);           if (!name) ok = false;
      setError('vf-email-group',  !validateEmail(email)); if (!validateEmail(email)) ok = false;
      setError('vf-mobile-group', !validatePhone(phone));  if (!validatePhone(phone)) ok = false;
      setError('vf-pw-group',     pw.length < 6);    if (pw.length < 6) ok = false;

      const suc = document.getElementById('vf-success');
      if (suc) suc.classList.toggle('hidden', !ok);
    });
    vf.addEventListener('reset', () => {
      ['vf-name-group','vf-email-group','vf-mobile-group','vf-pw-group']
        .forEach(id => setError(id, false));
      const suc = document.getElementById('vf-success');
      if (suc) suc.classList.add('hidden');
    });
  }

  // Icon form
  const icf = document.getElementById('icon-form');
  if (icf) {
    icf.addEventListener('submit', e => {
      e.preventDefault();
      let ok = true;
      const name  = document.getElementById('if-name')?.value.trim();
      const email = document.getElementById('if-email')?.value.trim();
      const phone = document.getElementById('if-phone')?.value.trim();
      const pw    = document.getElementById('if-pw')?.value;
      setError('if-name-group',  !name);                   if (!name) ok = false;
      setError('if-email-group', !validateEmail(email));   if (!validateEmail(email)) ok = false;
      setError('if-phone-group', !validatePhone(phone));   if (!validatePhone(phone)) ok = false;
      setError('if-pw-group',    pw.length < 6);           if (pw.length < 6) ok = false;
      const suc = document.getElementById('if-success');
      if (suc) suc.classList.toggle('hidden', !ok);
    });
  }

  // Horizontal form
  const hf = document.getElementById('horizontal-form');
  if (hf) {
    hf.addEventListener('submit', e => {
      e.preventDefault();
      const name  = document.getElementById('hf-name')?.value.trim();
      const email = document.getElementById('hf-email')?.value.trim();
      const phone = document.getElementById('hf-mobile')?.value.trim();
      const pw    = document.getElementById('hf-pw')?.value;
      setError('hf-name-group',   !name);
      setError('hf-email-group',  !validateEmail(email));
      setError('hf-mobile-group', !validatePhone(phone));
      setError('hf-pw-group',     pw.length < 6);
    });
  }

  // Multi-column form
  const mc = document.getElementById('multi-form');
  if (mc) {
    mc.addEventListener('submit', e => {
      e.preventDefault();
      const fields = [
        { id: 'mc-fn',      group: 'mc-fn-group',      check: v => !!v },
        { id: 'mc-ln',      group: 'mc-ln-group',      check: v => !!v },
        { id: 'mc-email',   group: 'mc-email-group',   check: v => validateEmail(v) },
        { id: 'mc-city',    group: 'mc-city-group',    check: v => !!v },
        { id: 'mc-country', group: 'mc-country-group', check: v => !!v },
        { id: 'mc-company', group: 'mc-company-group', check: v => !!v },
      ];
      fields.forEach(f => {
        const val = document.getElementById(f.id)?.value.trim();
        setError(f.group, !f.check(val));
      });
    });
  }
}

/* ── Password Toggle ────────────────────────────────────── */
function initPasswordToggles() {
  document.querySelectorAll('.toggle-pw').forEach(btn => {
    btn.addEventListener('click', () => {
      const inp = document.getElementById(btn.dataset.target);
      if (!inp) return;
      const isText = inp.type === 'text';
      inp.type = isText ? 'password' : 'text';
      const icon = btn.querySelector('i');
      if (icon) icon.className = isText ? 'bx bx-show' : 'bx bx-hide';
    });
  });
}
