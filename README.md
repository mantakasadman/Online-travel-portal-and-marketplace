# Letsgofly – Travel Website

Letsgofly is a multi-page travel website for tour packages, destinations, flight tickets, hotel rooms, travel agents and travel stories. It is built with plain **HTML, CSS and JavaScript** (no build step) and has a built-in **Admin Panel** for managing all content, bookings and reports.

> © 2026 Letsgofly · All rights reserved | Developed by Engr. Md Mantaka Sadman

---

## Features

**For travelers**
- Home page with hero search tabs (Tour Packages, Destinations, Flight, Hotel), featured packages, travel themes and travel guides
- Tour packages list and package details pages
- Destination pages, country / city tour-operator pages and attraction pages
- Flight ticket and hotel room search, checkout and booking history
- Downloadable flight e-ticket / hotel voucher (PDF) for confirmed bookings
- Travel Stories & Guides (list and single article pages)
- Currency selector (prices shown in Bangladeshi Taka by default, convertible from the navbar)
- Sign in with Google (or built-in demo chooser), traveler profile and a message box to chat with the Letsgofly team
- Contact / enquiry form, FAQs, About Us, Terms & Conditions
- Responsive design for desktop, tablet and mobile (auto-scrolling card rows and tab strip on mobile)

**For travel agents**
- Join / registration form and agent sign-in
- Agent listing page

**For the admin**
- Dashboard and full add / edit / delete management of website data
- Image upload straight to Google Drive
- Booking status control (Pending, Booked Done!, Canceled) with cancel reasons
- Anonymous visitor analytics and Monthly & Yearly reports

---

## Project Structure

```
letsgofly-site/
├── index.html                 Home page
├── packages.html              All tour packages
├── package-details.html       Single package (?id=<package id>)
├── destination.html           Single destination (?slug=<slug>)
├── flights.html               Flight tickets and hotel rooms
├── checkout.html              Flight / hotel checkout
├── booking.html               Traveler's bookings
├── profile.html               Traveler profile and messages
├── signin.html                Admin and agent sign-in
├── join.html                  Travel agent registration
├── travel-agents.html         Agents list
├── travelstories.html         Travel guides & stories (?id=<id> for one article)
├── contact-us.html            Enquiry form
├── about-us.html · faqs.html · terms-conditions.html
├── admin.html                 Admin Panel
├── *-tour-operator.html       Country / city tour-operator pages
├── *-tours.html               Theme pages (adventure, beach, heritage, wildlife, pilgrimage, hill stations)
├── <attraction>.html          Attraction pages (Taj Mahal, Burj Khalifa, etc.)
│
├── css/                       Stylesheets (home, header, footer, admin, checkout, etc.)
├── js/                        Scripts (config, database client, admin, checkout, search, etc.)
├── img/                       Logos, covers, package and destination images
├── fonts/                     Sarina font (OFL licensed)
├── data/                      Sample / seed data (CSV, JSON) and COLUMN-NAMES.txt
└── google-apps-script/
    └── Code.gs                Google Drive image-upload script
```

---

## Database

All dynamic content on the website is stored in the **Database**. Every page reads from it live, and the Admin Panel writes to it. Each table's column names and the unique key column are defined in `js/config.js`, and the full column reference is in `data/COLUMN-NAMES.txt`.

| Table | Purpose |
|---|---|
| Packages | Tour packages (title, route, days/nights, prices, details) |
| Destinations | Destinations (name, slug, tagline, featured, image, details) |
| Travel Agents | Agent listing |
| Enquiries | Messages from the contact form |
| FAQs | Frequently asked questions |
| Images | Single source of every image URL (logo, covers, cards) |
| Agent Sign-ups | Agent registrations and accounts |
| Flight Tickets & Hotel Rooms | Travel inventory (`type` = flight or hotel) |
| Bookings | Every checkout, with status and cancel reason |
| Currencies | Currency list for the navbar currency popup |
| Travelers Message | Chat between travelers and the Letsgofly team |
| Visitor Analytics | Anonymous page views (no names, emails, phones or Google account data) |
| Menu Labels | Renamable menu headings |
| Travel Stories & Guides | Articles shown on the home page and `travelstories.html` |

**Notes**
- Row 1 of every table holds the column names. They must match exactly (lowercase) as listed in `js/config.js`.
- Sample data for each table is in the `data/` folder and can be used to fill a new Database.
- While the Database connection is not set, the site falls back to the sample files in `data/` (requires a local web server).

---

## Getting Started

### 1. Run locally

Because the site loads data files, run it from a local web server instead of opening the files directly.

```bash
# Python
python3 -m http.server 7000

# or Node
npx serve -l 7000
```

