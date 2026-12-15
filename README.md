# 💀 Skeleton Showdown · 🧝 Elf Off! · 🦸 Hero Hustle · 🐰 Hop Off! · ☘️ Jig Off!

A two-player webcam game. Stand in front of your camera and you each turn into a glowing cartoon character
that tracks your body. Strike poses to set off silly effects and sounds.

Pick your crew on the start screen:

- **💀 Skeletons**: spooky bones, ghosts and rattles.
- **🧝 Elves** (Christmas): striped tights, curly bell shoes, falling snow and twinkling lights.
- **🦸 Superheroes**: capes, masks and chest emblems over a city skyline with searchlights.
- **🐰 Bunnies** (Easter): long ears, whiskers and buck teeth in a sunny flower meadow.
- **☘️ Leprechauns** (St. Patrick's): top hats, ginger beards and buckled shoes on rainbow hills.

Every crew has five themed poses **plus a booty shake**: wiggle your hips side to side fast and a big
cartoon booty pops out and shakes to a funky bass line.

## Play

- **Battle mode** (Bone-Off, Elf-Off, Hero Duel, Hop-Off, Jig-Off): the game calls out a pose. The first player to strike it scores. First to 5 wins.
- **🦴 Free Play**: no rules, just goof around.
- **Watch Demo**: two robot players face off so you can see it without a camera.

Player 1 stands on the **left**, Player 2 on the **right**. Stand 2–3 m back so your whole body is in frame.

## Skeleton poses

| Pose | How | What happens |
|---|---|---|
| 🙌 **Raise the Dead** | Both arms up high | Your skull boings up on a spring and does flips, with a spooky "wooOOoo" |
| ✈️ **T-Bone** | Arms straight out | Your ribs light up and play like a xylophone, and your bones rattle |
| 🤯 **Skull Scratcher** | Both hands on your head | Your jaw chatters, your eyes glow red, and you cackle "nyeh heh heh" |
| 🦩 **Flamingo** | Lift one knee high | That leg flies apart into spinning bones, *boing*, and snaps back |
| 😎 **Dab** | Face in one elbow, other arm up and out | Sunglasses drop on, your skull spins, ghosts fly out of your ribs, spooky horn |
| 🍑 **Bone Shaker** | Wiggle your hips side to side, fast | A bony booty rattles and bones fly out |

## Elf poses

| Pose | How | What happens |
|---|---|---|
| ⭐ **Tree Topper** | Hands together high above your head | A gold star appears on top and you get wrapped in blinking Christmas lights |
| 👼 **Snow Angel** | Arms up and out in a big V | You sprout flapping angel wings and a halo, snowflakes burst out, a choir sings |
| 🦌 **Reindeer** | Hands on your head like antlers | Antlers grow, your nose glows red, *boop*, galloping sleigh bells |
| 🎅 **Ho Ho Ho** | Both hands on your belly | You grow a Santa beard and a jiggly belly, "HO HO HO", presents fly out |
| 🔔 **Jingle Kick** | Lift one knee up high | Your shoe bell rings out "Jingle Bells" and presents and candy canes go flying |
| 🍑 **Jingle Jiggle** | Wiggle your hips side to side, fast | Striped booty shake with sleigh bells |

## Superhero poses

| Pose | How | What happens |
|---|---|---|
| 🦸 **Power Pose** | Fists on your hips, elbows out | Golden light rays, glowing chest emblem, billowing cape, heroic brass fanfare |
| 🚀 **Up, Up & Away** | One fist straight up, other arm down | You take off into the air with speed lines and a dust cloud, *whoosh* |
| 👀 **Laser Eyes** | Both hands around your eyes like goggles | Red laser beams shoot out of your eyes, *pew pew* |
| 💪 **Mega Flex** | Elbows out at your sides, fists up | Your biceps bulge, your emblem glows, power-up sound |
| 👊 **Super Punch** | Punch one arm straight out to the side | Your fist gets huge and a comic-book "POW!" bursts out |
| 🍑 **Super Shake** | Wiggle your hips side to side, fast | Your cape flips up for a starry booty shake |

## Easter bunny poses

| Pose | How | What happens |
|---|---|---|
| 🐰 **Bunny Ears** | Both hands on your head like ears | Your ears shoot up super tall and twitch, *boing*, jelly beans fly |
| 🧺 **Egg Basket** | Hands together down low in front | A basket of eggs appears in your hands and eggs pop out |
| 🥕 **Carrot Crunch** | One hand at your mouth, other arm down | You munch a carrot down to the stub with puffy cheeks, *crunch crunch* |
| 🐣 **Chicken Wings** | Hands at your armpits, elbows out | Hopping baby chicks pop out, *peep peep* |
| 🥚 **Giant Egg** | Hands together high above your head | A giant painted egg wobbles around you, cracks, and you hatch out with chicks |
| 🍑 **Cottontail Shake** | Wiggle your hips side to side, fast | A fluffy booty with a wagging cottontail, jelly beans everywhere |

## Leprechaun poses

| Pose | How | What happens |
|---|---|---|
| 👞 **Irish Jig** | Lift one knee up high | A fiddle jig plays, your shoe buckles sparkle, shamrocks fly from your feet |
| 🌈 **Rainbow** | Hands together high above your head | A rainbow arcs over you with a pot of gold that spills coins, harp music |
| ☘️ **Shamrock Shower** | Arms up and out in a big V | A giant shamrock spins overhead and shamrocks rain everywhere |
| 🪙 **Coin Toss** | One arm straight up, other arm down | Gold coins shower out of your raised hand, *cha-ching* |
| 🎩 **Hat Tip** | One hand on top of your head, other arm down | Your top hat pops off and spins in the air and gold coins tumble out |
| 🍑 **Lucky Wiggle** | Wiggle your hips side to side, fast | A green booty with a gold patch shakes out coins and shamrocks |

## Full screen

The game goes full screen when you start, and everything scales to the screen, so it works well
on a TV or projector. The mouse cursor and buttons hide themselves after a few seconds, and the
screen is kept awake while you play.

| Key | Does |
|---|---|
| `F` | Full screen on/off |
| `M` | Sound on/off |
| `H` | Hide/show the camera image (characters only) |
| `Esc` | Leave full screen, press again for the menu |

## Run it

The camera needs `https://` or `localhost`, so opening the file directly won't work. Serve the folder:

```bash
python3 -m http.server 8000
```

Then open http://localhost:8000.

### GitHub Pages

In the repo go to **Settings → Pages**, set the source to **Deploy from a branch**, choose `main` and `/ (root)`, and save.
After a minute it's live at `https://<your-username>.github.io/b1z1/`.

## How it works

- **Body tracking:** [MediaPipe Pose Landmarker](https://ai.google.dev/edge/mediapipe/solutions/vision/pose_landmarker)
  (`numPoses: 2`), loaded from a CDN. It runs entirely in your browser and no video leaves your computer.
- **Characters:** drawn on a `<canvas>` from the 33 body landmarks (`js/skeleton.js`, `js/elf.js`).
- **Pose detection:** simple geometry rules measured in shoulder-widths (`js/poses.js`). A pose must be held for ~0.35 s.
  The booty shake is spotted by watching your hips swing back and forth (relative to your shoulders) over about a second.
- **Sound:** synthesised live with the Web Audio API (`js/audio.js`), so there are no audio files.
- `?theme=elves` picks the theme, and `?demo=boneoff` or `?demo=free` jumps straight into demo mode.

## Files

```
index.html      page + menu
style.css       spooky styling
js/main.js      camera, player tracking, game loop, Bone-Off rules
js/poses.js       all themes, their poses, and how poses (and the booty shake) are detected
js/skeleton.js    skeleton drawing + pose effects
js/elf.js         elf drawing + pose effects
js/toon.js        shared cartoon body used by the hero, bunny and leprechaun
js/hero.js        superhero costume + pose effects
js/bunny.js       Easter bunny costume + pose effects
js/leprechaun.js  leprechaun costume + pose effects
js/booty.js       the booty shake, for every theme
js/backgrounds.js scenery for each theme
js/effects.js     flying bones, ghosts, presents, coins, eggs, chicks, shamrocks, POW! bursts, shout text
js/audio.js     synthesised sound effects
js/demo.js      robot skeletons for demo mode
```
