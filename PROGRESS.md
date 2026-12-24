# Overnight progress (delete once merged)

Started 2026-12-24. Everything stays uncommitted: a push to `main` is a production release and needs the owner's yes.

## Done
- Baseline before any change: 116 tests pass, types and lint clean.

- Features, cost and website research. Website phase 1 (errors, loading, saving, player, access) is being built.

- Backend audit: late reports could undo newer state, anonymous visitors could use up everyone's scripts, no delete or cancel. Being rebuilt in convex/.

- Reel quality research. Captions, sound, impacts, opening, ending, framing and covers are being built in render/src.

- Backend rebuilt in convex/ (202 tests passed at hand-over): numbered tries, one action per round of 8 machines, kept work, split reviews, upkeep cron, abuse limits, delete, cancel, progress, card.
- Website built and connected: progress, link previews, first view from the server, delete, stop, delete everything, allowance, honest waits.

- Reel engine built (captions, mix, ending, landings, opening, entrances, covers) and its covers connected to the backend.
- README written, PLAN.md updated. Backend, engine and website are with three reviewers who did not write them.

- Backend review: seven faults found, all fixed with tests (free tries covering bigger ones, busy storage losing the voice, joining not stopped, mixed images, a drawn reel failing).

- Engine review: all faults fixed. The backend now also works out a reel's ending again when a review changes its shots. The camera no longer chases a thing thrown at nobody.
- Website review: nine of ten fixed and checked against the development backend. Left alone: with storage blocked but cookies allowed, a visitor's reel does not follow them through sign-in.
- One real reel in each of the six styles, and two from a deliberately awkward story, made on development. Seconds from start to finish: Flat Storybook 65, Paper Blocks 74, Voxel World 221, Cartoon 3D 260, Blocky Toon 455; Toy Diorama needed the longer time limit it now has.

- Render savings and a cleaner video file are in, with a ceiling on the data rate. Development runs on image `reel-render-e4ee4d9a5b2b`. Drawing speeds in `convex/drawing.ts` come from real reels.
- README's local recipe and a production build were run in a clean copy.
- One idea through the real writer: it works, but three of the four Gemini models were used up for the day, and the last one wrote a weak, factually wrong script.

## Still to check
- On the dev deployment: the cron runs, and a real review by the model fits the default runtime (it needs a real Gemini key there).
- Test reels on development are named "Overnight test" and wait for the owner's yes to be deleted.
- `watch` still returns empty `chunks` and `previews` for pages opened before the release. Delete that line one release later.
- Release with nothing in the studio, so no reel is caught halfway.

## Decisions
- Anonymous scripts from before tonight are left alone; only new ones expire after 90 days.
- Owner, 2026-12-24: a reel may cost up to $0.50 to $1 on Daytona if the quality gain justifies it. CPU savings are now spent on picture quality first.
- Covers: render side first, connected to convex/ after the backend work lands.
- One backend action watches a whole round of machines, instead of one waiting action per machine.
- Schema changes are additive only, so production needs no migration.
- The 200 credits are most likely Daytona's. Estimated at about $0.04 a reel there; the tighter limits are Gemini's free key and Convex's free compute (actions waiting on machines).
- Not building: public gallery, landscape crops, translation, cast carried between reels.
- Site agent owns app/, components/, lib/; backend work owns convex/; render work owns render/.
- Edits that were already uncommitted at the start are kept as they were.

## Next
- The owner's yes to commit and push. Release with nothing in the studio.
