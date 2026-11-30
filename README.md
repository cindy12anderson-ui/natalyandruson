# Nataly Andruson - Website

Static multi-page site for **https://natalyandruson.com**.
GitHub repo `cindy12anderson-ui/natalyandruson`; Vercel deploys automatically on every push to `main`.

## Pages and URLs
| URL | File |
|---|---|
| `/` | `index.html` |
| `/projects/<project>` (10 pages) | `projects/<project>.html` |
| `/about` (old `/studio` redirects here) | `about.html` |
| `/contact` | `contact.html` |
| `/legal` (+ `#legal-privacy`, `#legal-terms`, `#legal-accessibility`) | `legal.html` |
| custom 404 | `404.html` |

`/projects` redirects to the first project. `vercel.json` sets `cleanUrls` (no `.html` in
addresses), removes trailing slashes, redirects `natalyandruson.vercel.app` to
`natalyandruson.com`, and sets the security headers (CSP, HSTS, X-Content-Type-Options,
X-Frame-Options, Referrer-Policy, Permissions-Policy, COOP) and cache headers.
Old links with `#/` (for example `/#/projects/bronze`) are forwarded by `app-init.js`.

## Projects (10), in tab order
| # | Project | Location | URL |
|---|---|---|---|
| 1 | The Linear Apartment | Herzliya | `/projects/the-linear-apartment` |
| 2 | The Bronze House (in progress) | Herzliya | `/projects/the-bronze-house` |
| 3 | The Courtyard Villa | Herzliya | `/projects/the-courtyard-villa` |
| 4 | The Sage House | Herzliya | `/projects/the-sage-house` |
| 5 | The Levanto House | Ra'anana | `/projects/the-levanto-house` |
| 6 | Munters Office | Petah Tikva | `/projects/munters-office` |
| 7 | The Ember Loft | Tel Aviv | `/projects/the-ember-loft` |
| 8 | The Noir Apartment | Azur | `/projects/the-noir-apartment` |
| 9 | The Travertine Apartment | Herzliya | `/projects/the-travertine-apartment` |
| 10 | The Graphite Apartment | Tel Aviv | `/projects/the-graphite-apartment` |

## Search engines
- Every page is complete HTML (works without JavaScript) with a unique title, meta
  description, canonical URL and Open Graph preview (per-project images in `images/og/`).
