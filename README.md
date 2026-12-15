# 💀 Skeleton Showdown / 🧝 Elf Off!

A two-player webcam game. Stand in front of your camera and you each turn into a glowing cartoon character
that tracks your body. Strike poses to set off silly effects and sounds.

Pick your crew on the start screen:

- **💀 Skeletons**: spooky bones, ghosts and rattles.
- **🧝 Elves**: Christmas elves with striped tights, curly bell shoes, falling snow and twinkling lights.

**No install, no build step.** It's plain HTML, CSS and JavaScript that runs in the browser.

## Play

- **💀 Bone-Off** / **🎄 Elf-Off**: the game calls out a pose. The first skeleton to strike it scores. First to 5 wins.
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

## Elf poses

| Pose | How | What happens |
|---|---|---|
| ⭐ **Tree Topper** | Hands together high above your head | A gold star appears on top and you get wrapped in blinking Christmas lights |
| 👼 **Snow Angel** | Arms up and out in a big V | You sprout flapping angel wings and a halo, snowflakes burst out, a choir sings |
| 🦌 **Reindeer** | Hands on your head like antlers | Antlers grow, your nose glows red, *boop*, galloping sleigh bells |
| 🎅 **Ho Ho Ho** | Both hands on your belly | You grow a Santa beard and a jiggly belly, "HO HO HO", presents fly out |
| 🔔 **Jingle Kick** | Lift one knee up high | Your shoe bell rings out "Jingle Bells" and presents and candy canes go flying |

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
- **Sound:** synthesised live with the Web Audio API (`js/audio.js`), so there are no audio files.
- `?theme=elves` picks the theme, and `?demo=boneoff` or `?demo=free` jumps straight into demo mode.

## Files

```
index.html      page + menu
style.css       spooky styling
js/main.js      camera, player tracking, game loop, Bone-Off rules
js/poses.js     both themes, their poses, and how poses are detected
js/skeleton.js  skeleton drawing + pose effects
js/elf.js       elf drawing + pose effects
js/effects.js   flying bones, ghosts, presents, candy canes, snowflakes, sparkles, shout text
js/audio.js     synthesised sound effects
js/demo.js      robot skeletons for demo mode
```
