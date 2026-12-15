#!/usr/bin/env node
// Regenerates src/data/teams.js + src/data/schedule.js from ESPN's public feeds,
// and mirrors each team's logo into public/logos/ so the app ships zero external
// image requests (offline + PWA friendly).
//
// Node built-ins only — no npm ci needed, so CI can run this on a bare checkout.
//
//   node scripts/fetch-schedule.mjs [--season 2026] [--no-logos]

import { mkdir, readFile } from 'node:fs/promises'
import { dirname, join } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'
import {
  parseLeaders,
  parseAthleteSeason,
  parseSeasonTeams,
  resolveSeasonTeams,
  committedOffRoster,
  servesSeason,
} from './leaders.mjs'
import { CONCURRENCY, mapLimit, fetchRetry, getJson } from './lib/fetch.mjs'
import { createDataWriter } from './lib/stamp.mjs'
import { splitFranchises, formerTeams } from './lib/franchises.mjs'
// A namespace import, because FORMER_TEAMS is absent from a teams.js written before it existed.
import * as committedTeams from '../src/data/teams.js'
import { PLAYERS as COMMITTED_PLAYERS } from '../src/data/leaders.js'

const { SEASON: COMMITTED_SEASON, TEAMS: COMMITTED_TEAMS } = committedTeams

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..')
// Both feeds live on site.web.api, NOT site.api. They serve the same `apis/site/v2`
// routes with the same payloads, but ESPN's edge applies a datacenter-egress block to
// site.api only: from a GitHub runner (or any cloud IP) every site.api call answers 403
// while site.web.api answers 200. Diagnosed 2026-08-16, when the refresh had been red all
// day — see sports-viewer-meta/docs/ESPN-403.md. Do NOT "restore" the site.api host.
const SITE = 'https://site.web.api.espn.com/apis/site/v2/sports/basketball/wnba'
const WEB = 'https://site.web.api.espn.com/apis/common/v3/sports/basketball/wnba'
// The core API is the only feed that says which teams are actually IN the league, via
// conference membership (see fetchFranchiseIds). A different host from SITE/WEB, and not
// subject to the datacenter block that took site.api out: the Premier League sibling's
// unattended refresh has been fetching this host from a GitHub runner all along.
const CORE = 'https://sports.core.api.espn.com/v2/sports/basketball/leagues/wnba'

const args = process.argv.slice(2)
// Default to the season the app is COMMITTED to (teams.js), so the unattended
// refresh always refreshes what the site is showing; only a rollover moves that
// target. A calendar default (bare getFullYear()) is the class that bit the NBA
// viewer the morning after its 2026-08-13 rollover — the date disagreed with the
// freshly committed season and the bot re-fetched the archived one over it. Here
// it would flip to the unreleased next season every January 1st.
const SEASON = Number(args[args.indexOf('--season') + 1]) || COMMITTED_SEASON
const WITH_LOGOS = !args.includes('--no-logos')

// ESPN seasonType ids. 1=preseason (skipped), 2=regular, 3=postseason, 4=all-star.
const SEASON_TYPE = { 2: 'regular', 3: 'playoffs', 4: 'allstar' }

// Every generated file (the data modules and the logos) is written through this, which
// skips a file whose bytes have not changed and, on the first one that has, rewrites
// src/data/meta.js with the time. That stamp is the footer's "Data as of", and it moves
// only when the data does. See scripts/lib/stamp.mjs.
const data = createDataWriter(join(ROOT, 'src/data/meta.js'))

// The Commissioner's Cup Championship is an extra game that does NOT count toward
// regular-season standings. Group-stage Cup games are ordinary regular-season games
// that happen to also count for the Cup, so only the final is reclassified.
const CUP_FINAL = /commissioner'?s cup championship/i

// A refresh commits straight to main and redeploys the site, with no human in the loop.
// So the one failure this pipeline must never have is a QUIET one: ESPN answering 200
// with half a season, which no retry can detect and which would publish a gutted
// schedule. Compare against what's already committed and refuse to shrink.
//
// Legitimate shrinkage exists — a postponed game disappears, or `--season` moves to a
// different year — so this is a floor, not an equality check, and `--allow-shrink`
// overrides it.
const SHRINK_FLOOR = 0.9

