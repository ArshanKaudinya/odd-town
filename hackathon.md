# Hackathon log

- **Project:** Oddtown
- **Event:** Build Break
- **What it does:** One live cartoon town that everybody shares. Each person makes a character, moves into a house and walks about with whoever else is there, in a story that goes on every hour.
- **Live app:** https://oddtown.arshankaudinya.com
- **Repo:** https://github.com/ArshanKaudinya/odd-town
- **Frontend:** Vercel
- **Convex deployment:** production (`exuberant-herring-976`) and development (`glad-fox-274`)
- **Components:** @convex-dev/rate-limiter
- **Partner stack:** convex, workos, sentry
- **Convex features:** schema, indexes, queries, mutations, actions, scheduler, cron jobs, components, typed environment variables, live subscriptions
- **Auth:** WorkOS AuthKit (development environment)
- **AI models:** Gemma 4 and Qwen3 on Amazon Bedrock, only to judge whether words that people type are fit for everybody
- **Started:** 2026-12-22T06:04:03Z
- **Last updated:** 2026-12-27T14:08:38Z

## Partner evidence

- **Convex:** everything that happens in the town is an event in Convex, and every page works out the same town from it (`convex/town/record.ts`, `convex/town/copies.ts`). People see each other walk through live queries (`convex/town/walkers.ts`). Cron jobs and the scheduler open a chapter of the story every hour (`convex/crons.ts`, `convex/town/story.ts`). The rate limiter protects the town and the budget (`convex/town/limits.ts`, `convex/spending.ts`).
- **WorkOS:** AuthKit sign-in ties a character to a person instead of to one browser (`convex/auth.config.ts`, `convex/town/characters.ts`, `proxy.ts`, `components/ConvexClientProvider.tsx`).
- **Sentry:** reports errors in the town's page and in the website's server, without anything about who ran into them (`lib/error-reports.ts`, `lib/page-reporter.ts`, `instrumentation-client.ts`, `instrumentation.ts`).

## Log

Until the last entry, Oddtown also made cartoon reels. That part is gone, so the files named in entries about reels are only in the
Git history, up to commit `55029c7`.

### 2026-12-22
Built a reel renderer that splits a video across one-CPU machines and joins the
pieces, and measured three art styles with it in local containers
(`render/src/render-chunk.ts`, `render/src/render-reel.ts`). Drew single-frame
trials of five more styles (`render/src/looks/`).

Replaced the one hard-coded story with a story format and a director that stages
any valid story: six places, six characters, fourteen actions and five town rules
(`render/src/story-spec.ts`, `render/src/director.ts`, `render/src/styles/`).
Checked it with stills from five different stories. Dates come from file times,
because the folder has no Git history yet.

Ported the Blocky Toon look from the MIT-licensed roblox-reels skill, with credit
(`render/src/styles/blocky-toon/`, `render/THIRD_PARTY_NOTICES.md`). A 12 second
reel took 46 seconds on eight local one-CPU containers and passed all seven checks
in `render/src/check-reel.ts`. The same reel in Paper Blocks took 7 seconds.

Wrote the backend: script writing with validation and retries, narration, eight
render machines per reel, a queue that makes one reel at a time, live frame counts
and limits per visitor (`convex/`). Built the website: idea form, a street of
houses to pick a style from, a script editor and a live progress page (`app/`,
`components/`). Checked the pages in a browser against a local Convex backend. No
reel had been made through the website at that point.

Connected the real services and made the first full reel in the cloud: "Heavy Gossip",
20.6 seconds and 617 frames, finished 2 minutes 49 seconds after it was started, with
all seven checks passed. The first attempt was rejected by the loudness check, so the
sound mix now measures and corrects itself (`render/src/mix.ts`). It landed within 0.3
of its target with all ten narrators.

Added Deepgram voices beside AssemblyAI and a narrator picker with playable demos
(`convex/voice/`, `components/NarratorPicker.tsx`). Deepgram gives no word times, so each
take is transcribed and matched to the script, with tests (`render/src/take.ts`,
`render/src/take.test.ts`). Replaced expiring video links with permanent ones and made
the download button save a named file (`convex/files.ts`, `convex/http.ts`).

Rebuilt the engine so a reel can be about anything. The first version only told stories
about strange towns. The writer now designs each reel's characters, places and things from
18 kinds of character, about 60 ready-made things and simple shapes
(`render/src/story-spec.ts`, `render/src/design/`), and both styles draw the result.
Code repairs small slips in a draft, with tests (`render/src/story-spec.test.ts`), and
anything else goes back to the writer (`convex/writer.ts`). Replaced the town wording,
example videos and voice demos on the site.

