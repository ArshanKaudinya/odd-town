# The live town: what to design

Everything here already works at `/live` in a plain version. Design it any way you like; the
list is what each part has to show and do. The site's colours and type are in `app/globals.css`.

**What it is.** One cartoon town that runs all day and night, the same for everybody. People
move their own residents in, tell them what to do, and type things that then happen on the street.

**What matters most, in order**

1. Watching. The picture is the page. Somebody who does nothing should still enjoy it.
2. Making something happen, in one step, without an account.
3. Having somebody of your own in town, which is the reason to come back tomorrow.

## The picture

- 16:9, drawn at 1920 by 1080, any size on the page. Speech bubbles, name tags and the caption at the
  bottom left are drawn inside it. On small screens the words get larger by themselves.
- Tell me if you want another shape on phones, such as 4:5. It can be done, and it changes how scenes are framed.
- Sound starts off, because browsers insist.

## Screens and states

| Part | What it shows | What people can do | States to draw |
|---|---|---|---|
| **Top line** | Day and time in town, how many are watching, how many live there | | Watching alone |
| **Picture** | The town, live | Drag along the road, pinch or zoom, press on somebody | Opening (a few seconds), could not open, a newer version is about to load |
| **Camera controls** | Which way of watching is on | Follow the action, follow one person, look around freely, closer, further, sound, full screen | Each of the three ways of watching |
| **Watching something again** | A clear sign that this is not live, with the title and time | Back to live | |
| **Make something happen** | The name of the street they are looking at, a text box of up to 200 letters | Send it | Empty, being written (up to a minute), starts in 12 seconds, happening now, over, refused, not understood, too many in a row, "the town did its best with the words it knows" |
| **Move somebody in** | See "A new resident" below | Make them, or "Surprise me" | Name taken, plot just taken, already have three |
| **My residents** (up to 3) | Name, what they are doing this second | See "Orders" below | On the way in, asleep, busy in a scene, move out (asks first) |
| **Anybody's card** | Name, job, what they want most, home street, what they are doing and where, who they like and cannot stand, what happened to them lately | Follow them, open somebody they feel strongly about, watch a moment again | Brand new, with nothing on it yet |
| **Map** | Every street with its name, its houses, free plots, where something is going on, where you are | Go to a street, pick a free plot | Main Street (always full), a street nobody lives on yet |
| **Right now and up next** | Every scene being played, and the next few with a countdown | Go there | Quiet, as at night |
| **Going round** | A rumour as people tell it now, how many have heard it | See what really happened | None |
| **Feuds and friends** | The strongest five of each | Open either person | None |
| **Everything that happened** | The full log since the first day: day, time, title, one sentence, whether it was somebody's idea | Watch again (recent ones), go further back, only my resident | Loading, empty |

## A new resident

A first name (137 to pick from) and maybe a second (95), a sign for the house (50), and these choices. A live
preview of the character would help a lot, and I can supply a drawing of any combination.

- Looks: 17 kinds (person, cat, dog, fox, rabbit, bear, mouse, pig, cow, monkey, bird, frog, shark,
  dinosaur, robot, alien, monster), 9 hairs, 15 hats, 7 things for the face, 13 outfits, height, and
  colours for skin or coat, hair, top, trousers and details, from the same 28.
- Character: 30 jobs, 20 things to want, 12 tempers, 3 kinds of hours (early bird, ordinary, night owl).
- House: wall and roof colour. Optional: a plot picked on the map.

That is a lot for one form. Steps, or "Surprise me" first and changes after, would both work.

## Orders

- **Say** one of 40 ready lines, sorted by mood.
- **Do** one of 31 actions, in one of 11 moods, holding something or nothing.
- **Go and see** anybody in town. What comes of it is up to the two of them.
- **Change clothes**: hat, outfit, colour.
- **Come to where I am looking.**
- **Do as they like**, which ends whatever they were told.

People pick from lists for orders, names and signs, and do not type, so that nothing unsafe
reaches the street. The only place to type is "Make something happen".

The twelve original residents of Main Street stay. Nobody can control them, but anybody can visit them.

## Decisions I need from you

1. How do people get to the town from the home page?
2. Phones: picture on top with sheets that slide over it, or a page that scrolls?
3. Does a visitor see everything at once, or only the picture and two buttons, "Make something happen" and "Move in"?
