# Gravity Shift

**Entry for [GitHub Game Off 2026](https://itch.io/jam/game-off-2026) — theme: SHIFT**

A third-person arena shooter set on a neon construction site, where you can kick the floor out from under everyone. Hit one of the magenta gravity panels and the whole arena turns 90° — that wall becomes the floor, and every other fighter, crate, barrel and rocket falls. You land on your feet.

**Play in the browser:** [va1ent.itch.io/gravity-shift](https://va1ent.itch.io/gravity-shift)

## Controls

| Input | Action |
| --- | --- |
| Mouse | Look / aim (click to capture the mouse) |
| W A S D | Walk · double-tap a direction to dive-roll that way (costs stamina) |
| Shift | Sprint · vaults low walls and boxes, climbs onto long ones · you can shoot on the run |
| Space | Jump · from a sprint it's a hands-first dive · hold to reach for ledges |
| C (hold) | Crouch · Shift + C = slide (slide into someone to kick them) |
| C at low cover | Take cover behind a low wall or box · hold right mouse to rise and shoot |
| Left mouse | Fire the selected weapon |
| Right mouse (hold) | Aim: zoomed view, tighter shots |
| Middle mouse | Fire a rocket from the wrist launcher, whatever is in your hands |
| Wheel / Q · 1 2 3 4 | Pistol · launcher · shotgun · rifle |
| E | Kick — knocks fighters down, sends boxes and spiders flying · at a magenta panel the arena turns 90° |
| T | Wave — offer or accept an alliance |
| R / Esc | Reload / pause |

Gamepad: left stick move (click = sprint), right stick look (click = dodge), LT fire, RB aim, RT rocket, A jump, X kick, B crouch / slide, D-pad up wave, Y next weapon, LB reload, Start pause. All keys and buttons can be remapped in Options.

## Features

- **Turn the whole arena.** Kick a magenta gravity panel on a wall and the arena rotates 90°: that wall becomes the floor, and every fighter, crate, barrel and rocket falls with it
- **Shoot out the grid.** Enough damage to a gravity panel knocks all of them offline for 30 seconds, with a countdown on the panels
- **Parkour combat:** sprint, vault, slide-kick, ledge grabs and climbs, dive-rolls (fire while diving sideways), cover behind low walls, rocket jumps
- **Five weapons:** pistol, automatic rifle, shotgun, a wrist rocket launcher always at hand, and a big three-rocket launcher found in the arena — plus kicks
- **Alliances mid-match:** wave, bow, and fight as a team until the round ends; bots make alliances too and gang up on whoever is winning
- **Bots** (0–7) at four skill levels with a view cone and reaction times; they take cover, use the panels and pick up weapons and medkits
- **Four hand-picked arenas** and seeded generated ones — share a seed to replay the same layout
- **Kill-streak announcements** from TRIPLE KILL upwards, crossed out when someone ends the streak
- **Wall-crawling spiders** that ignore gravity turns
- **A six-room tutorial:** advanced traversal, target practice, rocket jumping, arena shift, alliances and a first fight
- **Options:** five fighter styles (neon lines, solid, shiny, ink, ink gloss), five explosion styles, game speed, remappable keys and gamepad buttons, aim assist
- **No engine:** a custom WebGL renderer in one self-contained HTML file, with motion-capture animation and recorded sound effects and music

## Building

The game is plain JavaScript with no dependencies. `index.html` is the built, self-contained game; to rebuild it after editing anything in `src/` or `shell.html`:

```
python3 build.py
```

Then open `index.html` in a browser. The build also produces `viewer.html`, a motion and pose viewer for the animation clips.

| File | Contents |
| --- | --- |
| `shell.html` | Page, menus, styles |
| `src/01_engine.js` | Math, WebGL renderer, level and panel shaders |
| `src/02_world.js` | Voxel level, generator, collision, rotations, navigation |
| `src/02b_deco.js` | Pipes, vents, cables, lamps, machinery and gravity-panel dressing |
| `src/02c_decals.js` | Numerals and stains on the walls and floors |
| `src/03_chars.js` | Fighters: movement, parkour, dodges, ragdolls |
| `src/04_combat.js` | Weapons, explosions, props, gibs, kill feed and streaks, sound |
| `src/04a_spider_model.js` · `src/04b_spiders.js` | Spiders |
| `src/04c_rigid.js` | Rigid-body physics for boxes and barrels |
| `src/04d_alliance.js` | Alliances and team scoring |
| `src/04e_sound_data.js` | Sound effects and music (compressed; not MIT — see Credits under License) |
| `src/04f_hardfx.js` | Explosion styles |
| `src/05_ai.js` | Bots |
| `src/06_game.js` | Game loop, input, camera, HUD |
| `src/06c_menu.js` | Menus, options, key remapping, audio |
| `src/07_tutorial.js` | Tutorial rooms, drones, objectives |
| `src/08_anim_data.js` | Animation clips (compressed; Mixamo, not MIT) |
| `src/08_model_data.js` | Character mesh (compressed; Mixamo, not MIT) |
| `src/08_skin.js` | Skinned-mesh renderer and animation blending |
| `viewer/` | Motion and pose viewer |

## How AI was used

Designed and directed by me; the code was written with Claude (Anthropic's AI assistant) from my design and feedback.

## License

Code: MIT — see [LICENSE](LICENSE).

The character model (`src/08_model_data.js`, converted from a Mixamo-rigged GLB) and the animation clips (`src/08_anim_data.js`) come from Adobe Mixamo and are used under Mixamo's terms. They are **not** covered by the MIT license and may not be redistributed on their own.

The sound effects and music (`src/04e_sound_data.js`) are **not** covered by the MIT license either. They include [Pixabay](https://pixabay.com/) sound effects, used under the [Pixabay Content License](https://pixabay.com/service/license-summary/) (they may not be redistributed on their own), and sounds generated with [ElevenLabs](https://elevenlabs.io/).

## Special thanks

- to **Kiddos** for the sound design and music
- to [Pixabay](https://pixabay.com/) and the creators: squarebun, freesound_community, universfield, senhor_a, strachszydło, soundreality, virtual_vibes
- to **ElevenLabs** for additional generated sounds
- to **Adobe Mixamo** for the character model and animations