Tied reels to accounts. Anyone can get a script, but making a reel needs a sign-in, and
signing in moves the scripts made in that browser into the account (`convex/owners.ts`,
`convex/reels.ts`). Tests cover ownership, impersonation, the move and the daily limit
(`convex/reels.test.ts`). The WorkOS sign-in code is in place (`convex/auth.config.ts`,
`proxy.ts`, `app/sign-in/`, `app/callback/`) and connected to a development environment. The
first real sign-in moved a script written beforehand into the new account. A sign-in left open
for more than ten minutes expires, so it now ends on a page with a retry button instead of a
raw error (`app/sign-in/unfinished/`). Making a reel while signed in has not been tested yet.

Rebuilt the site from a design made in Claude Design (`app/globals.css`, `components/`).
Lines can now be added and removed as well as reworded, scripts save as they are typed
(`lib/script-draft.ts`), each line's picture appears as it is drawn (`lib/storyboard.ts`),
and picking a line of a finished reel jumps to it. Checked in a browser at desktop and
phone size, with test data standing in for the stages of a reel being made.

Moved the account into a menu behind a round button with the person's initial
(`components/AccountMenu.tsx`). It leads to settings, where people choose the style and
narrator new reels start with (`convex/settings.ts`), every reel they have made, a page at a
time (`convex/reels.ts`), a contact form that saves messages to the database
(`convex/contact.ts`), and sign-out.

The style picker is now a carousel of all six planned styles (`components/StyleCarousel.tsx`).
Two can make reels. The other four show early test pictures marked "Coming soon".

Added Cartoon 3D, the third style that can make reels (`render/src/styles/cartoon-3d/`). It is
ported from the MIT-licensed cartoon-3d-short skill, with credit, and draws any story: hand-inked
characters on cards that always face the camera, inside painted 3D sets. Five very different
stories rendered in local one-CPU containers in 52 to 123 seconds each and passed all seven checks.
Two of the shared parts improved along the way: snow, sand and roads no longer grow grass, and a
giant is now tall enough to see over a building whatever its shape (`render/src/director.ts`).
Then a new idea, "Why Penguins Give Pebbles", became a 22 second reel on the cloud machines in
2 minutes 52 seconds. That run was started from the command line, not from the website.

Put the app online: the site runs on Vercel and has its own production Convex deployment, kept
apart from the development one (`convex.json`). On the live site a visitor can write a script, and
a 22 second Blocky Toon reel started from the command line finished on the live backend in
2 minutes 19 seconds with all checks passed. It answers at https://oddtown.arshankaudinya.com, and
Vercel's own address leads there (`next.config.ts`). Sign-in uses the WorkOS test environment for now.
Published the code at https://github.com/ArshanKaudinya/odd-town.

Reworked how reels move, because every one of them had moved alike. Each style now has its own way
of acting (`render/src/styles/*/manner.ts`): mood sets the tempo, posture, light and camera, and
the writer can choreograph single joints and objects to a spoken word (`render/src/story-spec.ts`,
`render/src/director.ts`).

Rebuilt the writer as separate steps (`convex/writer/`): five angles, a draft, a read-through that
mends or cuts lines, and a shot plan. More options let people choose how long it thinks, how many
times the shots are reviewed, the length and the tone (`components/MoreOptions.tsx`). A review draws
test pictures of every shot on a cloud machine, has a model look at them, and fixes the plan
(`convex/editing.ts`). Any text can be pasted, up to a whole script. A 272-word story came back word
for word with its least important lines left out, and the page says when that happens
(`convex/writer/script.ts`, with tests).

Added a connector so people can write a reel from their own Claude (`app/mcp/route.ts`,
`lib/connector/`, `convex/connector.ts`). Tests cover who gets in. Signing in from a real Claude had
not been tested at that point, and the settings page only offers it once the sign-in service allows it.

Split making a reel into short steps after a one-minute reel finished 37 seconds before Convex would
have stopped it (`convex/studio.ts`, `convex/production.ts`). Recording, drawing each stretch and
joining are now separate jobs in one queue, each tried again by itself if a machine fails. Tests
cover the queue, the joining, and a leftover machine reporting for a try that already failed.
Remade the same idea in Cartoon 3D and Paper Blocks and a pasted story in Blocky Toon on the
development backend. All of them passed every check.

Put this version live on the production backend, its render machines and the website. Then used the
live site itself, signed in, to write a script and make a reel from it: an 18 second Cartoon 3D reel
with one shot review, finished 5 minutes after pressing "Make the reel" with all seven checks passed.

Narrowed the connector so that a person's Claude hands in only the words and what is seen meanwhile.
The shots are planned on our side (`convex/connector.ts`), and a test fails if any of our writing or
directing rules reaches what Claude is told (`lib/connector/tools.test.ts`). Reel pages now receive
the words of a story, not its staging (`convex/reels.ts`).

