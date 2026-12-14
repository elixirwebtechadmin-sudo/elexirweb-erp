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
    ['receipts', 'Subscriptions & Receipts'], ['students', 'Students'], ['leads', 'Leads'],
    ['modules', 'Module types'], ['users', 'Users & Roles']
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
        { id: 'accounts', name: 'Accounts', color: 'green', desc: 'Receipts, payments and sessions', perms: p({ overview: 'v', schools: 'v', sessions: 'vce', receipts: 'vce', students: 'v' }) },
        { id: 'bde', name: 'BDE', color: 'orange', desc: 'Business development: leads and school status', perms: p({ overview: 'v', schools: 'v', leads: 'vce' }) },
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
  function promoteSchool(data, school, from, to, r, isPast) {
    var list = data.enrollments.filter(function (e) { return e.school === school.id && e.session === from.id && e.status === 'Studying'; });
    list.sort(function (a, b) { return a.cls - b.cls || (a.sec < b.sec ? -1 : a.sec > b.sec ? 1 : a.roll - b.roll); });
    var made = 0, roll = {};
    list.forEach(function (e) {
      var st = data.students.filter(function (x) { return x.uid === e.uid; })[0];
      var avg = e.marks ? e.marks.reduce(function (a, b) { return a + b; }, 0) / e.marks.length : 60;
      if (e.cls >= 10) { e.status = 'Passed out'; st.status = 'Alumni'; return; }
      e.status = 'Promoted';
      var k = (e.cls + 1) + e.sec; roll[k] = (roll[k] || 0) + 1;
      enroll(data, school, to, st, e.cls + 1, e.sec, roll[k], r, isPast); made++;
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
  function migrate(data) {
    if (data.meta.version >= 2) return;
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
    MONTHS: MONTHS, PLANS: PLANS, GST: GST, DUE_DAYS: DUE_DAYS, MODULES: MODULES, ACTIONS: ACTIONS, LEAD_STAGES: LEAD_STAGES,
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
        id: 'SCH' + data.meta.schoolSeq, name: o.name, city: o.city || '', plan: o.plan || 'Standard', students: +o.students || 0,
        startMonth: +o.startMonth, joined: o.joined || iso(today()), status: o.status || 'Active', admin: o.admin || '', phone: o.phone || '',
        code: o.code ? String(o.code).toUpperCase() : makeCode(data, o.name), slug: uniqueSlug(data, o.slug || o.name), logo: o.logo || '', color: o.color || COLORS[data.schools.length % COLORS.length],
        address: o.address || ((o.city || '') + ', India'), tagline: o.tagline || 'Learning today, leading tomorrow', modules: {},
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
      var school = byId(data.schools, schoolId), s = byId(data.sessions, sessionId), r = rng(schoolId + Date.now());
      var st = newStudent(data, school, r, +o.cls, iso(today()));
      st.name = o.name; st.gender = o.gender || st.gender; if (o.dob) st.dob = o.dob; if (o.guardian) st.guardian = o.guardian; if (o.phone) st.phone = o.phone;
      var roll = data.enrollments.filter(function (e) { return e.school === schoolId && e.session === sessionId && e.cls === +o.cls && e.sec === o.sec; }).length + 1;
      var e = enroll(data, school, s, st, +o.cls, o.sec, roll, r, false); e.marks = null; e.fee.paid = 0; e.fee.pays = [];
      log('Student ' + st.name + ' added to ' + school.code + ' as ' + e.yid); save(); return { student: st, enrollment: e };
    },
    canPromote: function (schoolId, fromId, toId) {
      return SA.roster(schoolId, fromId).some(function (e) { return e.status === 'Studying'; }) && !SA.roster(schoolId, toId).length;
    },
    promote: function (schoolId, fromId, toId) {
      var school = byId(data.schools, schoolId), from = byId(data.sessions, fromId), to = byId(data.sessions, toId);
      if (SA.roster(schoolId, toId).length) throw new Error(toId + ' already has students for this school.');
      var n = promoteSchool(data, school, from, to, rng(schoolId + toId), false);
      data.enrollments.filter(function (e) { return e.school === schoolId && e.session === toId; }).forEach(function (e) { e.marks = null; e.fee.paid = 0; e.fee.pays = []; });
      log(n + ' students of ' + school.code + ' promoted to ' + toId + ' with new Student IDs'); save(); return n;
    },
    feeFor: feeFor,
    removeLead: function (id) { data.leads = data.leads.filter(function (l) { return l.id !== id; }); save(); }
  };
  global.SA = SA;
})(window);