async function guardAgainstShrink(games, file, label) {
  if (args.includes('--allow-shrink')) return
  let previous
  try {
    previous = (await readFile(join(ROOT, file), 'utf8')).match(/^ {2}\{"id"/gm)?.length ?? 0
  } catch {
    return // first run — nothing to compare against
  }
  if (!previous) return
  const floor = Math.floor(previous * SHRINK_FLOOR)
  if (games.length < floor) {
    throw new Error(
      `${label} shrank from ${previous} to ${games.length} (floor ${floor}).\n` +
        `  A partial fetch would publish a gutted snapshot, so nothing was written.\n` +
        `  Re-run; pass --allow-shrink if the drop is real (a season change, say).`
    )
  }
}

// The schedule guard above is a floor, because games legitimately come and go: one
// postponement is not a broken fetch. A franchise list is not like that. The league has
// the teams it has, so ANY difference from what is committed means either the feed is
// wrong or the league changed, and only a human can tell those apart.
//
// The floor cannot see this failure. On 2026-08-26 ESPN's 2026-27 team list for the NBA
// sibling dropped from 30 teams to 13, and grew a "LON" (the London Lions, a preseason
// exhibition opponent, not a franchise). That truncation happened to gut the schedule
// far enough to trip the 0.9 floor, but it need not have: lose two teams out of thirty
// and the remaining games still clear the floor comfortably, so a milder ESPN edit would
// have quietly published a roster missing two franchises. Every team's schedule, logo,
// and leaderboard entry hangs off this list, so it gets checked exactly, and checked
// first, before every per-team request the run would otherwise waste.
//
// The WNBA is actively expanding, so this guard will fire on a real expansion year as well
// as on a broken feed. That is the point: pass `--allow-roster-change` for the one run
// that lands the new franchise, and the committed roster becomes the new baseline.
function guardAgainstRosterChange(teams) {
  if (args.includes('--allow-roster-change')) return
  const committed = new Set(COMMITTED_TEAMS.map((t) => t.abbr))
  if (!committed.size) return // first run: nothing to compare against
  const fetched = new Set(teams.map((t) => t.abbr))
  const vanished = [...committed].filter((a) => !fetched.has(a))
  const appeared = [...fetched].filter((a) => !committed.has(a))
  if (!vanished.length && !appeared.length) return
  throw new Error(
    `the team list changed from ${committed.size} teams to ${fetched.size}.\n` +
      (vanished.length ? `  gone:  ${vanished.join(' ')}\n` : '') +
      (appeared.length ? `  new:   ${appeared.join(' ')}\n` : '') +
      `  Every schedule, logo, and leaderboard hangs off this list, so nothing was written.\n` +
      `  Re-run; pass --allow-roster-change if the league really changed (expansion, say).`
  )
}

// The last good run's snapshot, parsed back out of the file it generated. Two guards
// below ask it what was already known: which listings the feed has since dropped, and
// which results were already final before this run started.
async function readCommittedGames(file) {
  let committed
  try {
    committed = await readFile(join(ROOT, file), 'utf8')
  } catch {
    return new Map() // first run: nothing to compare against
  }
  const known = new Map()
  for (const line of committed.split('\n')) {
    const m = line.match(/^ {2}(\{"id".*\}),?$/)
    if (!m) continue
    try {
      const g = JSON.parse(m[1])
      known.set(g.id, g)
    } catch {
      /* a line we can't parse simply isn't a source of truth */
    }
  }
  return known
}

// ESPN intermittently drops `broadcast` from games that have already been played, then
// restores it a few hours later. Left alone, the twice-daily refresh commits that flap
// back and forth forever — two of main's auto-commits on 2026-07-27 differed only by
// these two rows, in opposite directions.
//
// A finished game cannot legitimately lose its listings, so treat committed broadcast
// data as sticky: if the feed has stopped reporting it, keep what we already have.
function keepKnownBroadcasts(games, committed) {
  let restored = 0
  for (const g of games) {
    const known = committed.get(g.id)?.broadcast
    if (g.broadcast?.length || !known?.length) continue
    // Only for games in the past: an upcoming game losing its listing is real news.
    if (new Date(g.tip) > new Date()) continue
    g.broadcast = known
    restored++
  }
  return restored
}

// ESPN's team list for a season is NOT a franchise list. It also carries the exhibition
// clubs a league's teams are scheduled to play. The NBA sibling's 2026-27 list picked up
// "LON", the London Lions (id 134478), a British Basketball League side with a single
// preseason game on file. Left in, such an entry lands in teams.js with `color:
// "#undefined"` and no logo (the site feed gives it neither), sitting in the team picker
// with zero games, because the schedule fetch skips the preseason it plays in.
//
// A franchise is a team ESPN places in a CONFERENCE, which is what the core API's group
// membership records and what the exhibition clubs lack. Verified against the live feed: the WNBA's two
// conferences yield exactly the 15 committed franchises.
//
// Five requests, and the only feed that can answer this. Standings would do it too, and
// is the usual authority, but it is empty until a season tips off, which is precisely
// when the roster is being assembled and this matters most.
async function fetchFranchiseIds(season) {
  const groups = await getJson(`${CORE}/seasons/${season}/types/2/groups?limit=50`)
  const ids = new Set()
  for (const item of groups.items || []) {
    // ESPN hands back `http://` refs; keep the transport encrypted.
    const group = await getJson(item.$ref.replace(/^http:/, 'https:'))
    const ref = group.teams?.$ref
    if (!ref) continue
    const url = new URL(ref.replace(/^http:/, 'https:'))
    url.searchParams.set('limit', '50')
    for (const t of (await getJson(url.href)).items || []) {
      ids.add(t.$ref.match(/\/teams\/(\d+)/)?.[1])
    }
  }
  return ids
}

export async function fetchTeams(season = SEASON) {
  const [d, franchises] = await Promise.all([
    getJson(`${SITE}/teams`),
    fetchFranchiseIds(season),
  ])
  const listed = d.sports[0].leagues[0].teams.map(({ team: t }) => t)
  // See scripts/lib/franchises.mjs for both directions the two feeds disagree in.
  if (!franchises.size) console.warn('  ⚠ no conference membership available; not filtering')
  const { teams, dropped, missing } = splitFranchises(listed, franchises)
  if (dropped.length)
    console.log(`  ignored ${dropped.length} non-franchise: ${dropped.map((t) => t.abbreviation).join(' ')}`)
  if (missing.length) {
    const added = await Promise.all(missing.map((id) => getJson(`${SITE}/teams/${id}`)))
    teams.push(...added.map((r) => r.team))
    console.log(`  added ${missing.length} off the current list: ${added.map((r) => r.team.abbreviation).join(' ')}`)
  }
  return teams
    .map((t) => ({
      id: t.id,
      abbr: t.abbreviation,
      slug: t.abbreviation.toLowerCase(),
      name: t.name, // "Lynx"
      location: t.location, // "Minnesota"
      displayName: t.displayName, // "Minnesota Lynx"
      color: `#${t.color}`,
      altColor: `#${t.alternateColor}`,
      logo: (t.logos || []).find((l) => l.rel.includes('default'))?.href || null,
      logoDark: (t.logos || []).find((l) => l.rel.includes('dark'))?.href || null,
    }))
    .sort((a, b) => a.displayName.localeCompare(b.displayName))
}

// Playoff series metadata lives in an unstructured headline: "First Round - Game 1",
// "WNBA Finals - Game 3". Parse it into { round, game } so the bracket can group games
// into series without guessing from dates.
const ROUND_PATTERNS = [
  [/first\s*round/i, 'R1'],
  [/semifinal/i, 'SF'],
  [/final/i, 'Final'],
]

function parseSeriesNote(notes) {
  const headline = (notes || []).map((n) => n.headline).find(Boolean)
  if (!headline) return {}
  const round = ROUND_PATTERNS.find(([re]) => re.test(headline))?.[1]
  const game = Number(headline.match(/game\s*(\d+)/i)?.[1]) || undefined
  return { round, game, note: headline }
}

// The team-schedule feed and the scoreboard feed disagree on broadcast shape:
// schedule uses `media.shortName`, scoreboard uses `names[]`. Accept both.
function broadcastNames(c) {
  const names = (c.broadcasts || []).flatMap((b) => b.names || (b.media ? [b.media.shortName] : []))
  return [...new Set(names.filter(Boolean))]
}

// `forcedType` is for events whose type sits somewhere else: a scoreboard event carries
// it as `season.type`, and its competition `type` is a round code ("RD16"), not a type.
function normalizeEvent(ev, forcedType) {
  const c = ev.competitions?.[0]
  if (!c) return null

  let seasonType = forcedType ?? SEASON_TYPE[ev.seasonType?.id ?? c.type?.id]
  if (!seasonType) return null // drops preseason

  const home = c.competitors.find((t) => t.homeAway === 'home')
  const away = c.competitors.find((t) => t.homeAway === 'away')
  if (!home || !away) return null

  const series = parseSeriesNote(c.notes)
  if (CUP_FINAL.test(series.note || '')) seasonType = 'cup'

  const st = c.status?.type || {}
  const score = st.completed
    ? [Number(home.score?.value ?? home.score), Number(away.score?.value ?? away.score)]
    : undefined
  // Regulation is 4 quarters; anything beyond is overtime. Like the score, only for a
  // completed game: an NFL refresh during a live overtime (November 8, 2026) committed
  // overtime on an unscored game, and its refresh gate failed.
  const otPeriods = st.completed && c.status?.period > 4 ? c.status.period - 4 : undefined

  const venue = c.venue || {}
  const broadcast = broadcastNames(c)

  return {
    id: ev.id,
    // ESPN emits UTC ("2026-07-19T17:00Z"). Kept as an absolute instant so it can be
    // rendered into any IANA zone — same contract as world-cup-viewer's `ko`.
    tip: new Date(ev.date).toISOString(),
    // ... EXCEPT when there is no time to emit. `timeValid: false` means ESPN has only
    // set the DATE, and `tip` is its placeholder for it: midnight ET that day.
    //
    // `pendingSlot` below has flagged this since the start, which hid the gap: a playoff
    // game is a pending slot only while one side is still "TBD". The moment the matchup
    // is decided it becomes a real game and arrives HERE instead — still without a time.
    // That is how the semifinals of 2026-10-11 and 10-14 were committed with a bare
    // 04:00Z tip and rendered as "9:00 PM" on the evening BEFORE, in Mountain time, for
    // games whose own status line still read "TBD".
    timeTbd: c.timeValid === false || undefined,
    seasonType,
    home: home.team.abbreviation,
    away: away.team.abbreviation,
    venue: venue.fullName || null,
    city: venue.address?.city || null,
    state: venue.address?.state || null,
    neutral: c.neutralSite || undefined,
    broadcast: broadcast.length ? broadcast : undefined,
    // Committed results make the app render a complete season with zero requests;
    // the live overlay only has to cover today's games.
    score,
    ot: otPeriods,
    // Postponed games keep their original slot AND get a separate makeup event, so
    // both are in the feed. Flagging lets standings skip the dead one.
    postponed: st.name === 'STATUS_POSTPONED' || undefined,
    canceled: st.name === 'STATUS_CANCELED' || undefined,
    ...series,
  }
}

// A side is a franchise when ESPN gives it a positive id we know. Unset playoff slots
// carry `{ id: '-1', abbreviation: 'TBD' }` instead.
const isRealSide = (t, knownAbbrs) => Number(t.team?.id) > 0 && knownAbbrs.has(t.team?.abbreviation)

// A playoff game with one team known and the other still "TBD". ESPN puts these in the
// advancing team's feed as soon as it wins its series: on 2026-09-30 New York's listed
// five semifinal games against "TBD" (id -1/-2) while Atlanta and Washington were still
// playing for the other spot. The event `name` still names the candidates ("New York
// Liberty at Dream/Mystics"), and `timeValid: false` marks the 04:00Z tip as a
// placeholder for "midnight ET on this date", not a real time.
//
// Keyed `slot`, not `id`, on purpose: every reader of the committed schedule
// (readCommittedGames, guardAgainstShrink, check-schedule.mjs) counts lines that open
// with `{"id"` as games, and these must never be counted as one.
function pendingSlot(ev, side) {
  const c = ev.competitions[0]
  if (SEASON_TYPE[ev.seasonType?.id ?? c.type?.id] !== 'playoffs') return null
  const [awayName, homeName] = (ev.name || '').split(' at ')
  const home = side.homeAway === 'home'
  const { round, game, note } = parseSeriesNote(c.notes)
  return {
    slot: ev.id,
    tip: new Date(ev.date).toISOString(),
    timeTbd: c.timeValid === false || undefined,
    seasonType: 'playoffs',
    home: home ? side.team.abbreviation : null,
    away: home ? null : side.team.abbreviation,
    opponent: (home ? awayName : homeName)?.trim() || 'TBD',
    round,
    game,
    note,
  }
}

// Splits the team-schedule feed into games (both sides real franchises) and pending
// slots (exactly one side real). Before this split the TBD slots went straight into
// GAMES and failed the live suite's known-team check (refresh run 36740376504). Pure,
// for tests.
export function splitTeamFeed(events, knownAbbrs) {
  const games = new Map()
  const pending = new Map()
  for (const ev of events) {
    const sides = ev.competitions?.[0]?.competitors || []
    const real = sides.filter((t) => isRealSide(t, knownAbbrs))
    if (real.length === sides.length) {
      const game = normalizeEvent(ev)
      if (game) games.set(game.id, game)
    } else if (sides.length === 2 && real.length === 1) {
      const slot = pendingSlot(ev, real[0])
      if (slot) pending.set(slot.slot, slot)
    }
  }
  const byTip = (a, b) => a.tip.localeCompare(b.tip)
  return {
    games: [...games.values()].sort((a, b) => byTip(a, b) || a.id.localeCompare(b.id)),
    pending: [...pending.values()].sort((a, b) => byTip(a, b) || a.slot.localeCompare(b.slot)),
  }
}

export async function fetchSchedule(teams, season = SEASON) {
  // 15 team-schedule calls cover the whole season; each game appears twice (once per
  // team), so splitTeamFeed dedupes by event id.
  const results = await mapLimit(teams, CONCURRENCY, async (t) => {
    const seen = []
    for (const type of [2, 3]) {
      // By id, not abbreviation: once ESPN marks a team inactive (Connecticut, 2026-11-01)
      // `/teams/CON/schedule` answers 400 while `/teams/18/schedule` still serves it.
      const d = await getJson(
        `${SITE}/teams/${t.id}/schedule?season=${season}&seasontype=${type}`
      )
      seen.push(...(d.events || []))
    }
    return seen
  })
  return splitTeamFeed(results.flat(), new Set(teams.map((t) => t.abbr)))
}

// The All-Star Game lives on the scoreboard, not in any team's schedule — its
// captain-drafted sides ("Team Spoon", "Team Coop") aren't franchises, so a per-team
// fetch never sees it. Pull the July window (WNBA All-Star is always mid-July) and keep
// the ALL-STAR-type event. Its teams have no logos and ALL-CAPS names, so carry tidy
// display names on the game for the UI, which can't look them up in TEAMS.
const titleCase = (s) => s.toLowerCase().replace(/\b\w/g, (m) => m.toUpperCase())

async function fetchAllStar() {
  const events = await scoreboardSpan(`${SEASON}0701`, `${SEASON}0801`, 100)
  return events
    .filter((ev) => ev.competitions?.[0]?.type?.abbreviation === 'ALLSTAR')
    .map((ev) => {
      const game = normalizeEvent(ev)
      if (!game) return null
      const c = ev.competitions[0]
      const nameOf = (ha) => {
        const t = c.competitors.find((x) => x.homeAway === ha)?.team || {}
        return titleCase(t.displayName || t.shortDisplayName || t.abbreviation || '')
      }
      return { ...game, homeName: nameOf('home'), awayName: nameOf('away') }
    })
    .filter(Boolean)
}

// Basketball has no analogue to enumerating goals — a game has ~65 scoring plays and
// the season has ~20,000, so per-basket events are neither fetchable nor useful. The
// meaningful unit is the QUARTER: a line score says how a game actually went in a way
// a single final score cannot ("won by 8" vs "led by 20 and held on").
//
// Line scores and per-game leaders live only on the scoreboard endpoint, not the
// team-schedule endpoint the rest of this script uses.
const yyyymm = (iso) => iso.slice(0, 7)
const monthRange = (ym) => {
  const [y, m] = ym.split('-').map(Number)
  const last = new Date(Date.UTC(y, m, 0)).getUTCDate()
  return `${y}${String(m).padStart(2, '0')}01-${y}${String(m).padStart(2, '0')}${last}`
}

// ESPN dropped hyphenated date-range scoreboard queries in September 2026: every
// `dates=A-B` now answers HTTP 400 (even a same-day `A-A`), while a single `dates=A`
// still works. Expand a YYYYMMDD span into its individual days and fetch them one at
// a time (concurrently), merged by event id. Iterating in UTC-day steps keeps the
// coverage identical to the range it replaces, with no timezone bucketing to reason about.
const expandDays = (from, to) => {
  const at = (s) => Date.UTC(+s.slice(0, 4), +s.slice(4, 6) - 1, +s.slice(6, 8))
  const out = []
  for (let t = at(from); t <= at(to); t += 86400000) {
    out.push(new Date(t).toISOString().slice(0, 10).replaceAll('-', ''))
  }
  return out
}
async function scoreboardSpan(from, to, limit) {
  const pages = await mapLimit(expandDays(from, to), CONCURRENCY, (day) =>
    getJson(`${SITE}/scoreboard?dates=${day}&limit=${limit}`)
  )
  const byId = new Map()
  for (const d of pages) for (const ev of d.events || []) byId.set(ev.id, ev)
  return [...byId.values()]
}

// Playoff games from the scoreboard. The per-team schedule feed (seasontype=3) stays
// empty for days after ESPN posts the bracket: on 2026-09-25 it returned nothing for
// every team while the scoreboard already listed four first-round Game 1s. So the
// scoreboard is read too, from the last regular-season day through the next seven
// weeks. Slots whose teams are still "TBD" (a Game 2 or 3 with no matchup or time yet)
// are skipped; a later refresh picks them up once ESPN fills them in (the team feed is
// what records them as PENDING). Pure, for tests.
export function playoffsFromScoreboard(events, knownAbbrs) {
  return events
    .filter((ev) => Number(ev.season?.type) === 3)
    .filter((ev) => (ev.competitions?.[0]?.competitors || []).every((t) => isRealSide(t, knownAbbrs)))
    .map((ev) => normalizeEvent(ev, 'playoffs'))
    .filter(Boolean)
}

const ymd = (iso) => iso.slice(0, 10).replaceAll('-', '')

async function fetchPlayoffs(games, teams) {
  const regular = games.filter((g) => g.seasonType === 'regular').map((g) => g.tip).sort()
  if (!regular.length) return []
  const last = regular.at(-1)
  const end = new Date(Date.parse(last) + 49 * 86400000).toISOString()
  const events = await scoreboardSpan(ymd(last), ymd(end), 100)
  return playoffsFromScoreboard(events, new Set(teams.map((t) => t.abbr)))
}

// The three categories ESPN reports per game. "rating" is a composite summary line and
// duplicates the others, so it's dropped.
const LEADER_CATS = ['points', 'rebounds', 'assists']

async function enrichWithBoxScores(games) {
  const months = [...new Set(games.map((g) => yyyymm(g.tip)))].sort()
  const byId = new Map()

  for (const ym of months) {
    const [from, to] = monthRange(ym).split('-')
    const events = await scoreboardSpan(from, to, 400)
    for (const ev of events) {
      const c = ev.competitions?.[0]
      if (!c) continue
      // A live (or stale-cached mid-game) scoreboard snapshot carries a PARTIAL line
      // and provisional leaders; attaching those to a final score fails the
      // line-sums-to-score gate. Only completed events contribute.
      if (!c.status?.type?.completed) continue
      const side = (ha) => c.competitors.find((t) => t.homeAway === ha)
      const home = side('home')
      const away = side('away')
      if (!home || !away) continue

      const line = (t) => (t.linescores || []).map((l) => Number(l.value))
      const hl = line(home)
      const al = line(away)

      const stars = (c.competitors || [])
        .flatMap((t) =>
          (t.leaders || [])
            .filter((l) => LEADER_CATS.includes(l.name))
            .map((l) => {
              const top = l.leaders?.[0]
              if (!top) return null
              return {
                cat: l.name,
                v: top.displayValue,
                who: top.athlete?.shortName || top.athlete?.displayName,
                team: t.team.abbreviation,
              }
            })
        )
        .filter(Boolean)

      byId.set(ev.id, {
        line: hl.length || al.length ? { home: hl, away: al } : undefined,
        stars: stars.length ? stars : undefined,
      })
    }
  }

  let n = 0
  for (const g of games) {
    const extra = byId.get(g.id)
    if (!extra) continue
    if (extra.line) {
      g.line = extra.line
      n++
    }
    if (extra.stars) g.stars = extra.stars
  }
  return n
}

// `score` and `line` come from two different ESPN feeds — the per-team schedule and the
// scoreboard — and for a few minutes after a game ends they disagree: the schedule feed
// calls it completed while the scoreboard snapshot has not caught up, so the game lands
// here with a final score and no quarter breakdown. The line-score test rejects that
// (rightly: a played game without its breakdown is half a result), which throws away the
// ENTIRE refresh over one game that will be complete by the next run. That is what
// happened on 2026-08-29: the 19:15 cron ran seven hours late, at 02:11, landing 35
// minutes after POR@ATL and CON@IND went final; a re-run twelve minutes later fetched
// both with their lines and committed cleanly.
//
// So hold back just that game's result instead of losing the run. The game keeps the
// shape it had before it tipped, exactly as if the refresh had run a few minutes earlier,
// and the next run commits it complete. Nothing a viewer can see gets worse: the discarded
// run never shipped that score either, and now every OTHER game's update ships.
//
// Two bounds keep this from going quiet, which is the failure this pipeline must never
// have:
//   - Only a result this run just learned. A game whose committed snapshot ALREADY has a
//     score has lost a line score it used to have — a real regression, left alone to fail
//     the gate loudly.
//   - Only a result still inside the settling window. Hours after the final whistle the
//     scoreboard is not lagging, it is broken, and that also belongs in a red run.
const SETTLE_WINDOW_MS = 6 * 60 * 60 * 1000

// A simultaneous four-game slate is a normal night; more than that finishing without a
// single line score between them is not a race, it is the scoreboard feed failing.
const MAX_DEFERRED = 4

export function deferUnsettledResults(games, committed, now = Date.now()) {
  const deferred = games.filter(
    (g) =>
      g.score &&
      !g.line &&
      !committed.get(g.id)?.score &&
      now - new Date(g.tip).getTime() <= SETTLE_WINDOW_MS
  )
  if (deferred.length > MAX_DEFERRED)
    throw new Error(
      `${deferred.length} games went final with no line score:\n` +
        deferred.map((g) => `  ${g.tip}  ${g.away} @ ${g.home}`).join('\n') +
        `\n  One or two is the scoreboard feed lagging the schedule feed for a few\n` +
        `  minutes. This many at once is the scoreboard feed itself, so nothing was\n` +
        `  written — re-run once it is answering.`
    )
  for (const g of deferred) {
    // Everything the scoreboard would have carried alongside the line goes with it, so
    // the game reads as one that has not been played rather than a half-filled result.
    delete g.score
    delete g.ot
    delete g.stars
  }
  return deferred
}

// Season stat lines for every qualified player, in a single request. The core-API
// /leaders endpoint returns athletes as $ref links (≈75 extra fetches to resolve
// names); this one inlines name, team, and position, so the app ships leaderboards
// with zero runtime requests. Parsing (mapping each value by the feed's published
// column name rather than by array position) lives in ./leaders.mjs so it can be tested.
export async function fetchLeaders(season = SEASON, teams) {
  const teamList = (await (teams ?? fetchTeams())) || []
  const abbrById = new Map(teamList.map((t) => [String(t.id), t.abbr]))

  const d = await getJson(
    `${WEB}/statistics/byathlete?region=us&lang=en&season=${season}&seasontype=2&limit=300`
  )
  // An off-season answer yields no feed players; the roster walk below still finds anyone
  // with games this season, because the per-athlete rows are filtered by season year.
  if (!servesSeason(d, season))
    console.warn(`  byathlete answered season ${d.requestedSeason.year}, not ${season}; skipping its players`)
  const byId = new Map((servesSeason(d, season) ? parseLeaders(d) : []).map((p) => [String(p.id), p]))

  // byathlete alone is not the league. It answered with 128 of 207 rostered players in
  // 2026 — no Ionescu, Plum, Collier or Sabally — and in 2025 it omitted Angel Reese, the
  // rebounding leader. So walk the rosters and fill in anyone it skipped, from the
  // per-athlete season payload.
  const rosters = await mapLimit(teamList, CONCURRENCY, async (t) =>
    getJson(`${SITE}/teams/${t.id}/roster`).then((r) => ({ team: t, athletes: r.athletes || [] }))
  )
  const missing = []
  for (const { team, athletes } of rosters)
    for (const a of athletes)
      if (!byId.has(String(a.id)))
        missing.push({
          id: String(a.id),
          name: a.displayName,
          short: a.shortName || a.displayName,
          pos: a.position?.abbreviation || null,
          current: team.abbr,
        })
  // Only for the season the snapshot holds: fetch-history calls this for other years.
  if (season === COMMITTED_SEASON)
    missing.push(
      ...committedOffRoster(COMMITTED_PLAYERS, new Set([...byId.keys(), ...missing.map((p) => p.id)]))
    )

  // One request per player, for EVERY player — not just the ones byathlete skipped.
  //
  // The season teams have to come from the splits because byathlete's own `teams` array
  // cannot be trusted: it is season-accurate for 2026 but absent altogether for 2023, where
  // the only club on offer is `teamShortName` — the player's CURRENT one. Taking that at
  // face value badged 2023's scoring leader Jewell Loyd as an Ace when she spent that season
  // a Storm, which is exactly the anachronism these badges exist to avoid.
  const splits = new Map()
  const filled = []
  await mapLimit([...missing, ...byId.values()], CONCURRENCY, async (p) => {
    try {
      const stats = await getJson(
        `${WEB}/athletes/${p.id}/stats?region=us&lang=en&season=${season}`
      )
      const split = parseSeasonTeams(stats, season, abbrById)
      if (split.length) splits.set(String(p.id), split)
      if (!byId.has(String(p.id))) {
        const row = parseAthleteSeason(stats, season, p)
        // No row means no games this season — a roster spot, not a player to rank.
        if (row) filled.push(row)
      }
    } catch (err) {
      // A 404 is not a failure: a rostered player who has never appeared has no stats page
      // at all, and she has no season to rank anyway. Anything else is worth saying out
      // loud — but still must not sink a refresh whose schedule came back clean.
      if (!/HTTP 404/.test(err.message))
        console.warn(`  ! season stats for ${p.name} failed (${err.message})`)
    }
  })
  if (missing.length) console.log(`  +${filled.length} players ESPN's leaders feed omitted`)

  return [...byId.values(), ...filled]
    .map((p) => resolveSeasonTeams(p, splits.get(String(p.id))))
    .filter((p) => p.team && p.gamesPlayed)
    .sort((a, b) => (b.avgPoints ?? 0) - (a.avgPoints ?? 0))
}

// Logos never render larger than ~64px, so pull them through ESPN's image combiner at
// 160px instead of mirroring the 500px originals — ~8KB each rather than ~43KB.
const LOGO_PX = 160
const resized = (url) =>
  `https://a.espncdn.com/combiner/i?img=${encodeURIComponent(new URL(url).pathname)}&w=${LOGO_PX}&h=${LOGO_PX}`

async function mirrorLogos(teams) {
  await mkdir(join(ROOT, 'public/logos'), { recursive: true })
  let n = 0
  let bytes = 0
  // Same retry/backoff as every JSON call: logo mirroring is the last step of a
  // no-human-in-the-loop refresh, and a lone transient `fetch failed` here used to sink
  // the whole run (2026-07-31) after all the data had already been fetched cleanly.
  const grab = async (url) => Buffer.from(await (await fetchRetry(resized(url))).arrayBuffer())
  const put = async (file, buf) => {
    await data.write(join(ROOT, 'public/logos', file), buf)
    n++
    bytes += buf.length
  }
  // Cap concurrency like the schedule fetches — firing every team's logos at once is the
  // burst the CONCURRENCY note above warns against.
  await mapLimit(teams, CONCURRENCY, async (t) => {
    if (!t.logo) return
    const light = await grab(t.logo)
    await put(`${t.slug}.png`, light)
    // Fall back to the light logo when a team has no ESPN "dark" variant (e.g. an
    // expansion or relocated team): the dark theme renders `${slug}-dark.png`, so a
    // missing file shows an invisible logo. A full-colour ball reads fine on dark.
    const dark = t.logoDark ? await grab(t.logoDark) : light
    await put(`${t.slug}-dark.png`, dark)
  })
  return { n, kb: Math.round(bytes / 1024) }
}

const banner = (src) =>
  `// GENERATED by scripts/fetch-schedule.mjs — do not edit by hand.\n` +
  `// Source: ${src}\n\n`

async function main() {
  console.log(`Fetching ${SEASON} WNBA teams…`)
  const teams = await fetchTeams()
  console.log(`  ${teams.length} teams`)
  guardAgainstRosterChange(teams)

  console.log('Fetching schedules…')
  const { games, pending: slots } = await fetchSchedule(teams)
  const allStar = await fetchAllStar()
  // The team feeds win where both have a game; the scoreboard only adds what they lack.
  const have = new Set(games.map((g) => g.id))
  const playoffs = (await fetchPlayoffs(games, teams)).filter((g) => !have.has(g.id))
  if (allStar.length || playoffs.length) {
    games.push(...allStar, ...playoffs)
    games.sort((a, b) => a.tip.localeCompare(b.tip) || a.id.localeCompare(b.id))
  }
  const counts = games.reduce((a, g) => ({ ...a, [g.seasonType]: (a[g.seasonType] || 0) + 1 }), {})
  console.log(`  ${games.length} games`, counts)
  // A slot the scoreboard already filled in is a game now, not a placeholder.
  const scheduled = new Set(games.map((g) => g.id))
  const pending = slots.filter((p) => !scheduled.has(p.slot))
  if (pending.length) console.log(`  ${pending.length} playoff slot(s) still waiting on an opponent`)

  // Must run before the schedule is written — these enrich `games` in place.
  const committed = await readCommittedGames('src/data/schedule.js')
  const restored = keepKnownBroadcasts(games, committed)
  if (restored) console.log(`  kept ${restored} broadcast listing(s) the feed dropped`)

  console.log('Fetching line scores…')
  console.log(`  ${await enrichWithBoxScores(games)} games with quarter breakdowns`)

  const deferred = deferUnsettledResults(games, committed)
  for (const g of deferred)
    console.log(`  holding ${g.away} @ ${g.home} until its line score lands`)

  // Nothing is written until every guard has passed: a rejected run that had already
  // rewritten teams.js would leave a gutted roster on disk for the next local run to
  // trip over. CI never commits it (the job dies first), but a developer's checkout does.
  await guardAgainstShrink(games, 'src/data/schedule.js', 'the schedule')

  // Logos are keyed by slug and resolved at render time from /logos/, so the committed
  // data carries no absolute ESPN URLs.
  const teamData = teams.map(({ logo, logoDark, ...t }) => t)
  const former = formerTeams(COMMITTED_TEAMS, committedTeams.FORMER_TEAMS ?? [], teamData)

  await data.write(
    join(ROOT, 'src/data/teams.js'),
    banner(`${SITE}/teams`) +
      `export const SEASON = ${SEASON}\n\n` +
      `export const TEAMS = ${JSON.stringify(teamData, null, 2)}\n\n` +
      `// Franchises no longer in the league, for the seasons in the archive that had them.\n` +
      `// Not in TEAMS or ALL_ABBRS, so the current season never tables them.\n` +
      `export const FORMER_TEAMS = ${JSON.stringify(former, null, 2)}\n\n` +
      `export const TEAM_BY_ABBR = Object.fromEntries([...FORMER_TEAMS, ...TEAMS].map((t) => [t.abbr, t]))\n\n` +
      `export const ALL_ABBRS = TEAMS.map((t) => t.abbr)\n`
  )

  await data.write(
    join(ROOT, 'src/data/schedule.js'),
    banner(`${SITE}/teams/{abbr}/schedule?season=${SEASON}`) +
      `export const GAMES = [\n` +
      games.map((g) => `  ${JSON.stringify(g)},`).join('\n') +
      `\n]\n\n` +
      `// Playoff games with one team set and the other still to be decided. Kept out of\n` +
      `// GAMES so standings, the bracket, and the game dialog only ever see real matchups.\n` +
      `export const PENDING = [\n` +
      pending.map((p) => `  ${JSON.stringify(p)},`).join('\n') +
      `\n]\n\n` +
      `export const SEASON_TYPES = ['regular', 'allstar', 'playoffs']\n\n` +
      `export const PLAYOFF_ROUNDS = { R1: 'First Round', SF: 'Semifinals', Final: 'WNBA Finals' }\n\n` +
      `// Best-of length per round, for series progress rendering.\n` +
      `export const SERIES_LENGTH = { R1: 3, SF: 5, Final: 7 }\n`
  )

  console.log('Fetching player stats…')
  const leaders = await fetchLeaders(SEASON, teams)
  console.log(`  ${leaders.length} qualified players`)

  await data.write(
    join(ROOT, 'src/data/leaders.js'),
    banner(`${WEB}/statistics/byathlete?season=${SEASON}&seasontype=2`) +
      `// Season averages for every qualified player. Regenerated with the schedule,\n` +
      `// so leaderboards are a build-time concern rather than a runtime fetch.\n` +
      `export const PLAYERS = [\n` +
      leaders.map((p) => `  ${JSON.stringify(p)},`).join('\n') +
      `\n]\n`
  )

  if (WITH_LOGOS) {
    console.log('Mirroring logos…')
    const { n, kb } = await mirrorLogos(teams)
    console.log(`  ${n} files, ${kb} KB → public/logos/`)
  }

  console.log(
    data.stampedAt
      ? `  data changed; stamped src/data/meta.js ${data.stampedAt}`
      : '  no data changed; src/data/meta.js left as is'
  )

  console.log('Done.')
}

// Only run the generator when invoked directly — fetch-history.mjs imports its fetchers.
if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  main().catch((err) => {
    console.error(`\nfetch-schedule failed:\n${err.message}`)
    process.exit(1)
  })
}