Linked the website's host to this repository. Once the host holds a production deploy key, a push to
`main` runs the tests, rebuilds the render machines if they changed, and updates the backend and the
website together (`vercel.json`). That key is not there yet, so this version was put live by hand.

The deploy key is now with the website's host, and the sign-in service now accepts Claude. The
settings page also says who can add the connector on a Team or Enterprise plan, links to the page
where an owner does it, and gives the steps by hand (`components/ClaudeConnection.tsx`).

Made the first reel from a real Claude, on the live site: Claude Code signed in, handed in a 13 line
script, had its shots planned and followed it until a 38 second Cartoon 3D video was ready, 9 minutes
after saving the script. Everything it was sent was read afterwards: progress and links, no shot plan.
The connector no longer asks Claude to keep a line open for tool changes that never come
(`lib/connector/tools.ts`, with a test).

Rebuilt how scenes are staged. A place now has one piece of furniture everything happens at, with a
few loose things on it, and the shot plan says plainly who does what to which thing on which word:
tap, push off, pick up, give, throw, look at. The engine works out the rest: where everybody stands,
how an arm reaches, how a glass slides, falls and breaks, and that the shards are still there in later
shots (`render/src/scene.ts`, `render/src/journey.ts`, `render/src/reach.ts`). Ready-made things have
their real sizes. The planner and the shot reviewer were rewritten to match (`convex/writer/`), and
trials on a developer's machine can ask Gemini instead (`convex/writer/ask.ts`). Checked with test
pictures of five planned reels in three styles, and with 12 new tests.

Put the new staging live and made a 35 second Cartoon 3D reel with it on the live site, about ten
minutes from pressing "Make the reel". It showed three camera faults, now fixed with tests: a close-up
of a thing in somebody's hand is of the person holding it, a wide thing no longer pushes the camera far
back, and a close-up with a speech bubble shows the face that speaks (`render/src/director.ts`,
`render/src/story-spec.ts`).

Moved every AI call from Vercel's AI Gateway to Gemini (`convex/writer/ask.ts`). A model that is busy,
used up or silent hands over to the next of four, and when all of them are used up for the day the
script keeps its place and says to come back tomorrow (`convex/writing.ts`). Looking things up now reads
Wikipedia pages instead of a paid web search (`convex/writer/encyclopedia.ts`).

Rewrote what the writer is asked for, after a reel about a dragon turned into one about chimney permits.
A story now has one oddity and one place, must make sense when heard once, and answers the idea when it
asks why or how. The table read first retells the story and mends whatever it had to guess
(`convex/writer/angles.ts`, `convex/writer/script.ts`, `convex/writer/tones.ts`). Six new tests.

Added the fourth style, Flat Storybook: tall people with clean outlines under dusk skies, drawn without a
browser in about 0.17 s a frame on one CPU (`render/src/styles/flat-storybook/`). It was built on its own
branch and reviewed by an agent that had not written it. The review found seven faults, such as a screen
that went blank when a television turned; all are fixed, with tests for the ones no picture check would catch.

### 2026-12-24
Added the last two styles, each on its own branch and reviewed by an agent that had not written it.
Voxel World sculpts everything from small cubes (`render/src/styles/voxel-world/`), and Toy Diorama puts
jointed paper people in a model set on a desk (`render/src/styles/toy-diorama/`). All six styles can now
make reels.

Both reviews found stories that ran a one-gigabyte render machine out of memory. One style then hung, and
the other delivered black frames as if all was well. Both now draw the same stories in local containers of
that size without being stopped, in about 860 MB. A page or graphics engine that dies fails its run at once,
so the retry can start (`render/src/browser.ts`, `render/src/styles/browser-page.ts`). The first version of
that fix kept every drawn frame in memory. It was live for a little over an hour before a measurement
for the next style caught it.

Releases now install the drawing engine's packages, because its tests need them (`vercel.json`). The
release of Flat Storybook had failed without them, while the site kept running the version before.

Rebuilt how a reel is made, after an audit showed that a machine reporting late could turn a finished reel
into a failed one (`convex/`). Every try now has a number, and reports from an older one are refused
(`convex/tries.ts`). One action watches all eight machines instead of eight actions waiting for one each, and
keeps every stretch as soon as it is drawn (`convex/production.ts`). A retry goes on from there: when a Toy
Diorama reel failed on the development backend, trying again drew the one missing stretch and used the other
seven and the voice as they were. A job every five minutes picks up reels whose work got lost
(`convex/upkeep.ts`, `convex/crons.ts`). People can stop a reel, delete it, or delete everything they have
(`convex/account.ts`), and a try that fails on our side is given back (`convex/allowance.ts`).

