# Adaptable Dental Clinic Website & Booking App Blueprint (₱0/Month Playbook)

A reusable, field-tested design and engineering playbook distilled from building **The Tooth Clinic** (Iligan City) — designed to rapidly build, customize, and deploy production-ready dental clinic websites for **₱0/month** while ensuring **every clinic looks bespoke to its own logo, interior ambience, and specialties**.

---

## 1. The ₱0/Month Production Stack (Commercial Use Allowed)

Keep infrastructure to **2 cloud services** (zero third-party image CDN or payment gateway fees):

| Layer | Technology | Why It Fits Local Dental Clinics |
| :--- | :--- | :--- |
| **App Framework** | **Next.js App Router + Tailwind CSS** | Full-stack public booking site + receptionist `/admin` portal + API routes in one TypeScript codebase. |
| **Hosting** | **Cloudflare Workers** (`@opennextjs/cloudflare` + `wrangler`) | **₱0/month, commercial use allowed**, 100,000 req/day free, unlimited static bandwidth, built-in HTTPS, Manila edge PoP, auto-deploys from GitHub. |
| **Database + Uploads** | **Turso (libSQL)** via `@libsql/client/web` | **5 GB free, never pauses.** Stores services, appointments, blocked slots, clinic settings, AND compressed dynamic uploads (receipts, QR codes, hero swaps) in a `media_files` BLOB table. |
| **Static Assets** | `public/images/` in Git | Official clinic logo, interior photography, and documented before/after cases served straight from Cloudflare's edge CDN. |
| **Local Dev** | Local SQLite (`file:data/clinic.db`) | Auto-activates when `TURSO_DATABASE_URL` is blank so `npm run dev` runs offline with zero setup. |

---

## 2. Adaptive Design System (Match the Clinic, Never Copy-Paste One Look)

> **Golden Rule:** Never reuse the same layout and palette across two local businesses. Let the **client's logo**, **real interior photos**, and **brand positioning** dictate the palette and hero composition.

### Step A — Extract Palette from the Logo + Physical Space
| Element | Where to Pull It From | Example (*The Tooth Clinic*) |
| :--- | :--- | :--- |
| **Primary Brand Accent** | Dominant color in the clinic's official logo | Deep Cerulean (`#0A5C87` / hover `#07476B`) |
| **Secondary Soft Accent** | Lighter accent in logo or signage glow | Periwinkle Sky (`#5B7FD6`) & Soft Mist (`#EAF2FA`) |
| **Warm / Neutral Canvas** | Wall paint, wood slats, marble, or lounge upholstery | Warm Alabaster (`#FAF8F5`) & Soft Travertine (`#F3EEE7`) |
| **Deep Anchor Ink** | Door frames, signage shadows, or primary typography | Deep Marine Slate (`#0B1929` / `#0F172A`) |
| **Semantic Blocked/Closed** | Universal calendar legibility | Soft Rose (`#FFF1F2` / `#E11D48`) |

*(For another clinic: e.g., an eco-spa dental studio might use Warm Sage + Champagne Sand; a pediatric family clinic might use Crisp Cobalt + Soft Buttercream + White.)*

### Step B — Enforce Distinct Region Contrast (Avoid "Plain White Wash")
Alternate surface tones section-by-section so visitors immediately perceive page hierarchy on mobile and desktop:
1. **Hero Band:** Warm neutral or tinted canvas framing a **full-bleed architectural hero** with an overlapping white **Instant Appointment Finder Bar**.
2. **Specialty Tab Strip:** Crisp `#FFFFFF` bar with hairline borders and primary-accent active underline.
3. **Services Bento Section:** Soft brand-mist tint (e.g., `#EEF4F9`) so pure-white numbered service cards pop cleanly.
4. **Specialist & Clinic Showcase:** Warm alabaster (`#FAF8F5`) harmonizing with interior lighting and skin tones.
5. **Smile Transformations Band:** Distinct soft secondary tint (e.g., `#E8F1FA`) framing crisp white before/after case cards.
6. **Online Booking Desk (`#book`):** Crisp `#FFFFFF` surface anchored by a **deep-colored sticky Appointment Slip** sidebar.
7. **FAQ + Reception + Location Trio:** Warm sand/travertine (`#F3EEE7`) framing 3 balanced white cards.
8. **Closing CTA & Footer:** Brand-gradient CTA strip (`from-primary to-secondary`) leading into a **Deep Navy/Slate Footer**.

