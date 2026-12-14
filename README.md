# Elexirweb Tech ERP — UI

By **Elexirweb Tech**. Responsive HTML/CSS/JS screens for a school ERP. There's no build step: open any file in a browser.

| File | What it is |
|---|---|
| `index.html` | Landing page linking to both screens |
| `school-dashboard.html` | School admin dashboard: attendance, fee chart, calendar, notices, top performers, payments |
| `super-admin.html` | Multi-school SaaS super admin panel: schools, plans, MRR, renewals, tickets, "Add school" form |
| `archive/school-dashboard-v1.html` | First version of the school dashboard |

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