Improved the reels themselves (`render/src/`). Captions break where a phrase ends and light up word by word
(`captions.ts`), the sound of a fall comes when the thing really lands (`landings.ts`), and every reel gets a
cover with a face and its title (`cover.ts`). Then made reels in all six styles on the development
backend, from ready-made stories with narrators from Deepgram and AssemblyAI. All of them passed every check,
though the first in Toy Diorama needed another try and a longer time limit.

Measured where the drawing time goes and cut it. The graphics library starts a thread for every processor it
sees, 48 to 64 on the cloud machines, while each machine may use one. Allowing one thread saved 20 to 25% in
runs inside the same machine (`render/Dockerfile`). Shadows and copying pixels got cheaper too
(`render/src/styles/thrifty-shadows.ts`, `render/src/styles/browser-page.ts`). Part of the saving pays for a
cleaner video file (`render/src/encode.ts`). From start to finish, a 21-second Blocky Toon reel now took 2 minutes 37
seconds, and a 13-second Flat Storybook reel 57 seconds.

Gave the website loading, error and offline states, link previews with the reel's cover, and a first view that
does not wait for the live connection (`app/reels/[id]/`, `components/`). Agents that had not written the code
reviewed the backend, the engine and the website. Among what they proved: a double click could delete a reel,
two open tabs could overwrite each other's edits, and a story in which somebody picks a thing up could stop a
render in the next shot.

Reached Convex's free limit of 1 GB of outgoing traffic a month. Every reel's video passed through the backend
three times on its way between the render machines and Cloudflare R2, about 58 MB for a 22-second reel. The
machines now fetch and store files themselves, through links that last a few minutes, and the backend only
hands those out (`convex/moving.ts`, `render/src/storage.ts`). The logs of the next reel on the development
backend showed 2.9 MB, most of it the voice.

### 2026-12-25
Started a live town on a branch, not released yet. One cartoon town runs day and night and is
the same for everybody. Every device works the town out for itself from a short list of what
people did, so no pictures are sent (`town/src/town.ts`, `town/src/events.ts`). Anybody can move
their own resident in, tell them what to do, and type an idea that then happens on the street
(`convex/town/`, `components/town/`, `app/live/`). The town has 39 running stories in 211 parts
and twelve kinds of everyday scenes (`town/src/scenes/`).

Checked with three simulated days and 445 visits by made-up strangers: 3,771 scenes, nobody in two
places at once and every callback true (`town/src/audit.ts`). A crowd of 60 against a local
Convex backend found one fault, somebody cast in two ideas at once, now fixed. A sealed test of
unsafe ideas showed that a word filter stops fewer than half, so names, signs and orders are
picked from lists, and an idea is judged a second time by a model before it is shown. No real
viewer has used it, and the writing and judging model has only been tried with a stand-in.

Rebuilt the live town in three dimensions from a design made in Claude Design (`town/world/`, with
three.js), and every panel with it: map, what is on now and next, gossip, history, resident cards,
orders and moving in (`components/town/`). It has a camera that follows the action, one person, or
whoever drags it, and day, dusk and night. The home page now leads to it. Checked in a browser on a
wide screen and at phone size, not on a real phone. That turned up the last house of every street
standing on the bend of the road, and people standing inside each other, both now fixed and tested.
One frame takes about 8 ms on an M2 Max. Not released.

Moved every AI call from Gemini to Amazon Bedrock (`convex/writer/models.ts`, `convex/writer/ask.ts`).
Ten models wrote the same six ideas for the town, and six of them each wrote two whole reel scripts.
Kimi K2.5 writes, Mistral Large 3 steps in, and Gemma 4 judges what may be shown. The judge first let a
kindly shown pop star through; it now gives its reason before it decides, and got all 95 checks right.
An idea costs about a third of a cent and a script about five cents. Models may cost at most $2.50 a day,
$1 for the town and $1.50 for reels (`convex/spending.ts`); after that the town makes do without a model.

Rebuilt the live town around a character of one's own, and released it. It began with a wish for
a yellow tie for Kevin: something happened, but the tie stayed red, because ideas had no way to change how
anybody looks. Now everything about a character and a house can be changed (`town/src/look.ts`,
`town/src/house.ts`): 17 kinds of creature, every colour, clothes in layers, hair, hats, patterns, and anything
there is no word for, built out of solids. What an idea plainly asks for is put into the scene by code if the
model forgets it (`town/src/asking.ts`, `town/src/wish.ts`), and it lasts.