### Step C — Choose a Dental-Native Hero (Skip Generic "Text Left, Box Right")
Pick whichever hero best matches the clinic's strongest real photo assets:
- **Pattern 1 (Best for Stylish Interiors):** *Full-Bleed Panoramic Clinic Hero + Half-Overlapping Instant Appointment Finder Bar* (`Specialty → Procedure → Preferred Date → Find Open Slots`).
- **Pattern 2 (Best for Lead Dentist Portrait):** *Editorial Split Banner with Full-Bleed Soft Gradient Fade + Floating Frosted 4-Pillar Trust Bar*.
- **Pattern 3 (Best for Cosmetic Smile Brands):** *Centered Statement Headline + 3-Column Arched Architectural Photo Triptych + Quick-Book Dock*.

### Typography & Polish Rules
- Load display + body fonts (e.g., `Plus Jakarta Sans` + `Inter`, or `Outfit` + `DM Sans`) via standard `<link>` tags in `layout.tsx` (avoids `next/font/google` offline build issues).
- Always apply `tabular-nums` to **dates, operating hours, estimated durations, countdowns, reference codes, and fees**.
- Ensure **44px+ minimum touch targets** on mobile calendar dates, time slots, and CTA buttons.
- Keep public top navbar ultra-clean: **`Services`**, **`My Appointments`** (`/track`), and **`Book Now`** (`/#book`). Never put `/admin` in the top navbar — tuck it discreetly as `Staff Portal` in the footer.

---

## 3. High-Credibility Page Sections for Dental Clinics

1. **Full-Bleed Hero + Instant Appointment Finder Bar:** Lets mobile visitors coming from Facebook/Messenger pick Specialty + Procedure + Preferred Date in 5 seconds and jump straight to live slots.
2. **Interactive Specialty Tab Bar + Numbered Services Bento Grid (`01`, `02`, `03`...):**
   - Filterable by dental specialty (*Cosmetic Dentistry*, *General Dentistry*, *Orthodontics*, *Prosthodontics*, *Pediatric / Oral Surgery* as applicable).
   - Mix crisp numbered white procedure cards with a **Brand-Colored Consultation Highlight Tile** (*"Not Sure Where to Start?"*) and an **Authentic Operatory Photo Tile**.
   - Display durations as **`Est. duration`** and default fees to **`"Upon assessment"`** (never invent unverified prices).
3. **Lead Dentist / Specialist Profile + Verified Patient Review:**
   - Introduces the real lead dentist (e.g., `Dr. [Name]`, editable in `/admin`) using an authentic clinic/team photo, clinical focus checkmarks, and a real verified patient quote.
   - **Never fabricate star ratings, review counts, or fake doctor names.**
4. **Interactive "Inside the Clinic" Operatory Switcher + Local Credibility Strip:**
   - Lets patients tap through real treatment suites, waiting lounge, and sterilization spaces.
   - If the clinic serves local titleholders, athletes, or notable community figures, display a compact credibility row using crisp, unstretched frames.
5. **Documented Smile Transformations Gallery:**
   - Filterable before/after case cards with a full-resolution modal lightbox and direct `Book Assessment` CTA.
6. **Split-Desk Reception Booking Scheduler (`#book`):**
   - **Left Sticky Appointment Slip** (deep contrast): Live recap of Procedure, `Est. duration` + sterilization buffer, Date & Time Window, Fee Policy, and Clinic Address.
   - **Right 3-Stage Desk:** `01 Procedure` → `02 Date & Time` → `03 Patient Info`.
7. **Patient FAQ Accordion + Reception Photo + Location/Hours Card:**
   - Answers the top 5 receptionist questions upfront (online payment requirement, exact room/floor landmark, Saturday/Sunday schedule, how fees work, how to check confirmation status).