Then open **http://127.0.0.1:7000/index.html**.

### 2. Connect your Database

Open `js/config.js` (the only file you need to edit) and set:

- `API_ID` – your Database connection ID
- `ENQUIRY_API_ID` and `ADMIN_API_ID` – optional separate connections for the forms and the admin panel (leave blank to use `API_ID`)
- `LOCAL_FALLBACK` – keep `true` to use the sample data in `/data` when no connection is set

### 3. Enable image upload (Google Drive)

The Admin Panel **Upload Image** button saves photos in your Google Drive folder and writes the link to the Images table automatically.

1. Sign in to the Google account that owns the Drive folder and open https://script.google.com, then create a **New project**.
2. Paste the contents of `google-apps-script/Code.gs` and set `FOLDER_ID` to your Drive folder ID. Save.
3. **Deploy → New deployment → Web app**. Execute as **Me**, access **Anyone**. Authorize when asked.
4. Copy the Web app URL (ends with `/exec`) and paste it into `js/config.js`:
   ```js
   DRIVE_UPLOAD_URL: "https://script.google.com/macros/s/XXXX/exec",
   ```
5. Optional: set the same secret word in `TOKEN` (`Code.gs`) and `DRIVE_UPLOAD_TOKEN` (`config.js`).

After editing `Code.gs` later: **Deploy → Manage deployments → Edit → New version → Deploy**.

More detail is in `DRIVE-UPLOAD-SETUP.md`.

### 4. Optional: Google sign-in

Set `GOOGLE_CLIENT_ID` in `js/config.js` with your OAuth Web Client ID from the Google Cloud Console. When left blank, a built-in demo account chooser is used.

---

## Configuration Reference (`js/config.js`)

| Setting | Description |
|---|---|
| `LOGO_URL` | Site logo and browser-tab icon |
| `API_ID`, `ENQUIRY_API_ID`, `ADMIN_API_ID` | Database connections |
| Table map, `COLUMNS`, `KEYS` | Table names, column names and unique key per table |
| `MENU_LABELS` | Default text of the menu headings (editable in the Admin Panel) |
| `BOOKING_STATUS`, `CANCEL_REASONS` | Booking workflow options |
| `PAYMENT_METHODS`, `PAY_INFO` | Payment options and optional receiving numbers shown at checkout |
| `CURRENCY` | Taka symbol and conversion rates (INR→BDT, USD→BDT) |
| `ADMIN_USER`, `ADMIN_PASS_SHA256` | Admin sign-in (password stored as a SHA-256 hash) |
| `GOOGLE_CLIENT_ID` | Google sign-in |
| `DRIVE_UPLOAD_URL`, `DRIVE_UPLOAD_TOKEN` | Image upload to Google Drive |
| `CACHE_MINUTES` | How long data is cached in the browser |

---

## Admin Panel

Open `signin.html` and sign in as Admin to reach `admin.html`.

- **Overview:** Dashboard
- **Website Data:** Packages, Flight Tickets, Hotel Rooms, Destinations, Travel Agents, Travel Stories & Guides, FAQs, Images, Menu Labels
- **Bookings:** Flight Ticket Bookings, Hotel Bookings (change status, add cancel reason)
- **Leads:** Enquiries, Agent Sign-ups
- **Messages:** Travelers Message
- **Analytics:** Visitor Analytics, Monthly & Yearly Report

### Writing a Travel Story

In **Travel Stories & Guides**, the article `text` supports simple formatting:

- New line = new paragraph
- `## ` = heading
- `- ` = bullet point
- `**bold**` = bold text

Set `status` to `published` to show a story, or `draft` to hide it. Stories are sorted by `publish_date`, newest first.

---

## Security Notes

- The admin sign-in is a **front-end check only**. For a public production site, move authentication and write access to a secure back end.
- Agent passwords are hashed in the browser (PBKDF2-SHA256 with a random salt).
- Change the default admin password hash in `js/config.js` before going live.
- Visitor analytics are anonymous: only page, referrer, device type, OS, browser, screen size and language are recorded.
- Right-click is disabled site-wide (`js/protect.js`); remove that script if you do not want this behavior.

---

## Tech Stack

- HTML5, CSS3, vanilla JavaScript (no framework, no build tools)
- Google Drive and Google Apps Script for image storage
- Optional Google OAuth for sign-in
- Sarina web font (SIL Open Font License)

---

## Deployment

The site is fully static. Upload the whole folder to any static host (Netlify, Vercel, GitHub Pages, cPanel, etc.), make sure `js/config.js` has your Database and Drive settings, and open `index.html`.

---

## Credits

© 2026 [Letsgofly](index.html) · All rights reserved | Developed by **Engr. Md Mantaka Sadman**