Each person makes one character, for good (`components/town/Creator.tsx`, `convex/town/characters.ts`). A cookie
that lasts 400 days remembers it, and an account carries it to other devices (`app/live/pass/`). People walk
their character about, have it talk, change clothes, meet others and act out ideas. The whole town is in one story at a time
(`convex/town/story.ts`): a chapter is played on the new square, everybody walks to a sign to decide what comes
next, and the next chapter follows from it. Eight stories written by hand stand in when no model can be asked
(`town/src/sagas/`). Up to six ideas are played at once. The figures, houses, weather, effects and camera were
redone (`town/world/`).

Checked by a script that visits the page like a new person, at desktop and phone size: made a character with a
name of its own, closed the page, emptied the page's storage, came back as the same character, sent ideas, voted,
and dragged, pinched and turned the picture. It held 60 frames a second on an M2 Max, also in most frames with the
processor slowed down four times. No real phone has been tried, and neither has signing in to keep a character.

An agent that had not written the server code tried to break it. It proved that one idea with an
impossible position could stop the town for everybody, that a busy hour could make the saved copy of the town too
large to store, that two devices could come to disagree, and that a queue of strangers could keep somebody's
character busy for 42 minutes. All four are fixed and tested, along with smaller ones. The town now takes 400
characters at most, because every device works out where everybody is. Building and trying all this cost about ten cents
of model time; the live town may spend at most $1.35 a day, and all models together $75, ever (`convex/spending.ts`).

Made characters able to do anything, after "dance" was refused with "That is not for the street". A movement is now
data (`town/src/moves.ts`), so the writer can invent one, like a crab walk, beside the 70 that are built in. A scene can
have people hold, give, throw, fight in a cloud of dust, and ride somebody or something (`town/src/script.ts`,
`town/world/riding.ts`). There are 103 things to do that need no model (`town/src/deeds.ts`), found by plain words or
buttons, and a page that shows them all (`app/live/things-to-do/`). A character can do or hold something for good, has
pretend coins, can befriend, propose, marry and part, and the other person's player gets to answer. Seventeen places
do something: the cash machine, the ring, the trampoline, the pond and more (`town/src/places.ts`).

People in town answer when they are talked to, in their own voice, for about a fortieth of a cent
(`convex/town/talk.ts`). The town's story moves on every hour, on the hour, with a vote and a task that everybody works on
in between, and anybody can suggest what happens next (`convex/town/story.ts`, `convex/crons.ts`). The map shows far less.
The camera moves houses, trees and passers-by out of its own way. Sound is on from the start, and the page opens on
painted posters while the town loads (`components/town/Opening.tsx`).

An agent attacked it again, and the fixes were tested the same way: 139,000 random actions in 160 towns without a crash,
and without a difference between a town played live and one read from its copy. Whoever is pestered can still do as they
please. The same checks turned up people who jumped across a street when they made way for a scene; they walk now. A
production build loads about 1 MB, can be stepped into after 1.3 seconds, or 2.5 on a phone-sized page with a slowed
network and processor, and held 60 frames a second on an M2 Max in both. Not tried on a real phone or in Safari. The
model calls for all of this cost about forty cents.

Took the text box and the model out of play. Asking for things in words was slow to answer and hard to guess at, so
everything is now something to press. Whatever is in the picture can be pressed: a person or a place opens a ring of things
to do around it (`components/town/Ring.tsx`), and the bar below always holds five that can be done right there
(`lib/town-offers.ts`). There are 265 things to do instead of 103, in a list that can be searched, with a button for a
surprise (`components/town/DeedsPanel.tsx`). The town has 12 new places, among them swings, a street piano and a cannon
that people fly out of (`town/src/places.ts`).

Small things now happen by themselves. 18 creatures pass by at their own hours, like fireflies and a crab with a sandwich
(`town/src/critters.ts`), and 54 secrets come from an ordinary thing done at the right place, time or size
(`town/src/secrets/`). A book keeps what has been found and gives a hint for the rest. Three small errands are always
waiting (`town/src/errands.ts`). People answer from 817 written lines in 24 voices (`town/src/chats.ts`).

Questions are answered by a search through 154 written answers (`lib/town-guide/`). It runs in the browser, forgives
spelling, costs nothing, and its answers have buttons that do what they describe. Only one use of a model is left in the town:
judging whether a name, a job, a wish or a sign that somebody typed is fit for children. The town may spend $0.30 a day on
that (`convex/spending.ts`), instead of $1.35 on everything before.

Played by scripts as two people at desktop, tablet and phone size. That turned up a town that came out slightly different
depending on how often somebody looked, neighbours who stood inside each other in crowded scenes, and a bar too full for a phone.
All are fixed. The town and page tests pass, a stress test and copies saved by the released version run without a crash, and a
production build held 60 frames a second on an M2 Max with the processor slowed down six times. Not tried on a real phone or in Safari.

