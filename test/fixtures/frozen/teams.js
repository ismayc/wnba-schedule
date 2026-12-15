// A FROZEN copy of src/data/teams.js as committed on September 4, 2026 (2d87089). The
// refresh workflow rewrites the live module, so under vitest every import of it resolves
// here instead; see the frozenData plugin in vite.config.js. Never regenerated. The LIVE
// module has its own gate in test/live/.

export const SEASON = 2026

export const TEAMS = [
  {
    "id": "20",
    "abbr": "ATL",
    "slug": "atl",
    "name": "Dream",
    "location": "Atlanta",
    "displayName": "Atlanta Dream",
    "color": "#e31837",
    "altColor": "#5091cc"
  },
  {
    "id": "19",
    "abbr": "CHI",
    "slug": "chi",
    "name": "Sky",
    "location": "Chicago",
    "displayName": "Chicago Sky",
    "color": "#5091cd",
    "altColor": "#ffd520"
  },
  {
    "id": "18",
    "abbr": "CON",
    "slug": "con",
    "name": "Sun",
    "location": "Connecticut",
    "displayName": "Connecticut Sun",
    "color": "#f05023",
    "altColor": "#0a2240"
  },
  {
    "id": "3",
    "abbr": "DAL",
    "slug": "dal",
    "name": "Wings",
    "location": "Dallas",
    "displayName": "Dallas Wings",
    "color": "#002b5c",
    "altColor": "#c4d600"
  },
  {
    "id": "129689",
    "abbr": "GS",
    "slug": "gs",
    "name": "Valkyries",
    "location": "Golden State",
    "displayName": "Golden State Valkyries",
    "color": "#b38fcf",
    "altColor": "#000000"
  },
  {
    "id": "5",
    "abbr": "IND",
    "slug": "ind",
    "name": "Fever",
    "location": "Indiana",
    "displayName": "Indiana Fever",
    "color": "#002d62",
    "altColor": "#e03a3e"
  },
  {
    "id": "17",
    "abbr": "LV",
    "slug": "lv",
    "name": "Aces",
    "location": "Las Vegas",
    "displayName": "Las Vegas Aces",
    "color": "#a7a8aa",
    "altColor": "#000000"
  },
  {
    "id": "6",
    "abbr": "LA",
    "slug": "la",
    "name": "Sparks",
    "location": "Los Angeles",
    "displayName": "Los Angeles Sparks",
    "color": "#552583",
    "altColor": "#fdb927"
  },
  {
    "id": "8",
    "abbr": "MIN",
    "slug": "min",
    "name": "Lynx",
    "location": "Minnesota",
    "displayName": "Minnesota Lynx",
    "color": "#266092",
    "altColor": "#79bc43"
  },
  {
    "id": "9",
    "abbr": "NY",
    "slug": "ny",
    "name": "Liberty",
    "location": "New York",
    "displayName": "New York Liberty",
    "color": "#86cebc",
    "altColor": "#000000"
  },
  {
    "id": "11",
    "abbr": "PHX",
    "slug": "phx",
    "name": "Mercury",
    "location": "Phoenix",
    "displayName": "Phoenix Mercury",
    "color": "#3c286e",
    "altColor": "#fa4b0a"
  },
  {
    "id": "132052",
    "abbr": "POR",
    "slug": "por",
    "name": "Fire",
    "location": "Portland",
    "displayName": "Portland Fire",
    "color": "#cee5eb",
    "altColor": "#000000"
  },
  {
    "id": "14",
    "abbr": "SEA",
    "slug": "sea",
    "name": "Storm",
    "location": "Seattle",
    "displayName": "Seattle Storm",
    "color": "#2c5235",
    "altColor": "#fee11a"
  },
  {
    "id": "131935",
    "abbr": "TOR",
    "slug": "tor",
    "name": "Tempo",
    "location": "Toronto",
    "displayName": "Toronto Tempo",
    "color": "#33476D",
    "altColor": "#7B1B38"
  },
  {
    "id": "16",
    "abbr": "WSH",
    "slug": "wsh",
    "name": "Mystics",
    "location": "Washington",
    "displayName": "Washington Mystics",
    "color": "#e03a3e",
    "altColor": "#002b5c"
  }
]

export const FORMER_TEAMS = []

export const TEAM_BY_ABBR = Object.fromEntries([...FORMER_TEAMS, ...TEAMS].map((t) => [t.abbr, t]))

export const ALL_ABBRS = TEAMS.map((t) => t.abbr)
