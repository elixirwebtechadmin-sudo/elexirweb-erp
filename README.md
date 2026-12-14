# Elexirweb Tech ERP — UI

By **Elexirweb Tech**. Responsive HTML/CSS/JS screens for a school ERP. There's no build step: open any file in a browser.

| File | What it is |
|---|---|
| `index.html` | Landing page linking to both screens |
| `school-dashboard.html` | School admin dashboard: attendance, fee chart, calendar, notices, top performers, payments |
| `super-admin.html` | Multi-school SaaS super admin panel: schools, plans, MRR, renewals, tickets, "Add school" form |
| `parent/` | Parent portal: 11 separate pages (see below) |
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
