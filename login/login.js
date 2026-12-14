/* =====================================================================
   Elexirweb Tech — shared login logic for every school
   Used by login/index.html (common page with school search) and
   login/school.html?s={school-slug} (each school's own branded page).
   Needs: lib/ewt-ui.js, super-admin/assets/store.js
   Demo only: any password works. Connect to your auth API when going live.
   ===================================================================== */
(function (global) {
  'use strict';
  var SA = global.SA, U = global.EwtUI, esc = U.escape;

  var ROLES = [
    { id: 'admin', label: 'Admin', idLabel: 'Email or mobile', placeholder: 'e.g. principal@school.in', kind: 'staff' },
    { id: 'teacher', label: 'Teacher', idLabel: 'Email or mobile', placeholder: 'e.g. teacher@school.in', kind: 'staff' },
    { id: 'parent', label: 'Parent', idLabel: 'Student ID (this year)', placeholder: '', kind: 'student' },
    { id: 'student', label: 'Student', idLabel: 'Student ID (this year)', placeholder: '', kind: 'student' }
  ];

  function logoHTML(s, cls) {
    var code = esc(s.code || s.name.slice(0, 2));
    if (cls === 'school-logo') return '<span class="school-logo">' + (s.logo ? '<img src="' + s.logo + '" alt="' + esc(s.name) + ' logo">' : '<span>' + code + '</span>') + '</span>';
    return '<span class="logo-sm" style="background:' + (s.logo ? '#FFF' : s.color) + '">' + (s.logo ? '<img src="' + s.logo + '" alt="">' : code) + '</span>';
  }
  function currentSession() { return SA.currentSession(); }
  function sampleId(school) {
    var e = SA.roster(school.id, currentSession().id)[0];
    return e ? e.yid : school.code + String(currentSession().start).slice(2) + String(currentSession().start + 1).slice(2) + '-0001';
  }

  /* Renders the role tabs + form into `el` for `school`. */
  function mountForm(el, school, opts) {
    opts = opts || {};
    var role = ROLES[0];
    el.innerHTML =
      '<div class="role-tabs" role="tablist" aria-label="Sign in as">' + ROLES.map(function (r, i) { return '<button type="button" role="tab" aria-selected="' + (i === 0) + '" class="' + (i === 0 ? 'on' : '') + '" data-role="' + r.id + '">' + r.label + '</button>'; }).join('') + '</div>' +
      '<form id="loginForm" novalidate style="display:flex;flex-direction:column;gap:14px">' +
        '<div class="field"><label for="uid" id="uidLabel">Email or mobile</label><input id="uid" autocomplete="username" required><span class="err" id="uidErr" aria-live="polite"></span><span class="hint" id="uidHint"></span></div>' +
        '<div id="foundBox"></div>' +
        '<div class="field"><div style="display:flex;justify-content:space-between"><label for="pw">Password</label><a href="#" class="link" style="font-size:12.5px" id="forgot">Forgot password?</a></div><input id="pw" type="password" autocomplete="current-password" required placeholder="Enter password"><span class="err" id="pwErr" aria-live="polite"></span></div>' +
        '<label style="display:flex;align-items:center;gap:8px;font-size:13px;color:var(--ink-2)"><input type="checkbox" id="remember" checked style="width:18px;height:18px;accent-color:' + (school.color || '#7A4F00') + '">Keep me signed in</label>' +
        '<button class="btn btn-block" type="submit" style="height:52px;color:#FFF;background:' + (school.color || '#7A4F00') + ';box-shadow:0 10px 22px color-mix(in srgb,' + (school.color || '#7A4F00') + ' 35%,transparent)">Sign in to ' + esc(school.name) + '</button>' +
      '</form>';
    var uid = el.querySelector('#uid'), pw = el.querySelector('#pw');
    function setRole(r) {
      role = r;
      el.querySelectorAll('[data-role]').forEach(function (b) { var on = b.dataset.role === r.id; b.classList.toggle('on', on); b.setAttribute('aria-selected', on); });
      el.querySelector('#uidLabel').textContent = r.idLabel;
      uid.placeholder = r.kind === 'student' ? 'e.g. ' + sampleId(school) : r.placeholder;
      uid.value = ''; clearErr();
      el.querySelector('#uidHint').innerHTML = r.kind === 'student' ? 'A new Student ID is given every year. The permanent ID (EWT…) also works.' : '';
      el.querySelector('#foundBox').innerHTML = '';
    }
    function clearErr() { ['uid', 'pw'].forEach(function (k) { el.querySelector('#' + k + 'Err').textContent = ''; el.querySelector('#' + k).classList.remove('invalid'); el.querySelector('#' + k).removeAttribute('aria-invalid'); }); }
    function err(k, m) { var i = el.querySelector('#' + k); i.classList.add('invalid'); i.setAttribute('aria-invalid', 'true'); el.querySelector('#' + k + 'Err').textContent = m; i.focus(); }
    function lookup() {
      if (role.kind !== 'student') return null;
      var f = SA.findStudent(uid.value);
      var box = el.querySelector('#foundBox');
      if (f && f.student.school === school.id) {
        var e = f.enrollment;
        box.innerHTML = '<div class="found"><svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="#16995A" stroke-width="2.4" stroke-linecap="round"><path d="M5 12l5 5 9-10"/></svg><span><b>' + esc(f.student.name) + '</b> · Class ' + e.cls + '-' + e.sec + ' · Roll ' + e.roll + ' · ' + e.session + '</span></div>';
        return f;
      }
      box.innerHTML = ''; return null;
    }
    el.querySelectorAll('[data-role]').forEach(function (b) { b.onclick = function () { setRole(ROLES.filter(function (r) { return r.id === b.dataset.role; })[0]); uid.focus(); }; });
    uid.addEventListener('input', function () { clearErr(); lookup(); });
    pw.addEventListener('input', clearErr);
    el.querySelector('#forgot').onclick = function (e) { e.preventDefault(); U.alert({ title: 'Reset your password', text: 'Please contact ' + school.name + '’s office' + (school.phone ? ' (' + school.phone + ')' : '') + '. They can send you a new password by SMS.' }); };
    el.querySelector('#loginForm').onsubmit = function (e) {
      e.preventDefault(); clearErr();
      var v = uid.value.trim();
      if (!v) return err('uid', 'Please enter your ' + role.idLabel.toLowerCase() + '.');
      var f = null;
      if (role.kind === 'student') {
        f = SA.findStudent(v);
        if (!f) return err('uid', 'We couldn’t find this Student ID. Check the ID on this year’s ID card.');
        if (f.student.school !== school.id) return err('uid', 'This Student ID belongs to another school (' + SA.school(f.student.school).name + ').');
        if (f.enrollment.session !== currentSession().id && f.matchedBy === 'yearly') return err('uid', 'This is last year’s ID (' + f.enrollment.session + '). Please use this year’s Student ID.');
      } else if (!/@|^\+?\d[\d\s]{7,}$/.test(v)) return err('uid', 'Enter a valid email address or mobile number.');
      if (!pw.value) return err('pw', 'Please enter your password.');
      var sess = { school: school.id, slug: school.slug, role: role.id, user: v, student: f ? f.enrollment.yid : '', at: new Date().toISOString() };
      try { localStorage.setItem('ewt-login', JSON.stringify(sess)); localStorage.setItem('ewt-last-school', school.slug); } catch (x) {}
      var base = opts.base || '../';
      var to = role.id === 'admin' ? base + 'school-dashboard.html?school=' + school.id
        : role.id === 'teacher' ? base + 'school-dashboard.html?school=' + school.id + '&role=teacher'
        : base + 'parent/index.html?school=' + school.id + '&student=' + encodeURIComponent(f.enrollment.yid);
      U.notify.success('Welcome' + (f ? ', ' + f.student.name.split(' ')[0] : '') + '! Opening your ' + role.label.toLowerCase() + ' dashboard…', { title: 'Signed in to ' + school.code });
      setTimeout(function () { location.href = to; }, 700);
    };
    setRole(ROLES[0]);
  }

  global.EwtLogin = { mountForm: mountForm, logoHTML: logoHTML, ROLES: ROLES };
})(window);
