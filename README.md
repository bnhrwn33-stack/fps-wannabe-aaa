# FPS Wannabe – realistic edition

Browser FPS in a single HTML file. Open `index.html` or play the hosted link; nothing to install.

This is a separate edition of the original game: same rules, maps and controls, with realistic 3D fighters,
weapons and gloves, and a simpler menu.

* `src/original.html` – the original game, untouched. `python src/build.py` builds `index.html` from it.
* `src/soldier3d.js`, `src/guns3d.js` – fighters, first-person hands and weapons.
* `src/env3d.js`, `src/env_patch.py` – walls, crates and ground on all five maps (textures from `tools/map_textures.py`).
* `src/ui.py`, `src/ui.css`, `src/menu.html` – the menu.
* `src/arsenal3d.js` – six extra weapons, fists, weapon skins, palms, trees and bushes.
* `src/play.js` – firing, reloading, knife and fist animation, camera views (key P), peeking around walls (hold J / K, Siege Q / E),  a core bomb in the middle of every map (hold E for 10 seconds, Agents rules), a 1v1 duel with a gun ladder (even kill target up to 100, instant return) and bots of three levels, practice targets, skins screen.
* `src/perf3d.js` – speed: merged map pieces, lighter lighting on built-in graphics, memory cleanup.
* `src/net.js` – rooms between computers. Players meet through a public MQTT message server (traffic is encrypted with a key made
  from the room code), then switch to a direct WebRTC connection when the networks allow it. PeerJS is the backup way in.
* `src/play_patch.py` – connects all of these to the original game.
* `tools/` – Blender scripts that produced the models and face textures.

Human base meshes, skins, hair and eyes: MakeHuman / MPFB assets (CC0).