8. **Brand-Gradient Closing CTA + Deep Anchor Footer** with Google Maps link, clickable Mobile/Landline, Facebook link, RA 10173 badge, and discreet `Staff Portal` (`/admin`) link.

---

## 4. Dental-Specific Scheduling, Privacy & Payment Architecture

### Chairside Sterilization & Operating Rules
- **Per-Service Sterilization Buffer:** Every service stores `duration_minutes` + `buffer_minutes` (default `15 mins`, editable in `/admin`). Availability checks always block `duration_minutes + buffer_minutes` so two patients never overlap during chair disinfection.
- **Closed Day Enforcement:** Configurable closed day (e.g., Saturday `6` or Sunday `0`) automatically disabled on both the public calendar and server-side `POST /api/appointments` validation.
- **Editable Daily Lunch Block:** Toggleable ON/OFF in `/admin` (default `12:00 PM – 1:00 PM`), rendered automatically as blocked on the time grid.

### 4-State Full-Day Operating Time Grid (Mandatory Legend)
Render the clinic's **entire operating day** right up to closing time with 4 unmistakable visual states:
1. **Selected Start:** Solid deep primary fill.
2. **Appointment Window:** Soft brand-tint fill + primary border covering the full procedure + buffer span.
3. **Open Gap Too Short for Procedure:** **Dashed outline, NOT crossed out** (signals the clinic is open, but the remaining gap before lunch, next patient, or closing is shorter than `duration + buffer`).
4. **Booked / Lunch / Blocked:** Soft red crossed-out pill (`line-through`, disabled).

### Dual-Mode Confirmation (Toggleable Live in `/admin`)
- **Mode A (Default — Request Approval, No Upfront Fee):**
  - Saves as `PENDING_APPROVAL`, generates unique `<PREFIX>-26-XXXX` reference code.
  - Shows clinic contact info + pre-filled **"Send via Messenger"** (copies structured summary + opens `m.me/<handle>`) and **"Send via SMS"** (`sms:<mobile>?body=...`) buttons.
- **Mode B (Optional Reservation Deposit Enabled):**
  - Saves as `PENDING_DEPOSIT` with `payment_deadline = now + 4 hours`.
  - **Zero-Cron Auto-Expiry SQL on every read:**
    ```sql
    UPDATE appointments
    SET status = 'EXPIRED', updated_at = ?
    WHERE status = 'PENDING_DEPOSIT'
      AND payment_deadline IS NOT NULL
      AND payment_deadline <= ?
    ```
  - Displays live countdown timer, GCash & Bank copy buttons, admin-uploaded crisp PNG QR frames, and direct client-side `<canvas>` compressed receipt upload.

### Public `"My Appointments"` Tracker (`/track`)
- Supports `?ref=<CODE>` deep linking and manual lookup.
- Displays live status (`Pending Approval`, `Pending Deposit`, `Confirmed`, `Rescheduled`, `Completed`, `No-Show`, `Cancelled`, `Expired`), clinic notes from the receptionist, and deposit receipt upload when in Mode B.

### Healthcare Privacy & Anti-Spam Guardrails
- **Brief Concern Notes Only:** Explicitly instruct patients *not* to upload full medical histories or X-rays online — those are reviewed privately in person.
- **RA 10173 Data Privacy Consent:** Required checkbox validated both client- and server-side (`privacyConsent === true`).
- **Anti-Spam:** Invisible honeypot input (`website`) + max **2 active pending holds** (`PENDING_APPROVAL` / `PENDING_DEPOSIT`) per normalized mobile number → returns `429 Too Many Requests`.

---

## 5. Passcode-Protected Staff & Receptionist Portal (`/admin`)

