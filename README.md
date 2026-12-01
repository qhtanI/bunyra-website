# Bunyra — بينرا

Bunyra (بينرا) — استوديو للتصميم والتقنية والهندسة — is an Arabic-first, right-to-left website for a studio offering digital products, AI and automation, and design and engineering. It runs with the Next.js App Router and TypeScript, with hand-written CSS and locally hosted fonts and artwork. There are no runtime dependencies beyond Next.js and React.

## Run locally

Use Node.js 18.18 or later and npm.

```sh
npm ci
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

```sh
npm run typecheck
npm run build
npm start
```

## Identity

A bilingual typographic wordmark — بينرا set in IBM Plex Sans Arabic, with Bunyra in Geist beside it — and one brand element: the orange building block (also the favicon's accent). The block appears only where something belongs to the brand, is selected, or shows progress. Everything else is monochrome and typographic; corners stay precise (2–6px).

The page follows one journey: what Bunyra does (hero) → how it can help (three services, each ending in one action) → how the work runs (كيف نعمل؟) → why Bunyra → contact by form or WhatsApp. On small screens each service reads heading → benefit → visual → what's included → action.

## Customize the site

| Area | File |
| --- | --- |
| Brand, locale, navigation, all copy, service options and form messages | `lib/content.ts` |
| Homepage composition and Arabic document metadata | `app/page.tsx`, `app/layout.tsx` |
| Header, mobile menu and footer | `components/site-chrome.tsx` |
| Hero visual: procedural field of building blocks with three formations (Canvas 2D) | `components/module-field.tsx` |
| Service visuals: responsive interface, automation pipeline | `components/service-visuals.tsx` |
| Real-time 3D engineering model (Canvas 2D) and its static fallback | `components/geometry-model.tsx`, `public/visuals/geometry-*.svg` |
| Design tokens (colour, type, space, radii, shadows, motion), reset and layouts | `app/globals.css` |
| Motion system: `data-reveal` one-shot reveals, `data-progress` scroll-linked `--progress`, `useInView`, `useReducedMotion` | `components/motion.tsx` |
| Inquiry validation, API route and delivery configuration | `lib/inquiry.ts`, `app/api/inquiry/route.ts`, `lib/inquiry-config.ts` |
| WhatsApp number, click-to-chat links and prepared messages | `lib/content.ts` (`site.whatsapp`), `lib/whatsapp.ts` |

IBM Plex Sans Arabic and Geist are served from `public/fonts` alongside their Open Font License notices. The website makes no external requests for fonts or artwork. For English localization, add a second copy bundle with the same shape, select it in the layout, and set the locale and direction together.

## Motion and accessibility

Motion is transform/opacity based and only hides content after JavaScript confirms full motion (`html[data-motion="full"]`), so the page is complete without scripts. The hero cycles through three formations while visible and offers a pause control; it stops when off screen. On phones, touch devices and modest CPUs it only renders during transitions (no continuous idle animation). Service sequences run once when first seen. The 3D model rotates only in response to scrolling or dragging. With `prefers-reduced-motion`, visuals open in a settled state and nothing moves on its own.

The header turns dark over sections marked `data-header-theme="dark"` and marks the section being read with `aria-current="location"`.

## Contact and inquiries

Visitors can reach the studio on WhatsApp (+966 55 929 5081) through `https://wa.me/966559295081?text=…` links with a general greeting: the header icon on small screens, the contact section ("تواصل عبر واتساب") and the footer. Nothing is sent automatically — WhatsApp opens with the text ready and the visitor presses send.

Each service ends with one action ("ناقش مشروعك الرقمي", "ناقش احتياجات الأتمتة", "ناقش مشروعك الهندسي") that scrolls to the form with that service already selected. "ابدأ مشروعك" leads to the same form with "لست متأكدًا بعد" selected. Service options: المنتجات الرقمية، الذكاء الاصطناعي والأتمتة، التصميم والهندسة، أكثر من خدمة، لست متأكدًا بعد.

The form works in one of two modes, chosen from the server's real state (`GET /api/inquiry`):

- **WhatsApp (default).** Fields: الاسم، الشركة (optional)، الخدمة المطلوبة، عن مشروعك. "متابعة عبر واتساب" validates, then opens WhatsApp with:

  ```
  مرحبًا بينرا، أرغب في مناقشة مشروع.

  الاسم: …
  الشركة: …            (only when provided)
  الخدمة المطلوبة: …
  تفاصيل المشروع: …
  ```

  No email address is collected because none is needed.
- **Email delivery.** When `INQUIRY_WEBHOOK_URL` is set to an HTTPS endpoint you control (CRM, automation or email webhook), the form also asks for an email address (needed to reply) and posts JSON to `/api/inquiry`, which validates again, applies length limits and a honeypot, and forwards `name`, `email`, `company`, `service`, `details`, `receivedAt` and `source`. A success message appears only after the endpoint answers 2xx; "متابعة عبر واتساب" remains beside the submit button.

```sh
INQUIRY_WEBHOOK_URL=https://example.com/your-webhook npm run build
INQUIRY_WEBHOOK_URL=https://example.com/your-webhook npm start
```

Consider rate limiting at the hosting layer before enabling email delivery.

## Preview deployment (GitHub Pages)

Every push to `main` runs `.github/workflows/deploy.yml`, which builds a static export (`DEPLOY_TARGET=pages`, base path taken from the repository name) and publishes it to GitHub Pages. It can also be started manually from the repository's **Actions** tab.

```sh
git add -A
git commit -m "Describe the change"
git push
```

The preview build differs from a normal server build in three ways (see `next.config.ts`):

- It is a static site under the repository subdirectory, so links and assets use `NEXT_PUBLIC_BASE_PATH` (`lib/paths.ts`).
- There is no server, so `/api/inquiry` (email delivery) is not included and the contact form uses WhatsApp only. A normal `npm run build && npm start` deployment keeps the API.
- Pages carry `<meta name="robots" content="noindex, nofollow">` to discourage search indexing during review. This is not access control: anyone with the link can open the site, and the repository source is public if the repository is public.

To check the Pages build locally: `npm run build:pages`, then serve the `out/` folder from a `bunyra-website/` subdirectory.

## Archive

`archive/unused-visuals/` holds earlier raster artwork that the current design no longer uses. It is kept locally, is not served, and is excluded from Git (as is `review-screenshots/`).
