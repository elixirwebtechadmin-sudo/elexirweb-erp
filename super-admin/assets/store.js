/* =====================================================================
   Elexirweb Tech — Super Admin data store (demo)
   Keeps sessions, schools, subscription receipts, users, roles and
   leads in the browser (localStorage) so every page shares the same data.
   Replace load()/save() with calls to your backend API when going live.
   ===================================================================== */
(function (global) {
  'use strict';
  var KEY = 'ewt-sa-v2';   // v2: billing cycles + packages
  var MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
  var PLANS = {
    Basic: { price: 24999, color: 'blue', limit: 'Up to 300 students' },
    Standard: { price: 59999, color: 'green', limit: 'Up to 1,000 students' },
    Premium: { price: 119999, color: 'orange', limit: 'Up to 3,000 students' },
    Enterprise: { price: 249999, color: 'purple', limit: 'School groups & chains' }
  };
  var GST = 0.18, DUE_DAYS = 15;
  /* Billing cycles: n = months per receipt */
  var CYCLES = {
    monthly: { n: 1, label: 'Monthly', per: 'month' },
    quarterly: { n: 3, label: 'Quarterly', per: 'quarter' },
    half_yearly: { n: 6, label: 'Half-yearly', per: 'half-year' },
    yearly: { n: 12, label: 'Yearly', per: 'year' }
  };
  var CYCLE_KEYS = ['monthly', 'quarterly', 'half_yearly', 'yearly'];
  /* adj = % added (+) or discount (−) for that cycle; on = cycle allowed for the package */
  function cyc(m, q, h, y) { return { monthly: m, quarterly: q, half_yearly: h, yearly: y }; }
  var DEFAULT_PACKAGES = [
    { id: 'basic', name: 'Basic', type: 'fixed', price: 24999, limit: 300, color: 'blue', features: 'Students, attendance, fees, parent app', cycles: cyc({ on: true, adj: 0 }, { on: true, adj: 0 }, { on: true, adj: -2 }, { on: true, adj: -5 }) },
    { id: 'standard', name: 'Standard', type: 'fixed', price: 59999, limit: 1000, color: 'green', features: 'Everything in Basic + exams, timetable', cycles: cyc({ on: true, adj: 0 }, { on: true, adj: 0 }, { on: true, adj: -2 }, { on: true, adj: -5 }) },
    { id: 'premium', name: 'Premium', type: 'fixed', price: 119999, limit: 3000, color: 'orange', features: 'Everything in Standard + HR, payroll, transport, branded app', cycles: cyc({ on: true, adj: 0 }, { on: true, adj: 0 }, { on: true, adj: -2 }, { on: true, adj: -5 }) },
    { id: 'enterprise', name: 'Enterprise', type: 'fixed', price: 249999, limit: 0, color: 'purple', features: 'Multi-branch, dedicated server, SLA', cycles: cyc({ on: false, adj: 0 }, { on: true, adj: 0 }, { on: true, adj: -2 }, { on: true, adj: -5 }) },
    { id: 'ps_lite', name: 'Per Student Lite', type: 'per_student', rate: 99, min: 150, color: 'blue', features: 'Core modules, billed for each student', cycles: cyc({ on: true, adj: 0 }, { on: true, adj: 0 }, { on: true, adj: -2 }, { on: true, adj: -5 }) },
    { id: 'ps_plus', name: 'Per Student Plus', type: 'per_student', rate: 149, min: 300, color: 'green', features: 'All academic modules, billed for each student', cycles: cyc({ on: true, adj: 0 }, { on: true, adj: 0 }, { on: true, adj: -2 }, { on: true, adj: -5 }) },
    { id: 'ps_max', name: 'Per Student Max', type: 'per_student', rate: 219, min: 500, color: 'orange', features: 'Every module incl. HR & transport, billed for each student', cycles: cyc({ on: true, adj: 0 }, { on: true, adj: 0 }, { on: true, adj: -2 }, { on: true, adj: -5 }) }
  ];

  /* Permission modules and actions */
  var MODULES = [
    ['overview', 'Overview'], ['schools', 'Schools'], ['sessions', 'Sessions'],
    ['receipts', 'Subscriptions & Receipts'], ['students', 'Students'], ['leads', 'Leads'],
    ['packages', 'Packages'], ['modules', 'Module types'], ['users', 'Users & Roles']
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
      packages: JSON.parse(JSON.stringify(DEFAULT_PACKAGES)),
      roles: [
        { id: 'super_admin', name: 'Super Admin', color: 'red', locked: true, desc: 'Full access to everything', perms: all(true) },
        { id: 'accounts', name: 'Accounts', color: 'green', desc: 'Receipts, payments and sessions', perms: p({ overview: 'v', schools: 'v', sessions: 'vce', receipts: 'vce', students: 'v', packages: 'v' }) },
        { id: 'bde', name: 'BDE', color: 'orange', desc: 'Business development: leads and school status', perms: p({ overview: 'v', schools: 'v', leads: 'vce', packages: 'v' }) },
        { id: 'telecaller', name: 'Telecaller', color: 'purple', desc: 'Calls leads and updates their status', perms: p({ leads: 'vce' }) },
        { id: 'support', name: 'Support', color: 'blue', desc: 'Helps schools after onboarding', perms: p({ overview: 'v', schools: 've', students: 've' }) }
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

    // billing setup per school: package, cycle, how students are counted
    var BILL = {
      SCH101: ['premium', 'yearly'], SCH102: ['ps_plus', 'monthly', 'contract'], SCH103: ['premium', 'quarterly'],
      SCH104: ['basic', 'yearly'], SCH105: ['enterprise', 'half_yearly'], SCH106: ['ps_plus', 'quarterly', 'contract'],
      SCH107: ['basic', 'yearly'], SCH108: ['premium', 'half_yearly'], SCH109: ['ps_lite', 'quarterly', 'contract'], SCH110: ['premium', 'monthly']
    };
    data.schools.forEach(function (s) { var b = BILL[s.id] || ['standard', 'yearly']; s.package = b[0]; s.cycle = b[1]; s.basis = b[2] || 'contract'; s.plan = byId(data.packages, b[0]).name; });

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
     Each school's session runs 12 months from its start month (e.g. April → March).
     The session is split by the school's billing cycle:
       monthly = 12 receipts, quarterly = 4, half-yearly = 2, yearly = 1.
     A receipt is created on the first day of each cycle. If a school joins
     mid-cycle, or its start month / cycle changes, a pro-rata receipt covers
     only the months in between, so no month is billed twice or skipped.
     Amount = yearly price × months ÷ 12 × (1 + cycle adjustment %).
     Yearly price = package price (fixed) or rate × students (per student, with a minimum). */
  function nextReceiptNo(data, s) {
    var k = sessionShort(s.start);
    data.meta.receiptSeq[k] = (data.meta.receiptSeq[k] || 0) + 1;
    return 'EWT/' + k + '/' + String(data.meta.receiptSeq[k]).padStart(4, '0');
  }
  function addMonths(dt, n) { return new Date(dt.getFullYear(), dt.getMonth() + n, 1); }
  function pkgOf(data, school) { return byId(data.packages, school.package) || data.packages[0]; }
  function studentsFor(data, school, sessionId) {
    if (school.basis === 'enrolled' && data.enrollments) {
      var n = data.enrollments.filter(function (e) { return e.school === school.id && e.session === sessionId; }).length;
      if (n) return n;
    }
    return +school.students || 0;
  }
  function calc(data, school, s, p) {
    var pkg = pkgOf(data, school), cyc = school.cycle || 'yearly';
    var months = monthsBetween(p.start, p.end);
    var students = studentsFor(data, school, s.id), billed = pkg.type === 'per_student' ? Math.max(students, pkg.min || 0) : 0;
    var annual = pkg.type === 'per_student' ? pkg.rate * billed : pkg.price;
    var adj = p.kind === 'Adjustment' ? 0 : ((pkg.cycles[cyc] || {}).adj || 0);
    var amount = Math.round(annual * months / 12 * (1 + adj / 100)), tax = Math.round(amount * GST);
    return { pkg: pkg.id, pkgName: pkg.name, type: pkg.type, cycle: cyc, months: months, students: students, billed: billed, rate: pkg.rate || 0, price: pkg.price || 0, min: pkg.min || 0, annual: annual, adj: adj, amount: amount, tax: tax, total: amount + tax };
  }
  function makeReceipt(data, school, s, p) {
    var c = calc(data, school, s, p);
    var r = {
      no: nextReceiptNo(data, s), school: school.id, session: s.id, plan: c.pkgName, pkg: c.pkg, cycle: c.cycle,
      start: iso(p.start), end: iso(p.end), months: c.months, kind: p.kind,
      issued: iso(p.start), due: iso(addDays(p.start, DUE_DAYS)),
      pricing: { type: c.type, rate: c.rate, price: c.price, students: c.students, billed: c.billed, min: c.min, annual: c.annual, adj: c.adj },
      amount: c.amount, tax: c.tax, total: c.total, paidOn: '', mode: '', auto: true
    };
    data.receipts.push(r);
    return r;
  }
  function lastReceipt(data, schoolId) {
    var list = data.receipts.filter(function (r) { return r.school === schoolId; });
    list.sort(function (a, b) { return a.end < b.end ? -1 : 1; });
    return list[list.length - 1] || null;
  }
  /* the billing periods a school would get, from where its receipts stop, up to `upTo` */
  function simulate(data, school, receipts, upTo, maxCount) {
    var out = [], sessions = data.sessions.slice().sort(function (a, b) { return a.start - b.start; });
    var mine = receipts.filter(function (r) { return r.school === school.id; }).sort(function (a, b) { return a.end < b.end ? -1 : 1; });
    var last = mine[mine.length - 1], joined = parse(school.joined), joinStart = d(joined.getFullYear(), joined.getMonth(), 1);
    var cursor = last ? addDays(parse(last.end), 1) : joinStart, hadAny = !!last;
    var cm = (CYCLES[school.cycle] || CYCLES.yearly).n, label = (CYCLES[school.cycle] || CYCLES.yearly).label;
    for (var i = 0; i < sessions.length; i++) {
      var s = sessions[i], nomStart = d(s.start, school.startMonth, 1), nomEnd = lastDayBefore(d(s.start + 1, school.startMonth, 1));
      if (nomEnd < joinStart || nomEnd < cursor) continue;
      if (cursor < nomStart) {
        if (hadAny) {
          if (cursor > upTo) return out;
          out.push({ session: s, start: cursor, end: lastDayBefore(nomStart), kind: 'Adjustment' });
          if (maxCount && out.length >= maxCount) return out;
        }
        cursor = nomStart;
      }
      for (var k = 0; k < 12; k += cm) {
        var cs = addMonths(nomStart, k), ce = lastDayBefore(addMonths(nomStart, k + cm));
        if (ce < cursor) continue;
        var st = cs < cursor ? cursor : cs;
        if (st > upTo) return out;
        var months = monthsBetween(st, ce);
        out.push({ session: s, start: st, end: ce, kind: months === cm ? (cm === 12 ? 'Annual' : label) : 'Pro-rata' });
        cursor = addDays(ce, 1); hadAny = true;
        if (maxCount && out.length >= maxCount) return out;
      }
    }
    return out;
  }
  function generate(data, upTo) {
    var created = [];
    data.schools.forEach(function (school) {
      if (school.status === 'Suspended') return;   // suspended schools are not billed
      simulate(data, school, data.receipts, upTo).forEach(function (p) { created.push(makeReceipt(data, school, p.session, p)); });
    });
    return created;
  }
  function preview(data, school, count) {
    var t = today(), far = addDays(t, 365 * 4);
    return simulate(data, school, data.receipts, far, count || 3).map(function (p) {
      var c = calc(data, school, p.session, p);
      return { session: p.session.id, start: iso(p.start), end: iso(p.end), months: c.months, kind: p.kind, total: c.total, amount: c.amount, calc: c, now: p.start <= t };
    });
  }
  function upcoming(data, days) {
    var t = today(), lim = addDays(t, days || 365), out = [];
    data.schools.forEach(function (school) {
      if (school.status === 'Suspended') return;
      var next = simulate(data, school, data.receipts, lim, 400).filter(function (p) { return p.start > t; })[0];
      if (next) { var c = calc(data, school, next.session, next); out.push({ school: school, session: next.session.id, start: iso(next.start), end: iso(next.end), months: c.months, kind: next.kind, total: c.total, cycle: c.cycle }); }
    });
    return out.sort(function (a, b) { return a.start < b.start ? -1 : 1; });
  }
  function status(r) {
    if (r.paidOn) return 'Paid';
    return today() > parse(r.due) ? 'Overdue' : 'Due';
  }


  /* =====================================================================
     v2: school branding, module types, students with yearly IDs
     ===================================================================== */
  var COLORS = ['#7A4F00', '#1C5DA6', '#16995A', '#7C4DDB', '#C2410C', '#0F766E', '#B91C1C', '#4338CA', '#A16207', '#0E7490'];
  var SUBJECTS = ['English', 'Hindi', 'Mathematics', 'Science', 'Social Studies', 'Computer'];
  var DEFAULT_MODULES = [
    ['attendance', 'Attendance', 'Daily student and staff attendance'],
    ['exam', 'Exam Management', 'Exam schedule, marks entry, report cards'],
    ['fees', 'Fee Management', 'Fee structure, collection and receipts'],
    ['timetable', 'Timetable', 'Class and teacher timetables'],
    ['library', 'Library', 'Books, issue and return'],
    ['transport', 'Transport', 'Routes, vehicles, bus attendance'],
    ['hostel', 'Hostel', 'Rooms and allocation'],
    ['communication', 'Communication', 'SMS, notices, WhatsApp']
  ];
  function slugify(n) { return String(n).toLowerCase().replace(/&/g, ' and ').replace(/['’]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, ''); }
  function makeCode(data, name, exceptId) {
    var w = name.replace(/['’]/g, '').split(/[^A-Za-z0-9]+/).filter(function (x) { return x && !/^(the|of|and)$/i.test(x); });
    var base = w.map(function (x) { return x[0]; }).join('').toUpperCase().slice(0, 4);
    if (base.length < 3) base = (w[0] || 'SCH').toUpperCase().slice(0, 3);
    var code = base, i = 2;
    while (data.schools.some(function (s) { return s.code === code && s.id !== exceptId; })) code = base + (i++);
    return code;
  }
  function uniqueSlug(data, name, exceptId) {
    var b = slugify(name) || 'school', sl = b, i = 2;
    while (data.schools.some(function (s) { return s.slug === sl && s.id !== exceptId; })) sl = b + '-' + (i++);
    return sl;
  }
  function rng(seed) { var a = 0; for (var i = 0; i < seed.length; i++) a = (a * 31 + seed.charCodeAt(i)) | 0; return function () { a |= 0; a = a + 0x6D2B79F5 | 0; var t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
  var FIRST = ['Aarav', 'Diya', 'Kabir', 'Isha', 'Rohan', 'Ananya', 'Vihaan', 'Meera', 'Arjun', 'Sana', 'Kiaan', 'Riya', 'Advait', 'Myra', 'Reyansh', 'Anika', 'Vivaan', 'Saanvi', 'Ishaan', 'Aadhya', 'Krish', 'Navya', 'Atharv', 'Pari', 'Dhruv', 'Tara', 'Yash', 'Zoya', 'Om', 'Kavya', 'Neil', 'Ira', 'Aryan', 'Kiara', 'Shaurya', 'Avni', 'Rudra', 'Siya', 'Veer', 'Mahi'];
  var LAST = ['Sharma', 'Verma', 'Reddy', 'Nair', 'Mehta', 'Gupta', 'Iyer', 'Joshi', 'Khan', 'Patel', 'Singh', 'Das', 'Kulkarni', 'Rao', 'Bose', 'Menon', 'Pillai', 'Chopra', 'Malhotra', 'Desai'];
  var PARENT_FIRST = ['Rajesh', 'Sunita', 'Amit', 'Pooja', 'Vikram', 'Neha', 'Suresh', 'Anjali', 'Manoj', 'Kavita', 'Rakesh', 'Priya'];

  function sessShort(s) { return String(s.start).slice(2) + String(s.start + 1).slice(2); }
  function nextYid(data, school, s) {
    var k = school.id + '|' + s.id; data.meta.yidSeq[k] = (data.meta.yidSeq[k] || 0) + 1;
    return school.code + sessShort(s) + '-' + String(data.meta.yidSeq[k]).padStart(4, '0');
  }
  function newStudent(data, school, r, cls, admittedOn) {
    data.meta.uidSeq++; data.meta.admSeq[school.id] = (data.meta.admSeq[school.id] || 0) + 1;
    var first = FIRST[Math.floor(r() * FIRST.length)], last = LAST[Math.floor(r() * LAST.length)], y = parse(admittedOn).getFullYear();
    var st = {
      uid: 'EWT' + String(data.meta.uidSeq).padStart(6, '0'), school: school.id,
      adm: school.code + '/' + y + '/' + String(data.meta.admSeq[school.id]).padStart(4, '0'),
      name: first + ' ' + last, gender: FIRST.indexOf(first) % 2 ? 'Female' : 'Male',
      dob: iso(d(y - 5 - cls, Math.floor(r() * 12), 1 + Math.floor(r() * 27))),
      guardian: PARENT_FIRST[Math.floor(r() * PARENT_FIRST.length)] + ' ' + last,
      phone: '+91 9' + String(Math.floor(100000000 + r() * 899999999)), admitted: admittedOn, status: 'Active'
    };
    data.students.push(st); return st;
  }
  function feeFor(cls) { return 24000 + cls * 1500; }
  function enroll(data, school, s, st, cls, sec, roll, r, isPast) {
    var total = feeFor(cls), start = parse(SA_period(school, s).start), paid, pays = [];
    if (isPast) { paid = total; pays.push([iso(addDays(start, 10)), Math.round(total / 2), 'UPI'], [iso(addDays(start, 190)), total - Math.round(total / 2), 'UPI']); }
    else { var k = r(); paid = k < .55 ? total : k < .85 ? Math.round(total / 2) : 0; if (paid) pays.push([iso(addDays(start, 12)), Math.min(paid, Math.round(total / 2)), k < .3 ? 'Cash' : 'UPI']); if (paid === total) pays.push([iso(addDays(start, 160)), total - Math.round(total / 2), 'Net banking']); }
    var lvl = 0.55 + r() * 0.4, marks = SUBJECTS.map(function () { return Math.max(35, Math.min(100, Math.round(lvl * 100 + (r() - .5) * 22))); });
    var e = { yid: nextYid(data, school, s), uid: st.uid, school: school.id, session: s.id, cls: cls, sec: sec, roll: roll, att: Math.round(78 + r() * 21), marks: isPast || r() < .9 ? marks : null, fee: { total: total, paid: paid, pays: pays }, status: 'Studying' };
    data.enrollments.push(e); return e;
  }
  function SA_period(school, s) { return { start: iso(d(s.start, school.startMonth, 1)), end: iso(lastDayBefore(d(s.start + 1, school.startMonth, 1))) }; }
  function promoteSchool(data, school, from, to, r, isPast, place) {
    var list = data.enrollments.filter(function (e) { return e.school === school.id && e.session === from.id && e.status === 'Studying'; });
    list.sort(function (a, b) { return a.cls - b.cls || (a.sec < b.sec ? -1 : a.sec > b.sec ? 1 : a.roll - b.roll); });
    var made = 0, roll = {};
    list.forEach(function (e) {
      var st = data.students.filter(function (x) { return x.uid === e.uid; })[0];
      var avg = e.marks ? e.marks.reduce(function (a, b) { return a + b; }, 0) / e.marks.length : 60;
      var nx = place ? place(e) : (e.cls >= 10 ? null : { cls: e.cls + 1, sec: e.sec });
      if (!nx) { e.status = 'Passed out'; st.status = 'Alumni'; return; }
      e.status = 'Promoted';
      var k = nx.cls + '|' + nx.sec; roll[k] = (roll[k] || 0) + 1;
      enroll(data, school, to, st, nx.cls, nx.sec, roll[k], r, isPast); made++;
    });
    return made;
  }
  function seedStudents(data, school) {
    var r = rng(school.id), t = today();
    var started = data.sessions.slice().sort(function (a, b) { return a.start - b.start; }).filter(function (s) { var p = SA_period(school, s); return parse(p.start) <= t && parse(p.end) >= parse(school.joined); }).slice(-3);
    if (!started.length) return;
    var cur = started[started.length - 1];
    started.forEach(function (s, i) {
      var past = s !== cur, admitted = SA_period(school, s).start;
      if (i === 0) {
        for (var c = 1; c <= 10; c++) ['A', 'B'].forEach(function (sec) { for (var k = 1; k <= 3; k++) enroll(data, school, s, newStudent(data, school, r, c, admitted), c, sec, k, r, past); });
      } else {
        promoteSchool(data, school, started[i - 1], s, r, past);
        ['A', 'B'].forEach(function (sec) { for (var k = 1; k <= 3; k++) { var roll = data.enrollments.filter(function (e) { return e.school === school.id && e.session === s.id && e.cls === 1 && e.sec === sec; }).length + 1; enroll(data, school, s, newStudent(data, school, r, 1, admitted), 1, sec, roll, r, past); } });
      }
    });
  }

  /* =====================================================================
     v3: school configuration — classes & sections (created once) and
     session-wise activation of sessions, classes and sections
     school.classes = [{ id, name, order, sections: [{ id, name, capacity }] }]
     school.sessionSetup = { '2026-2027': { active, activatedOn, classes: { classId: { active, sections: { secId: true|false } } } } }
     Enrollments keep cls = class order (number) and sec = section name.
     ===================================================================== */
  function uidOf(p) { return p + Math.random().toString(36).slice(2, 8); }
  function buildDefaultConfig(data, school) {
    if (school.classes && school.sessionSetup) return;
    var en = (data.enrollments || []).filter(function (e) { return e.school === school.id; });
    var secs = {};
    en.forEach(function (e) { (secs[e.cls] = secs[e.cls] || {})[e.sec] = 1; });
    school.classes = [];
    for (var c = 1; c <= 10; c++) {
      var names = Object.keys(secs[c] || {}).sort(); if (!names.length) names = en.length ? ['A', 'B'] : ['A'];
      school.classes.push({ id: 'c' + c, name: String(c), order: c, sections: names.map(function (n) { return { id: 'c' + c + n, name: n, capacity: 40 }; }) });
    }
    school.sessionSetup = {};
    var t = today(), cur = data.sessions.filter(function (s) { return s.current; })[0];
    data.sessions.forEach(function (s) {
      var has = en.some(function (e) { return e.session === s.id; });
      var p = SA_period(school, s), running = parse(p.start) <= t && parse(p.end) >= parse(school.joined);
      var on = has || (running && s === cur) || (running && !en.length && s === cur);
      school.sessionSetup[s.id] = { active: !!on, activatedOn: on ? p.start : '', classes: on ? allClassesOn(school) : {} };
    });
  }
  function allClassesOn(school) {
    var o = {};
    school.classes.forEach(function (c) { var sx = {}; c.sections.forEach(function (x) { sx[x.id] = true; }); o[c.id] = { active: true, sections: sx }; });
    return o;
  }
  function setupOf(school, sessionId) {
    var st = school.sessionSetup[sessionId];
    if (!st) { st = school.sessionSetup[sessionId] = { active: false, activatedOn: '', classes: {} }; }
    school.classes.forEach(function (c) {
      if (!st.classes[c.id]) st.classes[c.id] = { active: false, sections: {} };
      c.sections.forEach(function (x) { if (st.classes[c.id].sections[x.id] === undefined) st.classes[c.id].sections[x.id] = false; });
    });
    return st;
  }
  function classByOrder(school, order) { return (school.classes || []).filter(function (c) { return c.order === +order; })[0] || null; }
  /* classes running in a session, in order, each with its running sections */
  function activeClasses(school, sessionId) {
    var st = setupOf(school, sessionId);
    return school.classes.slice().sort(function (a, b) { return a.order - b.order; }).filter(function (c) { return st.classes[c.id].active; }).map(function (c) {
      return { id: c.id, name: c.name, order: c.order, sections: c.sections.filter(function (x) { return st.classes[c.id].sections[x.id]; }) };
    });
  }
  /* where a student goes on promotion: next running class, same section if it runs, else the first running section */
  function nextPlacement(school, toSessionId, fromOrder, sec) {
    var list = activeClasses(school, toSessionId).filter(function (c) { return c.order > fromOrder && c.sections.length; });
    if (!list.length) return null;
    var c = list[0], same = c.sections.filter(function (x) { return x.name === sec; })[0];
    return { cls: c.order, sec: (same || c.sections[0]).name };
  }

  function migrate(data) {
    if (!data.packages) data.packages = JSON.parse(JSON.stringify(DEFAULT_PACKAGES));
    if (data.meta.version < 2) {
    data.meta.uidSeq = data.meta.uidSeq || 0; data.meta.yidSeq = data.meta.yidSeq || {}; data.meta.admSeq = data.meta.admSeq || {};
    data.schools.forEach(function (s, i) {
      if (!s.code) s.code = makeCode(data, s.name, s.id);
      if (!s.slug) s.slug = uniqueSlug(data, s.name, s.id);
      if (!s.color) s.color = COLORS[i % COLORS.length];
      if (s.logo === undefined) s.logo = '';
      if (!s.address) s.address = s.city + ', India';
      if (!s.tagline) s.tagline = 'Learning today, leading tomorrow';
      if (!s.modules) s.modules = {};
    });
    var sun = byId(data.schools, 'SCH101'); if (sun && sun.slug === 'sunrise-public-school') sun.modules.exam = 'custom';
    if (!data.moduleTypes) data.moduleTypes = DEFAULT_MODULES.map(function (m) { return { key: m[0], name: m[1], desc: m[2], builtIn: true }; });
    data.roles.forEach(function (r) {
      ['students', 'modules'].forEach(function (m) {
        if (!r.perms[m]) r.perms[m] = r.id === 'super_admin' ? [true, true, true, true] : (m === 'students' && (r.id === 'support' || r.id === 'accounts')) ? [true, false, false, false] : [false, false, false, false];
      });
    });
    data.students = data.students || []; data.enrollments = data.enrollments || [];
    data.schools.slice(0, 5).forEach(function (s) { seedStudents(data, s); });
    data.meta.version = 2;
    }
    if (data.meta.version < 3) { data.schools.forEach(function (s) { buildDefaultConfig(data, s); }); data.meta.version = 3; }
  }

  /* ---------- load / save ---------- */
  var data;
  function load() {
    try { data = JSON.parse(localStorage.getItem(KEY)); } catch (e) { data = null; }
    if (!data || !data.meta) { data = seed(); }
    migrate(data); save();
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
    MONTHS: MONTHS, PLANS: PLANS, CYCLES: CYCLES, CYCLE_KEYS: CYCLE_KEYS, GST: GST, DUE_DAYS: DUE_DAYS, MODULES: MODULES, ACTIONS: ACTIONS, LEAD_STAGES: LEAD_STAGES,
    get data() { return data; }, autoCreated: autoCreated,
    save: save, reset: function () { localStorage.removeItem(KEY); data = seed(); migrate(data); save(); },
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
        id: 'SCH' + data.meta.schoolSeq, name: o.name, city: o.city || '', students: +o.students || 0,
        package: o.package || 'standard', cycle: o.cycle || 'yearly', basis: o.basis || 'contract', plan: (byId(data.packages, o.package || 'standard') || {}).name,
        startMonth: +o.startMonth, joined: o.joined || iso(today()), status: o.status || 'Active', admin: o.admin || '', phone: o.phone || '',
        code: o.code ? String(o.code).toUpperCase() : makeCode(data, o.name), slug: uniqueSlug(data, o.slug || o.name), logo: o.logo || '', color: o.color || COLORS[data.schools.length % COLORS.length],
        address: o.address || ((o.city || '') + ', India'), tagline: o.tagline || 'Learning today, leading tomorrow', modules: {},
        history: [{ at: iso(today()), text: 'School added with session ' + MONTHS[+o.startMonth] + ' – ' + MONTHS[endMonthOf(+o.startMonth)] + (o.fromLead ? ' (converted from lead ' + o.fromLead + ')' : '') }]
      };
      data.schools.push(s);
      buildDefaultConfig(data, s);
      var created = generate(data, today());
      log('School ' + s.name + ' added' + (created.length ? ' and first receipt ' + created[0].no + ' generated' : ''));
      save(); return { school: s, receipts: created };
    },
    updateSchool: function (id, changes) { var s = byId(data.schools, id); for (var k in changes) s[k] = changes[k]; save(); return s; },
    /* change the session start month: applies from the next receipt that isn't generated yet */
    previewStartMonth: function (id, month) {
      var s = byId(data.schools, id), copy = JSON.parse(JSON.stringify(s)); copy.startMonth = +month;
      return preview(data, copy, 3);
    },
    /* next receipts with changed billing (package / cycle / basis / students) — nothing saved */
    previewBilling: function (id, changes, count) {
      var s = byId(data.schools, id), copy = JSON.parse(JSON.stringify(s));
      for (var k in changes) copy[k] = changes[k];
      return preview(data, copy, count || 3);
    },
    setBilling: function (id, changes) {
      var s = byId(data.schools, id), notes = [], P = byId(data.packages, changes.package || s.package);
      if (changes.package && changes.package !== s.package) notes.push('package ' + pkgOf(data, s).name + ' → ' + P.name);
      if (changes.cycle && changes.cycle !== s.cycle) notes.push('billing ' + CYCLES[s.cycle].label + ' → ' + CYCLES[changes.cycle].label);
      if (changes.basis && changes.basis !== s.basis) notes.push('student count ' + (changes.basis === 'enrolled' ? 'from enrolled students' : 'agreed number'));
      if (changes.students !== undefined && +changes.students !== +s.students) notes.push('students ' + s.students + ' → ' + changes.students);
      for (var k in changes) s[k] = k === 'students' ? +changes[k] : changes[k];
      s.plan = P.name;
      if (notes.length) s.history.unshift({ at: iso(today()), text: 'Billing changed: ' + notes.join(', ') + ' (applies from the next receipt)' });
      var created = generate(data, today()); log(s.name + ': billing updated'); save(); return created;
    },
    previewNew: function (o) {
      var sc = { id: '__new', package: o.package || 'standard', cycle: o.cycle || 'yearly', basis: o.basis || 'contract', students: +o.students || 0, startMonth: +o.startMonth, joined: o.joined || iso(today()), status: 'Active' };
      return preview(data, sc, o.count || 3);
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

    /* ---------- billing packages ---------- */
    packages: function () { return data.packages; },
    pkg: function (id) { return byId(data.packages, id); },
    pkgOf: function (school) { return pkgOf(data, school); },
    pkgByName: function (n) { return data.packages.filter(function (p) { return p.name === n; })[0] || null; },
    studentsFor: function (school, sessionId) { return studentsFor(data, school, sessionId || SA.currentSession().id); },
    /* price for one full cycle of a school (before GST), with the breakdown */
    priceFor: function (school, o) {
      var sc = {}, k; for (k in school) sc[k] = school[k]; for (k in (o || {})) sc[k] = o[k];
      var cur = SA.currentSession(), st = d(cur.start, +sc.startMonth || 0, 1), n = (CYCLES[sc.cycle] || CYCLES.yearly).n;
      return calc(data, sc, cur, { start: st, end: lastDayBefore(addMonths(st, n)), kind: 'x' });
    },
    savePackage: function (p) {
      if (!p.name) throw new Error('Please enter a package name.');
      if (data.packages.some(function (x) { return x.name.toLowerCase() === p.name.toLowerCase() && x.id !== p.id; })) throw new Error('A package called ' + p.name + ' already exists.');
      if (!CYCLE_KEYS.some(function (k) { return p.cycles[k].on; })) throw new Error('Allow at least one billing cycle.');
      var ex = p.id && byId(data.packages, p.id);
      if (ex) { for (var k in p) ex[k] = p[k]; data.schools.forEach(function (s) { if (s.package === ex.id) s.plan = ex.name; }); log('Package ' + p.name + ' updated'); }
      else { p.id = slugify(p.name).replace(/-/g, '_') || ('pkg' + Date.now()); while (byId(data.packages, p.id)) p.id += '_2'; data.packages.push(p); log('Package ' + p.name + ' created'); }
      save(); return ex || p;
    },
    removePackage: function (id) {
      var n = data.schools.filter(function (s) { return s.package === id; }).length;
      if (n) throw new Error(n + ' school(s) use this package. Move them to another package first.');
      data.packages = data.packages.filter(function (p) { return p.id !== id; }); save();
    },
    schoolsOnPackage: function (id) { return data.schools.filter(function (s) { return s.package === id; }); },

    /* ---------- v2: branding, logins, modules ---------- */
    SUBJECTS: SUBJECTS, COLORS: COLORS, slugify: slugify,
    schoolBySlug: function (slug) { return data.schools.filter(function (s) { return s.slug === slug; })[0] || null; },
    suggestCode: function (name, exceptId) { return makeCode(data, name, exceptId); },
    codeTaken: function (code, exceptId) { return data.schools.some(function (s) { return s.code === String(code).toUpperCase() && s.id !== exceptId; }); },
    slugTaken: function (slug, exceptId) { return data.schools.some(function (s) { return s.slug === slug && s.id !== exceptId; }); },
    /* login page of a school, relative to the site root (base = '' at root, '../' one level down) */
    loginUrl: function (school, base) { return (base || '') + 'login/school.html?s=' + encodeURIComponent(school.slug); },
    moduleMode: function (school, key) { return (school.modules || {})[key] === 'custom' ? 'custom' : 'default'; },
    modulePath: function (school, key) { return SA.moduleMode(school, key) === 'custom' ? 'schools/' + school.slug + '/' + key + '/index.html' : 'modules/' + key + '/index.html'; },
    moduleUrl: function (school, key, base) { return (base || '') + SA.modulePath(school, key) + '?school=' + school.id; },
    setSchoolModule: function (schoolId, key, mode) {
      var s = byId(data.schools, schoolId); s.modules = s.modules || {};
      if (mode === 'custom') s.modules[key] = 'custom'; else delete s.modules[key];
      s.history.unshift({ at: iso(today()), text: (byId(data.moduleTypes.map(function (m) { return { id: m.key, name: m.name }; }), key) || { name: key }).name + ' module set to ' + (mode === 'custom' ? 'Custom (schools/' + s.slug + '/' + key + '/)' : 'Default') });
      save();
    },
    addModuleType: function (o) {
      var key = slugify(o.key || o.name).replace(/-/g, '_');
      if (!key) throw new Error('Please enter a module name.');
      if (data.moduleTypes.some(function (m) { return m.key === key; })) throw new Error('A module with the key “' + key + '” already exists.');
      var m = { key: key, name: o.name, desc: o.desc || '', builtIn: false, created: iso(today()) };
      data.moduleTypes.push(m); log('Module type ' + o.name + ' added'); save(); return m;
    },
    removeModuleType: function (key) {
      var users = data.schools.filter(function (s) { return (s.modules || {})[key] === 'custom'; });
      if (users.length) throw new Error('Set it back to Default for ' + users.length + ' school(s) first.');
      data.moduleTypes = data.moduleTypes.filter(function (m) { return m.key !== key; }); save();
    },

    /* ---------- v2: students with a permanent UID and a new Student ID every year ---------- */
    studentByUid: function (uid) { return data.students.filter(function (s) { return s.uid === uid; })[0] || null; },
    enrollmentsOf: function (uid) { return data.enrollments.filter(function (e) { return e.uid === uid; }).sort(function (a, b) { return a.session < b.session ? -1 : 1; }); },
    roster: function (schoolId, sessionId, cls, sec) {
      return data.enrollments.filter(function (e) { return e.school === schoolId && e.session === sessionId && (!cls || e.cls === +cls) && (!sec || e.sec === sec); });
    },
    /* find by yearly Student ID (e.g. SPS2627-0007), permanent UID (EWT000123) or admission no. */
    findStudent: function (q) {
      q = String(q || '').trim().toUpperCase(); if (!q) return null;
      var e = data.enrollments.filter(function (x) { return x.yid.toUpperCase() === q; })[0];
      var st = e ? SA.studentByUid(e.uid) : data.students.filter(function (s) { return s.uid.toUpperCase() === q || s.adm.toUpperCase() === q; })[0];
      if (!st) return null;
      var all = SA.enrollmentsOf(st.uid);
      return { student: st, enrollment: e || all[all.length - 1], all: all, matchedBy: e ? 'yearly' : (st.uid.toUpperCase() === q ? 'uid' : 'adm') };
    },
    addStudent: function (schoolId, sessionId, o) {
      var sc0 = SA.config(schoolId);
      if (!setupOf(sc0, sessionId).active) throw new Error('Session ' + sessionId + ' is not active for this school. Activate it in School Configuration first.');
      var ac = activeClasses(sc0, sessionId).filter(function (c) { return c.order === +o.cls; })[0];
      if (!ac || !ac.sections.some(function (x) { return x.name === o.sec; })) throw new Error('Class ' + SA.className(schoolId, o.cls) + '-' + o.sec + ' is not running in ' + sessionId + '.');
      var school = byId(data.schools, schoolId), s = byId(data.sessions, sessionId), r = rng(schoolId + Date.now());
      var st = newStudent(data, school, r, +o.cls, iso(today()));
      st.name = o.name; st.gender = o.gender || st.gender; if (o.dob) st.dob = o.dob; if (o.guardian) st.guardian = o.guardian; if (o.phone) st.phone = o.phone;
      var roll = data.enrollments.filter(function (e) { return e.school === schoolId && e.session === sessionId && e.cls === +o.cls && e.sec === o.sec; }).length + 1;
      var e = enroll(data, school, s, st, +o.cls, o.sec, roll, r, false); e.marks = null; e.fee.paid = 0; e.fee.pays = [];
      log('Student ' + st.name + ' added to ' + school.code + ' as ' + e.yid); save(); return { student: st, enrollment: e };
    },
    canPromote: function (schoolId, fromId, toId) {
      return SA.isSessionActive(schoolId, toId) && SA.roster(schoolId, fromId).some(function (e) { return e.status === 'Studying'; }) && !SA.roster(schoolId, toId).length;
    },
    promote: function (schoolId, fromId, toId) {
      var school = byId(data.schools, schoolId), from = byId(data.sessions, fromId), to = byId(data.sessions, toId);
      if (SA.roster(schoolId, toId).length) throw new Error(toId + ' already has students for this school.');
      if (!SA.isSessionActive(schoolId, toId)) throw new Error('Activate ' + toId + ' for this school in School Configuration first.');
      SA.config(schoolId);
      var n = promoteSchool(data, school, from, to, rng(schoolId + toId), false, function (e) { return nextPlacement(school, toId, e.cls, e.sec); });
      data.enrollments.filter(function (e) { return e.school === schoolId && e.session === toId; }).forEach(function (e) { e.marks = null; e.fee.paid = 0; e.fee.pays = []; });
      log(n + ' students of ' + school.code + ' promoted to ' + toId + ' with new Student IDs'); save(); return n;
    },
    /* ---------- school configuration: classes once, sessions/classes/sections per session ---------- */
    config: function (schoolId) { var s = byId(data.schools, schoolId); buildDefaultConfig(data, s); return s; },
    classes: function (schoolId) { var s = SA.config(schoolId); return s.classes.slice().sort(function (a, b) { return a.order - b.order; }); },
    className: function (schoolId, order) { var s = byId(data.schools, schoolId); var c = s && s.classes ? classByOrder(s, order) : null; return c ? c.name : String(order); },
    sessionState: function (schoolId, sessionId) { return setupOf(SA.config(schoolId), sessionId); },
    isSessionActive: function (schoolId, sessionId) { return !!SA.sessionState(schoolId, sessionId).active; },
    activeClasses: function (schoolId, sessionId) { return activeClasses(SA.config(schoolId), sessionId); },
    countIn: function (schoolId, sessionId, cls, sec) { return data.enrollments.filter(function (e) { return e.school === schoolId && e.session === sessionId && (cls === undefined || e.cls === cls) && (sec === undefined || e.sec === sec); }).length; },
    addClass: function (schoolId, name, position) {
      var s = SA.config(schoolId); name = String(name).trim();
      if (!name) throw new Error('Please enter a class name.');
      if (s.classes.some(function (c) { return c.name.toLowerCase() === name.toLowerCase(); })) throw new Error('Class ' + name + ' already exists.');
      var orders = s.classes.map(function (c) { return c.order; }), num = parseInt(name, 10);
      var order = position === 'start' ? Math.min.apply(null, orders.concat([1])) - 1 : (!isNaN(num) && orders.indexOf(num) < 0 ? num : Math.max.apply(null, orders.concat([0])) + 1);
      var c = { id: uidOf('c'), name: name, order: order, sections: [{ id: uidOf('s'), name: 'A', capacity: 40 }] };
      s.classes.push(c);
      // switch it on in sessions that are active and still running or upcoming
      Object.keys(s.sessionSetup).forEach(function (k) { var st = setupOf(s, k); var se = byId(data.sessions, k); if (st.active && parse(SA_period(s, se).end) >= today()) { st.classes[c.id] = { active: true, sections: {} }; st.classes[c.id].sections[c.sections[0].id] = true; } });
      s.history.unshift({ at: iso(today()), text: 'Class ' + name + ' created' }); save(); return c;
    },
    renameClass: function (schoolId, classId, name) {
      var s = SA.config(schoolId); name = String(name).trim();
      if (!name) throw new Error('Please enter a class name.');
      if (s.classes.some(function (c) { return c.id !== classId && c.name.toLowerCase() === name.toLowerCase(); })) throw new Error('Class ' + name + ' already exists.');
      byId(s.classes, classId).name = name; save();
    },
    moveClass: function (schoolId, classId, dir) {
      var s = SA.config(schoolId), list = SA.classes(schoolId), i = list.findIndex(function (c) { return c.id === classId; }), j = i + dir;
      if (j < 0 || j >= list.length) return;
      var a = list[i], b = list[j];
      if (data.enrollments.some(function (e) { return e.school === schoolId && (e.cls === a.order || e.cls === b.order); })) throw new Error('Classes that already have students can’t be moved. Their order decides where students are promoted.');
      var t = a.order; a.order = b.order; b.order = t; save();
    },
    removeClass: function (schoolId, classId) {
      var s = SA.config(schoolId), c = byId(s.classes, classId);
      if (data.enrollments.some(function (e) { return e.school === schoolId && e.cls === c.order; })) throw new Error('Class ' + c.name + ' has student records, so it can’t be deleted. Switch it off for the sessions where it doesn’t run.');
      s.classes = s.classes.filter(function (x) { return x.id !== classId; });
      Object.keys(s.sessionSetup).forEach(function (k) { delete s.sessionSetup[k].classes[classId]; });
      s.history.unshift({ at: iso(today()), text: 'Class ' + c.name + ' deleted' }); save();
    },
    addSection: function (schoolId, classId, name, capacity) {
      var s = SA.config(schoolId), c = byId(s.classes, classId); name = String(name).trim().toUpperCase();
      if (!name) throw new Error('Please enter a section name.');
      if (c.sections.some(function (x) { return x.name === name; })) throw new Error('Section ' + name + ' already exists in class ' + c.name + '.');
      var x = { id: uidOf('s'), name: name, capacity: +capacity || 40 }; c.sections.push(x);
      Object.keys(s.sessionSetup).forEach(function (k) { var st = setupOf(s, k); var se = byId(data.sessions, k); if (st.active && st.classes[c.id].active && parse(SA_period(s, se).end) >= today()) st.classes[c.id].sections[x.id] = true; });
      save(); return x;
    },
    updateSection: function (schoolId, classId, secId, capacity) { var c = byId(SA.config(schoolId).classes, classId); byId(c.sections, secId).capacity = +capacity || 0; save(); },
    removeSection: function (schoolId, classId, secId) {
      var s = SA.config(schoolId), c = byId(s.classes, classId), x = byId(c.sections, secId);
      if (data.enrollments.some(function (e) { return e.school === schoolId && e.cls === c.order && e.sec === x.name; })) throw new Error('Section ' + c.name + '-' + x.name + ' has student records, so it can’t be deleted. Switch it off for sessions where it doesn’t run.');
      if (c.sections.length === 1) throw new Error('A class needs at least one section.');
      c.sections = c.sections.filter(function (y) { return y.id !== secId; });
      Object.keys(s.sessionSetup).forEach(function (k) { if (s.sessionSetup[k].classes[c.id]) delete s.sessionSetup[k].classes[c.id].sections[secId]; });
      save();
    },
    /* activate / deactivate a session for one school. Activating copies the latest active session's classes. */
    setSessionActive: function (schoolId, sessionId, on) {
      var s = SA.config(schoolId), st = setupOf(s, sessionId);
      if (on && !Object.keys(st.classes).some(function (k) { return st.classes[k].active; })) {
        var prev = data.sessions.slice().sort(function (a, b) { return b.start - a.start; }).filter(function (x) { return x.id !== sessionId && s.sessionSetup[x.id] && s.sessionSetup[x.id].active; })[0];
        st.classes = prev ? JSON.parse(JSON.stringify(setupOf(s, prev.id).classes)) : allClassesOn(s);
      }
      st.active = !!on; if (on) st.activatedOn = iso(today());
      s.history.unshift({ at: iso(today()), text: 'Session ' + sessionId + (on ? ' activated' : ' deactivated') + ' for the school' });
      log(s.name + ': session ' + sessionId + (on ? ' activated' : ' deactivated')); save(); return st;
    },
    setClassActive: function (schoolId, sessionId, classId, on) {
      var s = SA.config(schoolId), st = setupOf(s, sessionId), c = byId(s.classes, classId);
      if (!on && SA.countIn(schoolId, sessionId, c.order) > 0) throw new Error('Class ' + c.name + ' has ' + SA.countIn(schoolId, sessionId, c.order) + ' students in ' + sessionId + '. Move them before switching it off.');
      st.classes[classId].active = !!on;
      if (on && !c.sections.some(function (x) { return st.classes[classId].sections[x.id]; })) c.sections.forEach(function (x) { st.classes[classId].sections[x.id] = true; });
      save();
    },
    setSectionActive: function (schoolId, sessionId, classId, secId, on) {
      var s = SA.config(schoolId), st = setupOf(s, sessionId), c = byId(s.classes, classId), x = byId(c.sections, secId);
      if (!on && SA.countIn(schoolId, sessionId, c.order, x.name) > 0) throw new Error('Section ' + c.name + '-' + x.name + ' has students in ' + sessionId + '. Move them before switching it off.');
      st.classes[classId].sections[secId] = !!on;
      if (on) st.classes[classId].active = true;
      if (!c.sections.some(function (y) { return st.classes[classId].sections[y.id]; })) st.classes[classId].active = false;
      save();
    },
    copySetup: function (schoolId, fromId, toId) {
      var s = SA.config(schoolId), from = setupOf(s, fromId), to = setupOf(s, toId);
      var blocked = []; s.classes.forEach(function (c) { c.sections.forEach(function (x) { if (!(from.classes[c.id] && from.classes[c.id].sections[x.id]) && SA.countIn(schoolId, toId, c.order, x.name) > 0) blocked.push(c.name + '-' + x.name); }); });
      if (blocked.length) throw new Error('These sections have students in ' + toId + ' and would be switched off: ' + blocked.join(', ') + '.');
      to.classes = JSON.parse(JSON.stringify(from.classes)); save();
    },
    feeFor: feeFor,
    removeLead: function (id) { data.leads = data.leads.filter(function (l) { return l.id !== id; }); save(); }
  };
  global.SA = SA;
})(window);