- **Server-Side Auth:** HMAC-SHA256 signed `HttpOnly`, `SameSite=Lax` cookie verified on **every** `/api/admin/*` route. Set `secure` dynamically from `x-forwarded-proto` / request protocol so both HTTPS Cloudflare Workers and local `http://localhost` work smoothly.
- **Accidental Sign-Out Prevention:** Place `Refresh Data`, `Export CSV (Excel-Ready)`, `Download JSON Backup`, `Back to Website`, a divider, and `Sign Out` inside a single **Menu** dropdown in the admin header.
- **3 Focused Tabs:**
  1. **Today's Queue & Requests:** Live metrics (`Pending Requests`, `Today's Confirmed Patients`, `Completed Today`), status filter pills + search, one-click `Confirm`, `Mark Completed`, `No-Show`, `Cancel`, **Quick Reschedule Modal** (with clinic note visible to the patient), and **Receipt Lightbox**.
  2. **Schedule & Slot Blocker:** Monthly calendar + daily schedule timeline + recurring weekly blocker (`Just once`, `2w`, `4w`, `8w`) for holidays, conferences, or dentist leave.
  3. **Clinic Settings & Content:**
     - Editable Room/Unit address detail, operating hours, and lunch break toggle
     - Mode A / Mode B reservation deposit switch + deposit amount + GCash/Bank details + PNG QR uploader
     - Editable Lead Dentist / Specialist Name, Role, and Bio
     - Full **Dental Services CRUD** (category, name, description, est. duration, sterilization buffer, price label, active toggle)
     - **Hero Showcase Photo Manager** (client-side JPEG compression to `media_files` BLOB table + editable tag/caption + reset to default)
- **One-Click Backups:** UTF-8 BOM (`\uFEFF`) CSV export (renders `₱` and Filipino names cleanly in Excel) + full JSON database dump.

---

## 6. Cloudflare Workers + Turso Technical Checklist

- **Stateless Turso Client:** Always create a fresh `createClient` from `@libsql/client/web` per request over pure HTTPS (`libsql://` → `https://`). Never cache a remote Turso client or `Promise` on `globalThis` (prevents Cloudflare Workers cross-request I/O errors).
- **Schema & Seeding:** Use `client.batch([...], "write")` for table creation and guard initial demo seeding with an atomic `INSERT OR IGNORE INTO clinic_settings (key, value, updated_at) VALUES ('seeded_v1', '1', ?)` checking `rowsAffected === 1`.
- **`wrangler.jsonc`:** Include `nodejs_compat`, `global_fetch_strictly_public`, `"keep_vars": true`, and `observability: { enabled: true, traces: { enabled: true } }`.
- **Runtime Env Helper (`src/lib/env.ts`):** Read `getCloudflareContext().env` with `process.env` fallback.
- **Client-Side Image Compression (`<canvas>`):** Max 1280–1400px JPEG (~150–300 KB) for receipts and hero swaps; crisp max 1024px PNG for QR codes. Serve `/api/uploads/[folder]/[filename]` with `Cache-Control: public, max-age=31536000, immutable`.
- **Windows Path Note:** Avoid apostrophes (`'`) in local Windows paths if running `opennextjs-cloudflare build` locally; Cloudflare Git Builds run on Linux and build cleanly.
- **Cloudflare Runtime Secrets:** Add `TURSO_DATABASE_URL`, `TURSO_AUTH_TOKEN`, `ADMIN_PASSCODE`, `ADMIN_SESSION_SECRET`, and `NEXT_PUBLIC_SITE_URL` under **Settings → Variables and Secrets → Production** as **Secrets**, and ensure **`workers.dev` Production route is ON**.

---

## 7. Reusable Quick-Start Prompt for Your Next Dental Clinic Client

