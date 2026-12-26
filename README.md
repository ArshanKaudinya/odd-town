# Oddtown

A cartoon town that everybody is in at once. You make one character, move into a house and walk about with whoever else is there. The town goes on day and night, whether anybody watches or not.

It is live at [oddtown.arshankaudinya.com](https://oddtown.arshankaudinya.com). Playing needs no account. Signing in keeps your character on every device.

## What there is to do

- Walk, run, jump and fly about a 3D town with a thumb stick, a mouse or the keyboard.
- Do any of 278 things: throw hands with Kevin, propose to Nell, go fishing, fly out of a cannon.
- Meet other people. Everybody sees everybody else move as it happens.
- Do odd jobs for things that cannot walk, such as a lighthouse that is afraid of the dark. Each gives you something no shop has: a door that opens anywhere, a biscuit that makes you small, a sheet that lets you walk through houses.
- Be there when something comes over the whole town: every hour it rains golden socks for 20 minutes, and on the half hour a goose gets loose, everybody shrinks, or gravity takes the day off.
- Go into any house, and furnish your own.
- Walk past the ends of Main Street, into the Wrong Woods and out to Nearly Point.
- Vote on what happens next in a story that goes on every hour.
- Find secrets, earn coins and spend them on wings, a water pistol or a puppy.
- Race to the flag and back against everybody's best time, and look for five golden socks that hide somewhere else every day.
- Take a photo of your character, or send a friend a link that starts them right beside you.

## How it works

**The town is worked out, not stored.** What people do is kept as a list of events. From those, every browser and the server work out the same town with the same rules, so nobody has to send it around. A compressed copy of the town is saved every hour, so a new visitor does not start from the first day (`town/src/town.ts`, `convex/town/copies.ts`).

**Walking is shared live.** A page moves its own character at once and tells Convex where they are going only when others would notice. The other pages fill in the rest (`town/live/walker.ts`, `convex/town/walkers.ts`).

**Everything said was written beforehand.** No model writes anything in the town. One is asked a single question: whether a name, a job, a wish or a sign that somebody typed is fit for everybody to read (`convex/town/judge.ts`). It may cost $0.30 a day.

| Part | Service |
|---|---|
| Website | Next.js on Vercel |
| Drawing | three.js |
| Database, live updates, scheduled work | Convex |
| Sign-in | WorkOS AuthKit |
| Judge of typed words | Gemma 4 and Qwen3 on Amazon Bedrock |
| Reports of errors | Sentry |

## Run it

You need Node 22.18 or newer, and accounts with Convex and Amazon Bedrock. Convex sets up WorkOS for development.

1. Install the packages with `npm ci`.
2. Copy `.env.example` to `.env.keys` and fill it in.
3. Connect a Convex deployment, then give it the key:

   ```bash
   npx convex dev --once
   npx convex env set --from-file .env.keys
   ```

   The first command connects the deployment, but its push is refused because the key is still missing. The next step pushes again.
4. Start the backend and the website together at `http://localhost:3000`:

   ```bash
   npm run dev
   ```

## Check a change

```bash
npm test
npm run typecheck
npm run lint
```

## Where things are

```
app/          The pages. The town is the front page
components/   What the pages are made of. Everything around the picture of the town is in components/town
convex/       Backend: events, characters, walking, the hourly story, accounts, limits
lib/          Shared logic of the website, and the written help in lib/town-guide
town/src/     The rules of the town, its people, secrets and stories. Runs in the browser and on the server
town/world/   What a moment looks like: bodies, streets, camera
town/drawing/ The solids, colours and poses that everything is drawn from
town/live/    The running town in a browser: walking, sound, other people
```

## Errors

Errors in a page and in the website's own server go to Sentry, without who ran into them (`lib/error-reports.ts`). Sentry works out a rough place from the connection, which the rule `remove_place` in the Sentry project (Settings, Security & Privacy, Advanced Data Scrubbing) removes before the report is stored. A page sends ten at most. Errors of the backend reach Sentry only when a page asked for what failed. Scheduled work that fails is in the Convex logs.

Nothing is sent without `NEXT_PUBLIC_SENTRY_DSN`. The build also reads `SENTRY_ORG`, `SENTRY_PROJECT` and `SENTRY_AUTH_TOKEN`, and with them a report names the real lines of the code.

## Release

A push to `main` runs the tests, saves a copy of the town, and updates the backend and the website together (`vercel.json`). When the rules of the town change, raise `RULES` in `town/src/scenes/index.ts`, so that pages that are still open load the new ones.
