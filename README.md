# Elexirweb Tech ERP — UI

By **Elexirweb Tech**. Responsive HTML/CSS/JS screens for a school ERP. There's no build step: open any file in a browser.

| File | What it is |
|---|---|
| `index.html` | Landing page linking to both screens |
| `school-dashboard.html` | School admin dashboard: full 27-option admin menu with submenus and menu search, attendance, fee chart, calendar, notices, top performers, payments |
| `super-admin.html` | Super admin overview: revenue, plans, platform health, schools, tickets |
| `login/` | Common login with a school search (`index.html`) and each school's branded login page (`school.html?s={school-slug}`) |
| `modules/` | Default module pages shared by all schools (`modules/{module}/index.html`) |
| `schools/` | Custom module folders for individual schools (`schools/{school_name}/{module}/index.html`) |
| `database/` | MySQL schema, queries and ER diagram |
| `super-admin/` | Super admin modules: Sessions, Schools, Subscriptions & Receipts, Leads, Users & Roles (see below) |
| `parent/` | Parent portal: 11 separate pages (see below) |
| `components.html` | Demo and how-to for the UI library |
| `lib/ewt-ui.css`, `lib/ewt-ui.js` | Elexirweb UI library (see below) |
| `archive/school-dashboard-v1.html` | First version of the school dashboard |

## Parent portal (`parent/`)

| Page | What it does |
|---|---|
| `login.html` | Sign in with a password or a mobile OTP |
| `index.html` | Dashboard: today's classes, attendance, fee status, homework, notices, results |
| `attendance.html` | Monthly calendar, term stats, apply for leave |
| `fees.html` | Select fees, choose a payment method, pay, download receipts |
| `homework.html` | Filter by status or subject, mark work as done |
| `results.html` | Choose an exam, see marks, grades, class comparison and remarks; print the report card |
| `timetable.html` | Day tabs, periods, subject teachers, school timings |
| `notices.html` | Filter by category, mark as read, event calendar |
| `transport.html` | Live bus map, route stops, ETA, call the driver |
| `messages.html` | Chat with teachers and the school office |
| `profile.html` | Child details, edit parent details, notification and dark-mode settings, change password |

All parent pages share `parent/assets/style.css` and `parent/assets/app.js`. The sidebar, top bar, phone bottom bar, child switcher and dark mode are built by `app.js`, so the menu only needs changing in one place. The sample data (children, parent, timetable) is at the top of `app.js`.

## School admin menu

The sidebar in `school-dashboard.html` is built from one `MENU` list near the top of the page. Each entry has a title (`t`), an icon (`i`), and either an `href` or a `sub` list of submenu pages. To link an item to a real page, set its `href` (for example `href:'students.html'`). The search box above the menu finds any item or submenu.

## Super admin: sessions, receipts, leads, roles (`super-admin/`)

| Page | What it does |
|---|---|
| `sessions.html` | Add academic sessions (2025-2026, 2026-2027…), set the current one, and see each school's dates in a session |
| `schools.html` | Add a school in two steps (details, then session start month and **billing**: package, cycle, and student count, either agreed or live enrolled). The 12-month session ends automatically the month before. Change a school's start month, plan or status later, with a preview of the next receipts |
| `packages.html` | **Packages & billing**: fixed packages (one yearly price) and per-student packages (rate × students, with a minimum). Each package sets which billing cycles are allowed (monthly, quarterly, half-yearly, yearly) and a % discount or extra for each. Includes a price calculator and a list of schools by package |
| `receipts.html` | Every subscription receipt, created automatically at the start of each school's billing cycle. Filter, mark as paid, print or download, see what's coming up next |
| `leads.html` | Lead pipeline for BDEs and telecallers: board with drag and drop, list view, follow-ups, notes, mark won or lost, then onboard as a school |
| `students.html` | Students school-wise, class-wise and section-wise. Find any student by **yearly Student ID**, permanent ID or admission no. to see their details, every year's ID, results and fees. Add students and promote a school to the next session (new IDs every year) |
| `modules.html` | **Module types**: add module types, and for each school choose **Default** (`modules/{module}/`) or **Custom** (`schools/{school_name}/{module}/`). Includes an all-schools grid and a folder check |
| `users.html` | Team members and roles (Super Admin, Accounts, BDE, Telecaller, Support, or your own), with a permissions table (view, create, edit, delete for each module) and **View as** to preview any user |

