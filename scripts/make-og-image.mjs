#!/usr/bin/env node
// Renders public/og-image.png, the 1200x630 link-preview card, with the season from
// src/data/teams.js. Run it after a rollover:
//
//   node scripts/make-og-image.mjs
//
// The card used to be a hand-made PNG with "2026" baked in, and nothing in the repo
// could make it again (found at the 2027 rollover, December 15, 2026). It is now an
// HTML page drawn here and captured by headless Chrome at a fixed window size, so the
// only yearly change is the season, which comes from the committed data.
//
// macOS only: it uses the installed Google Chrome. Node built-ins only, like the other
// scripts. Look at the PNG after a run; the system font decides the exact letter shapes.

import { execFileSync } from 'node:child_process'
import { mkdtempSync, writeFileSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { SEASON } from '../src/data/teams.js'

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..')
const CHROME = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'

// The "W" glyph from public/icon.svg, so the card and the app icon stay one mark.
const W_PATH =
  'M205 754 335 267 495 754H651L811 267L941 754H1146L921 0H721L573 437L425 0H225L0 754Z'

export const cardHtml = (season) => `<!doctype html>
<html><head><meta charset="utf-8"><style>
  html, body { margin: 0; width: 1200px; height: 630px; overflow: hidden; }
  body {
    background: radial-gradient(ellipse 900px 420px at 1000px 0, #1b2232 0%, #0d1117 70%);
    color: #eef1f6; font-family: -apple-system, 'Helvetica Neue', Arial, sans-serif;
    position: relative;
  }
  .mark { position: absolute; right: 56px; top: 36px; width: 152px; height: 152px;
    border-radius: 28px; background: #1b2230; display: grid; place-items: center; }
  h1 { position: absolute; left: 78px; top: 196px; margin: 0; font-size: 76px;
    font-weight: 800; letter-spacing: -1.5px; }
  h1 span { color: #ff7a29; }
  p { position: absolute; left: 80px; top: 310px; margin: 0; font-size: 30px; color: #9aa4b2; }
  ul { position: absolute; left: 78px; top: 381px; margin: 0; padding: 0; display: flex;
    gap: 12px; list-style: none; }
  li { border: 1px solid #343b47; border-radius: 22px; padding: 9px 20px; font-size: 21px;
    color: #c3cad5; }
</style></head><body>
  <div class="mark"><svg width="104" height="104" viewBox="0 0 100 100" aria-hidden="true">
    <g transform="translate(0,82) scale(0.0873,-0.0873)" fill="#ff7a29"><path d="${W_PATH}"/></g>
  </svg></div>
  <h1>The WNBA Schedule <span>${season}</span></h1>
  <p>Every game in your timezone</p>
  <ul><li>Schedule</li><li>Standings</li><li>Playoffs</li><li>Stats</li><li>History</li></ul>
</body></html>
`

function main() {
  const dir = mkdtempSync(join(tmpdir(), 'og-'))
  try {
    const page = join(dir, 'card.html')
    writeFileSync(page, cardHtml(SEASON))
    const out = join(ROOT, 'public/og-image.png')
    execFileSync(CHROME, [
      '--headless=new',
      '--disable-gpu',
      '--hide-scrollbars',
      '--force-device-scale-factor=1',
      '--window-size=1200,630',
      `--user-data-dir=${join(dir, 'profile')}`,
      `--screenshot=${out}`,
      pathToFileURL(page).href,
    ], { stdio: 'ignore' })
    console.log(`Wrote public/og-image.png for the ${SEASON} season.`)
  } finally {
    rmSync(dir, { recursive: true, force: true })
  }
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) main()
