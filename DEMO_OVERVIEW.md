# Northshore Plumbing — Service Business Integration with MyFormConnect

This project is a static-first service business website for a fictional plumbing company (**Northshore Plumbing**), built with **Astro**, **TypeScript**, **Vanilla CSS**, and minimal **JavaScript**.

It illustrates how [MyFormConnect](https://myformconnect.io) enables service businesses to manage client intake, collect structured job details, schedule consultations, and handle customer enquiries cleanly—without maintaining a custom backend server or database.

> Looking for installation and developer setup instructions? See [README.md](./README.md).

---

## From First Click to a Well-Prepared Visit

Local service businesses (such as plumbers, electricians, HVAC teams, and home-repair specialists) often lose time going back and forth with customers over phone calls or incomplete emails before a visit.

This project illustrates how a fast static website paired with [MyFormConnect](https://myformconnect.io) solves that workflow end to end using three dedicated customer-facing forms:

1. **Contact & Service Request Form** (`/contact`) — fast intake for general questions and service bookings.
2. **Consultation Booking Widget** (bottom-right bubble on all pages) — self-service 30-minute call scheduling.
3. **Pre-Visit Preparation Form** (`/prepare-for-service`) — detailed observation and photo/video intake before a plumber arrives.

---

## The Three Forms Used in This Project (How They Work & How They Help)

### 1. Contact & Plumbing Service Request Form (`/contact`)

- **Files:** `src/pages/contact.astro`, `src/scripts/forms.js`
- **Powered by:** MyFormCapture (`POST` via `FormData`)

#### What It Collects
A single, uncluttered form on the Contact page collects:
- **Customer details:** Full name, email address, and phone number
- **Property & job context:** Property type (House, Apartment / Unit, Townhouse, Commercial property, Office, etc.), service address, and preferred date
- **Service category:** General Enquiry, Leak Repair, Blocked Drain, Toilet Repair, Tap / Faucet Repair, Fixture Installation, Hot Water System, Pipe Repair, Bathroom/Kitchen Plumbing, Water Pressure Problem, Emergency Plumbing, and more
- **Description & notes:** Plain-text explanation of the issue plus optional access or parking notes

#### How It Works
- When the customer clicks **Send Plumbing Request**, `bindAjaxForm` in `src/scripts/forms.js` prevents a full page reload, validates the fields in the browser, disables the submit button (`Sending request…`) to prevent duplicate submissions, and posts a `FormData` payload directly to the MyFormCapture endpoint.
- A hidden `_gotcha` honeypot field helps filter automated spam without adding a frustrating CAPTCHA.
- Only after the server confirms a successful response does the form reset and display a confirmation message; if a validation or network issue occurs, the customer sees a clear error message without losing what they typed.

#### How It Helps the Business
- **One place for all enquiries:** Combines general questions and new job requests into one clear entry point so customers never wonder which form to use.
- **Better first-contact context:** Knowing the property type, address, and service category immediately saves office staff from having to call back just to ask basic intake questions.

---

### 2. Consultation Booking Bubble & Widget (Site-Wide)

- **Files:** `src/components/BookingWidget.astro`, `src/layouts/MainLayout.astro`, `src/styles/booking-widget.css`, `src/styles/global.css`
- **Powered by:** Official MyFormConnect Booking Widget (`https://myformconnect.io/booking-widget.js`)

#### What It Collects & Displays
- **Step 1 — Date selection:** Fetches live availability from the MyFormConnect `/slots` endpoint and lets the customer pick an open date.
- **Step 2 — Time slot selection:** Shows available 30-minute consultation windows for the selected day in the customer's local timezone.
- **Step 3 — Customer information:** Collects name, email, optional company/studio, and a short message before confirming the booking.
- **Step 4 — Confirmation:** Confirms the scheduled date and time immediately inside the popup.

#### How It Works
- A floating **Book Consultation** bubble button stays visible in the bottom-right corner across every page of the website.
- Clicking the bubble opens a compact two-column popup (`#booking-popup-overlay`) with a short consultation explanation on the left and the interactive `[data-booking-widget]` calendar on the right, styled cleanly to match the Northshore Plumbing color palette without an inner scrollbar.
- All slot loading, timezone handling, and booking submission are handled directly by `booking-widget.js` against the configured MyFormConnect form UUID—no custom calendar backend or scheduling database is required.

#### How It Helps the Business
- **Eliminates phone tag:** Customers who prefer talking through a renovation, commercial job, or recurring plumbing issue can pick an available 30-minute slot right away, even outside business hours.
- **Always one click away:** Because the bubble is available on every page, visitors reading about services or projects can book a consultation the moment they decide to reach out.

---

### 3. Pre-Visit Preparation Form (`/prepare-for-service`)

- **Files:** `src/pages/prepare-for-service.astro`, `src/scripts/prepare-form.js`
- **Powered by:** MyFormCapture (`multipart/form-data` with file uploads)

#### What It Collects
Designed as a friendly, 3–4 minute customer assessment (rather than an internal technician checklist), this 9-section form guides homeowners, tenants, and property managers through plain-language questions:
1. **Customer details:** Contact info, preferred contact method (phone, text, email), and property responsibility (Owner, Tenant, Property manager, etc.)
2. **Property & access details:** Address, property type, affected rooms, access difficulty, and parking/stair notes
3. **Service needed:** Multi-select plain-English symptoms/needs (with a conditional follow-up field if **Other** is chosen)
4. **Issue description:** When it started, how often it happens, and observed symptoms like dripping, pooling, odors, or gurgling sounds
5. **Fixtures & equipment:** Affected fixture/pipe, optional brand/model, approximate age, prior history, and conditional details on any previous repair attempts
6. **Water & safety status:** Whether water supply is working, whether a leak is active, potential safety hazards (such as water near electrical equipment or spreading damage), and urgency level
7. **Access & scheduling:** Who will provide site access, preferred date/time window, and property conditions (pets, stairs, crawl space, ceiling access, etc.)
8. **Optional photos & video:** Up to **5 photos** (JPG, JPEG, PNG, WebP) and **1 short video** (MP4, MOV, WebM), up to **100 MB per file**
9. **Additional notes & reassurance:** Final notes and confirmation that unknown technical details are completely fine

#### How It Works
- `src/scripts/prepare-form.js` updates a sticky section-progress bar as the customer fills out the form and reveals conditional inputs only when relevant (for example, follow-up fields for "Other" options or previous repairs).
- If the customer reports an active leak causing damage, electrical proximity, or an emergency concern, a clear safety notice automatically appears advising them to stay clear of electrical equipment and follow safe shut-off procedures.
- The photo and video upload zones support drag-and-drop and file browsing, show image thumbnails, filenames, and file sizes, validate file types/counts/size client-side, and let customers remove individual attachments before submitting.
- On submit, `FormData` sends all checkbox selections, text responses, and attached media directly as `multipart/form-data` (leaving the browser to set the multipart boundary automatically) and displays a confirmation screen summarizing any attached files.

#### How It Helps the Business
- **Right tools and parts on the first trip:** Seeing photos of a tap, pipe fitting, water heater, or under-sink cabinet—plus access notes like stairs or crawl spaces—helps the plumber pack the exact replacement parts, tools, and extra assistance needed before leaving the depot.
- **No technical knowledge required from customers:** Customers simply describe what they see and hear in everyday words, reducing confusion and speeding up diagnosis once the plumber arrives on site.
- **Safer, smoother site visits:** Knowing in advance about active water leaks, shut-off access, pets, or tenant coordination prevents surprises and wasted callouts.

---

## Pages Included

- `/` — **Home** (`src/pages/index.astro`): Service overview, core trust commitments, 4-step workflow, and illustrative projects.
- `/services` — **Services** (`src/pages/services.astro`): Breakdown of residential and commercial plumbing services.
- `/projects` — **Projects** (`src/pages/projects.astro`): Illustrative portfolio of plumbing repairs and installations.
- `/about` — **About** (`src/pages/about.astro`): Company approach and service commitments.
- `/contact` — **Contact** (`src/pages/contact.astro`): Single service & enquiry form, business hours, service area, and pre-visit link.
- `/prepare-for-service` — **Prepare for Your Visit** (`src/pages/prepare-for-service.astro`): Structured 9-section pre-visit assessment form with conditional questions, safety notices, and photo/video uploads.

---

## Tech Stack

- **[Astro](https://astro.build)** (Static Site Generation + `@astrojs/sitemap`)
- **TypeScript**
- **Vanilla CSS** (`src/styles/global.css` and locally themed `src/styles/booking-widget.css`)
- **Minimal Vanilla JavaScript** (`src/scripts/forms.js` and `src/scripts/prepare-form.js`)
- **[MyFormConnect](https://myformconnect.io) / [MyFormCapture](https://myformcapture.com)** for form capture, file uploads, and appointment booking
