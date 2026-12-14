/* =====================================================================
   Elexirweb Tech — Super Admin layout (sidebar, top bar, View-as switch,
   permissions, help panel, phone bottom bar). Needs store.js + ewt-ui.js.
   ===================================================================== */
(function () {
  'use strict';
  var SA = window.SA, U = window.EwtUI, body = document.body, root = document.documentElement;
  var page = body.dataset.page, module = body.dataset.module, title = body.dataset.title || '';

  var ICONS = {
    home: '<path d="M3 10l9-7 9 7v10a2 2 0 0 1-2 2h-4v-7H9v7H5a2 2 0 0 1-2-2z"/>',
    building: '<path d="M3 21h18M5 21V7l7-4 7 4v14"/><path d="M9 21v-5h6v5M9 10h.01M15 10h.01M9 13h.01M15 13h.01"/>',
    cal: '<rect x="3" y="4" width="18" height="18" rx="2"/><path d="M16 2v4M8 2v4M3 10h18M8 14h3"/>',
    receipt: '<path d="M4 2v20l3-2 3 2 2-2 2 2 3-2 3 2V2l-3 2-3-2-2 2-2-2-3 2z"/><path d="M8 9h8M8 13h6"/>',
    target: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1"/>',
    key: '<circle cx="8" cy="15" r="4"/><path d="M10.8 12.2L20 3M17 6l3 3M15 8l2 2"/>',
    layers: '<path d="M12 2l10 5-10 5L2 7z"/><path d="M2 17l10 5 10-5M2 12l10 5 10-5"/>',
    help: '<circle cx="12" cy="12" r="9"/><path d="M9.1 9a3 3 0 0 1 5.8 1c0 2-3 3-3 3M12 17h.01"/>',
    chart: '<path d="M3 3v18h18"/><path d="M7 15l4-4 3 3 5-6"/>',
    gear: '<circle cx="12" cy="12" r="3"/><path d="M12 2v3M12 19v3M4.2 4.2l2.1 2.1M17.7 17.7l2.1 2.1M2 12h3M19 12h3M4.2 19.8l2.1-2.1M17.7 6.3l2.1-2.1"/>',
    menu: '<path d="M4 7h16M4 12h10M4 17h16"/>',
    moon: '<path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z"/>',
    sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>',
    bell: '<path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9"/><path d="M10.3 21a1.94 1.94 0 0 0 3.4 0"/>',
    shield: '<path d="M12 2l8 4v6c0 5-3.5 8.5-8 10-4.5-1.5-8-5-8-10V6z"/><path d="M8 11l4-2 4 2-4 2z"/>',
    swap: '<path d="M7 4L3 8l4 4M3 8h14M17 20l4-4-4-4M21 16H7"/>',
    plus: '<path d="M12 5v14M5 12h14"/>',
    lock: '<rect x="4" y="11" width="16" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/>',
    cap: '<path d="M22 10L12 5 2 10l10 5 10-5z"/><path d="M6 12v5c3 2 9 2 12 0v-5"/>',
    grid: '<rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/>',
    login: '<path d="M15 3h4a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-4M10 17l5-5-5-5M15 12H3"/>',
    eye: '<path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>'
  };
  var sprite = '<svg width="0" height="0" style="position:absolute" aria-hidden="true"><defs>' + Object.keys(ICONS).map(function (k) {
    return '<symbol id="sa-' + k + '" viewBox="0 0 24 24">' + ICONS[k] + '</symbol>';
  }).join('') + '</defs></svg>';
  body.insertAdjacentHTML('afterbegin', sprite);
  function ic(n, st) { return '<svg class="ico" aria-hidden="true"' + (st ? ' style="' + st + '"' : '') + '><use href="#sa-' + n + '"/></svg>'; }

  var NAV = [
    ['Platform', [
      ['overview', '../super-admin.html', 'home', 'Overview', 'overview'],
      ['schools', 'schools.html', 'building', 'Schools', 'schools'],
      ['sessions', 'sessions.html', 'cal', 'Sessions', 'sessions'],
      ['receipts', 'receipts.html', 'receipt', 'Subscriptions & Receipts', 'receipts'],
      ['students', 'students.html', 'cap', 'Students', 'students'],
      ['plans', '../super-admin.html#plans', 'layers', 'Plans & Pricing', 'super']
    ]],
    ['Sales', [
      ['leads', 'leads.html', 'target', 'Leads', 'leads']
    ]],
    ['Admin', [
      ['modules', 'modules.html', 'grid', 'Module types', 'modules'],
      ['users', 'users.html', 'key', 'Users & Roles', 'users'],
      ['login', '../login/index.html', 'login', 'School login page', 'super'],
      ['support', '#', 'help', 'Support Tickets', 'super'],
      ['settings', '#', 'gear', 'Platform Settings', 'super']
    ]]
  ];
  function allowed(m) { return m === 'super' ? SA.me().role === 'super_admin' : SA.can(m, 'view'); }

  function badge(id) {
    if (id === 'receipts') { var n = SA.data.receipts.filter(function (r) { return SA.status(r) === 'Overdue'; }).length; return n ? '<span class="count">' + n + '</span>' : ''; }
    if (id === 'leads') { var t = SA.iso(SA.today()), f = SA.visibleLeads().filter(function (l) { return l.followUp && l.followUp <= t; }).length; return f ? '<span class="count" style="background:var(--c-orange)">' + f + '</span>' : ''; }
    if (id === 'schools') return '<span class="count" style="background:var(--c-blue)">' + SA.data.schools.length + '</span>';
    return '';
  }

  /* ---------- render layout ---------- */
  var me = SA.me(), role = SA.role(me.role);
  var sb = document.getElementById('sidebar');
  if (sb) {
    var nav = NAV.map(function (g) {
      var items = g[1].filter(function (n) { return allowed(n[4]); });
      if (!items.length) return '';
      return '<div class="nav-label">' + g[0] + '</div>' + items.map(function (n) {
        return '<a href="' + n[1] + '"' + (n[0] === page ? ' class="active" aria-current="page"' : '') + '>' + ic(n[2]) + n[3] + badge(n[0]) + '</a>';
      }).join('');
    }).join('');
    sb.innerHTML =
      '<div class="brand"><div class="brand-mark">' + ic('shield', 'width:24px;height:24px') + '</div><div class="brand-name">Elexirweb Tech<small>ERP · SUPER ADMIN</small></div></div>' +
      '<div class="child-switch" id="userSwitch">' +
        '<button class="child-btn ' + role.color + '" id="userBtn" aria-haspopup="true" aria-expanded="false" title="Switch user to preview their access">' +
          '<span class="child-av">' + initials(me.name) + '</span><span class="t"><b>' + U.escape(me.name) + '</b><small>Viewing as ' + role.name + '</small></span>' + ic('swap', 'width:18px;height:18px') +
        '</button>' +
        '<div class="child-menu" role="menu"><div class="um-head">Preview the panel as…</div>' + SA.data.users.filter(function (u) { return u.status === 'Active'; }).map(function (u) {
          var r = SA.role(u.role);
          return '<button role="menuitem" class="' + r.color + (u.id === me.id ? ' on' : '') + '" data-user="' + u.id + '"><span class="child-av" style="width:36px;height:36px;border-radius:11px;font-size:12.5px">' + initials(u.name) + '</span><span><b>' + U.escape(u.name) + '</b><small>' + r.name + '</small></span></button>';
        }).join('') + '</div>' +
      '</div>' +
      '<nav class="nav" aria-label="Main navigation">' + nav + '</nav>';
  }
  var tb = document.getElementById('topbar');
  if (tb) {
    tb.innerHTML =
      '<button class="menu-btn" id="menuBtn" aria-label="Open menu" aria-controls="sidebar">' + ic('menu', 'width:22px;height:22px;stroke-width:2.4') + '</button>' +
      '<div class="crumb"><small>' + (role.id === 'super_admin' ? 'Super Admin' : 'Viewing as ' + role.name) + '</small><b>' + title + '</b></div>' +
      '<div class="top-actions">' +
        (role.id !== 'super_admin' ? '<span class="role-pill ' + role.color + '">' + ic('eye', 'width:15px;height:15px') + role.name + ' view</span>' : '') +
        '<button class="icon-btn" id="themeBtn" aria-label="Toggle dark mode"><svg class="ico" aria-hidden="true"><use id="themeIco" href="#sa-moon"/></svg></button>' +
        '<button class="icon-btn" aria-label="Notifications">' + ic('bell') + '<span class="dot"></span></button>' +
        '<div class="profile"><div class="pic">' + initials(me.name) + '</div><div class="profile-text"><b>' + U.escape(me.name) + '</b><small>' + role.name + '</small></div></div>' +
      '</div>';
  }
  var bn = document.getElementById('bottomNav');
  if (bn) {
    var items = [['overview', '../super-admin.html', 'home', 'Home'], ['schools', 'schools.html', 'building', 'Schools'], ['fab'], ['leads', 'leads.html', 'target', 'Leads'], ['more', '#', 'menu', 'More']];
    var fab = SA.can('leads', 'create') ? ['leads.html#new', 'New lead'] : SA.can('schools', 'create') ? ['schools.html#new', 'Add school'] : null;
    bn.innerHTML = items.map(function (n) {
      if (n[0] === 'fab') return fab ? '<a href="' + fab[0] + '" class="fab" aria-label="' + fab[1] + '"><span>' + ic('plus', 'width:24px;height:24px;stroke-width:2.6') + '</span></a>' : '<span></span>';
      if (n[0] !== 'more' && !allowed(n[0])) return '<span></span>';
      return '<a href="' + n[1] + '"' + (n[0] === page ? ' class="on"' : '') + (n[0] === 'more' ? ' id="moreBtn"' : '') + '>' + ic(n[2]) + n[3] + '</a>';
    }).join('');
  }
  function initials(n) { return n.split(' ').map(function (w) { return w[0]; }).join('').slice(0, 2).toUpperCase(); }

  /* ---------- access guard ---------- */
  var main = document.querySelector('main.content');
  var denied = module && !SA.can(module, 'view');
  if (denied && main) {
    var first = null;
    NAV.forEach(function (g) { g[1].forEach(function (n) { if (!first && allowed(n[4]) && n[1] !== '#') first = n; }); });
    main.innerHTML = '<section class="card" style="align-items:center;text-align:center;padding:48px 24px;gap:14px;max-width:560px;margin:40px auto">' +
      '<span class="hic" style="width:64px;height:64px;border-radius:20px;background:var(--c-red-s);color:var(--c-red);display:grid;place-items:center">' + ic('lock', 'width:28px;height:28px') + '</span>' +
      '<h2 style="margin:0;font-size:20px">No access to ' + title + '</h2>' +
      '<p style="margin:0;color:var(--muted)">The <b>' + role.name + '</b> role can’t open this page. A super admin can change this under Users &amp; Roles.</p>' +
      (first ? '<a class="btn btn-brand" href="' + first[1] + '">Go to ' + first[3] + '</a>' : '') + '</section>';
  }

  /* ---------- theme ---------- */
  function setTheme(t) { root.dataset.theme = t; var i = document.getElementById('themeIco'); if (i) i.setAttribute('href', t === 'dark' ? '#sa-sun' : '#sa-moon'); try { localStorage.setItem('ewt-theme', t); } catch (e) {} document.dispatchEvent(new CustomEvent('ewt:theme')); }
  setTheme(root.dataset.theme || 'light');

  /* ---------- interactions ---------- */
  var mq = matchMedia('(max-width:1024px)');
  function on(id, ev, fn) { var el = document.getElementById(id); if (el) el.addEventListener(ev, fn); }
  on('menuBtn', 'click', function () { body.classList.toggle(mq.matches ? 'nav-open' : 'nav-collapsed'); });
  on('moreBtn', 'click', function (e) { e.preventDefault(); body.classList.add('nav-open'); });
  on('overlay', 'click', function () { body.classList.remove('nav-open'); });
  on('themeBtn', 'click', function () { setTheme(root.dataset.theme === 'dark' ? 'light' : 'dark'); });
  on('userBtn', 'click', function (e) { e.stopPropagation(); var w = document.getElementById('userSwitch'); this.setAttribute('aria-expanded', w.classList.toggle('open')); });
  document.addEventListener('click', function (e) {
    var b = e.target.closest('[data-user]');
    if (b) { SA.setMe(b.dataset.user); location.reload(); return; }
    var w = document.getElementById('userSwitch'); if (w && !w.contains(e.target)) w.classList.remove('open');
    var o = e.target.closest('[data-open]');
    if (o) { e.preventDefault(); var m = document.getElementById(o.dataset.open); if (m) { m.classList.add('open'); var f = m.querySelector('input,select,textarea'); if (f) setTimeout(function () { f.focus(); }, 60); } }
    if (e.target.closest('[data-close]') || (e.target.classList && e.target.classList.contains('modal'))) { var mm = e.target.closest('.modal'); if (mm) mm.classList.remove('open'); }
  });
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') { body.classList.remove('nav-open'); var w = document.getElementById('userSwitch'); if (w) w.classList.remove('open'); document.querySelectorAll('.modal.open').forEach(function (m) { m.classList.remove('open'); }); }
  });

  /* tell the user what this role can do, once per role per page */
  if (role.id !== 'super_admin' && !denied) {
    var k = 'ewt-sa-roletip-' + role.id + '-' + page;
    try { if (!sessionStorage.getItem(k)) { sessionStorage.setItem(k, '1'); U.notify.info('You are previewing the panel as ' + me.name + '. Only pages and actions allowed for the ' + role.name + ' role are shown.', { title: role.name + ' view', duration: 5000 }); } } catch (e) {}
  }

  window.SAUI = { ic: ic, initials: initials, denied: denied, closeModal: function (id) { var m = document.getElementById(id); if (m) m.classList.remove('open'); } };
})();

/* ---- Help & Support button + panel ---- */
window.EWT_HELP = { sub: 'Available 24×7', team: 'Elexirweb Tech platform support', hours: 'Platform support is available 24×7 for critical issues' };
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