Made the town a place that people walk about in together. A character moves the moment a key is pressed, gets going and stops
softly, turns through a curve and slides along walls (`town/live/walker.ts`); before, it went from spot to spot on a grid. The
camera comes round behind them softly and goes to one side of two people, so that neither hides the other (`town/world/camera.ts`).

Everybody sees everybody else walk as it happens. A page tells Convex where its character is and where it is going, only when
that changes in a way others could notice, and every other page works out the rest (`convex/town/walkers.ts`,
`town/live/company.ts`). In a test with four scripted walkers that never stood still for long, that came to 0.7 calls a second
each. A list shows who is here, with a button that runs over to them, and quick greetings can be called out while walking
(`components/town/Company.tsx`, `components/town/Greetings.tsx`). For anything with somebody else, a character first walks up to
them, and a line on the screen says who is doing what. Phones have a thumb stick.

A flying whale could fill the whole picture. Big creatures now get out of the way of the camera, and so do snowflakes. Played by
scripts as two people in separate browsers, one person in two tabs, on a phone-sized page and just watching. A production build
held 60 frames a second on an M2 Max among four others with the processor slowed down four times. Not tried on a real phone, in Safari,
or with more than five people at once.

Limited how much the shared walking asks of Convex, where every update a page gets is a call. A page now subscribes only to the
part of town in its picture, asks for everybody else every 15 seconds, and stops while it is hidden (`town/live/hearsay.ts`,
`convex/town/walkers.ts`). Whoever nobody is near tells where they are far less often. In a simulation of 20 people who never
stand still for long, that is 308,000 calls an hour instead of 734,000; two people close together cost the same as before and
look the same. Pages also count their calls and report them, and once the month reaches 600,000 the town updates others only
every 10 to 15 seconds until the next month (`convex/town/viewers.ts`).

Gave coins something to be for. A shop sells a water pistol, wings, a confetti popper, a bubble wand, jumping boots, pocket
fireworks, rocket skates and a jetpack (`town/src/shop.ts`, `components/town/ShopPanel.tsx`). Whatever somebody buys is theirs for
good. With wings they fly over the roofs (`town/live/flight.ts`), and the water pistol soaks whoever stands in front of it, which
everybody nearby sees (`town/live/toys.ts`). Coins are only earned in the town and cannot be bought.

Made the town quicker and easier to get into. A new player is shown six small things, each ticked off by doing it
(`components/town/use-lessons.ts`). A golden button finds a secret and has the character do every step of it. Actions such as a
salute take less time, and running is faster. A separate agent tidied the small things on the page: panels open faster, nothing
overlaps, and phones have room for everything.

Everybody has one house. A signed-out browser can no longer make a second character, and somebody whose account already had one
chooses which of the two stays (`convex/town/characters.ts`, `components/town/OneHouse.tsx`).

Playing it turned up two older faults, both fixed: pressing “To the door” at a house did nothing, and a high roof could fill the
picture when the camera ran into it. The 839 page and server tests and the 195 town tests pass, copies saved by the released
version still open, and a production build held 60 frames a second on an M2 Max with the processor slowed down six times. Played by
scripts as two people and at phone size. The choice between two houses was only seen with stand-in data, because sign-in does not run
locally. Not tried on a real phone or in Safari.

Removed the reel maker, so that Oddtown is only the town. The two shared a site but not an audience, and the town is what people
stay for. The town is now the front page, and old links to `/live` lead there (`app/page.tsx`, `next.config.ts`). Gone are the
script writer, voices, render machines, video storage, the connector for Claude, and with them Daytona, AssemblyAI, Deepgram and
Cloudflare R2. The town had borrowed its drawing code from the reels. It has its own now, cut from about 3,800 lines to 900
(`town/drawing/`). For three simulated stretches of 25 minutes, every pose, thing and effect came out the same as in the released
version. Settings and contact are reached from the help in the town (`components/town/GuideSearch.tsx`), and links to the site show
a new picture (`app/opengraph-image.jpg`).

Checked with a clean install: 701 page and server tests and 195 town tests pass. A production build held 60 frames a second on an
M2 Max with the processor slowed down six times. Played by scripts as two people and at phone size, and sent a message through the
contact page. Deleting an account is covered by tests only, because sign-in does not run locally.

Characters no longer spin before they do something. Somebody asked for a hug used to turn to the front, run to the other side of
the person they already stood beside, and turn back, about 390 degrees in all. Two who stand together now stay where they are
and face each other from the start (`town/src/town.ts`, `town/world/blocking.ts`, `town/world/acting.ts`). Somebody alone turns to
the front once, by the shorter way, while the page is still telling the server (`town/live/walker.ts`, `town/world/gliding.ts`). An
action also begins where somebody comes to a stop, and no longer half a metre before it.

