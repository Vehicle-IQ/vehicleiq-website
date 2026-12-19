# Vehicle IQ website

Static marketing site for the Vehicle IQ iOS app. Plain HTML, CSS and vanilla JS. No build step, no external JS libraries. The only third-party request is Google Fonts (Barlow and Barlow Semi Condensed).

## Files

- `index.html` - the page
- `styles.css` - tokens, base, layout utilities, then one block per section
- `script.js` - the hero dial and the pinned phone
- `screenshots/` - 1179x2556 app screenshots used by the Features section
- `logo.png` - not used by the page (the nav uses an inline SVG glyph, which is also the favicon)

## Design

The site shares the app's "night cluster" look: a carbon-black face, chalk-white numerals, and colour only as signal. Green means good or the primary action, amber is attention, red is bad, blue is electric. Tokens are CSS custom properties at the top of `styles.css` and mirror `vehicle-iq/lib/theme.ts`.

## What moves

- **Hero dial**: the page's one orchestrated animation. On load the arc sweeps to full (about 520ms) and settles on the value (about 700ms). After that the arc, marker and numbers follow the fuel, economy and miles controls live. With `prefers-reduced-motion` the sweep is skipped and values jump.
- **Pinned phone** (desktop, 860px and wider, with JS): the phone stays in place and cross-fades (200ms) to each feature's screenshot as its text block crosses the middle of the viewport. On narrow screens, or without JS, each feature shows its own screenshot above its text.

Nothing else animates apart from colour and opacity transitions on links and buttons.

## The grade calculator

It uses the same constants and thresholds as the app (`vehicle-iq/lib/emissions.ts`):

- Gasoline 8.887 and diesel 10.180 kg CO2 per gallon
- Electric: miles / (mi/kWh) x 0.386 kg CO2 per kWh (U.S. average grid, eGRID2023)
- Average U.S. driver benchmark: 383 kg CO2 a month
- Grade by ratio to the benchmark: under 0.60 is A, under 0.85 B, under 1.10 C, under 1.40 D, otherwise F

If the app's constants change, update the top of `script.js`, the table in the "How it's calculated" section, and the static default values in the hero (grade, kg, comparison line, dial arc offset and marker angle), which are hard-coded so the page reads correctly without JavaScript.

## Without JavaScript

The dial shows the default result (gas, 28 mpg, 1,000 miles: 317 kg, grade B, 17% below average) and every feature block shows its own screenshot. The `js` class on `<html>` is set by an inline script and switches on the pinned phone.

## Deploy

From this folder: `vercel --prod`

To preview locally: `python3 -m http.server 4173`
