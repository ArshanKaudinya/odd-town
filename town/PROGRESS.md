# Live town: progress (delete when the branch is merged)

**Done:** the town and its growing road, people's own residents and orders, ideas, full log, saved copies,
replays, sound, the owner's design in three dimensions (`town/world`), all its panels, the way in from the home page, tests.

**Decided:** Convex, not Supabase. The twelve on Main Street stay, and no others are generated. People pick names, signs and orders from lists;
only ideas are typed. Without a model, an idea is read with words the town knows. Copies are saved every 30
minutes and just before a release, so new stories never change the past. The page works the town out and draws it itself (`town/live/engine.ts`).

**Waiting on the owner:** a paid model key with a daily cap, the word to release.

**Next:** a real phone; three days running untouched on the real server; first real viewers and the honest
score (`town/viewers:visitsOn`); blind comparison; the public stream.

**Known limits:** a free model key writes about 12 ideas a day. `RULES` in `town/src/scenes/index.ts` must be
raised by hand when the way the town runs changes.