A new test turns a character in eight directions and measures how far it goes round (`town/live/setting-off.test.ts`). The 701 page
and server tests and 198 town tests pass. Seen in recordings of a bow and in the logged directions of hugs in the running town.

The town got five new things to do. There is a real race along Main Street, timed by the runner's own page and checked by the
town, which keeps everybody's best (`town/src/sprint.ts`, `town/live/engine.ts`). Five golden socks hide somewhere else every day
(`town/src/socks.ts`). The shop sells a puppy that follows its owner about (`town/world/pets.ts`). A camera button takes a photo of
one's character to keep or send (`components/town/use-photo.ts`). A link for a friend starts them right beside whoever sent it
(`components/town/use-invitation.ts`).

Playing it as strangers would turned up eight faults, now fixed. Houses blocked the view of one's own character. The first lesson
ended before anybody had learnt anything. Quick buttons changed under the finger. On phones, buttons lay over each other and talking
did not fit a phone on its side. Voting gave no sign that it had worked. The town also read far more of the database than it had to:
copies of it are now compressed and made every hour, people in the same part of town share one answer, and big groups tell and ask
once a second (`convex/town/copies.ts`, `convex/town/walkers.ts`).

A second model reviewed the features and found 16 faults, among them a race that started before its runner had reached the line,
and coins that could be earned by reporting one race after another without running. All 16 are fixed. The 730 page and server tests and 217 town tests
pass, and a production build held 60 frames a second on an M2 Max with the processor slowed down six times. Played by scripts as
two people and at phone size, upright and sideways. Not tried on a real phone or in Safari.

Removed the code that read copies of the town from before they were compressed, six hours after the last one was written. The live
database held only compressed copies by then (`convex/town/copies.ts`, `convex/town/record.ts`, `convex/schema.ts`). The 730 page and
server tests and 217 town tests pass.

Search engines can now read what the town is. The front page used to send them a picture and hardly a word, and no link to any other
page. It now says in words what Oddtown is, with links, for screen readers and search engines (`components/town/AboutTown.tsx`), and
tells them that it is a free game (`app/page.tsx`). Every page names its own address, so links for friends no longer count as copies of the
front page (`app/layout.tsx`). Checked in a production build, also with live connections blocked, as a crawler would see it. The 730
page and server tests and 217 town tests pass.

The front page shows its first poster sooner on a slow phone. Its styles used to wait their turn among the scripts; they now come inside
the page (`next.config.ts`). On a simulated slow phone, before and after on the same test server, something is on the screen after 0.7
seconds instead of 2.4, and the whole poster after 2.5 instead of 3.0. The 730 page and server tests and 217 town tests pass.

Added Sentry, so that errors in somebody's browser no longer go unseen (`lib/error-reports.ts`, `lib/page-reporter.ts`,
`instrumentation-client.ts`, `instrumentation.ts`). It gets errors only: no recordings, no timings, and no internet address, cookies or
account. A page reports ten at most, and a refusal such as "not so fast" does not count as an error. Built into the page it made the
scripts 51 KB larger, so it is now fetched beside the page, which itself grew by less than 1 KB.

Tried in a production build that reported to a collector on the same computer: thrown, rejected and logged errors arrived, as did a town
that could not open and a failing server route, and none held what stood after the question mark of an address. The town held 60 frames a
second on an M2 Max with the processor slowed down six times, with Sentry and without. The 732 page and server tests and 217 town
tests pass. A test error from the built site then reached the real Sentry project. Failures of scheduled work in the backend are not reported, because that needs a paid Convex plan.

Checked it on the live site by making the town fail to open in one browser. The report named the real file and line
(`lib/live-town.ts`), and the code maps behind that are not public. It also held a rough place, which Sentry works out from the
connection, so the answer about what is stored now says so (`lib/town-guide/articles/safety.ts`).

Gave the town an aim. Players liked how it looked and had no idea what to do in it. There is now an empty pedestal on the square, and
whoever gets all twelve neighbours to sign for them is put on it in stone, where everybody sees it (`town/src/petition.ts`,
`town/world/statue.ts`). Each neighbour wants two or three things done first, in twelve small stories told in conversation
(`town/src/petition/favours.ts`). They replace the errands, which had no order and led nowhere.

One card always shows the next step, with one button that walks there or does it, and a marker in the picture shows the way
(`components/town/GoalCard.tsx`, `town/world/labels.ts`). New players first see their own statue, then learn to walk and to jump. Every
step pays, a signature comes with a stamp and a fanfare, and footsteps sound different on stone, grass, sand and wood
(`components/town/PetitionCards.tsx`, `town/live/sound.ts`).

