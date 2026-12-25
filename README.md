# Oddtown

Turns an idea into a narrated, vertical cartoon reel: a 1080 by 1920 video with characters, a voice, music, sound and captions.

It is live at [oddtown.arshankaudinya.com](https://oddtown.arshankaudinya.com). Writing a script needs no account. Making the reel needs a sign-in.

## How a reel is made

1. **Write.** Language models turn the idea into a short script and a shot plan (`convex/writer/`). The plan names actions, framings and things from fixed lists. No model ever writes animation code.
2. **Edit.** The owner changes lines, the narrator or the art style.
3. **Review.** A cloud machine draws test pictures of every shot, and a model mends the weak ones (`convex/rehearsing.ts`, `convex/editing.ts`).
4. **Record.** One take covers the whole script, with a time for every word (`convex/voice/`).
5. **Draw.** Eight one-CPU machines each draw a stretch of the reel. A finished stretch is kept, so a retry only draws what is missing (`convex/drawing.ts`, `convex/production.ts`).
6. **Join.** The stretches are joined without encoding them again, the sound is mixed, and the result is checked before anyone sees it (`render/src/finish-reel.ts`, `render/src/check-reel.ts`).

There are six art styles, and all of them draw the same story format. A frame depends only on the story and the time, so any machine can draw any stretch.

| Part | Service |
|---|---|
| Website | Next.js on Vercel |
| Database, functions, queues, live progress | Convex |
| Render machines | Daytona |
| Voices | Deepgram and AssemblyAI |
| Scripts, shot plans, shot reviews | Kimi K2.5 and Mistral Large 3, on Amazon Bedrock |
| Finished videos | Cloudflare R2 |
| Sign-in | WorkOS AuthKit |

People can also write a reel from their own Claude, through the connector at `/mcp` (`app/mcp/`, `lib/connector/`).

## Draw a reel without any account

You need Node 22.18 or newer, Docker, ffmpeg, and a Mac for its built-in voice.

```bash
npm ci
npm ci --prefix render
cd render
docker build -t reel-render .
node src/placeholder-voice.ts cats-and-tables
node src/render-reel.ts blocky-toon cats-and-tables
```

The reel is `render/out/cats-and-tables/blocky-toon.mp4`. The other samples are `dry-captain`, `asleep-in-three` and `midnight-bakery`. The other styles are listed in `render/src/style-names.ts`.

## Run the whole app

You need accounts with Convex, Amazon Bedrock, Deepgram, AssemblyAI, Daytona and Cloudflare R2. Convex sets up WorkOS for development.

1. Copy `.env.example` to `.env.keys` and fill it in.
2. Connect a Convex deployment, then give it the keys:

   ```bash
   npx convex dev --once
   npx convex env set --from-file .env.keys
   ```

   The first command connects the deployment, but its push is refused because the settings are still missing. Step 4 pushes again.

   The website reads the two `CONNECTOR_` settings itself, so copy them into `.env.local` as well.
3. Publish the render machine image to Daytona. This takes a few minutes the first time.

   ```bash
   npm run machines
   ```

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
app/          Pages, link previews and the Claude connector
components/   What the pages are made of
convex/       Backend: writing, voices, queue, drawing, accounts, limits
lib/          Shared logic of the website
render/       The drawing engine and its six styles, which run on the render machines
scripts/      Publishing the render machines, recording voice demos, trying an idea
```

## Release

A push to `main` runs the tests, rebuilds the render machines if they changed, and updates the backend and the website together (`vercel.json`). Release while no reel is being made, because one in progress can fail and need another try.

## More

- [PLAN.md](PLAN.md): what the product is, the styles, and how the parts fit together
- [hackathon.md](hackathon.md): the build log
- [render/THIRD_PARTY_NOTICES.md](render/THIRD_PARTY_NOTICES.md): fonts and ported code
