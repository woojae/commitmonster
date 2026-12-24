# commitmonster

A furry blue monster eats your codebase, one character at a time, inside a
full-page Visual Studio Code lookalike.

Live version of the little "Commit Monster" program from woojae.github.io,
grown into its own site.

## Running it

It is a static site with no build step. Open `index.html` in a browser, or
serve the folder:

```sh
python3 -m http.server 8000
```

Then visit http://localhost:8000.

## What is in the box

- `index.html` — the workbench: title bar, activity bar, explorer, tabs,
  editor, panel, status bar, command palette.
- `css/style.css` — Dark+ styling for the workbench.
- `js/snacks.js` — the code samples he eats. Real excerpts from SQLite, Lua,
  Redis, curl, Go, CPython, React and Rust; each carries its license in its
  header comment.
- `js/app.js` — the monster, the canvas editor, and all the workbench wiring.
- `js/muncher.js` — Commit Muncher, the maze game behind `muncher.game` in
  the Explorer (see below).
- `js/evolution.js` — the family tree behind `monster.evolution` in the
  Explorer (see below), with its pictures in `img/evolution/`.
- `img/posters/` — the thumbnail for each music video.
- `vendor/` — pinned local copies of the Codicons and Press Start 2P fonts, so
  the page loads nothing from third-party hosts until you play the music video
  (see `vendor/README.md`).

## Controls

| Action | How |
| --- | --- |
| Feed him | **Feed Me** button, `Space`, or Run in the menu bar |
| Frenzy | Click inside the editor while he eats |
| Stop / resume | **Stop** button or `Esc` |
| Hunger | Slider in the Commit Monster pane, or click the cookie in the status bar |
| Command palette | `⇧⌘P` or `F1`; `⌘P` for snacks only |
| Toggle side bar / panel | `⌘B` / `⌘J` |
| Your own code | Open `my-code.txt`, paste, press Feed Me |
| Extensions | `⇧⌘X`, search the list, click a row for details, Install / Uninstall |
| Play Commit Muncher | Open `muncher.game` in the Explorer, or `Commit Muncher: Play` in the palette |
| See him evolve | It is the front page. Later, open `monster.evolution` in the Explorer, or `Commit Monster: Show Evolution` in the palette |
| Watch him evolve | Open `commit-monster-evolution.mp4` in the Explorer, press **Evolution video** on the front page, or `Commit Monster: Play Evolution Video` in the palette |
| Watch the music video | Open `music-video-opus-5.6-blender.mp4` in the Explorer, or `Commit Monster: Play Music Video` in the palette |
| Watch the Opus 5.6 video | Open `music-video-opus-5.6.mp4` in the Explorer, or `Commit Monster: Play Music Video (Opus 5.6)` in the palette |
| Watch the Opus 5.5 video | Open `music-video-opus-5-5.mp4` in the Explorer, or `Commit Monster: Play Music Video (Opus 5.5)` in the palette |
| Watch the Fable 5.2 Blender v2 video | Open `music-video-fable-5.2-blender-v2.mp4` in the Explorer, or `Commit Monster: Play Music Video (Fable 5.2 Blender v2)` in the palette |
| Watch the Fable 5.2 Blender video | Open `music-video-fable-5.2-blender.mp4` in the Explorer, or `Commit Monster: Play Music Video (Fable 5.2 Blender)` in the palette |
| Watch the Fable 5.2 video | Open `music-video-fable-5.2.mp4` in the Explorer, or `Commit Monster: Play Music Video (Fable 5.2)` in the palette |
| Watch the OpenAI Astra 6.3 Blender video | Open `music-video-openai-astra-6-3-blender.mp4` in the Explorer, or `Commit Monster: Play Music Video (OpenAI Astra 6.3 Blender)` in the palette |
| Watch the OpenAI Astra 6.3 video | Open `music-video-openai-astra-6-3.mp4` in the Explorer, or `Commit Monster: Play Music Video (OpenAI Astra 6.3)` in the palette |
| Watch the OpenAI Astra 6.2 video | Open `music-video-openai-astra-6-2.mp4` in the Explorer, or `Commit Monster: Play Music Video (OpenAI Astra 6.2)` in the palette |
| Watch the OpenAI Astra 6 video | Open `music-video-openai-astra-6.mp4` in the Explorer, or `Commit Monster: Play Music Video (OpenAI Astra 6)` in the palette |
| Watch the Gemini 4 Neon video | Open `music-video-gemini4-neon.mp4` in the Explorer, or `Commit Monster: Play Music Video (Gemini 4 Neon)` in the palette |
| Watch the Gemini 4 Hydrogen video | Open `music-video-gemini4-hydrogen.mp4` in the Explorer, or `Commit Monster: Play Music Video (Gemini 4 Hydrogen)` in the palette |
| Watch the Gemini Flash 3.8 video | Open `music-video-gemini-flash-3-8-High.mp4` in the Explorer, or `Commit Monster: Play Music Video (Gemini Flash 3.8)` in the palette |

## Commit Muncher

`muncher.game` is a Pac-Man-style arcade game starring the monster. He runs the
classic maze, drawn as an editor-blue neon outline. Pellets are syntax-colored
code glyphs, power pellets are cookies, and the four chasers are bugs:
NullPointer, RaceCondition, OffByOne and MemoryLeak, each with the classic
scatter/chase personality. Eat a cookie and the bugs become edible for a few
seconds; eaten bugs return to their house as eyes. A "PR" merge badge appears
twice a level as a bonus, and there is an extra life at 10,000.

