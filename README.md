# Northshore Plumbing (Astro + MyFormConnect)

Developer setup and configuration guide for running and customizing this Astro static website locally.

> For an overview of the site architecture and how this project integrates [MyFormConnect](https://myformconnect.io) for client intake and booking, see [DEMO_OVERVIEW.md](./DEMO_OVERVIEW.md).

---

## Prerequisites

- **Node.js**: `22.12.0` or higher
- **npm**: `9.6.5` or higher

---

## Getting Started

1. **Install dependencies**

   ```bash
   npm install
   ```

2. **Start the development server**

   ```bash
   npm run dev
   ```

   Astro will start a local dev server (default: `http://localhost:4321`).

3. **Build for production**

   ```bash
   npm run build
   ```

   Generates the static site and `sitemap-index.xml` into `dist/`.

4. **Preview the production build locally**

   ```bash
   npm run preview
   ```

---

## Project Configuration

### 1. Site URL & Sitemap

Update the production `site` URL in `astro.config.mjs` before deploying so canonical links and `@astrojs/sitemap` generate the right domain:

```js
export default defineConfig({
  site: 'https://your-domain.example',
  output: 'static',
  integrations: [sitemap()],
});
```

Also update the sitemap URL in `public/robots.txt` to match your domain.

### 2. MyFormConnect / MyFormCapture Endpoints

This project uses direct form endpoints (no `.env` file or runtime config required):

| Feature | File | What to Configure |
| --- | --- | --- |
| Contact & Service Request Form | `src/pages/contact.astro` | Update `<form id="service-request-form" action="...">` with your [MyFormCapture](https://myformcapture.com) endpoint URL. |
| Consultation Booking Widget | `src/components/BookingWidget.astro` | Update `data-form-uuid`, `data-submit-url`, `data-slots-url`, `data-meeting-title`, `data-meeting-description`, `data-meeting-duration`, `data-branding-name`, and `data-branding-url`. |
| Pre-Visit Preparation Form (with file uploads) | `src/pages/prepare-for-service.astro` | Update `<form id="service-preparation-form" action="...">` with your file-upload-enabled [MyFormCapture](https://myformcapture.com) endpoint URL. |

> Note: Keep the `enctype="multipart/form-data"` attribute on the pre-visit form and avoid setting a manual `Content-Type` header in `fetch` so browser `FormData` boundaries work for file uploads.

### 3. File Upload Limits

Client-side file upload rules in `src/scripts/prepare-form.js`:

- **Photos**: up to `5` files (`JPG`, `JPEG`, `PNG`, `WebP`)
- **Video**: up to `1` file (`MP4`, `MOV`, `WebM`)
- **Max file size**: `100 MB` per file (matches MyFormCapture's per-file upload limit; adjust `MAX_FILE_BYTES` if your plan differs)

---

## Project Structure

```text
├── public/
│   ├── favicon.svg
│   └── robots.txt
├── src/
│   ├── assets/images/        # Local photography optimized by Astro at build time
│   ├── components/
│   │   ├── BookingWidget.astro
│   │   ├── Footer.astro
│   │   ├── FormAttribution.astro
│   │   └── Header.astro
│   ├── layouts/
│   │   └── MainLayout.astro
│   ├── pages/
│   │   ├── index.astro
│   │   ├── services.astro
│   │   ├── projects.astro
│   │   ├── about.astro
│   │   ├── contact.astro
│   │   └── prepare-for-service.astro
│   ├── scripts/
│   │   ├── forms.js
│   │   └── prepare-form.js
│   └── styles/
│       ├── booking-widget.css
│       └── global.css
├── astro.config.mjs
├── DEMO_OVERVIEW.md
├── package.json
├── README.md
└── tsconfig.json
```
