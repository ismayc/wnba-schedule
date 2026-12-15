// A franchise that leaves ESPN's current lists while its season stands. On 2026-11-01 ESPN
// marked the Connecticut Sun (id 18) inactive, dropped it from `/teams`, and emptied its
// roster, as the 2027 season lists the Houston Comets (id 4) instead. The refresh then
// refused every run for nine days ("the team list changed from 15 teams to 14. gone:
// CON"), and once that was fixed, six CON-only players fell out of the leaderboards.

import { describe, it, expect } from 'vitest'
import { splitFranchises, formerTeams } from '../scripts/lib/franchises.mjs'
import { committedOffRoster } from '../scripts/leaders.mjs'

const team = (id, abbreviation) => ({ id, abbreviation })

describe('splitFranchises', () => {
  // The 2026 conferences, as ESPN served them on 2026-11-10: CON (18) is still in one.
  const season2026 = new Set(['3', '5', '6', '8', '9', '11', '14', '16', '17', '18', '19', '20', '129689', '131935', '132052'])
  // The current /teams list that day: 14 teams, no CON.
  const current = [...season2026].filter((id) => id !== '18').map((id) => team(id, `T${id}`))

  it('reports a season franchise missing from the current list, to fetch by id', () => {
    const { teams, dropped, missing } = splitFranchises(current, season2026)
    expect(teams).toHaveLength(14)
    expect(dropped).toEqual([])
    expect(missing).toEqual(['18'])
  })

  it('drops an exhibition club no conference holds (the NBA sibling\'s LON)', () => {
    const listed = [...current, team('18', 'CON'), team('134478', 'LON')]
    const { teams, dropped, missing } = splitFranchises(listed, season2026)
    expect(teams.map((t) => t.id).sort()).toEqual([...season2026].sort())
    expect(dropped.map((t) => t.abbreviation)).toEqual(['LON'])
    expect(missing).toEqual([])
  })

  it('passes the list through when conference membership is unavailable', () => {
    expect(splitFranchises(current, new Set())).toEqual({ teams: current, dropped: [], missing: [] })
  })

  it('ignores an id the group feed failed to parse', () => {
    expect(splitFranchises(current, new Set([...season2026, undefined])).missing).toEqual(['18'])
  })

  it('lists missing ids in numeric order', () => {
    expect(splitFranchises([], new Set(['20', '4', '132052'])).missing).toEqual(['4', '20', '132052'])
  })
})

describe('committedOffRoster', () => {
  const griner = {
    id: '2490553', name: 'Brittney Griner', short: 'B. Griner', pos: 'C',
    teams: [{ abbr: 'CON', gp: 18 }], team: 'CON',
  }
  const morrow = {
    id: '4684384', name: 'Aneesah Morrow', short: 'A. Morrow', pos: 'F',
    teams: [{ abbr: 'CON', gp: 20 }, { abbr: 'TOR', gp: 7 }],
  }

  it('returns committed players this run did not find, keyed for a stats lookup', () => {
    expect(committedOffRoster([griner, morrow], new Set(['4684384']))).toEqual([
      { id: '2490553', name: 'Brittney Griner', short: 'B. Griner', pos: 'C', current: 'CON' },
    ])
  })

  it('returns nobody when every committed player was found', () => {
    expect(committedOffRoster([griner, morrow], new Set(['2490553', '4684384']))).toEqual([])
  })

  it('falls back to the last team, the full name, and null fields', () => {
    expect(committedOffRoster([morrow], new Set())[0].current).toBe('TOR')
    expect(committedOffRoster([{ id: 7, name: 'X' }], new Set())).toEqual([
      { id: '7', name: 'X', short: 'X', pos: null, current: null },
    ])
  })
})

describe('formerTeams', () => {
  const t = (abbr, displayName) => ({ abbr, displayName })
  const con = t('CON', 'Connecticut Sun')
  const hou = t('HOU', 'Houston Comets')
  const lv = t('LV', 'Las Vegas Aces')

  it('keeps a franchise the new season no longer has (the 2027 rollover: CON out, HOU in)', () => {
    expect(formerTeams([con, lv], [], [hou, lv])).toEqual([con])
  })

  it('carries earlier former franchises forward through an ordinary refresh', () => {
    expect(formerTeams([hou, lv], [con], [hou, lv])).toEqual([con])
  })

  it('drops a franchise that is current again', () => {
    expect(formerTeams([hou, lv], [con], [con, hou, lv])).toEqual([])
  })

  it('sorts by display name and lists each abbreviation once', () => {
    const sea = t('SEA', 'Seattle Storm')
    expect(formerTeams([sea, con], [con], [lv]).map((x) => x.abbr)).toEqual(['CON', 'SEA'])
  })
})
