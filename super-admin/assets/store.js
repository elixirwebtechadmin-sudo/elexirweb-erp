/* =====================================================================
   Elexirweb Tech — Super Admin data store (demo)
   Keeps sessions, schools, subscription receipts, users, roles and
   leads in the browser (localStorage) so every page shares the same data.
   Replace load()/save() with calls to your backend API when going live.
   ===================================================================== */
(function (global) {
  'use strict';
  var KEY = 'ewt-sa-v1';
  var MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
  var PLANS = {
    Basic: { price: 24999, color: 'blue', limit: 'Up to 300 students' },
    Standard: { price: 59999, color: 'green', limit: 'Up to 1,000 students' },
    Premium: { price: 119999, color: 'orange', limit: 'Up to 3,000 students' },
    Enterprise: { price: 249999, color: 'purple', limit: 'School groups & chains' }
  };
  var GST = 0.18, DUE_DAYS = 15;

  /* Permission modules and actions */
  var MODULES = [
    ['overview', 'Overview'], ['schools', 'Schools'], ['sessions', 'Sessions'],
    ['receipts', 'Subscriptions & Receipts'], ['leads', 'Leads'], ['users', 'Users & Roles']
  ];
  var ACTIONS = ['view', 'create', 'edit', 'delete'];
  var LEAD_STAGES = [
    ['New', 'blue'], ['Contacted', 'purple'], ['Demo Scheduled', 'orange'],
    ['Proposal Sent', 'blue'], ['Negotiation', 'orange'], ['Won', 'green'], ['Lost', 'red']
  ];

  /* ---------- date helpers ---------- */
  function d(y, m, day) { return new Date(y, m, day || 1); }
  function iso(dt) { return dt.getFullYear() + '-' + String(dt.getMonth() + 1).padStart(2, '0') + '-' + String(dt.getDate()).padStart(2, '0'); }
  function parse(s) { var p = String(s).split('-'); return new Date(+p[0], +p[1] - 1, +(p[2] || 1)); }
  function addDays(dt, n) { var x = new Date(dt); x.setDate(x.getDate() + n); return x; }
  function lastDayBefore(dt) { return addDays(dt, -1); }
  function monthsBetween(a, b) { return (b.getFullYear() - a.getFullYear()) * 12 + (b.getMonth() - a.getMonth()) + 1; }
  function today() { var t = new Date(); return new Date(t.getFullYear(), t.getMonth(), t.getDate()); }
  function fmt(s, long) { var x = typeof s === 'string' ? parse(s) : s; return String(x.getDate()).padStart(2, '0') + ' ' + MONTHS[x.getMonth()].slice(0, 3) + ' ' + x.getFullYear(); }
  function fmtMonth(s) { var x = typeof s === 'string' ? parse(s) : s; return MONTHS[x.getMonth()].slice(0, 3) + ' ' + x.getFullYear(); }
  function inr(n) { return '₹' + Math.round(n).toLocaleString('en-IN'); }
  function sessionLabel(y) { return y + '-' + (y + 1); }
  function sessionShort(y) { return String(y).slice(2) + '-' + String(y + 1).slice(2); }
  function endMonthOf(m) { return (m + 11) % 12; }

  /* ---------- seed data ---------- */
  function seed() {
    var t = today(), cy = t.getMonth() >= 3 ? t.getFullYear() : t.getFullYear() - 1;
    var data = {
      meta: { version: 1, receiptSeq: {}, leadSeq: 100, schoolSeq: 100, userSeq: 10, currentUser: 'u1', lastRun: null, log: [] },
      sessions: [cy - 2, cy - 1, cy, cy + 1].map(function (y) { return { id: sessionLabel(y), start: y, current: y === cy, created: iso(d(y - 1, 11, 1)) }; }),
      schools: [
        ['Sunrise Public School', 'Nagpur', 'Premium', 2140, 3, d(cy - 2, 2, 10), 'Active'],
        ['Green Valley School', 'Pune', 'Standard', 640, 3, d(cy, 8, 5), 'Active'],
        ["St. Mary's Convent", 'Indore', 'Premium', 1820, 5, d(cy - 2, 4, 2), 'Active'],
        ['Little Stars Academy', 'Bhopal', 'Basic', 280, 3, d(cy - 1, 3, 4), 'Active', 'unpaid'],
        ['Delhi Heritage School', 'New Delhi', 'Enterprise', 5400, 3, d(cy - 2, 1, 15), 'Active'],
        ['Bright Minds International', 'Hyderabad', 'Standard', 910, 5, d(cy, 5, 2), 'Active', 'unpaid'],
        ['Riverside Model School', 'Nashik', 'Basic', 190, 0, d(cy, 0, 6), 'Suspended', 'unpaid'],
        ['Lotus Valley School', 'Jaipur', 'Premium', 2600, 6, d(cy - 1, 6, 1), 'Active'],
        ['Silver Oak Academy', 'Pune', 'Standard', 820, 3, d(cy - 1, 3, 1), 'Active'],
        ['Cambridge Heights', 'Hyderabad', 'Premium', 2210, 5, d(cy - 1, 5, 3), 'Active']
      ].map(function (s, i) {
        return {
          id: 'SCH' + (101 + i), name: s[0], city: s[1], plan: s[2], students: s[3], startMonth: s[4],
          joined: iso(s[5]), status: s[6], admin: s[0].split(' ')[0].toLowerCase() + '@school.in',
          phone: '+91 98' + String(20000000 + i * 1234567).slice(0, 8), seedUnpaid: s[7] === 'unpaid',
          history: [{ at: iso(s[5]), text: 'School added with session ' + MONTHS[s[4]] + ' – ' + MONTHS[endMonthOf(s[4])] }]
        };
      }),
      receipts: [],
      roles: [
        { id: 'super_admin', name: 'Super Admin', color: 'red', locked: true, desc: 'Full access to everything', perms: all(true) },
        { id: 'accounts', name: 'Accounts', color: 'green', desc: 'Receipts, payments and sessions', perms: p({ overview: 'v', schools: 'v', sessions: 'vce', receipts: 'vce' }) },
        { id: 'bde', name: 'BDE', color: 'orange', desc: 'Business development: leads and school status', perms: p({ overview: 'v', schools: 'v', leads: 'vce' }) },
        { id: 'telecaller', name: 'Telecaller', color: 'purple', desc: 'Calls leads and updates their status', perms: p({ leads: 'vce' }) },
        { id: 'support', name: 'Support', color: 'blue', desc: 'Helps schools after onboarding', perms: p({ overview: 'v', schools: 've' }) }
      ],
      users: [
        { id: 'u1', name: 'Rajiv Malhotra', email: 'rajiv@elexirweb.tech', phone: '+91 98765 00001', role: 'super_admin', status: 'Active', joined: iso(d(cy - 2, 0, 5)) },
        { id: 'u2', name: 'Neha Kapoor', email: 'neha@elexirweb.tech', phone: '+91 98765 00002', role: 'accounts', status: 'Active', joined: iso(d(cy - 1, 3, 1)) },
        { id: 'u3', name: 'Priya Singh', email: 'priya@elexirweb.tech', phone: '+91 98765 00003', role: 'bde', status: 'Active', joined: iso(d(cy - 1, 6, 12)) },
        { id: 'u4', name: 'Karan Mehta', email: 'karan@elexirweb.tech', phone: '+91 98765 00004', role: 'bde', status: 'Active', joined: iso(d(cy, 1, 3)) },
        { id: 'u5', name: 'Amit Yadav', email: 'amit@elexirweb.tech', phone: '+91 98765 00005', role: 'telecaller', status: 'Active', joined: iso(d(cy, 4, 20)) },
        { id: 'u6', name: 'Sneha Rao', email: 'sneha@elexirweb.tech', phone: '+91 98765 00006', role: 'support', status: 'Active', joined: iso(d(cy, 6, 8)) },
        { id: 'u7', name: 'Rahul Verma', email: 'rahul@elexirweb.tech', phone: '+91 98765 00007', role: 'telecaller', status: 'Inactive', joined: iso(d(cy - 1, 9, 2)) }
      ],
      leads: []
    };
    function all(v) { var o = {}; MODULES.forEach(function (m) { o[m[0]] = [v, v, v, v]; }); return o; }
    function p(map) { var o = {}; MODULES.forEach(function (m) { var s = map[m[0]] || ''; o[m[0]] = [s.indexOf('v') > -1, s.indexOf('c') > -1, s.indexOf('e') > -1, s.indexOf('d') > -1]; }); return o; }

    var L = [
      ['Shanti Niketan School', 'Mrs. Kavita Joshi', 'Nagpur', 850, 'Website', 'u3', 'New', 'Standard', 0],
      ['Royal Kids Academy', 'Mr. Suresh Patil', 'Pune', 300, 'Cold call', 'u5', 'Contacted', 'Basic', 1],
      ['Vidya Bharati Vidyalaya', 'Dr. Anil Kumar', 'Indore', 1400, 'Referral', 'u3', 'Demo Scheduled', 'Premium', 2],
      ['Orchid International', 'Ms. Ritu Sharma', 'Jaipur', 2200, 'Exhibition', 'u4', 'Proposal Sent', 'Premium', 3],
      ['Holy Cross Convent', 'Sr. Mary Thomas', 'Bhopal', 1100, 'Website', 'u4', 'Negotiation', 'Standard', 4],
      ['Gurukul Public School', 'Mr. Rakesh Gupta', 'Nashik', 600, 'Cold call', 'u5', 'Won', 'Standard', 6],
      ['Little Flower School', 'Mrs. Sunita Rao', 'Hyderabad', 250, 'Walk-in', 'u5', 'Lost', 'Basic', 9],
      ['Aryan Global School', 'Mr. Vikram Singh', 'Pune', 1700, 'Referral', 'u3', 'Contacted', 'Premium', 1],
      ['Bal Bharati School', 'Mrs. Neeta Desai', 'Nagpur', 480, 'Cold call', 'u5', 'New', 'Basic', 0],
      ['Modern English School', 'Mr. Faisal Khan', 'Hyderabad', 920, 'Website', 'u4', 'Demo Scheduled', 'Standard', -1],
      ['DAV Model School', 'Mr. Harish Arora', 'New Delhi', 3200, 'Exhibition', 'u3', 'Proposal Sent', 'Enterprise', 2],
      ['Kids Paradise', 'Ms. Pooja Nair', 'Indore', 180, 'Walk-in', 'u5', 'Contacted', 'Basic', 0]
    ];
    data.leads = L.map(function (l, i) {
      var created = addDays(t, -(30 - i * 2)), fu = addDays(t, l[8]);
      return {
        id: 'L' + (101 + i), school: l[0], contact: l[1], phone: '+91 9' + String(812345670 + i * 7919).slice(0, 9), email: '', city: l[2], students: l[3],
        source: l[4], owner: l[5], status: l[6], plan: l[7], followUp: l[6] === 'Won' || l[6] === 'Lost' ? '' : iso(fu), created: iso(created),
        notes: [{ at: iso(created), by: l[5], text: 'Lead created from ' + l[4].toLowerCase() + '.' }].concat(i % 3 === 0 ? [{ at: iso(addDays(created, 3)), by: l[5], text: 'Spoke to principal, interested in fees and attendance modules.' }] : [])
      };
    });
    data.meta.leadSeq = 100 + L.length;
    data.meta.schoolSeq = 100 + data.schools.length;

    // generate receipts up to today (as if every school was active), then restore statuses
    var keep = data.schools.map(function (s) { var st = s.status; s.status = 'Active'; return st; });
    generate(data, t);
    data.schools.forEach(function (s, i) { s.status = keep[i]; if (s.status === 'Suspended') s.history.unshift({ at: iso(t), text: 'School suspended: subscription unpaid' }); });
    data.receipts.forEach(function (r) {
      var s = byId(data.schools, r.school);
      var isLatest = !data.receipts.some(function (x) { return x.school === r.school && x.start > r.start; });
      var recent = parse(r.issued) > addDays(t, -40);
      if (s.seedUnpaid && isLatest) return;
      if (recent && r.school === 'SCH108') return;
      r.paidOn = iso(addDays(parse(r.issued), 3 + (r.no.length % 9)));
      r.mode = ['UPI', 'Net banking', 'Cheque', 'NEFT'][r.no.charCodeAt(r.no.length - 1) % 4];
    });
    data.meta.lastRun = new Date().toISOString();
    return data;
  }

  function byId(list, id) { for (var i = 0; i < list.length; i++) if (list[i].id === id) return list[i]; return null; }

  /* ---------- receipt auto-generation ----------
     For every school and every session, the school's subscription year runs
     12 months from its start month (e.g. April 2026 – March 2027). A receipt is
     issued on the 1st of that start month. If a school joined mid-year, or its
     start month was changed, a shorter pro-rata period fills the gap. */
  function nextReceiptNo(data, s) {
    var k = sessionShort(s.start);
    data.meta.receiptSeq[k] = (data.meta.receiptSeq[k] || 0) + 1;
    return 'EWT/' + k + '/' + String(data.meta.receiptSeq[k]).padStart(4, '0');
  }
  function makeReceipt(data, school, s, start, end, kind) {
    var months = monthsBetween(start, end), base = PLANS[school.plan].price;
    var amount = Math.round(base * months / 12), tax = Math.round(amount * GST);
    var r = {
      no: nextReceiptNo(data, s), school: school.id, session: s.id, plan: school.plan,
      start: iso(start), end: iso(end), months: months, kind: kind,
      issued: iso(start), due: iso(addDays(start, DUE_DAYS)),
      amount: amount, tax: tax, total: amount + tax, paidOn: '', mode: '', auto: true
    };
    data.receipts.push(r);
    return r;
  }
  function lastReceipt(data, schoolId) {
    var list = data.receipts.filter(function (r) { return r.school === schoolId; });
    list.sort(function (a, b) { return a.end < b.end ? -1 : 1; });
    return list[list.length - 1] || null;
  }
  function plannedPeriods(data, school, s) {
    // what the next receipts for this session would be (without saving)
    var nomStart = d(s.start, school.startMonth, 1), nomEnd = lastDayBefore(d(s.start + 1, school.startMonth, 1));
    var joined = parse(school.joined), joinStart = d(joined.getFullYear(), joined.getMonth(), 1);
    var last = lastReceipt(data, school.id), out = [];
    if (nomEnd < joinStart) return out;
    var from = last ? addDays(parse(last.end), 1) : joinStart;
    if (from > nomEnd) return out;
    if (from < nomStart) {
      if (last) out.push({ start: from, end: lastDayBefore(nomStart), kind: 'Adjustment' });
      else from = nomStart;
    }
    var start = from > nomStart ? from : nomStart;
    out.push({ start: start, end: nomEnd, kind: start > nomStart ? 'Pro-rata' : 'Annual' });
    return out;
  }
  function generate(data, upTo) {
    var created = [];
    var sessions = data.sessions.slice().sort(function (a, b) { return a.start - b.start; });
    data.schools.forEach(function (school) {
      if (school.status === 'Suspended') return;   // suspended schools are not billed
      sessions.forEach(function (s) {
        plannedPeriods(data, school, s).forEach(function (p) {
          if (p.start > upTo) return;
          // never generate a later period before an earlier one is generated
          var last = lastReceipt(data, school.id);
          if (last && parse(last.end) >= p.start) return;
          created.push(makeReceipt(data, school, s, p.start, p.end, p.kind));
        });
      });
    });
    return created;
  }
  function upcoming(data, days) {
    var t = today(), lim = addDays(t, days || 365), out = [];
    var sessions = data.sessions.slice().sort(function (a, b) { return a.start - b.start; });
    data.schools.forEach(function (school) {
      if (school.status === 'Suspended') return;
      var copy = { receipts: data.receipts.slice(), meta: { receiptSeq: {} } };
      for (var i = 0; i < sessions.length; i++) {
        var periods = plannedPeriods(copy, school, sessions[i]);
        for (var j = 0; j < periods.length; j++) {
          var p = periods[j];
          copy.receipts.push({ school: school.id, start: iso(p.start), end: iso(p.end) });
          if (p.start > t && p.start <= lim) {
            var months = monthsBetween(p.start, p.end), amount = Math.round(PLANS[school.plan].price * months / 12);
            out.push({ school: school, session: sessions[i].id, start: iso(p.start), end: iso(p.end), months: months, kind: p.kind, total: amount + Math.round(amount * GST) });
            i = sessions.length; break;
          }
        }
      }
    });
    return out.sort(function (a, b) { return a.start < b.start ? -1 : 1; });
  }
  function status(r) {
    if (r.paidOn) return 'Paid';
    return today() > parse(r.due) ? 'Overdue' : 'Due';
  }

  /* ---------- load / save ---------- */
  var data;
  function load() {
    try { data = JSON.parse(localStorage.getItem(KEY)); } catch (e) { data = null; }
    if (!data || !data.meta) { data = seed(); save(); }
    return data;
  }
  function save() { try { localStorage.setItem(KEY, JSON.stringify(data)); } catch (e) {} }
  function log(text) { data.meta.log.unshift({ at: new Date().toISOString(), by: data.meta.currentUser, text: text }); data.meta.log = data.meta.log.slice(0, 60); }
  load();

  /* run auto-generation on every page load (demo of a daily server job) */
  var autoCreated = generate(data, today());
  if (autoCreated.length) { log(autoCreated.length + ' receipt(s) generated automatically'); }
  data.meta.lastRun = new Date().toISOString();
  save();

  /* ---------- public API ---------- */
  var SA = {
    MONTHS: MONTHS, PLANS: PLANS, GST: GST, DUE_DAYS: DUE_DAYS, MODULES: MODULES, ACTIONS: ACTIONS, LEAD_STAGES: LEAD_STAGES,
    get data() { return data; }, autoCreated: autoCreated,
    save: save, reset: function () { localStorage.removeItem(KEY); data = seed(); save(); },
    iso: iso, parse: parse, fmt: fmt, fmtMonth: fmtMonth, inr: inr, today: today, addDays: addDays, monthsBetween: monthsBetween,
    sessionLabel: sessionLabel, endMonthOf: endMonthOf, status: status, byId: byId,
    school: function (id) { return byId(data.schools, id); },
    user: function (id) { return byId(data.users, id); },
    role: function (id) { return byId(data.roles, id); },

    /* sessions */
    currentSession: function () { return data.sessions.filter(function (s) { return s.current; })[0] || data.sessions[data.sessions.length - 1]; },
    addSession: function (startYear) {
      var id = sessionLabel(startYear);
      if (byId(data.sessions, id)) throw new Error('Session ' + id + ' already exists.');
      data.sessions.push({ id: id, start: startYear, current: false, created: iso(today()) });
      data.sessions.sort(function (a, b) { return a.start - b.start; });
      log('Session ' + id + ' added'); save(); return id;
    },
    setCurrentSession: function (id) { data.sessions.forEach(function (s) { s.current = s.id === id; }); log('Current session set to ' + id); save(); },
    removeSession: function (id) {
      if (data.receipts.some(function (r) { return r.session === id; })) throw new Error('This session already has receipts, so it can’t be deleted.');
      data.sessions = data.sessions.filter(function (s) { return s.id !== id; }); log('Session ' + id + ' deleted'); save();
    },
    /* the period this school's session covers */
    periodFor: function (school, s) {
      var st = d(s.start, school.startMonth, 1), en = lastDayBefore(d(s.start + 1, school.startMonth, 1));
      return { start: iso(st), end: iso(en) };
    },

    /* schools */
    addSchool: function (o) {
      data.meta.schoolSeq++;
      var s = {
        id: 'SCH' + data.meta.schoolSeq, name: o.name, city: o.city || '', plan: o.plan || 'Standard', students: +o.students || 0,
        startMonth: +o.startMonth, joined: o.joined || iso(today()), status: o.status || 'Active', admin: o.admin || '', phone: o.phone || '',
        history: [{ at: iso(today()), text: 'School added with session ' + MONTHS[+o.startMonth] + ' – ' + MONTHS[endMonthOf(+o.startMonth)] + (o.fromLead ? ' (converted from lead ' + o.fromLead + ')' : '') }]
      };
      data.schools.push(s);
      var created = generate(data, today());
      log('School ' + s.name + ' added' + (created.length ? ' and first receipt ' + created[0].no + ' generated' : ''));
      save(); return { school: s, receipts: created };
    },
    updateSchool: function (id, changes) { var s = byId(data.schools, id); for (var k in changes) s[k] = changes[k]; save(); return s; },
    /* change the session start month: applies from the next receipt that isn't generated yet */
    previewStartMonth: function (id, month) {
      var s = byId(data.schools, id), copy = JSON.parse(JSON.stringify(s)); copy.startMonth = +month;
      var tmp = { receipts: data.receipts.slice(), meta: { receiptSeq: {} } }, out = [];
      var sessions = data.sessions.slice().sort(function (a, b) { return a.start - b.start; });
      for (var i = 0; i < sessions.length && out.length < 2; i++) {
        plannedPeriods(tmp, copy, sessions[i]).forEach(function (p) {
          if (out.length >= 2) return;
          tmp.receipts.push({ school: id, start: iso(p.start), end: iso(p.end) });
          var months = monthsBetween(p.start, p.end), amount = Math.round(PLANS[s.plan].price * months / 12);
          out.push({ session: sessions[i].id, start: iso(p.start), end: iso(p.end), months: months, kind: p.kind, total: amount + Math.round(amount * GST) });
        });
      }
      return out;
    },
    /* first receipts a new school would get (nothing is saved) */
    previewNew: function (o) {
      var tmp = { receipts: data.receipts.slice(), meta: { receiptSeq: {} } }, out = [];
      var sc = { id: '__new', plan: o.plan || 'Standard', startMonth: +o.startMonth, joined: o.joined || iso(today()), status: 'Active' };
      var sessions = data.sessions.slice().sort(function (a, b) { return a.start - b.start; });
      for (var i = 0; i < sessions.length && out.length < 2; i++) {
        plannedPeriods(tmp, sc, sessions[i]).forEach(function (p) {
          if (out.length >= 2) return;
          tmp.receipts.push({ school: '__new', start: iso(p.start), end: iso(p.end) });
          var months = monthsBetween(p.start, p.end), amount = Math.round(PLANS[sc.plan].price * months / 12);
          out.push({ session: sessions[i].id, start: iso(p.start), end: iso(p.end), months: months, kind: p.kind, total: amount + Math.round(amount * GST), now: p.start <= today() });
        });
      }
      return out;
    },
    setStartMonth: function (id, month) {
      var s = byId(data.schools, id), old = s.startMonth;
      s.startMonth = +month;
      s.history.unshift({ at: iso(today()), text: 'Session start month changed from ' + MONTHS[old] + ' to ' + MONTHS[+month] + ' (session now ' + MONTHS[+month] + ' – ' + MONTHS[endMonthOf(+month)] + ')' });
      var created = generate(data, today());
      log(s.name + ': start month changed to ' + MONTHS[+month]); save(); return created;
    },

    /* receipts */
    receiptsFor: function (schoolId) { return data.receipts.filter(function (r) { return r.school === schoolId; }); },
    runAutoGenerate: function () { var c = generate(data, today()); data.meta.lastRun = new Date().toISOString(); if (c.length) log(c.length + ' receipt(s) generated by manual run'); save(); return c; },
    upcoming: function (days) { return upcoming(data, days); },
    markPaid: function (no, mode, date) {
      var r = data.receipts.filter(function (x) { return x.no === no; })[0];
      r.paidOn = date || iso(today()); r.mode = mode; log('Receipt ' + no + ' marked paid'); save(); return r;
    },
    markUnpaid: function (no) { var r = data.receipts.filter(function (x) { return x.no === no; })[0]; r.paidOn = ''; r.mode = ''; save(); return r; },

    /* users & roles */
    me: function () { return byId(data.users, data.meta.currentUser) || data.users[0]; },
    setMe: function (id) { data.meta.currentUser = id; save(); },
    can: function (module, action) {
      var r = byId(data.roles, (SA.me() || {}).role); if (!r) return false;
      var p = r.perms[module]; return !!(p && p[ACTIONS.indexOf(action || 'view')]);
    },
    addUser: function (o) { data.meta.userSeq++; var u = { id: 'u' + data.meta.userSeq, name: o.name, email: o.email, phone: o.phone || '', role: o.role, status: 'Active', joined: iso(today()) }; data.users.push(u); log('User ' + u.name + ' added as ' + byId(data.roles, u.role).name); save(); return u; },
    updateUser: function (id, ch) { var u = byId(data.users, id); for (var k in ch) u[k] = ch[k]; save(); return u; },
    addRole: function (name, desc) {
      var id = name.toLowerCase().replace(/[^a-z0-9]+/g, '_');
      if (byId(data.roles, id)) throw new Error('A role called ' + name + ' already exists.');
      var perms = {}; MODULES.forEach(function (m) { perms[m[0]] = [false, false, false, false]; });
      var r = { id: id, name: name, color: ['blue', 'green', 'orange', 'purple'][data.roles.length % 4], desc: desc || '', perms: perms };
      data.roles.push(r); log('Role ' + name + ' created'); save(); return r;
    },
    setPerm: function (roleId, module, action, on) {
      var r = byId(data.roles, roleId); var i = ACTIONS.indexOf(action);
      r.perms[module][i] = on;
      if (on && i > 0) r.perms[module][0] = true;          // any action needs "view"
      if (!on && i === 0) r.perms[module] = [false, false, false, false];
      save(); return r.perms[module];
    },

    /* leads */
    visibleLeads: function () {
      var me = SA.me(), role = me.role;
      return data.leads.filter(function (l) { return role === 'bde' || role === 'telecaller' ? l.owner === me.id : true; });
    },
    addLead: function (o) {
      data.meta.leadSeq++;
      var l = { id: 'L' + data.meta.leadSeq, school: o.school, contact: o.contact, phone: o.phone, email: o.email || '', city: o.city, students: +o.students || 0, source: o.source, owner: o.owner || SA.me().id, status: 'New', plan: o.plan || 'Standard', followUp: o.followUp || '', created: iso(today()), notes: [{ at: iso(today()), by: SA.me().id, text: 'Lead created' + (o.note ? ': ' + o.note : '.') }] };
      data.leads.unshift(l); log('Lead ' + l.school + ' added'); save(); return l;
    },
    updateLead: function (id, ch, note) {
      var l = byId(data.leads, id), old = l.status;
      for (var k in ch) l[k] = ch[k];
      if (ch.status && ch.status !== old) l.notes.unshift({ at: iso(today()), by: SA.me().id, text: 'Status changed from ' + old + ' to ' + ch.status + '.' });
      if (note) l.notes.unshift({ at: iso(today()), by: SA.me().id, text: note });
      save(); return l;
    },
    removeLead: function (id) { data.leads = data.leads.filter(function (l) { return l.id !== id; }); save(); }
  };
  global.SA = SA;
})(window);
