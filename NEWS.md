# NEWS

A dated changelog for The WNBA Schedule. Each heading is a calendar
day; bullet points capture every change made that day (features, fixes,
data/source updates, deployment). Newest day on top.

## 2026-12-15

- **The viewer is on the 2027 season.** The schedule has 375 regular-season games, from May 7, 2027. The Houston Comets join the Eastern Conference in place of the Connecticut Sun, whom ESPN retired on November 1, 2026. Player stats are empty until the season tips off.
- **The History tab has the 2026 season.** Golden State won the title 4-3 over Atlanta, in the first Game 7 of a WNBA Finals. The archive now holds 2022 to 2026.
- **Connecticut stays in the archive.** A franchise that leaves the league now moves to a list of former teams, so the seasons that had it keep its name and logo. Without this, the History tab crashed on 2022 to 2026, where Connecticut has games.
- **Finished seasons keep the data first committed for them.** The archive script fetched every season again each time, and ESPN's answers about old seasons had changed: a 2025 steals leader fell off the board, and retired players lost their positions. Only a new season is fetched now; `--refetch` rebuilds them all.
- **The link preview says 2027, and it can be made again.** The card was a hand-made image with the year in it. `scripts/make-og-image.mjs` now draws it with the season from the committed data.

- **The season rollover can draft its PR again.** The league published the 2027 schedule (375 games), and the first real run of the rollover step failed with "games is not iterable". Since September 30, 2026, the schedule fetch returns games and undecided playoff slots separately, and the history script still expected a plain list. A rehearsal showed a second failure behind it: the roster guard refused 2027 because the Houston Comets replace the Connecticut Sun. The rollover step now allows a roster change, and the draft PR asks for a check of the team list.

## 2026-11-27

- **The injury report stays on the Matchup tab while a game is live.** The report showed only for a team's next unplayed game, and a live score counted as played, so the report went away at tip-off. A live game now still counts as next; a final game still hides the report. The same rule hid the NBA viewer's injury report during the Knicks and Heat game on November 27, 2026, so the fix came here too.

## 2026-11-10