Arrows or `WASD` to move, `P` or `Esc` to pause, swipe or the on-screen d-pad
on touch. The game pauses when you switch tabs. Your best score is kept in
`localStorage`; nothing leaves the page. Eating bugs, clearing a maze and
losing all show up in the terminal and the Timeline.

## Evolution

`monster.evolution` is the front page: it is the tab on top when the site loads.
It opens on Opus 5.6 Blender, the best so far, and lines up what each model turned the monster into across the
thirteen music videos, plus the original from this site, as a git graph with a
lane per lab. Press **Evolve** to play it through from the original, or step with `←` and `→`.
`Space` or a click throws him some code, and dragging turns the 3D ones around.
Below the graph is a chart of which body parts each film gave him, and a wall
that shows the same lyric in every film. Clicking a still plays that film from
that line.

- The flat monsters are drawn live in `js/evolution.js`, following each film's
  own drawing code where there was any and its frames where there was not.
- The Fable 5.2 Blender, Opus 5.6 and Opus 5.6 Blender monsters are turntable
  renders of the models used in those films. The Astra 6.3 Blender one is
  rebuilt from its frames.
- Each atlas in `img/evolution/` is six cells wide: four mouth shapes, then one
  frame per 15 degrees. Each `film-*.webp` strip is one still plus five lyrics.
- To add a film, add an entry to `FORMS` with its `VIDEOS` key, its lane, what
  changed, and either a `draw` function or an `atlas`. The columns in
  `css/style.css` and the graph's `viewBox` in `index.html` are set for fourteen.

Each 3D monster loads when he is next in line, and the stills load when you
scroll down to them.

## Music video

`commit-monster-evolution.mp4` plays [the evolution video](https://youtu.be/jh5QIbXIZN8):
every version of him in 80 seconds, with its own music.
`music-video-opus-5.6-blender.mp4` is already open in the tab beside the front page,
and is the default for `Commit Monster: Play Music Video`. It plays the
[Commit Monster music video generated by Opus 5.6 in Blender](https://www.youtube.com/watch?v=JYvWw_Vy3lk).
`music-video-fable-5.2-blender.mp4` plays [the one generated by Fable 5.2 in Blender](https://www.youtube.com/watch?v=RsFNXH9_s6g),
`music-video-fable-5.2-blender-v2.mp4` plays [Fable 5.2 in Blender v2](https://www.youtube.com/watch?v=_vcJOdVcwjs),
`music-video-fable-5.2.mp4` plays [Fable 5.2's first take](https://www.youtube.com/watch?v=98CFtUSeRVU),
`music-video-opus-5-5.mp4` plays the [original music video](https://www.youtube.com/watch?v=rKczy5114so),
`music-video-opus-5.6.mp4` plays [the one generated by Opus 5.6](https://www.youtube.com/watch?v=N94uCrZGQns),
`music-video-openai-astra-6.mp4` plays [the one generated by OpenAI Astra 6](https://www.youtube.com/watch?v=bD6NakUw7sE),
`music-video-openai-astra-6-2.mp4` plays [the one generated by OpenAI Astra 6.2](https://youtu.be/dwcV_1Hdwy4),
`music-video-openai-astra-6-3.mp4` plays [the one generated by OpenAI Astra 6.3](https://www.youtube.com/watch?v=8pMNRsgYR1s),
`music-video-openai-astra-6-3-blender.mp4` plays [the one generated by OpenAI Astra 6.3 in Blender](https://www.youtube.com/watch?v=S6AfzzxziVs),
`music-video-gemini4-hydrogen.mp4` plays [the one generated by Gemini 4 Hydrogen](https://youtu.be/gcmCRXLSluE),
`music-video-gemini4-neon.mp4` plays [the one generated by Gemini 4 Neon](https://youtu.be/D_Wh6rSlRm0), and
`music-video-gemini-flash-3-8-High.mp4` plays [the one generated by Gemini Flash 3.8 (High)](https://youtu.be/b6Xn00iW12I).
Each shows its YouTube thumbnail, from a local copy in `img/posters/`, until you
press play. A new video needs one named after its file. Only on play does it embed the player
from `youtube-nocookie.com`, the one third-party origin the Content Security
Policy allows, as a frame. Closing or leaving the tab removes the player.
All fourteen share one player, defined in the `VIDEOS` table at the top of `js/app.js`;
`VIDEO_ID` there picks the default.

## Extensions

The Extensions view is a tiny marketplace. Installs are remembered in
`localStorage`.

- **Cookie Jar** puts a jar in the status bar. He earns a cookie every 8 lines
  he eats. Click the jar to give him one: a frenzy while he is eating, more
  hunger while he is not.
- **Bug Seasoning** sprinkles `TODO`, `FIXME` and `HACK` comments through every
  snack before he eats it, so the Problems panel fills up and the bug counter
  climbs faster.
- **Commit Monster** cannot be uninstalled. He ate the uninstaller.

A small console API is exposed as `window.CommitMonster` (`feed`, `pause`,
`resume`, `frenzy`, `openFile`, `commit`, `play`, `watch`, `tick`, `install`,
`uninstall`, `extensions`, `evolution`). `watch` takes a video id and a start
time in seconds. The game has its own as `window.CommitMuncher`
(`start`, `pause`, `toggle`, `playing`, `score`), and so does the family tree as
`window.CommitEvolution` (`evolve`, `go`, `forms`, `current`).
