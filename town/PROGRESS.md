# Live town: progress (delete when the branch is merged)

**Done:** the town and its growing road, people's own residents and orders, ideas, full log, saved copies,
replays, sound, the owner's design in three dimensions (`town/world`), all its panels, the way in from the home page, tests.

**Decided:** Convex, not Supabase. The twelve on Main Street stay, and no others are generated. People pick names, signs and orders from lists;
only ideas are typed. Without a model, an idea is read with words the town knows. Copies are saved every 30
minutes and just before a release, so new stories never change the past. The page works the town out and draws it itself (`town/live/engine.ts`).

**Models:** Amazon Bedrock, at most $1 a day for the town and $1.50 for reels (`convex/spending.ts`). `npx convex run --prod spending:leftToday` shows what is left.

**Waiting on the owner:** the word to release, and `AWS_BEARER_TOKEN_BEDROCK` on the production backend, without which the release is refused.

**Release:** the branch sits on top of `main`, so `git push origin oddtown-live:main` releases it. Do it while no reel is being made.
Rehearsed on 2026-12-25 from a clean copy: installs, tests, backend types and the site's build, all but the deploy itself.
The render machines stay as they are, and the database only gains tables. Afterwards, look at `/live`, send an idea, and check that
`townCopies` has a row within half an hour. To undo it, put the previous deployment back on Vercel; the old site ignores the new tables.
To take something down: `npx convex run --prod town/copies:takeDown '{"eventId":"…"}'` for an idea, `town/residents:evict '{"id":"…"}'` for a resident.

**Next:** a real phone; three days running untouched on the real server; first real viewers and the honest
score (`town/viewers:visitsOn`); blind comparison; the public stream.

**Known limits:** about 300 ideas a day are written by a model, the rest are read with words the town knows. `RULES` in `town/src/scenes/index.ts` must be
raised by hand when the way the town runs changes.