- **The refresh runs again after ESPN retired the Connecticut Sun.** On November 1, 2026, ESPN marked Connecticut (id 18) inactive and took it off its current team list, as its 2027 season lists the Houston Comets in that place. The 2026 season still has all 15 teams, but the refresh kept only teams on the current list, so the roster guard refused every run for 9 days ("the team list changed from 15 teams to 14. gone: CON"; issue #8). A team in the season's conferences that is not on the current list now comes from its own team record. Team schedules are fetched by team id, because ESPN answers 400 for an inactive team's abbreviation.
- **Players who are on no roster today stay in the leaderboards.** ESPN also emptied Connecticut's roster, so 6 players who spent 2026 there (Brittney Griner among them) dropped out of the player list. A player in the committed list whom no roster and no leaders feed turns up is now looked up again by id, and the row is rebuilt from that player's live season stats.

## 2026-11-08

- **The clock rehearsal in CI runs its seven dates in parallel.** It ran them one after another, which made that job take 10 minutes. Each date is now its own job, with the same dates, the same command, and the same coverage gate, as in the NBA viewer since September 29, 2026.
- **A refresh during a live overtime no longer marks overtime on an unfinished game.** Overtime was set from the period number while the score waited for the final, so a refresh that ran during an overtime game committed an overtime mark with no score. Overtime now waits for the final too. Found when the NFL viewer's refresh gate failed on a live overtime game on November 8, 2026.

## 2026-11-07

- **The README is up to date again.** It now says the refresh commits to `main` instead of opening a PR, that Netlify builds through its own GitHub integration, and that leaders cover 9 categories, and it covers spoiler-free mode, Channel TBA, and the `webcal://` subscription.

## 2026-11-02

- **An unannounced channel now says "Channel TBA".** ESPN lists no channel until a few days before a game, and the card and game detail used to show nothing. Only games still to come get the tag.
- **No more sideways page scroll on a phone.** The leaders tables and team panel rosters now stay inside the screen. The scoring-margin labels also clear their bars on a small laptop, and the schedule's time column has room for any kickoff time.

## 2026-11-01

- **Fubo now counts ESPN games.** Fubo has carried ESPN in every plan since 2020, but
  the Fubo matcher had left it out since the app was built, so a Fubo subscriber saw
  every ESPN game as on no service. Same fix as the NBA viewer.

## 2026-10-31

- **Spoiler-free brackets no longer show how long a series ran.** Every series now shows
  its full row of hollow game dots, and the next-game line is hidden, since both say
  whether a series is over. The games are still on the schedule.
- **Spoiler-free mode keeps only the tipoff alert.** Lead-change, close-finish, and final alerts say who leads,
  how close it is, or who won, so with scores hidden only the tipoff alert shows.
- **A close finish in overtime now says "in overtime".** The close-finish alert now says
  "in the fourth quarter" in regulation and "in overtime" after it.
- **The playoff bracket hides results in spoiler-free mode.** It shows no scores or
  series wins, no winner or loser styling, and no champion, and a slot that a team
  won its way into stays empty until scores are shown. The circular bracket
  fills no inner ring.

## 2026-10-29

- **Spoiler-free mode no longer gives away overtime** (reported on the NFL sibling as
  issue #1). With scores hidden, a final still read "Final/OT", which says the game was
  tied after regulation. Finals now read only "Final" on the game cards. A live game
  reads only "LIVE" on the card and the next-game banner, since an "OT" badge (or a "Q4"
  badge that later changes) tells the same story; the badge tooltip drops ESPN's clock
  too. The game popout already hid all of this until "Reveal score".

## 2026-10-20

- **A new season's stats can no longer show last season's leaders.** On the NBA
  sibling's opening night, ESPN's player-stats feed answered season 2027 with the
  2025-26 board, flagged only in `requestedSeason.year`. The WNBA fetcher now skips the
  feed's players when it names a different season (the roster walk still adds anyone with
  games this season), and the League leaders card says "No player stats yet this season"
  when the board is empty. No change to today's data: the 2026 feed answers 2026.

## 2026-10-03

- **A failed issue call no longer turns a fresh data-freshness run red.** At 21:47 UTC
  today the Premier League sibling's monitor found a fetch 0h old, then its lookup of the stale-data issue got a
  GitHub 504, and the bare `gh issue list` call ended the step red. The lookup now gets
  3 tries. On a fresh run, a lookup or close that still fails leaves a warning and the
  run stays green; the next run closes any leftover issue. On a stale run, the run stays
  red but files nothing when the lookup failed, since filing blind could duplicate an
  open issue. `test/guards.test.js` pins both: no issue call runs bare, and the
  lookup-failed exit comes before the issue is filed.

## 2026-09-30

- **`npm run check:schedule` no longer reports the All-Star Game as removed.** The game
  is a deliberate one-off for this season, fetched from the scoreboard, and no team feed
  lists it, so the check flagged it on every run and exited 1. It now skips All-Star
  games and reports a match.
- **Fixed the red refresh caused by semifinal games against "TBD".** Once New York won
  its first-round series, ESPN listed its five semifinal games in the Liberty's team
  feed with the opponent "TBD" (team id -1 or -2). `fetchSchedule` passed them straight
  into `GAMES`, so the live suite's known-team check failed and the game dialog crashed
  on the missing team (refresh run 36740376504, issue #7). The scoreboard path already
  skipped these slots; the team-feed path now does too, through one shared
  `isRealSide` check. `scripts/check-schedule.mjs` skips them as well, so it no longer
  reports them as new games.
- **Playoff games waiting on an opponent now show on the schedule.** They are written
  to a new `PENDING` export in `src/data/schedule.js`, kept out of `GAMES` so standings,
  the bracket, and the game dialog never see a half-set matchup. The schedule board
  shows each one as an inert card: "Liberty @ Dream/Mystics winner", using ESPN's own
  label for the series that decides it, and "Time TBD" while ESPN has set only the
  date. That date is read in Eastern time, since ESPN's placeholder is midnight ET and
  would land a day early in Pacific time. The team, "My teams", phase, when, and search
  filters all apply; "On my services" hides them until a broadcast is listed. When
  ESPN fills in the opponent, the game moves into `GAMES` under the same event id.
  Pending rows are keyed `slot` rather than `id` so the scripts that count committed
  games by `{"id"` lines never count them.

## 2026-09-29

- **The footer now shows when the committed data last changed.** It reads "Data as of
  Sep 28, 4:49 PM" in the selected time zone, next to the live poll's time, now labeled
  "Live scores checked" so the two are distinguishable. The old "Updated" time only said
  when the browser last reached ESPN, which stays fresh even when the refresh pipeline
  has stalled and the schedule, results, and leaders are days old. The stamp lives in
  `src/data/meta.js`, and `scripts/fetch-schedule.mjs` rewrites it only when a data file
  or a logo actually changes (`scripts/lib/stamp.mjs` compares each output to what is on
  disk), so a refresh with nothing new still produces no diff, no commit, and no deploy.
  Tests read a frozen stamp, and a missing or unparseable stamp shows nothing rather than
  a wrong date.
- **The data-freshness monitor now says "unknown" when it cannot read the run history.**
  Before, a GitHub API outage that failed every listing call looked the same as a dead
  pipeline: the run went red and filed "Refresh has not landed for days", a claim
  nothing supported. Now, when every listing call fails in all 4 reads, the run still
  goes red, so a monitor that has lost its access cannot go quiet for good, but with
  its own message, and it files and closes no issue. A history that reads fine and
  holds no successful fetch is still stale and still files the issue.
  `test/guards.test.js` pins the order: the unknown exit comes before the issue is filed.
- **Two schedule filter tests no longer depend on the calendar.** The clock rehearsal
  on today's push failed at October 2, 2026: `filter panel > narrows the schedule as you
  type a scoped query` and `followed team filter > shows the My teams chip and narrows
  the schedule when toggled` both reported `expected 7 to be less than 3`. Both read the
  frozen September 4 board at the real clock. On October 2 the default window holds one
  game day (September 25, three games), and a team that did not play that day falls
  back to its final seven games, so filtering showed more games, not fewer. Every other
  day from September 29 to October 7 passed, so the suite would have been red for one
  day with nothing committed. Both tests now pin the clock to September 4, the board's
  own day. The app's behavior is unchanged.
- **The data-freshness monitor no longer goes red on one bad read of the run history.**
  The NBA sibling's monitor failed at 13:18 UTC today and filed an issue reporting a
  207 hour old fetch, while its Refresh was healthy. GitHub's runs listing had returned
  an incomplete list, one that stopped eight days short and skipped weeks before that,
  and the same URL returned the correct list under a minute later. This monitor is the
  identical file, so it gets the same change. It now merges two listings on every read
  (the workflow's own and the repo-wide one), repeats a stale-looking read up to 4
  times a minute apart, and judges the newest heartbeat seen in any read. A healthy run
  still makes one read and does not wait. A truly stale pipeline still goes red and
  files the issue, about three minutes later than before. `test/guards.test.js` pins
  the repeat, the newest-heartbeat rule, and the two listings. Proven on the NBA repo
  first, on real CI: a normal run stayed green on one read, and a run forced stale
  with a zero threshold went red after 4 reads and filed the issue.

## 2026-09-26

- **The new-season watch rides out ESPN 502 bursts.** Today's daily run failed
  because one of the roughly 200 scoreboard days it probes answered HTTP 502 five
  times in a row, which is the whole default retry budget (about 15 seconds of
  backoff). The refresh two minutes later succeeded and the re-run was green, so it
  was an ESPN blip, not a bug. `scripts/check-new-season.mjs` now gives each day 8
  tries (about two minutes of backoff), since nothing waits on this job and a slow
  answer beats a red one. A real outage still fails the run. A guard in
  `test/guards.test.js` pins the budget so a port or cleanup cannot drop it back to
  the default.

## 2026-09-25

- **Playoff games now reach the schedule.** ESPN posted the first round
  (NY @ MIN, IND @ LV, WSH @ ATL, DAL @ GS, from Sunday), but two refreshes committed
  no playoff games. The fetch read playoffs only from the per-team schedule feed
  (`seasontype=3`), which is still empty for every team while ESPN's scoreboard already
  lists the games. `scripts/fetch-schedule.mjs` now also reads the scoreboard from the
  last regular-season day through the next seven weeks. A scoreboard event keeps its
  season type on `season.type`, and its competition `type` is a round code ("RD16"),
  so the normal parser would have dropped every one. Those games are now read as
  playoffs explicitly. Slots with "TBD" teams (a Game 2 or 3 not yet scheduled) are
  skipped until a later refresh finds them filled in. This run adds 7 games: four Game
  1s and three Game 2s. The team feeds still win for any game both sources have.
  Tests are in `test/playoffs-feed.test.js`.

## 2026-09-23

- **Tapping a Scenarios percentage now opens its breakdown right under that team's
  row.** The breakdown used to render below the whole grid. On a phone that was off
  screen, so a tap looked like it did nothing (on an iPhone 13 the panel started 37px
  below the screen for NY, the 8th row, and further down for higher rows). It now opens
  as a row directly beneath the tapped team.

- **Ties of three or more teams are now handled correctly all season.** The
  win-count method runs whenever more than 12 games are left. It had two flaws, and
  both went wrong about one time in five on random test boards:
  - **Worst-finish bound.** It counted a won season series as winning any tie with
    that rival. That only holds for two teams. With three or more tied, the whole
    group's head-to-head decides, so it could promise a finish better than possible.
    It now counts the series only when no third team can end on the same record.
  - **Clinch check.** It assumed each rival does worst by the team when it wins all of
    its games against teams outside the race. With ties, a rival that loses can land
    exactly level and pull the team into a three- or four-way tie it loses. Example:
    LA was marked clinched, but two rivals losing ties ATL, CHI, CON and LA at 9-11,
    and step 2 puts LA 9th. The check now tries every remaining game involving a
    rival both ways. The team's own games still count as losses, since a team's win
    can never lower its finish. It also no longer uses step 1 when any tied team never
    played the others, because the official chain skips that step in that case.
  - **Tests.** On 250 random boards, the bounds, clinches and eliminations are checked
    against the exact enumeration. The new tests fail on the old code. The worst
    timing on the real season is 14 ms.

- **A tapped Scenarios cell now lists exactly which results produce it.** Before, it
  showed only the results every outcome in that cell shared. Now it splits the cell
  into the fewest non-overlapping combinations it can, each with its outcome count, so
  the counts add up to the cell's total. For example, the Liberty are the 8 seed in 80
  of 128 outcomes: "ATL beats NY" (64), or "NY beats ATL + DAL beats SEA + WSH beats
  CHI" (16). Games not listed can go either way. Tapping a line picks those results.
  After six lines, the rest are summed up. This replaces the "Pick the required
  results" and "Show one way it happens" buttons. `combinations` in
  `src/utils/scenarios.js` splits on the most lopsided game, then merges pieces that
  differ in one result. A test expands every piece back into outcomes on every cell of
  a board, checking each outcome appears exactly once.

- **The Regular Season table now agrees with Scenarios.** Its Finish column bounded each
  team by wins and losses only, so it still gave GS a finish of 1 to 3 after MIN
  clinched: GS's only way to 32 wins ties MIN, and MIN won the season series 3-1. The
  Scenarios tab (full tiebreak chain) already had GS at 2 or 3. Once 12 or fewer games
  are left, the race used by Regular Season, Stats, and the team panel now comes from
  the same enumeration as Scenarios (`playoffRaceExact` in `src/utils/scenarios.js`).
  Clinched, eliminated, and the magic number follow from it. For this purpose a picked
  game's margin is unbounded, so point differential never rules a finish out.
- **The old worst-case bound could also be wrong the other way.** It treated a won
  season series as settling any tie, but a tie of three or more teams is decided by the
  whole group's head-to-head records. A test board shows it promising LV no worse than
  3rd when a four-way tie at 11-3 puts LV 4th in every outcome. The exact window
  replaces it, and brute force confirms every finish it allows.
  Earlier in the season, with more games left, the win-bound method still applies as
  before.
- **Data refreshed by hand** at 10:30 UTC, after the 09:15 scheduled refresh had not
  started. It adds last night's five finals, including MIN's loss at IND and GS's loss
  at POR.

## 2026-09-22 (latest)

- **Every row of the Scenarios grid now adds up to 100%.** Each cell was rounded on its
  own, so ATL showed 13 + 75 + 13 = 101%, and NY and DAL were at 101% too. The counts
  underneath were right; only the display rounding drifted. A row now uses the
  largest-remainder method: each cell takes its floor, and the missing points go to the
  largest fractional parts (the bigger count, then the better seed, breaks a tie). ATL's
  two 12.5% seeds now show 13% and 12%. A share that rounds to 0 still reads "<1%". Any
  outcome marked * is left out, because its seed depends on the final margins.

## 2026-09-22 (later)

- **The Scenarios grid draws the playoff line.** A dashed rule runs across the grid
  after the eighth team (teams are ordered by average finish), labeled like the Regular
  Season table's cut, and down the grid between seed 8 and Out.
- **Eliminated reads as eliminated.** A team out in every outcome used to show a ✓ in
  its Out cell, which read like an achievement. It now shows an ✕ in the loss color, its
  row dims, and its name carries the ✕ badge from the Regular Season table. A team in the
  top 8 in every outcome gets the ✓ badge. Both follow your picks, and both badges hide at
  phone width, where the dimmed row and the ✕ cell carry it. The team buttons announce
  "clinched" or "eliminated" to screen readers.

## 2026-09-22

- **New Scenarios tab: how every playoff seed can still happen.** With two days of the
  regular season left, the tab lists every open game as a pair of toggles (tap a team to
  pick it, tap again to leave the game open). Every combination of the open games is
  played out under the same official tiebreak chain the Regular Season table uses, and a
  grid shows the share of outcomes that lands each team in each seed, 1 through 8 or
  out. Tapping a cell names the results every one of those outcomes needs ("NY beats
  ATL"), with buttons to pick those results or to jump to one complete season that gets
  there. Once every game is picked, the tab shows the exact seeding, how each tie was
  broken, and the first-round pairings. "Favorites win" and "Clear picks" are one tap
  each. The grid reports a share of possible outcomes, not a win probability.
- **Tiebreakers checked end to end.** The chain in `standings.js` was re-read against
  wnba.com's published procedure (head-to-head record, record vs .500-or-better teams,
  head-to-head point differential, overall point differential, restart from step 1 on
  any multi-team elimination), and it matches. Every outcome in the grid now records
  which of those steps placed the team, and a tapped cell lists them ("head-to-head
  record: in 960 of 1,728").
- **Margins are handled, not assumed.** A picked game has no score, but steps 3 and 4
  are point differential. The first version booked picks as one-point wins and only
  flagged a margin-decided order. Now each tied group that reaches step 3 (its members
  are fixed by who wins alone) is re-checked against every margin a picked game could
  finish by, from 1 point to the season's biggest win (48, PHX at LV, July 11). A team
  that could land on either side of a rival gets every seed the block spans. The grid
  marks those outcomes with `*` and keeps them apart from certain ones. A fully picked
  season shows such a seed as a range ("5–6").
- **Verified by brute force.** Every one of the 4,096 remaining 2026 outcomes was scored
  with random and extreme margins and run through the real `seedings()`: 245,760 seed
  placements, none outside the reported range, and one-point margins reproduce the
  engine's order exactly. None of this season's remaining tiebreaks can actually be
  decided by a picked margin, so the live grid shows no `*` today. 1,050 random
  synthetic leagues built to force close ties (19 million placements) found no miss
  either. That run caught a real bug in a draft: a split where step 3 came out level
  and step 4 decided was not being re-checked. `test/scenarios.test.js` now checks
  every margin 1..M of every picked game on a board where margins genuinely reorder
  teams.
- **Engine.** `src/utils/scenarios.js` enumerates up to 12 open games (4,096 seasons,
  about a quarter of a second with the margin checks). With more open games the tab asks for a few picks first.
  It ranks each hypothetical table with the new `rankTable` in `standings.js`, which
  `seedings` now uses too. `resolveTiedGroup` takes an optional trace of which step
  broke each tie. The real standings are unchanged, and the existing standings tests
  pass as before.
- Tests: `test/scenarios.test.js` (engine), `test/scenariosview.cov.test.jsx` (view),
  plus the URL round trip, an App mount, and the live smoke render of the new tab. The
  gate stays at 100% on all four measures.

## 2026-09-18 (later)

- **Player names in the Game leaders block are no longer cut on a phone.** The two teams
  were fixed halves, which left a name 81px on a phone, so anything past about 12
  characters ended in an ellipsis ("B. Laney-Hamilton" needs 103px, "S. Gilgeous-Alexander"
  125px), about 1 leader row in 20. The teams now sit side by side only
  when each half can be 220px (the desktop pop-out) and stack otherwise, and a row is a
  wrapping flex line in which the name is never truncated. Found on the NFL viewer, where
  long stat lines made it severe, and fixed the same way across the family. CSS only.
  Checked in the browser on the WNBA viewer from 320px to 900px.
- **A refresh can no longer move the coverage gate, by construction.** The fix below
  covered one branch; the class was still open, because 16 of 60 test files imported the
  live data modules and `src/utils/stats.js` reads the player table directly, so any
  render of the Stats view read whoever led the league that day. A plugin in
  `vite.config.js` now resolves every import of `src/data/schedule.js`, `leaders.js`, and
  `teams.js` (the three modules the refresh rewrites) to a frozen September 4 stand-in in
  `test/fixtures/frozen/`, matching on the resolved path so the importer does not matter.
  Proven by emptying all three live modules and running the full gate: 684 tests, still
  100% on all four measures.
- **The refresh gate is now a live suite, not the coverage gate.** `npm run test:data`
  runs `test/live/` against the real modules with no coverage threshold: the schedule
  integrity checks (moved from `test/schedule.test.js`), invariants on the player table
  and the derived standings, a parity check that the frozen stand-ins export what the
  live modules export, and a smoke render of all seven views, every game dialog, and
  every team panel, scanned for `NaN`, `undefined`, `Invalid Date`, and 1969. It runs in
  about 6 seconds against about 3 minutes for the old gate. Proven to have teeth: a null
  tip and a string-valued stat planted in the live data failed six tests.
- **Only invariants went into the live suite.** Several of the old live-data assertions
  were facts about this season (the top seed is a West team, the leader has a winning
  record, more than 50 players qualify). Those stay in the main suite, where the frozen
  board makes them permanent. In a refresh gate each one is a future false alarm. The
  Sun at Fever regression is a 2026 event id, so it now runs only while the live board
  is 2026 and cannot block the first refresh after rollover.
- **CI runs both.** The `test` job runs the live suite against the committed data after
  the coverage gate, and `Gate against the next refresh` runs it against freshly fetched
  data. Five new guards in `test/guards.test.js` keep the arrangement from eroding:
  imports of the live paths must receive the frozen objects (by identity), every module
  the fetch script writes must have a stand-in, the two suites must stay separate, the
  refresh must gate on the live suite, and no live test may import a fixture.

## 2026-09-18

- **Fixed a red refresh gate: the trade arrow on the leaders board was covered by luck.**
  `StatsView.jsx` line 114 draws the arrow between the clubs of a player traded midseason,
  and no test rendered it on purpose. It was exercised only while a traded player sat in
  the live PPG top ten, and exactly one did (Kelsey Plum, LA then PHX). The afternoon
  refresh moved her off the board, branch coverage fell to 99.94%, and the gate correctly
  refused to commit the data (run 35398009311, issue #5). Nothing wrong shipped; the site
  served the morning snapshot. `test/statsview.cov.test.jsx` now renders `Leaders` with a
  synthetic one-club row and a synthetic traded row, so both sides of the branch are
  covered whoever leads the league. Verified by fetching the same fresh data locally and
  running the full gate: 100% on all four measures.

## 2026-09-16

- **Fixed the squished "Next up" rows in a team's Standings pop-out.** The `.drill`
  lists not wrapped in a clickable `.drill-row` (TeamPanel's "Next up" and GameDetail's
  season series) placed their cells straight into a non-flex `<li>`, so the fixed-width
  date column and the right-aligned kickoff time both no-opped and the row squished to
  inline text. A scoped CSS rule, `.drill li:not(:has(> .drill-row))`, now gives an
  unwrapped row the same flex layout as a wrapped one, and a `.drill-team` class
  truncates a long opponent name. Family-wide fix (NFL, NBA, WNBA) so new viewers
  inherit it; CSS-only.

## 2026-09-10

- **Fixed: the game-detail popup could not be closed on mobile.** The modal was sized and
  centered with `100vh`, which on iOS Safari is the large viewport (as if the toolbars were
  hidden), so its top, and the close button with it, sat behind the address bar out of
  reach. The overlay and modal now size with `100dvh` (the visible viewport height),
  falling back to `100vh` on browsers without `dvh`.

## 2026-09-06

- **The playoff table is derived once now, not once per consumer.** Candidate 4 from the
  architecture review, though the review overstated one half and missed the half that
  costs something. `StandingsView` and `StatsView` are mutually exclusive views, so they
  never both ran, and since all callers use the same function they could never disagree.
  What was real: `TeamPanel` computed the table in an unguarded memo while App renders it
  unconditionally, so **every live poll ran the full tiebreaker chain for a modal that was
  closed**. The `if (!abbr || !row) return null` guard sits below the hooks, and the
  `upcoming` memo four lines further down has always guarded on `abbr`. Measured per call
  on the committed board: 3.04ms (NBA), 1.83ms (NFL), 0.37ms (WNBA).
- **New `test/standings-derived-once.test.jsx`** counts calls into the standings module
  and asserts the solver runs once on first paint, that a mounted-but-closed panel
  contributes nothing, and that switching views adds no second run. Verified it fails
  against the old memo.
- **Every league fact now lives in one file, `src/config/league.js`.** The two ESPN URL
  grammars, the storage prefix, the period vocabulary, the live-overlay window, the `.ics`
  identity, the deploy host and the locale were inline literals across seven files; 17
  files now import one module. The pattern comes from `the-nfl-schedule`, the only sibling
  that already had it, and this repo is the third of ten to get it. Behavior is unchanged:
  all 674 existing tests passed untouched.
- **`App.jsx` had ten inline `localStorage` literals spelling out `wnba:` by hand.** They
  are one `const NS = LEAGUE.storageKey` now. That costs something worth naming:
  `guards.test.js` finds storage keys with a single-quoted-literal regex, so those ten
  were most of what it could see here. `index.html` keeps its literal, guards checks that
  against the family registry, and the new `test/chrome-identity.test.js` chains the
  config to `index.html`, so the guarantee holds end to end.
- **Two ESPN grammars, not one.** `site.web.api` spells this league `basketball/wnba`;
  `sports.core.api` spells it `basketball/leagues/wnba`. Deriving the second from the first
  would couple two URL shapes ESPN changes independently, so both are explicit fields.
- Nothing needed correcting here. Unlike the scaffolded siblings, this repo is the origin
  of the basketball lineage rather than a copy of one.
- **Box scores are built for a phone now.** Three changes, all below 560px and none of
  them touching the desktop table. The four columns that answer "who played well"
  (MIN, PTS, REB, AST) show by default, which fits with no sideways scroll at all, and
  **More stats** brings the other nine back for anyone who wants the splits. The column
  labels stay pinned while the rows scroll under them. And when the table does scroll
  sideways, a soft shadow appears at whichever edge has more table beyond it. Ported
  from the FIBA viewer, where it was built and measured first; the one thing that had
  to differ here is that the scroll wrapper gets its own class, because `.table-scroll`
  is shared with the standings and history tables.
- **A red refresh now says which of three things it means.** Fourteen days of Refresh
  data failures across the family sorted into a fetch that did not land (ESPN 5xx, or a
  guard correctly refusing bad data; the site is fine), a red gate (a test asserted a
  season state the data moved past; the site is stale), and a push race. All three used
  to send the same email. The fetch now retries the whole run three times, five then ten
  minutes apart, and a fetch that still fails is a warning on a green job rather than a
  failure, unless no data has landed for 72 hours, in which case one issue opens. A red
  gate stays red but files one deduped issue naming the failing tests. Both issues close
  themselves on the next successful commit. Proven on the NFL viewer first.
- **Two rehearsals now run in CI on every push.** `Gate against the next refresh` fetches
  what the next refresh would fetch and runs the coverage gate against it, at the keyboard
  instead of on the cron. `Rehearse the clock` runs the suite at seven future instants
  with the data untouched, using the meta repo's tool. Both go red on the run and neither
  blocks the deploy, so a calendar rollover cannot hold a hotfix hostage.

## 2026-09-05 (later)

- **The visual identity is now the family's results-board system.** The old look was a set
  of defaults rather than decisions: rounded cards floating on a radial gradient, one
  accent spent equally on a filter chip and a live badge, and system-ui at a single width.
  Built first in the FIBA sibling and rolled out here.
- **Type.** One family, Archivo, loaded as a variable font on both axes and used at two
  extremes: expanded and heavy for every numeral and heading, normal for text. All figures
  are tabular, so columns line up.
- **Rows, not cards.** A day is a block: a band naming the day over a rule, then its games
  as ruled rows sharing one left edge, each led by a scoreboard rail carrying the tip-off
  in the viewer's own timezone.
- **Color is information again.** This league's hue stays as the accent and is spent only
  on what is happening now. A structural blue carries day bands. The view switch became
  tabs on the masthead rule, and a grab-bag of corner radii became one.

## 2026-09-05

- **The coverage gate was already dipping below 100% today.** `WeekView.jsx` lines 63 and
  140 went uncovered partway through the day, with no commit behind it. `test/week.test.jsx`
  rendered the LIVE board at the real clock and asserted things about "the games in the
  current week", so which branches it reached depended on what was on the calendar that
  afternoon. This morning's refresh passed the same gate a few hours earlier.
- **Freezing a board is only half the job; the clock has to be pinned too.** Yesterday's
  `test/fixtures/season-2026.js` fixed the data half for nine files. `week.test.jsx` had
  never been switched over, and `whenfilter.cov.test.jsx` had the frozen board but not a
  pinned clock, so which bucket a game falls in still moved with the calendar: it would
  have failed from **September 26**, the day after the last regular-season game.
- **Found by rehearsal.** A harness shifts `Date` to a chosen instant and runs the full
  coverage gate with the committed schedule untouched. `week.test.jsx` failed on
  **September 6**, one day out.
- **Both files now pin the clock**, `week.test.jsx` to the day its fixture was frozen and
  `whenfilter.cov.test.jsx` to the instant its own unit tests already used. Re-rehearsed
  green at six dates from September 2026 through June 2028.
- **One assertion was corrected rather than weakened.** With the clock pinned near the
  All-Star break, the All-Star card is on screen; it is a deliberate early return in
  `GameCard` with its own markup and no `state-` class, so the state assertions now skip
  it, and a new check proves the loop still iterates over real games.

## 2026-09-04

- **The suite no longer needs the season to still be running.** The FIBA viewer's
  tournament started today and its refresh went red on the first data change: 48 tests,
  all of them really asserting "nothing has been played yet". Sweeping the family for the
  same shape turned up the mirror image here. Scoring the 35 remaining games and running
  the gate broke **16 tests across 9 files**. The last regular-season game is September
  25, and the playoff fixtures are not published until the seeding is known, so a window
  with nothing unplayed on the board is coming, and after the Finals it lasts until the
  2027 schedule lands.
- None of it was an app bug. App deliberately stops polling once every game is final
  (the `seasonOver` gate, which has its own tests both ways), so with a fully played
  board the poll-count assertions, the live-overlay toasts, the "Next up" lists, the
  Upcoming filter and every `GAMES.find((g) => !g.score)` pick fail together.
- **`test/fixtures/season-2026.js`** is the fix: the September 4 board frozen exactly as
  committed, 298 played and 35 to come, never regenerated. Nine test files read it
  instead of the live schedule; the four that mount App `vi.mock` the module, since App
  reads the committed board directly. The live board keeps its own gate in
  `schedule.test.js`, which is what a refresh still has to satisfy.
- **A countdown branch was being covered by accident.** `GameDetail`'s "in 1d 0h" line
  renders only while the tip is ahead, and it was reached because some other test
  happened to open a game that was in the future on the day the suite ran. Moving to a
  frozen board dried it up and dropped branches to 99.94%. It now has its own test with a
  pinned clock and a literal game, asserting the text, in the same style as the All-Star
  card countdown in `render.test.jsx`.
- Verified by running the full coverage gate against the real committed data and against
  a simulated fully played season: 673 tests and 100% coverage both ways.

## 2026-08-30

- **Production is now checked after every deploy.** Nothing in this repo ever fetched an
  absolute production URL: the build, the tests and CI all work on local files, so a host
  that was never created, a URL quietly pointing at a sibling app's site, or a broken
  calendar feed were invisible to the whole gate. A new `smoke` job runs
  `scripts/smoke-prod.mjs` after the deploy and checks the deployed site itself: every
  link-preview tag present and answering 200, the social image actually an image rather
  than the single-page-app catch-all, `coverage.json` readable, and the calendar feed real
  iCalendar with events in it. It reports rather than blocks, because Netlify publishes on
  its own trigger and a red run can just mean "not published yet".
- **The calendar function is inside the coverage gate now.** `coverage.include` was
  `src/**`, so the `webcal://` subscription endpoint, real shipped code that a
  subscriber's calendar hits directly, was measured by nothing while the badge read
  100%. It is now covered, and at 100% like everything else.
- It had **no tests at all** before today. The new ones cover what actually matters
  there: that the endpoint still serves a valid calendar when the live feed is
  unreachable, rather than failing the whole subscription.
- **Test files run one at a time now (`fileParallelism: false`).** Vitest's v8 provider
  merges each worker's coverage after the run, and with files in parallel that merge
  races. It has surfaced in this family three separate ways, all the same fault: a crash
  reading a departed worker's temp file, an unstable percentage between identical runs,
  and a function reported uncovered while its own test demonstrably exercises it. Three
  repos already had this fix; all twelve do now, and the family audit asserts it so the
  claim cannot quietly stop being true. The cost is real on a many-core laptop (35s
  against 132s on the largest suite) and close to nothing on a 2-core CI runner, where
  the parallel run was already CPU-bound. CI is where the flake actually bit.

## 2026-08-29

- **Repo-level guards now run in the test suite.** New `test/guards.test.js`, ported from
  the FIBA viewer, which was the only repo that had one. It pins the invariants that have
  already broken a viewer in this family. The ESPN host must be `site.web.api` everywhere it
  appears: `site.api` serves the same routes but 403s on a browser User-Agent with no CORS
  headers, so it reads as healthy from curl while every deployed page loses live scores. The
  data scripts must import only Node built-ins and in-repo source, because they run in CI
  with no `npm install` of the app dependencies. Every localStorage key must carry this
  app's `wnba:` prefix and never a sibling's, because the hub and all eleven viewers are
  served from one origin and therefore share localStorage. Finally, the generated data files
  must keep their do-not-edit banner, since a hand edit to one is silently reverted by the
  next refresh run. Each guard was checked by reintroducing the bug it describes and
  confirming it fails.
- **Fixed: a concurrent push to main threw away the whole nightly refresh.** The refresh
  job checks main out, spends about two minutes rebuilding the schedule, players and logos
  from ESPN, tests the result, then pushes. The push was a bare `git push`, so if anything
  else landed on main in that window it died with `! [rejected] main -> main (fetch first)`
  and the freshly fetched data was discarded until the next scheduled run. That is exactly
  what happened at 21:46 UTC today, when a hand push landed one second ahead of it. The
  step now rebases its single data commit onto whatever arrived and retries, up to three
  times. Verified against a local simulation of the race: with the old step the refresh is
  lost, with the new one the data and the concurrent commit both survive. A genuine content
  conflict still fails the run rather than force-pushing over someone's work.
- **The test suite now pins its timezone, so `npm test` works without a `TZ=UTC` prefix.**
  Nothing pinned the zone, so the suite ran in whatever zone the machine was in. CI's
  runners sit in UTC and the tests were written against that, so CI was always fine, but a
  local run in a US zone failed on any assertion about a day heading or what counts as
  "today" until you remembered to type `TZ=UTC` in front of it. `vite.config.js` now sets
  `env: { TZ: 'UTC' }`, which is exactly what CI has always done: the full suite passes at
  100% locally in an ambient MST with no prefix. A new guard in `test/guards.test.js`
  asserts both that the pin is in the config and that it took effect in the running
  process, since a dropped pin is invisible on an already-UTC CI runner. Verified by
  deleting the pin and watching both assertions fail. Four repos in the family already had
  a pin, each set to the zone its own content needs; these eight were the ones without.

## 2026-08-27

- **The refresh now ignores teams that are not WNBA franchises.** ESPN's team list for a
  season is not a franchise list: it also carries the exhibition clubs a league's teams
  are scheduled to play. The NBA sibling's 2026-27 list picked up "LON", the London
  Lions, a British Basketball League side with a single preseason game on file, which
  would have landed in the data as an extra team with no logo and a broken color, sitting
  in the team picker with zero games. A franchise is a team ESPN places in a conference,
  so that is now the test, taken from the core API's group membership. Nothing is
  filtered here today: verified against the live feed, the WNBA's two conferences yield
  exactly the 15 committed franchises, and the full 333-game season fetches unchanged.
  This is preventive, and it keeps the three schedule viewers reading the same way.

## 2026-08-26

- **The refresh now checks the team list before it fetches anything else.** ESPN broke
  the NBA sibling today: its 2026-27 team list dropped from 30 teams to 13, and grew a
  "LON" (the London Lions, a preseason exhibition opponent, not a franchise). That was
  caught only downstream, by the schedule shrink guard, and only by luck: the shrink
  guard is a floor at 90%, because postponed games legitimately disappear, so losing two
  teams would have cleared it and quietly published a roster missing two franchises. A
  franchise list does not work that way, so it is now compared exactly against what is
  committed, and any difference stops the run and names the teams that came and went.
  The WNBA is actively expanding, so `--allow-roster-change` is the override for the one
  run that lands a new franchise.
- **A rejected refresh no longer leaves a gutted `teams.js` behind.** The roster file was
  written before the schedule guard ran, so a run the guard stopped had already
  overwritten it on disk. Nothing is written now until every guard has passed.
- No app or data changes: verified against the live feed, which still returns all 15
  teams and the full 333-game season.

## 2026-08-16

- **The data refresh is unblocked.** Every run since yesterday evening had failed
  with `HTTP 403`, leaving the site a day stale mid-season. The cause was not the
  runner's IP, as first assumed, but the *host*: ESPN's edge blocks
  `site.api.espn.com` for requests from datacenter IPs, so an unattended refresh
  403s while the same URL answers fine from a home connection. Its sibling
  `site.web.api.espn.com` serves the identical `apis/site/v2` routes with no such
  block — verified payload-for-payload on every route the refresh calls — so the
  data scripts now fetch from there. The two missed games from 08-15 are back in,
  with line scores and leaders.
- The app itself is unchanged; only the build-time scripts moved host. The live
  in-page score overlay was never affected, because it runs from your own browser
  rather than a datacenter.

- **The new-season watch can no longer report success while it fails.** Its check
  step piped the script through `tee`, and the exit status of a pipe is the last
  command's — `tee` always succeeds — so when the script crashed the run still went
  green, the outputs came back empty, and every step behind them skipped quietly.
  Today's outage was hiding there. The step now runs under `pipefail`.

## 2026-08-15

- **My services now covers local & regional channels.** A game on a market feed
  (Fox 12 Plus, KOMO-TV, MNMT, an RSN) could never count as watchable: only
  national networks were matched, because carriage of a local station depends on
  where you live. The picker now has a collapsible "Local & regional channels"
  shelf listing all 26 feeds this season's games name, grouped by the team each
  one follows, so you check the ones your own provider actually carries. They
  then drive the 📺 badge and the "On my services" filter exactly like a national
  service. In Portland, adding Fox 12 Plus takes the Fire from 20 of 44 games
  watchable on YouTube TV alone to 43 of 44.
- The shelf is built from the committed schedule rather than a hand-kept list, so
  a feed ESPN starts (or stops) naming appears (or disappears) on the next data
  refresh, and a saved pick for a vanished channel is dropped on load.

## 2026-08-14

- **A New season watch now guards the rollover.** Ported from nba-schedule
  after its 2026-27 release: a daily workflow asks ESPN whether the NEXT
  season (committed season + 1) has been published; the day it lands it files
  a one-time issue and drafts the mechanical half of the rollover as a draft
  PR. The detector was re-derived for this league and verified against the
  live scoreboard (the current season detects as complete; the next reports
  not-yet). The season-<label> branch it creates must never be deleted — its
  existence is the once-per-season guard.

- **The default schedule now folds the far future behind "Later games".** With a
  freshly-rolled-over season nothing is in the past, so the default view renders
  the entire upcoming season on load — heavy on a phone, and slow enough to time
  out CI's app tests on the NBA sibling. It now shows the last week of results
  plus the next fortnight of game-days, with the rest behind a "Later games"
  toggle that mirrors "Earlier games" (count badge included). Counted in
  game-days, so a pre-season landing shows the fortnight around opening day
  rather than an empty window (ported from nba-schedule).

- **A PR branch can no longer cancel main's CI or deploy.** The whole CI
  workflow (pull-request runs included) and the refresh workflow shared one
  static `pages` concurrency group; GitHub keeps one running + one pending run
  per group and each new arrival cancels the previous pending one, so a busy PR
  branch could kill main's queued runs — this bit the NBA viewer during its
  2026-08-13 rollover PR. CI now groups per ref, the refresh has its own group,
  and only the Pages deploy keeps a shared job-level `pages` lock (ported from
  nba-schedule).

- **The refresh now defaults to the committed season, not the calendar.** The
  fetch script derived its default season from today's date; the NBA viewer
  showed (2026-08-13) that the morning after a rollover this re-fetches the
  ARCHIVED season over the freshly committed one — growth, so the shrink guard
  waves it through, and only the coverage gate stops the site reverting a whole
  season. The default is now `SEASON` from `src/data/teams.js`: the bot
  refreshes whatever season the site is committed to, and only a rollover moves
  that target.

## 2026-08-11

- **The leaders data was missing a third of the league.** ESPN's `byathlete`
  feed — the sole source for every leaderboard, team roster panel and player
  pop-out — answered with **128 of 207 rostered players**, and the omissions
  were not fringe: no Sabrina Ionescu (21 games), Kelsey Plum (16), Napheesa
  Collier or Satou Sabally. It is inconsistent season to season, too: the 2025
  feed drops **Angel Reese, who led the WNBA in rebounding that year**, so the
  archived 2025 rebounding board named the wrong leader outright.

  The universe is now built from the rosters as well: anyone `byathlete` skips
  is rebuilt from `/athletes/{id}/stats`, which is the richer payload anyway —
  integer season totals (so an average is computed at full precision rather than
  read back from a rounded one), the double-double and triple-double counts, and
  the per-team splits. 201 players now, and 2025's rebounding leader is Angel
  Reese as it should always have been.

- **League leaders now use the WNBA's published qualification minimums.** The
  per-game boards ranked anyone with a stat line, and the percentage boards
  qualified on attempts per game. The real rule — published at
  basketball-reference.com/about/wnba_rate_stat_req.html, and *not* the NBA's —
  takes either leg: **20 games or the season total** (400 PTS / 200 TRB / 100 AST
  / 35 STL / 35 BLK), and **85 made field goals** for FG%, **20 made threes** for
  3P%. Each is scaled by how much of the season has been played, so a board in
  June ranks who has been available instead of sitting empty.

  Against Basketball-Reference's current 2026 board, points, rebounds, assists
  and blocks now match exactly. Steals differs at #10 only in how a 1.5-vs-1.5
  display tie is ordered, and there our arithmetic is right (48 steals in 31
  games beats 40 in 26). The percentage boards deliberately differ in-season:
  BBRef applies the made-shot minimums unscaled, which would leave FG% empty
  through May. They converge once a season is complete.

- **Leaders show the team(s) a player actually played for that season**, oldest
  first, with the games alongside each. This could not simply reuse the NBA's
  approach: ESPN's `teams` array is season-accurate for 2026 but **absent
  entirely for 2023**, leaving only the player's *current* club — which badged
  2023's scoring leader Jewell Loyd as an Ace when she spent that season a Storm.
  Season membership is therefore resolved from the per-team splits for every
  player, not just the ones who moved. Archived History boards carry the field
  and show badges for the first time.

- **Per-game averages are shown at two decimals and sorted at four.** One decimal
  manufactured ties that then broke alphabetically; the hidden digits are never
  displayed and exist only so a pair reading the same still sorts correctly.

## 2026-08-10

- **The refresh gate is now CI's own gate.** The twice-daily refresh ran plain
  `npm test` before committing, but a bot push triggers no CI — so refreshed
  data could break the 100% coverage invariant invisibly until the next human
  push (exactly what happened with the WNBA race engine this morning). The
  refresh workflow now runs the same coverage command CI runs.
- **The ESPN fetch layer is now vendored, not copy-pasted.** The hardened
  transport (5 retries with exponential backoff + jitter, retry only on
  5xx/429/network errors, a 6-request concurrency cap) previously lived as an
  inline copy in each data script; it now lives in `scripts/lib/fetch.mjs`,
  vendored byte-for-byte from the canonical copy in `sports-viewer-meta`
  (which diffs every repo's copy via `check-fetch-sync`). No behavior change
  to the refresh pipeline.

## 2026-08-09

- **Live window anchors on the Eastern day.** The scoreboard poll's three-day
  window was computed in UTC, but ESPN buckets `dates=` by the US-Eastern day —
  every US evening the window slid to {today, +1, +2} and dropped yesterday's
  finals from the overlay. The window now converts each offset to its Eastern
  day.
- **Refresh no longer attaches mid-game line scores.** Today's refresh run
  failed its test gate when the scoreboard's month query served a mid-game
  snapshot: a partial line (and provisional star leaders) attached to a game
  whose final score came from the fresher team-schedule feed. The box-score
  enrichment now skips events the scoreboard doesn't mark completed.
- **Live scores no longer count as final.** The live overlay's provisional
  score was being banked everywhere a result matters: standings absorbed
  halftime leads, the bracket could crown a series winner mid-game, the race
  engine treated an in-progress head-to-head as settled, and — worst — the
  season's last game going live read as "season over" and killed the live
  polling exactly when it mattered. Every consumer now requires
  score-and-not-live (the soccer viewers' provisional-score convention), so
  nothing counts until the game is actually final.
- **Sharper clinch math: banked ties + a late-season scenario engine.** The ✓
  no longer vanishes when a chaser can merely TIE a team's lose-out floor: a
  finished, won season series settles that tie (head-to-head is step 1), so it
  stops counting — the Lynx case that surfaced today. And once the remaining
  coupled schedule is small enough to enumerate, a scenario engine checks every
  outcome, seeing what independent bounds can't: chasers who still play each
  other can't all win out. Elimination stays purely arithmetic — a ✕ never
  rests on an assumption.

## 2026-08-08

- **Official tiebreakers + Finish column.** Seeding now applies the league's
  published tiebreak procedure exactly (verified against the wnba.com standings
  footnote for 2026): head-to-head record, then record vs .500-or-better teams,
  then head-to-head point differential, then overall point differential — with
  the official multi-team rule that a shrunken tie restarts from step one. The
  league table also gained a **Finish** column: the final seeds still
  arithmetically open to each team (a lone gold number = seed locked).
- **Standings legend.** The Regular Season tab now spells out its markers below
  the table — ✓ clinched a playoff spot (top-8 guaranteed), ✕ eliminated (row
  dims), ★ a followed team — instead of relying on hover-only tooltips.
- **Condensed view strip.** Once the tab nav scrolls out of view, a slim fixed
  strip pins to the top showing the current view; tapping it drops down the
  full tab set, so switching views never means scrolling back to the top.
  The sticky filter bar and month jump-bar offset beneath it, and jump/landing scrolls reserve for its height.
  Rolled out family-wide.
- **Changelog started.** Earlier history lives in the git log.