Things are now done where somebody stands. Doing the worm on the beach used to send a character back to the road, because the town only
knew places along it (`town/src/street.ts`, `town/world/staging.ts`). A character also answers a press at once with a small hop, and
buttons no longer hide their feet.

Played from the first signature to the unveiling by a script on a large screen, and through the first minutes at phone size, upright and
sideways. That turned up a photo of the ending without the statue in it, cards that covered each other in windows of in-between sizes, and
a marker that made the browser lay out the page in every frame. All are fixed. The 730 page and server tests and 243 town tests pass. A
frame takes 3.5 ms of work on an M2 Max, against 3.7 ms in the version before. Not tried on a real phone or in Safari, and not yet played
by somebody new to it.

Error reports no longer say where somebody is. A rule in the Sentry project removes the city, region and country before a report is stored,
and pages no longer send their time zone, which can name a city by itself (`lib/page-reporter.ts`). A test error from the live site arrived
without the city. The answer about what is stored is corrected to match (`lib/town-guide/articles/safety.ts`).

Took the twelve signatures and the statue out again a day later, because playing through them was boring. Another idea for what the game
is about is in the works. Doing things where somebody stands, the quick answer to a press, the footsteps and the coin for doing something
for the first time have stayed. Newcomers get six short lessons in place of the task card: walk, jump, do something, press anybody, find a
secret, look into the shop (`lib/town-lessons.ts`). The errands from before have not come back. Whoever had signatures keeps the coins
they earned. Played through the first minutes on a large screen and at phone size. The 725 page and server tests and 236 town tests pass.

### 2026-12-27
Made the town bigger and gave it things to explore. The island now goes on past both ends of Main Street: the Wrong Woods, where the trees
have been put up by somebody who had only heard of trees, and Nearly Point, with a lighthouse that is afraid of the dark
(`town/world/outskirts.ts`, `town/world/far-places.ts`). What is far away is drawn with thinner lines and paler colours, so that a full
street is easier to look at (`town/world/outdoors.ts`).

Eight odd jobs take the place of the old task (`town/src/odd-jobs.ts`). Each is a favour for a thing that cannot walk, takes two or three
easy steps with a trail on the ground, and pays with an item no shop has: a door that opens anywhere, a biscuit that makes somebody
small, a sheet for walking through houses (`town/world/contraptions.ts`). Every half hour something comes over the whole town for a
while, worked out from the clock alone, so it costs no calls to the server: twenty minutes of golden socks on the hour, and in between
a loose goose, a small hour or a day off for gravity (`town/src/occasions.ts`).

Every house can be entered, and one's own can be furnished from 41 pieces (`town/src/room.ts`, `components/town/RoomView.tsx`). A room is
saved once, when somebody is done with it.

Played all eight odd jobs, the sock shower, the goose and a house from the inside in a production build with a test character, on a
computer's and a phone's screen. With the processor slowed down six times, the street, the map, the lighthouse and a furnished room all
still showed about 60 pictures a second. Loaded a copy of the live town under the new rules, and everybody in it kept their looks,
house and belongings.

Released it, and found on the live site that the map showed Kettle Lane when asked for Nearly Point: its place on the map was read as a
distance along the road. The camera that follows the action made the same mistake there. Both are put right, and a test now films every
place in town (`town/world/camera.test.ts`).

Made flying free and the start short, gave the odd jobs stories, and put a mountain behind the square. One press on Fly now leaps over
the roofs, holding it goes up to 42 metres, and one press lands on the nearest open ground; whoever flies towards something tall rises
over it by themselves (`town/live/flight.ts`, `town/world/skyline.ts`). Moving in takes one press, the first odd job starts by itself, and
one card always shows the next step (`components/town/NextCard.tsx`, `lib/town-guidance.ts`).

The odd jobs were all "go there, fetch it, come back". Now each is a small story made of short stretches of play: stand still until
fireflies take somebody for a lamp, creep up on a cloud that hears boots, run from a sheet that only wants to say boo. At the end there
is something to answer, and whoever was helped remembers it (`town/src/beats.ts`, `town/live/beats.ts`). Two jobs are new, and the last of
the ten turns up only after all the others. What a chapter of the hourly story is about stands on the square and grows with every
hand that helps (`town/world/showpiece.ts`).

The Late Riser is a mountain that is still asleep, under a patchwork quilt and a nightcap, with a path up and a slide down
(`town/src/mountain.ts`, `town/world/mountain.ts`). The ground, the paths and the camera all follow its height.

Ran the old and the new rules over the same events for 72 hours of town time, and both ended up with exactly the same town.
