/* =================================================================
   Elexirweb Tech — Parent Portal shared script
   Renders the sidebar, top bar and phone bottom bar on every page,
   and handles dark mode, the child switcher and small helpers.
   All data below is SAMPLE data: replace with your API.
   ================================================================= */
(function () {
  'use strict';

  /* ---------- Icons (one sprite for every page) ---------- */
  var ICONS = {
    home: '<path d="M3 10l9-7 9 7v10a2 2 0 0 1-2 2h-4v-7H9v7H5a2 2 0 0 1-2-2z"/>',
    user: '<circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/>',
    cap: '<path d="M22 10L12 5 2 10l10 5 10-5z"/><path d="M6 12v5c3 2 9 2 12 0v-5"/>',
    check: '<path d="M9 11l3 3 8-8"/><path d="M20 12v7a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h9"/>',
    clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
    chart: '<path d="M3 3v18h18"/><path d="M7 15l4-4 3 3 5-6"/>',
    card: '<rect x="2" y="5" width="20" height="14" rx="2"/><path d="M2 10h20M6 15h4"/>',
    book: '<path d="M4 19.5V5a2 2 0 0 1 2-2h14v16H6.5A2.5 2.5 0 0 0 4 21.5z"/><path d="M8 7h8M8 11h6"/>',
    mega: '<path d="M3 11l18-5v12L3 14v-3z"/><path d="M11.6 16.8a3 3 0 1 1-5.8-1.6"/>',
    bus: '<rect x="4" y="3" width="16" height="15" rx="3"/><path d="M4 11h16M8 18v3M16 18v3"/><circle cx="8" cy="14.5" r=".6"/><circle cx="16" cy="14.5" r=".6"/>',
    chat: '<path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/>',
    bell: '<path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9"/><path d="M10.3 21a1.94 1.94 0 0 0 3.4 0"/>',
    moon: '<path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z"/>',
    sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>',
    menu: '<path d="M4 7h16M4 12h10M4 17h16"/>',
    chev: '<path d="M9 18l6-6-6-6"/>',
    left: '<path d="M15 18l-6-6 6-6"/>',
    down: '<path d="M6 9l6 6 6-6"/>',
    swap: '<path d="M7 4L3 8l4 4M3 8h14M17 20l4-4-4-4M21 16H7"/>',
    plus: '<path d="M12 5v14M5 12h14"/>',
    tick: '<path d="M5 12l5 5 9-10"/>',
    x: '<path d="M18 6L6 18M6 6l12 12"/>',
    alert: '<path d="M10.3 3.9L1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0z"/><path d="M12 9v4M12 17h.01"/>',
    info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v5M12 8h.01"/>',
    rupee: '<path d="M6 3h12M6 8h12M6 3c6 0 6 10 0 10l8 8"/>',
    cal: '<rect x="3" y="4" width="18" height="18" rx="2"/><path d="M16 2v4M8 2v4M3 10h18"/>',
    shield: '<path d="M12 2l8 4v6c0 5-3.5 8.5-8 10-4.5-1.5-8-5-8-10V6z"/><path d="M8 11l4-2 4 2-4 2z"/>',
    phone: '<path d="M22 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3.1 19.5 19.5 0 0 1-6-6A19.8 19.8 0 0 1 2.1 4.2 2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7c.1.9.4 1.8.7 2.7a2 2 0 0 1-.5 2.1L8.1 9.8a16 16 0 0 0 6 6l1.3-1.3a2 2 0 0 1 2.1-.4c.9.3 1.8.6 2.7.7a2 2 0 0 1 1.8 2z"/>',
    mail: '<rect x="2" y="4" width="20" height="16" rx="2"/><path d="M22 6l-10 7L2 6"/>',
    pin: '<path d="M12 22s7-7 7-12a7 7 0 0 0-14 0c0 5 7 12 7 12z"/><circle cx="12" cy="10" r="2.5"/>',
    send: '<path d="M22 2L11 13M22 2l-7 20-4-9-9-4z"/>',
    download: '<path d="M12 3v12M7 10l5 5 5-5M5 21h14"/>',
    search: '<circle cx="11" cy="11" r="7"/><path d="M21 21l-4.3-4.3"/>',
    trophy: '<path d="M8 21h8M12 17v4M7 4h10v5a5 5 0 0 1-10 0z"/><path d="M17 5h3v2a3 3 0 0 1-3 3M7 5H4v2a3 3 0 0 0 3 3"/>',
    logout: '<path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4M16 17l5-5-5-5M21 12H9"/>',
    lock: '<rect x="4" y="11" width="16" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/>',
    clip: '<path d="M21.4 11l-9.2 9.2a6 6 0 0 1-8.5-8.5l9.2-9.2a4 4 0 0 1 5.7 5.7l-9.2 9.2a2 2 0 0 1-2.8-2.8l8.5-8.5"/>',
    star: '<path d="M12 2l3 6.5 7 .8-5.2 4.8 1.5 7L12 17.6 5.7 21l1.5-7L2 9.3l7-.8z"/>',
    heart: '<path d="M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.7l-1-1.1a5.5 5.5 0 0 0-7.8 7.8l1 1.1L12 21l7.8-7.5 1-1.1a5.5 5.5 0 0 0 0-7.8z"/>',
    filter: '<path d="M22 3H2l8 9.5V19l4 2v-8.5z"/>'
  };
  var sprite = '<svg width="0" height="0" style="position:absolute" aria-hidden="true"><defs>' +
    Object.keys(ICONS).map(function (k) {
      return '<symbol id="i-' + k + '" viewBox="0 0 24 24">' + ICONS[k] + '</symbol>';
    }).join('') + '</defs></svg>';
  document.body.insertAdjacentHTML('afterbegin', sprite);

  function ic(name, style) {
    return '<svg class="ico"' + (style ? ' style="' + style + '"' : '') + ' aria-hidden="true"><use href="#i-' + name + '"/></svg>';
  }

  /* ---------- Sample data ---------- */
  var SCHOOL = { name: 'Elexirweb Tech', portal: 'Parent Portal', session: '2026–27', office: '+91 98765 43210' };
  var PARENT = { name: 'Rajesh Sharma', ini: 'RS', phone: '+91 98xxx xx210', email: 'rajesh.sharma@example.com', relation: 'Father' };
  var CHILDREN = [
    { id: 'aarav', name: 'Aarav Sharma', first: 'Aarav', ini: 'AS', cls: '8-B', roll: 14, adm: 'EWT-2019-0142', teacher: 'Mrs. Iyer', color: 'blue',
      att: 94, present: 82, absent: 3, leave: 2, due: 12500, paid: 37500, annual: 50000, grade: 'A+', pct: 91.4, rank: 4, hwPending: 3, bus: 'Route 7' },
    { id: 'diya', name: 'Diya Sharma', first: 'Diya', ini: 'DS', cls: '4-A', roll: 7, adm: 'EWT-2022-0388', teacher: 'Ms. Fernandes', color: 'orange',
      att: 97, present: 85, absent: 1, leave: 1, due: 8200, paid: 28800, annual: 37000, grade: 'A', pct: 88.6, rank: 6, hwPending: 1, bus: 'Route 7' }
  ];

  function store(k, v) { try { if (v === undefined) return localStorage.getItem(k); localStorage.setItem(k, v); } catch (e) { return null; } }
  function child() {
    var id = store('ewt-child');
    return CHILDREN.filter(function (c) { return c.id === id; })[0] || CHILDREN[0];
  }
  function inr(n) { return '₹' + Math.round(n).toLocaleString('en-IN'); }

  /* ---------- Navigation ---------- */
  var NAV = [
    ['Main', [
      ['dashboard', 'index.html', 'home', 'Dashboard'],
      ['attendance', 'attendance.html', 'check', 'Attendance'],
      ['fees', 'fees.html', 'card', 'Fees & Payments'],
      ['homework', 'homework.html', 'book', 'Homework'],
      ['results', 'results.html', 'chart', 'Exams & Results'],
      ['timetable', 'timetable.html', 'clock', 'Timetable']
    ]],
    ['School', [
      ['notices', 'notices.html', 'mega', 'Notices & Events'],
      ['transport', 'transport.html', 'bus', 'Transport'],
      ['messages', 'messages.html', 'chat', 'Messages'],
      ['profile', 'profile.html', 'user', 'Profile & Settings']
    ]]
  ];
  var BADGES = { homework: function () { return child().hwPending; }, messages: function () { return 2; }, notices: function () { return 3; } };

  var body = document.body;
  var page = body.dataset.page;
  var title = body.dataset.title || '';

  function renderLayout() {
    var c = child();
    var sb = document.getElementById('sidebar');
    if (sb) {
      var nav = NAV.map(function (g) {
        return '<div class="nav-label">' + g[0] + '</div>' + g[1].map(function (n) {
          var b = BADGES[n[0]] ? BADGES[n[0]]() : 0;
          return '<a href="' + n[1] + '"' + (n[0] === page ? ' class="active" aria-current="page"' : '') + '>' + ic(n[2]) + n[3] +
            (b ? '<span class="count">' + b + '</span>' : '') + '</a>';
        }).join('');
      }).join('');
      sb.innerHTML =
        '<div class="brand"><div class="brand-mark">' + ic('shield', 'width:24px;height:24px') + '</div>' +
        '<div class="brand-name">' + SCHOOL.name + '<small>' + SCHOOL.portal.toUpperCase() + '</small></div></div>' +
        '<div class="child-switch" id="childSwitch">' +
          '<button class="child-btn ' + c.color + '" id="childBtn" aria-haspopup="true" aria-expanded="false">' +
            '<span class="child-av">' + c.ini + '</span><span class="t"><b>' + c.name + '</b><small>Class ' + c.cls + ' · Roll ' + c.roll + '</small></span>' + ic('swap', 'width:18px;height:18px;color:var(--muted)') +
          '</button>' +
          '<div class="child-menu" role="menu">' + CHILDREN.map(function (k) {
            return '<button role="menuitem" class="' + k.color + (k.id === c.id ? ' on' : '') + '" data-child="' + k.id + '"><span class="child-av" style="width:36px;height:36px;border-radius:11px;font-size:12.5px">' + k.ini + '</span><span><b>' + k.name + '</b><small>Class ' + k.cls + '</small></span></button>';
          }).join('') + '</div>' +
        '</div>' +
        '<nav class="nav" aria-label="Main navigation">' + nav + '</nav>';
    }

    var tb = document.getElementById('topbar');
    if (tb) {
      tb.innerHTML =
        '<button class="menu-btn" id="menuBtn" aria-label="Open menu" aria-controls="sidebar">' + ic('menu', 'width:22px;height:22px;stroke-width:2.4') + '</button>' +
        '<div class="crumb"><small>' + c.first + ' · Class ' + c.cls + '</small><b>' + title + '</b></div>' +
        '<div class="top-actions">' +
          '<button class="icon-btn" id="themeBtn" aria-label="Toggle dark mode">' + '<svg class="ico" aria-hidden="true"><use id="themeIco" href="#i-moon"/></svg></button>' +
          '<a class="icon-btn" href="notices.html" aria-label="Notifications, 3 new">' + ic('bell') + '<span class="dot"></span></a>' +
          '<a class="profile" href="profile.html"><div class="pic">' + PARENT.ini + '</div><div class="profile-text"><b>' + PARENT.name + '</b><small>Parent</small></div></a>' +
        '</div>';
    }

    var bn = document.getElementById('bottomNav');
    if (bn) {
      var items = [['dashboard', 'index.html', 'home', 'Home'], ['attendance', 'attendance.html', 'check', 'Attendance'], ['fees', 'fees.html', 'card', 'Pay', true], ['homework', 'homework.html', 'book', 'Homework'], ['more', '#', 'menu', 'More']];
      bn.innerHTML = items.map(function (n) {
        if (n[4]) return '<a href="' + n[1] + '" class="fab" aria-label="Pay fees"><span>' + ic('rupee', 'width:24px;height:24px;stroke-width:2.4') + '</span></a>';
        return '<a href="' + n[1] + '"' + (n[0] === page ? ' class="on"' : '') + (n[0] === 'more' ? ' id="moreBtn"' : '') + '>' + ic(n[2]) + n[3] + '</a>';
      }).join('');
    }
  }

  /* ---------- Theme ---------- */
  var root = document.documentElement;
  function setTheme(t) {
    root.dataset.theme = t;
    var i = document.getElementById('themeIco');
    if (i) i.setAttribute('href', t === 'dark' ? '#i-sun' : '#i-moon');
    store('ewt-theme', t);
    document.dispatchEvent(new CustomEvent('ewt:theme', { detail: t }));
  }
  setTheme(store('ewt-theme') || 'light');

  renderLayout();
  setTheme(root.dataset.theme);

  /* ---------- Interactions ---------- */
  var mq = matchMedia('(max-width:1024px)');
  function on(id, ev, fn) { var el = document.getElementById(id); if (el) el.addEventListener(ev, fn); }
  on('menuBtn', 'click', function () { body.classList.toggle(mq.matches ? 'nav-open' : 'nav-collapsed'); });
  on('moreBtn', 'click', function (e) { e.preventDefault(); body.classList.add('nav-open'); });
  on('overlay', 'click', function () { body.classList.remove('nav-open'); });
  on('themeBtn', 'click', function () { setTheme(root.dataset.theme === 'dark' ? 'light' : 'dark'); });
  on('childBtn', 'click', function (e) {
    e.stopPropagation();
    var w = document.getElementById('childSwitch');
    var open = w.classList.toggle('open');
    this.setAttribute('aria-expanded', open);
  });
  document.addEventListener('click', function (e) {
    var b = e.target.closest('[data-child]');
    if (b) { store('ewt-child', b.dataset.child); location.reload(); return; }
    var w = document.getElementById('childSwitch');
    if (w && !w.contains(e.target)) w.classList.remove('open');
  });
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') {
      body.classList.remove('nav-open');
      var w = document.getElementById('childSwitch'); if (w) w.classList.remove('open');
      document.querySelectorAll('.modal.open').forEach(function (m) { m.classList.remove('open'); });
    }
  });

  /* Modals: any [data-open="id"] opens, [data-close] closes */
  document.addEventListener('click', function (e) {
    var o = e.target.closest('[data-open]');
    if (o) { e.preventDefault(); var m = document.getElementById(o.dataset.open); if (m) { m.classList.add('open'); var f = m.querySelector('input,select,textarea,button'); if (f) setTimeout(function () { f.focus(); }, 60); } }
    if (e.target.closest('[data-close]') || e.target.classList.contains('modal')) {
      var mm = e.target.closest('.modal'); if (mm) mm.classList.remove('open');
    }
  });

  /* Toast */
  var toastEl;
  function toast(msg) {
    if (!toastEl) {
      toastEl = document.createElement('div'); toastEl.className = 'toast'; toastEl.setAttribute('role', 'status');
      body.appendChild(toastEl);
    }
    toastEl.innerHTML = ic('tick') + '<span>' + msg + '</span>';
    toastEl.classList.add('show');
    clearTimeout(toastEl._t); toastEl._t = setTimeout(function () { toastEl.classList.remove('show'); }, 2800);
  }

  /* Count-up for [data-count] */
  function countUp(scope) {
    (scope || document).querySelectorAll('[data-count]').forEach(function (el) {
      var end = +el.dataset.count, money = el.hasAttribute('data-money'), dec = +(el.dataset.dec || 0), suf = el.dataset.suffix || '', t0;
      (function step(t) {
        t0 = t0 || t; var p = Math.min((t - t0) / 1100, 1), v = end * (1 - Math.pow(1 - p, 4));
        el.textContent = money ? inr(v) : (dec ? v.toFixed(dec) : Math.round(v).toLocaleString('en-IN')) + suf;
        if (p < 1) requestAnimationFrame(step);
      })(performance.now());
    });
  }

  /* Animate .track i[data-w] and .ring[data-p] */
  function animate(scope) {
    requestAnimationFrame(function () { requestAnimationFrame(function () {
      (scope || document).querySelectorAll('.track i[data-w]').forEach(function (i) { i.style.width = i.dataset.w + '%'; });
      (scope || document).querySelectorAll('.ring[data-p]').forEach(function (r) { r.style.setProperty('--p', r.dataset.p); });
    }); });
  }

  var D = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
  var M = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
  function greeting() { var h = new Date().getHours(); return h < 12 ? 'Good morning' : h < 17 ? 'Good afternoon' : 'Good evening'; }
  function longDate(d) { d = d || new Date(); return D[d.getDay()] + ', ' + String(d.getDate()).padStart(2, '0') + ' ' + M[d.getMonth()] + ' ' + d.getFullYear(); }

  /* Shared timetable (used by dashboard + timetable page) */
  var SUBJECTS = {
    Mathematics: ['M', 'blue', 'Mrs. Iyer', 'Room 204'], Science: ['S', 'green', 'Mr. Khan', 'Lab 2'], English: ['E', 'orange', 'Ms. D’Souza', 'Room 204'],
    Hindi: ['H', 'red', 'Mr. Verma', 'Room 204'], 'Social Studies': ['SS', 'purple', 'Mrs. Rao', 'Room 204'], Computer: ['C', 'blue', 'Mr. Pillai', 'IT Lab'],
    'Physical Ed.': ['PE', 'green', 'Coach Singh', 'Ground'], Art: ['A', 'red', 'Ms. Bose', 'Art Room']
  };
  var SLOTS = [['09:00', '09:45'], ['09:50', '10:35'], ['10:40', '11:25'], ['12:05', '12:50'], ['12:55', '13:40'], ['13:45', '14:30']];
  var WEEK = [
    ['Mathematics', 'Science', 'English', 'Hindi', 'Social Studies', 'Computer'],
    ['English', 'Mathematics', 'Social Studies', 'Science', 'Physical Ed.', 'Hindi'],
    ['Science', 'Hindi', 'Mathematics', 'Computer', 'English', 'Art'],
    ['Social Studies', 'English', 'Science', 'Mathematics', 'Hindi', 'Physical Ed.'],
    ['Mathematics', 'Computer', 'Hindi', 'English', 'Science', 'Social Studies'],
    ['Art', 'Physical Ed.', 'Mathematics', 'English']
  ];
  function periodsHTML(dayIdx, markNow) {
    var list = WEEK[dayIdx] || [], now = new Date(), mins = now.getHours() * 60 + now.getMinutes(), html = '';
    function toMin(s) { var p = s.split(':'); return +p[0] * 60 + +p[1]; }
    list.forEach(function (s, i) {
      if (i === 3) html += '<div class="period"><div class="time"><b>11:25</b><small>12:05</small></div><div class="box brk"><span class="sub" style="background:var(--bg-2);color:var(--muted)">' + ic('heart', 'width:18px;height:18px') + '</span><div class="t"><b>Lunch break</b><small>Cafeteria</small></div></div></div>';
      var m = SUBJECTS[s], live = markNow && mins >= toMin(SLOTS[i][0]) && mins < toMin(SLOTS[i][1]);
      html += '<div class="period ' + m[1] + '"><div class="time"><b>' + SLOTS[i][0] + '</b><small>' + SLOTS[i][1] + '</small></div><div class="box' + (live ? ' now' : '') + '"><span class="sub">' + m[0] + '</span><div class="t"><b>' + s + '</b><small>' + (live ? 'In progress · ' : '') + m[2] + ' · ' + m[3] + '</small></div></div></div>';
    });
    return html || '<div class="empty">No classes — it’s a holiday.</div>';
  }

  window.EWT_HELP = {
    sub: 'Call, chat or email', team: 'School office · Elexirweb Tech', phone: SCHOOL.office,
    email: 'office@elexirweb.tech', extra: ['Message the school', 'Chat with teachers in the app', 'messages.html', 'chat'],
    hours: 'School office is open Mon–Sat, 8 AM – 3 PM'
  };

  window.EWT = {
    ic: ic, inr: inr, child: child, children: CHILDREN, parent: PARENT, school: SCHOOL,
    toast: toast, countUp: countUp, animate: animate, greeting: greeting, longDate: longDate,
    months: M, days: D, subjects: SUBJECTS, week: WEEK, slots: SLOTS, periodsHTML: periodsHTML
  };
})();