```markdown
Build a lean, production-ready full-stack Next.js App Router + Tailwind CSS website and appointment booking app for **[Clinic Name]** in **[City, Philippines]**, configured to deploy for free on **Cloudflare Workers (`@opennextjs/cloudflare` + `wrangler`) + Turso (`@libsql/client/web`)**.

### 1. Visual Aesthetic & Brand Adaptation (Tailor to Client Assets)
- Extract the color palette directly from the clinic's official logo and real interior photos (primary brand accent, soft mist accent, warm neutral surface, deep anchor ink) — do NOT use a plain all-white layout; alternate distinct region surfaces so every section has crisp visual separation.
- Hero: Use an editorial full-bleed clinic hero (not a generic side-by-side text+box template) paired with an overlapping **Instant Appointment Finder Bar** (Specialty → Procedure → Preferred Date → Find Open Slots).
- Typography: Load display + body Google Fonts via `<link>` tags in `layout.tsx` (avoid `next/font/google`), with `tabular-nums` on all dates, times, durations, and fees.
- Navigation: Clean public top navbar (`Services`, `My Appointments` `/track`, `Book Now`). Keep `/admin` discreetly tucked in the footer (`Staff Portal`).

### 2. Verified Clinic Details
- **Clinic Name & Lead Dentist:** [Clinic Name] / [Dr. Name or Editable Team Profile]
- **Address & Landmark:** [Room/Floor, Building, Street, City] ([Landmark]) — make room/unit editable in `/admin`.
- **Contact:** Mobile `[09XX XXX XXXX]` | Landline `[Optional]` | Facebook `[URL]` | Google Maps `[Search URL]`
- **Operating Hours:** [Open Days & Hours], [Closed Day(s)] unselectable on calendar, plus toggleable daily lunch & sterilization break in `/admin`.
- **Services:** Seed verified services grouped by specialty (`Cosmetic Dentistry`, `General Dentistry`, `Orthodontics`, `Prosthodontics`), labeled `"Upon assessment"` with `"Est. duration"` and editable per-service sterilization buffer (default 15m).

### 3. Credibility & Page Architecture
- Specialty quick-tab bar + numbered Services Bento Grid (`01`, `02`, `03`...) with a brand-colored Consultation card and real operatory photo tile.
- Lead Dentist / Specialist showcase (editable in `/admin`) + verified patient review + interactive multi-photo operatory switcher (never fabricate doctor names or ratings).
- Filterable Real Smile Transformations gallery with lightbox viewer.
- Patient FAQ accordion + Reception photo + Location/Hours card → Brand-gradient Closing CTA → Deep anchor footer.

### 4. Booking Desk, Dual-Mode Confirmation & Technical Architecture
- **Database:** Stateless `@libsql/client/web` per request over HTTPS (`libsql://` → `https://`), `client.batch` schema setup, atomic `seeded_v1` lock, lazy local SQLite (`file:data/clinic.db`) fallback, and `media_files` BLOB table with client-side `<canvas>` compression served with immutable caching.
- **Cloudflare Workers:** `wrangler.jsonc` (`nodejs_compat`, `keep_vars: true`, observability enabled), `open-next.config.ts`, `images: { unoptimized: true }`, `src/lib/env.ts` (`getCloudflareContext().env` + `process.env`).
- **Booking Desk (`#book`):** Deep-contrast sticky Visit Summary Slip + 3-stage scheduler with Monthly Calendar, full-day operating grid + 4-state legend (Selected Start, Appointment Window, Open gap too short dashed outline, Booked/Lunch/Blocked soft red crossed-out), New/Returning toggle, brief concern notes only, required RA 10173 consent (client + server), honeypot, and max 2 active pending holds per mobile (`429`).
- **Dual-Mode Confirmation (toggleable in `/admin`):** Mode A (Default — `PENDING_APPROVAL`, no upfront fee, pre-filled Messenger & SMS buttons) and Mode B (Reservation Deposit with zero-cron 4-hour auto-expiry, live countdown, GCash/Bank copy, PNG QR upload, and compressed receipt upload), plus public `/track` ("My Appointments").
- **Passcode-Protected `/admin`:** Server-side HMAC-SHA256 `HttpOnly` cookie, single Menu dropdown, queue + metrics + receipt lightbox + quick reschedule, calendar + recurring weekly slot blocker (`Just once`, `2w`, `4w`, `8w`), services CRUD, dentist profile/hours/QR/hero photo editors, and UTF-8 BOM CSV + JSON backups.
- **Pre-Launch Polish:** Open Graph metadata + logo favicon in `layout.tsx`, plus demo-ready seeded services, 3 sample appointments, and 1 sample blocked slot.
```
