// The archive step of the season rollover, run against a stubbed ESPN. It had no test, and
// it runs once a year, so when fetchSchedule began returning { games, pending } (2026-09-30)
// nothing noticed that fetch-history still read a bare array until the first real rollover
// failed on 2026-12-15 with "games is not iterable".

import { describe, it, expect, vi, afterEach } from 'vitest'
import { fetchSeason, archiveSeasons } from '../scripts/fetch-history.mjs'

const LV = { id: '17', abbr: 'LV' }
const PHX = { id: '11', abbr: 'PHX' }

const side = (homeAway, t, score, winner) => ({
  homeAway,
  winner,
  score: { value: score, displayValue: String(score) },
  team: { id: t.id, abbreviation: t.abbr, displayName: t.abbr },
})

const event = (id, date, type, [home, hs], [away, as], headline) => ({
  id,
  date,
  seasonType: { id: String(type) },
  competitions: [
    {
      id,
      date,
      type: { id: '1' },
      notes: headline ? [{ type: 'event', headline }] : [],
      venue: { fullName: 'Arena', address: { city: 'City', state: 'ST' } },
      status: { period: 4, type: { state: 'post', completed: true, name: 'STATUS_FINAL' } },
      competitors: [side('home', home, hs, hs > as), side('away', away, as, as > hs)],
    },
  ],
})

const REGULAR = [event('1', '2025-05-17T19:00Z', 2, [LV, 90], [PHX, 80])]
const FINALS = [1, 2, 3, 4].map((n) =>
  event(`f${n}`, `2025-10-0${n}T19:00Z`, 3, [LV, 90], [PHX, 80], `WNBA Finals - Game ${n}`)
)

const answer = (url) => {
  if (url.includes('/schedule?')) return { events: url.includes('seasontype=3') ? FINALS : REGULAR }
  if (/\/teams(\?|$)/.test(url)) return { sports: [{ leagues: [{ teams: [] }] }] }
  return {}
}

afterEach(() => vi.unstubAllGlobals())

describe('fetchSeason', () => {
  it('fetches a season and summarises it, from the shape fetchSchedule returns', async () => {
    vi.spyOn(console, 'warn').mockImplementation(() => {})
    vi.spyOn(console, 'log').mockImplementation(() => {})
    vi.stubGlobal('fetch', async (url) => new Response(JSON.stringify(answer(String(url)))))

    const { games, season } = await fetchSeason([LV, PHX], 2025)

    // Both teams' feeds list every game; each must be kept once.
    expect(games).toHaveLength(5)
    expect(season.games).toHaveLength(4)
    expect(season.totals.played).toBe(1)
    expect(season.lengths).toEqual({ Final: 7 })
    expect(season.standings.map((r) => [r.abbr, r.w, r.l])).toEqual([['LV', 1, 0], ['PHX', 0, 1]])
  })
})

describe('archiveSeasons', () => {
  const quiet = () => {
    vi.spyOn(console, 'warn').mockImplementation(() => {})
    vi.spyOn(console, 'log').mockImplementation(() => {})
  }

  it('keeps a committed season as committed and fetches only the new one', async () => {
    quiet()
    const fetched = []
    vi.stubGlobal('fetch', async (url) => {
      fetched.push(String(url))
      return new Response(JSON.stringify(answer(String(url))))
    })
    const committed2024 = { year: 2024, champion: 'NY', note: 'as committed' }

    const seasons = await archiveSeasons([LV, PHX], [2025, 2024], [committed2024])

    // The stub has a Finals and no earlier rounds, so the bracket names no champion and
    // the fetched 2025 is left out. What counts here is what was fetched.
    expect(seasons).toEqual([committed2024])
    expect(seasons[0]).toBe(committed2024)
    expect(fetched.some((u) => u.includes('season=2024'))).toBe(false)
    expect(fetched.some((u) => u.includes('season=2025'))).toBe(true)
  })

  it('fetches a committed season again with refetch, and leaves it out with no champion', async () => {
    quiet()
    const fetched = []
    vi.stubGlobal('fetch', async (url) => {
      fetched.push(String(url))
      return new Response(JSON.stringify(answer(String(url))))
    })
    const seasons = await archiveSeasons([LV, PHX], [2025], [{ year: 2025 }], { refetch: true })
    expect(fetched.some((u) => u.includes('season=2025'))).toBe(true)
    expect(seasons).toEqual([])
  })
})