**How receipts are generated** (`super-admin/assets/store.js`, `simulate()` / `generate()`):
- Each school has a session start month. Its session runs 12 months from that month (April → March, June → May…).
- The session is split by the school's **billing cycle**: 12 monthly, 4 quarterly, 2 half-yearly or 1 yearly receipt. Each receipt is created on the first day of its cycle and is due within 15 days.
- **Amount** = yearly price × months ÷ 12 × (1 + the cycle's adjustment %), plus 18% GST.
  - Fixed package: the yearly price is the package price.
  - Per-student package: rate × students (at least the package minimum). Students are either the agreed number or the live count of enrolled students that session.
- A school that joins mid-cycle gets a **pro-rata** receipt for the remaining months. Changing a school's package, cycle or start month applies from the next receipt, and a pro-rata or **adjustment** receipt covers any months in between, so no month is billed twice or skipped.
- Each receipt keeps how its amount was worked out (students, rate, adjustment), so editing a package never changes old receipts.
- Suspended schools are not billed.

In this demo the check runs each time a page opens, and the data is saved in the browser (localStorage). On a live system, run the same logic as a daily server job and keep the data in your database. BDE and Telecaller users only see the leads assigned to them.

## Logins, student IDs and module routing

**School branding.** Adding a school (Super Admin → Schools) asks for a logo, a **school code** (e.g. `SPS`) and an address. The school also gets a web name (e.g. `sunrise-public-school`). You can change all of these later in the school's settings, along with its colour and tagline.

**Login pages**
- Common: `login/index.html`. Type to search schools by name, city or code, then sign in as Admin, Teacher, Parent or Student.
- Each school's own page: `login/school.html?s=sunrise-public-school`, with that school's logo, colours, address and session. Copy the link from the school's settings. See `database/README.md` for a rewrite rule that gives it a short address like `/sunrise-public-school/login`.
- Admin and Teacher go to `school-dashboard.html?school=…`, which shows that school's name and logo. Parent and Student sign in with **this year's Student ID**.

**Student IDs**
- Permanent ID `EWT000123`: never changes.
- Admission no. `SPS/2024/0142`: never changes.
- **Yearly Student ID** `SPS2627-0142`: the school code, then the session, then a number. A new one is made every session when students are promoted, so one ID fetches that year's class, section, results and fees.

**Module routing.** Each module (Exam, Fees, Attendance…) opens `modules/{module}/index.html` by default. If a school is set to **Custom** for that module, it opens `schools/{school_name}/{module}/index.html` instead. The school dashboard menu follows this setting automatically and shows a CUSTOM tag. The example included is `schools/sunrise-public-school/exam/`.

## School configuration: classes once, sessions on/off (`school-admin/configuration.html`)

Open it from the school dashboard (Configuration → Academic Session / Classes & Sections), from Super admin → Schools → Configure → "Classes & sessions", or directly at `school-admin/configuration.html?school=SCH101`.

- **Sessions tab**: sessions such as 2027-2028 are added once by Elexirweb (Super admin → Sessions). Each school switches them **active / inactive** for itself. Activating a session copies the last active session's classes and sections. An inactive session is read-only: its records stay, but no admissions or promotions go into it.
- **Classes & sections tab**: create classes **once** (Nursery … 12, or "Add class at the start"), reorder them (the order is the promotion order), rename them, and add sections with a capacity. A class or section that has student records can't be deleted; switch it off instead.
- **Running in a session**: per session, switch each class on or off and toggle each section. "Copy from previous" copies last year's setup.
- **Rules everywhere**: the Students page only offers active sessions and running classes/sections. Promotion needs the next session to be active, and students in the highest running class are marked as passed out.
- **Database**: `classes`/`sections` (master, created once) plus `school_sessions`, `session_classes` and `session_sections` (per-session on/off). See queries 14–15.

## Elexirweb UI library (`lib/`)

A small library with no dependencies (no jQuery) that follows the page's theme and dark mode. Add it to any page:

```html
<link rel="stylesheet" href="lib/ewt-ui.css">
<script src="lib/ewt-ui.js"></script>
```

| Feature | Example |
|---|---|
| Notify (toasts) | `EwtUI.notify.success('Saved!', { title: 'Done', action: { label: 'Undo', onClick: fn } })` |
| Alert | `EwtUI.alert({ type: 'success', title: 'Published' })` |
| Confirm | `EwtUI.confirm({ title: 'Delete?', danger: true }).then(ok => …)` |
| Prompt | `EwtUI.prompt({ title: 'Reason', required: true }).then(text => …)` |
| Inline alert | `EwtUI.banner('warning', 'Fees due soon')`, or use `.ewt-alert ewt-warning` markup |
| DataTable | `new EwtUI.DataTable('#el', { columns, data, selectable: true })`: search, sort, pages, filters, bulk actions, CSV export, print, card layout on phones |

See `components.html` for live demos and every option. Where it's used:
- **Super admin:** the schools table, plus suspend/re-activate confirmations, Undo, reminders and export.
- **School dashboard:** the fee payments table, "Record payment" (prompt), the Send Notice and Attendance quick actions, and the reminder confirmation.
- **Parent portal:** all messages, the marks table on Results, Undo on Homework, and the log-out confirmation.

## Features
- Theme: cream, brown-gold and blue, with the Poppins font
- Dark mode, remembered per browser
- Responsive from phone to desktop. On phones the sidebar becomes a drawer and a bottom bar appears
- Each file stands alone. The only outside resource is Google Fonts

## Data
All figures, names and lists are **sample data** set in each file's `<script>` block.
Replace them with calls to your backend API before going live.

## Run locally
Open `index.html` in a browser, or serve the folder:

```bash
npx serve .
# or
python3 -m http.server 8080
```

## Deploy
Any static host works: GitHub Pages, Netlify, Vercel or your own server.
For GitHub Pages, go to Settings → Pages → Deploy from branch `main` / root.