/* ---- Help & Support button + panel (Elexirweb Tech) ---- */
(function(){
  function svg(d,s){return '<svg viewBox="0 0 24 24" width="'+(s||20)+'" height="'+(s||20)+'" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+d+'</svg>'}
  var P={
    help:'<circle cx="12" cy="12" r="9"/><path d="M9.1 9a3 3 0 0 1 5.8 1c0 2-3 3-3 3M12 17h.01"/>',
    chev:'<path d="M9 18l6-6-6-6"/>', x:'<path d="M18 6L6 18M6 6l12 12"/>',
    phone:'<path d="M22 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3.1 19.5 19.5 0 0 1-6-6A19.8 19.8 0 0 1 2.1 4.2 2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7c.1.9.4 1.8.7 2.7a2 2 0 0 1-.5 2.1L8.1 9.8a16 16 0 0 0 6 6l1.3-1.3a2 2 0 0 1 2.1-.4c.9.3 1.8.6 2.7.7a2 2 0 0 1 1.8 2z"/>',
    wa:'<path d="M3 21l1.7-5A8.5 8.5 0 1 1 8 19.4z"/><path d="M9 9.5c0 3 2.5 5.5 5.5 5.5l1-1.5-2-1-1 .8a4 4 0 0 1-1.8-1.8l.8-1-1-2z"/>',
    mail:'<rect x="2" y="4" width="20" height="16" rx="2"/><path d="M22 6l-10 7L2 6"/>',
    book:'<path d="M4 19.5V5a2 2 0 0 1 2-2h14v16H6.5A2.5 2.5 0 0 0 4 21.5z"/><path d="M8 7h8M8 11h6"/>',
    chat:'<path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/>',
    ticket:'<path d="M3 7a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2v3a2 2 0 0 0 0 4v3a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-3a2 2 0 0 0 0-4z"/><path d="M13 5v14" stroke-dasharray="2 3"/>'
  };
  var cfg=window.EWT_HELP||{};
  var phone=cfg.phone||'+91 98765 43210', tel=phone.replace(/[^\d+]/g,''), wa=tel.replace('+','');
  var email=cfg.email||'support@elexirweb.tech';
  var extra=cfg.extra||['Raise a support ticket','We reply within 2 hours','#','ticket'];
  var sb=document.getElementById('sidebar'); if(!sb) return;
  var wrap=document.createElement('div'); wrap.className='help-wrap';
  wrap.innerHTML='<button class="help-btn" type="button" id="helpBtn" aria-haspopup="dialog"><span class="hi">'+svg(P.help,22)+'</span><span class="ht"><b>Help &amp; Support</b><small>'+(cfg.sub||'Call, chat or email us')+'</small></span><span class="hc">'+svg(P.chev,16)+'</span></button>';
  sb.appendChild(wrap);
  var m=document.createElement('div'); m.className='help-modal'; m.id='helpModal'; m.setAttribute('role','dialog'); m.setAttribute('aria-modal','true'); m.setAttribute('aria-labelledby','helpTitle');
  function opt(href,col,icon,b,s,ext){return '<a class="help-opt" href="'+href+'"'+(ext?' target="_blank" rel="noopener"':'')+'><span class="oi" style="background:'+col+'">'+svg(icon)+'</span><span class="ot"><b>'+b+'</b><small>'+s+'</small></span>'+svg(P.chev,16)+'</a>'}
  m.innerHTML='<div class="help-sheet"><div class="help-top"><span class="hi">'+svg(P.help,26)+'</span><div><h2 id="helpTitle">How can we help?</h2><p>'+(cfg.team||'Elexirweb Tech support team')+'</p></div><button class="x" type="button" data-hclose aria-label="Close">'+svg(P.x,16)+'</button></div>'+
    '<div class="help-body">'+
      opt('tel:'+tel,'linear-gradient(145deg,#16995A,#0F6E40)',P.phone,'Call us',phone)+
      opt('https://wa.me/'+wa,'linear-gradient(145deg,#25D366,#128C4A)',P.wa,'Chat on WhatsApp','Quick replies during working hours',true)+
      opt('mailto:'+email,'linear-gradient(145deg,#2F6BEF,#1C4FC0)',P.mail,'Email us',email)+
      opt(extra[2],'linear-gradient(145deg,#F5A524,#C77A00)',P[extra[3]]||P.chat,extra[0],extra[1])+
      opt(cfg.faq||'#','linear-gradient(145deg,#7C4DDB,#5631A8)',P.book,'Help centre &amp; FAQs','Guides for common questions')+
      '<div class="help-hours"><i></i>'+(cfg.hours||'Support is available Mon–Sat, 9 AM – 7 PM')+'</div>'+
    '</div></div>';
  document.body.appendChild(m);
  var btn=document.getElementById('helpBtn');
  function close(){m.classList.remove('open');btn.focus()}
  btn.addEventListener('click',function(){m.classList.add('open');document.body.classList.remove('nav-open');setTimeout(function(){m.querySelector('[data-hclose]').focus()},50)});
  m.addEventListener('click',function(e){if(e.target===m||e.target.closest('[data-hclose]'))close()});
  document.addEventListener('keydown',function(e){if(e.key==='Escape'&&m.classList.contains('open'))close()});
})();