- One `h1` per page; structured data (JSON-LD) for the studio, Nataly (Person, "Interior
  Designer and Architectural Practical Engineer" - never "architect"), each project
  (CreativeWork with city) and breadcrumbs.
- Descriptive alt text on every project photo.
- `sitemap.xml` (14 pages + project images) and `robots.txt` (search engines and AI
  assistants allowed).
- Google Search Console: Domain property verified by DNS TXT in Vercel; sitemap submitted.

## Final check (October 2026)
- Studio page: Approach section removed at the client's request.
- Privacy Policy matches the site: no cookies or local storage, no analytics, hosting by
  Vercel, how enquiries are used and kept, rights under Israeli law and the GDPR.
- Automated WCAG 2.1 AA audit (axe-core) on every page: 0 violations.
- Tabnav scan fixes: page landmarks (header = banner, footer = contentinfo, outside main),
  accessibility-button icon marked decorative, and "(opens in a new window)" text for
  screen readers on every external link.
- Lighthouse (mobile, local server without compression): Accessibility 100, Best
  Practices 100, SEO 100, Performance 91-93 (Vercel adds compression, so higher live).
- Verified: no cookies set, no broken internal links or missing files, no layout overflow
  at 1440 / 768 / 390 / 320px, no console errors under the CSP.

## Identity (October 2026 update)
- Titles, descriptions and structured data now lead with "Architecture & Interior
  Design" and "Architectural Practical Engineer and Interior Designer", Israeli-qualified.
- LinkedIn profile added to the structured data (sameAs). Its address contains the word
  "architect" - recommended to change it in LinkedIn (protected title in Israel) and
  then update the URL in `build` / every page's JSON-LD.

## Accessibility round (late October 2026)
- Section labels are now real headings (same look): home "Selected Works" and "Design
  Philosophy", About page "About" and "Philosophy" (h2).
- The Sage House: the two children's room photos now have distinct descriptions.
- Re-checked with axe-core (WCAG 2.1 AA + best practices), desktop and mobile: 0 violations.

## Still to review (outside the code)
1. Lawyer and certified service-accessibility consultant review of the Legal page.
   Confirm the registration line (Practical Engineers and Technicians Law, 5773-2012).
2. Written client consent for published homes; permission from Munters for its logo;
   licences for photos or visualisations made by third parties.
3. "The Bronze House" shows "Status: In Progress" - remove when complete.
4. Consider making the GitHub repo Private (Vercel keeps deploying).
5. Off-site: Google Business Profile, Houzz, LinkedIn, Pinterest, real Google reviews.
6. If analytics (e.g. Google Analytics) is ever added, a cookie consent banner and a
   Privacy Policy update are required first.

## 3D experience (November 2026)
Additive layer on top of the existing site - no content removed.
- **Home: "From concept to reality"** - a pinned, scroll-driven 3D story (Three.js) of a
  model inspired by The Courtyard Villa: maquette hero with mouse-driven camera and sun
  (shadows move with the cursor) -> plan drawing -> walls rise -> exploded layers with labels
  -> materials -> gold-edged wipe into the real visualisation -> the original interior
  slideshow. Short logo curtain on entry.
- **Fallback:** without WebGL2, or with "reduce motion" on, the home page shows the
  original photo hero exactly as before (decided in `app-init.js` before first paint; a
  6-second safety net in `app.js` also falls back if the 3D module never starts).
- **All pages:** masked word reveals on headlines, cinematic parallax, clip-path image
  reveals, gentle 3D tilt on home project tiles, smooth page-to-page transitions (View
  Transitions; ignored by browsers without support), softer lightbox.
- **Project pages:** cover entrance + parallax, staggered gallery reveals, and a new
  "Next Project" panel linking the 10 projects in tab order.
- **Contact:** entrance sequence, plus "Write to the studio" - a form that composes an
  email in the visitor's own mail app (`mailto:`). Nothing is sent to or stored by the site,
  so the Privacy Policy and CSP (`form-action 'none'`) stay accurate.
- Files: `css/experience.css`, `js/motion.js` (GSAP + ScrollTrigger, all pages),
  `js/cine.js` (Three.js, home only, ES module). Both are bundles built from
  `_build/src` with `npm run build` - edit the sources there, not the bundles.
- Everything is self-hosted, so the existing CSP (`script-src 'self'`) is unchanged.

## Refinement round (December 2026)
- **Performance:** the 3D renders only when something changes (no idle rendering on
  phones), ignores the toolbar resizes mobile browsers fire while scrolling, lowers its
  resolution automatically on slow devices, starts after first paint, compiles shaders
  in parallel; the slideshow behind it is paused until the story reaches it. Measured JS
  cost per frame about 5 ms with a 4x CPU slowdown.
- **Design (from an expert review):** golden-hour light and real material colours (teak
  louvres, olive trees, limestone, warm sky) in the Materials stage; sky gradient locked
  to the camera horizon (no seam); fog fixed on phones; caption scrim on desktop; larger,
  warmer closing band on every page; full-screen editorial mobile menu with contact
  details (page scroll locked while open); one-line project scroller on phones; larger
  "Selected Works" heading and varied tile heights on phones; lighter accessibility
  button; contact form errors under each field (aria-invalid + aria-describedby);
  lightbox blur and "02 / 10" counter.
- Build tooling updated (esbuild 0.25, `npm audit`: 0 vulnerabilities).

## Round 3 (December 2026)
- **Logo:** `images/logo.svg` is a vector trace of `logo_footer.png` (kept), so the monogram
  stays sharp at larger sizes. Nav lockup: 42px monogram, gold hairline, name stacked in two
  lines (36px on phones); larger in the footer and the entrance curtain. If the original
  vector logo from the designer is available, replace `images/logo.svg` with it.
- **Story timing:** the 3D stages take about 40% less scrolling. The Visualisation stage is
  now a gallery of five Courtyard Villa images (cantilever, garden facade, louvred screen,
  pool terrace, Calacatta island) with slow near/far drift, a counter and shot names, before
  the interiors. The 3D does not render while the gallery covers it.
- Softer golden-hour light in the Materials stage.

## Round 4 (December 2026)
- The 3D model now follows the studio's own drawings of The Courtyard Villa: trapezoid
  upper frame with outward-leaning end walls, white louvres on the street side, recessed
  glass wall with glass balustrade on the garden side, glass ground floor with pivot doors,
  solid street masses with glazed entrance and steps, pool in the garden to the right,
  hedge along the right boundary. The hero opens on the garden view of the drawing; the
  camera orbits to the louvred street corner before the photo gallery.

## Structure
```
index.html, about.html, contact.html, legal.html, 404.html, projects/*.html
app-init.js  - runs first: enables animations, forwards old #/ links
app.js       - menus, accessibility settings, lightbox, hero, Start a Project
css/experience.css, js/motion.js, js/cine.js - 3D story and motion layer (see above)
fonts/       - Cormorant Garamond + Inter (woff2) and their licences
images/      - name-800/1600/2400.webp per photo, logos, og-image.jpg, og/<project>.jpg
sitemap.xml, robots.txt, vercel.json
```

## Notes
- All copy is in British English, third person (the studio's voice), regular hyphens only.
- Pages share one template: nav and footer changes must be made in every HTML file,
  so ask for a rebuild for larger edits.
