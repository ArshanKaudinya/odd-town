# Oddtown: plan

Oddtown is a working name. The product name lives in one place in the code, so changing it is a one-line edit.

## What it does

Someone types any idea, such as a story, an explainer, a how-to or a promo, and picks an art style. The app writes a short script they can edit, narrates it, and renders a 1080p vertical reel on cloud machines. Frames appear while they wait, and they can start another reel in the meantime.

## Art styles

| Style | What it looks like | Source |
|---|---|---|
| Blocky Toon | Six-block characters, thick ink, two-tone shading | Ported from `roblox-reels` (MIT) |
| Cartoon 3D | Stick-limbed characters in hand-painted, inked 3D sets | Ported from `cartoon-3d-short` (MIT) |
| Paper Blocks | Folded paper, stop-motion movement | Ours |
| Flat Storybook | Fully flat, tall characters, sunset skies | Ours, after `growkaz-cutout-tales` |
| Voxel World | Everything built from little cubes, in bright daylight | Ours, sculpted in code |
| Toy Diorama | Paper-edged characters in a model town on a desk | Ours |

Removed as repeats:

- **Blocky 3D:** Blocky Toon replaces it.
- **Ink Storybook:** Cartoon 3D replaces it.
- **Paper Cutout:** the same town and cast as Paper Blocks.
- **Sunny Miniature:** too close to Toy Diorama and Cartoon 3D.

### A style joins the website when

- It passes the frame, sound, black-frame and frozen-frame checks.
- It draws the same stories as every other style, from the same story format.
- It handles five very different stories without broken shots.
- Its real wait time is measured and shown on its card.
- It stays under 1 GB of memory per machine.

## How it fits together

- **Story:** for each idea, the writer designs the characters, places and things out of simple building blocks and about 60 ready-made things that every style can draw. It picks actions, camera framings and movements from fixed lists and never writes animation code, so an unusual idea cannot break a render.
- **Safety net:** code settles slips with one sensible fix, such as a piece floating just off its object. Anything else goes back to the writer with the reason, up to three drafts.
- **Director:** turns any valid story into shots, poses, camera moves and sounds. All styles share it. It works out when something really lands, and the sound, the camera shake and the sticker all wait for that moment.
- **Captions:** break where a phrase ends, stay long enough to read, and light up each word as it is spoken.
- **Cover:** the title over the first good look at a face. Only a reel without one shows its last shot.
- **Style:** draws the director's people and places in its own materials.
- **Backend (Convex):** stores reels, runs one render at a time in a visible queue, and streams progress to the page. Every try has a number, so work that reports late can never undo what happened since. A job every five minutes picks up reels whose work got lost and clears away what was left behind.
- **Render machines (Daytona):** each draws a slice of the reel. One action watches all eight, and keeps every slice as soon as it is drawn. They fetch and store video in Cloudflare R2 themselves, through links that last a few minutes. The backend only hands those out, because everything it sends counts towards Convex's monthly traffic.
- **Voice (Deepgram Flux and AssemblyAI):** ten narrators, each with a demo. One take covers the whole script, so it sounds like one performance. AssemblyAI returns word times; Deepgram takes are transcribed to get them, which also catches misread takes.
- **Script (Gemini):** the language models that write the story, plan its shots and review them.
- **Website (Vercel):** style gallery, script editor, live frames, queue and finished reels.
- **Accounts (WorkOS):** anyone can write a script. Making a reel needs a sign-in, which moves that browser's scripts into the account. Finished reels stay public to anyone with the link.

Every reel has an owner, who can stop it or delete it at any time. Writing and making pass through one allowance check, and a try that fails on our side is given back.

## Rules

- No Roblox or Minecraft names, logos, characters or textures in the product.
- No music or clips from the reference repo. Its music has no licence.
- Ported code keeps its MIT notice in `render/THIRD_PARTY_NOTICES.md`.
- Keys live only in local environment files and each service's settings.

## Main risks

| Risk | What we do |
|---|---|
| Ink and blur are slow without a graphics card | Measure each style on the real machines and show an honest wait |
| Strangers use up the credits | Limits per person, per network and per day, one render at a time |
| The writer's daily limit on the free Gemini key | One number in `convex/allowance.ts` sets every limit on writing, and a script that runs into it keeps its place |
| A render machine fails midway | Redraw only that machine's slice. The voice and the other slices are kept, also for a later try |
