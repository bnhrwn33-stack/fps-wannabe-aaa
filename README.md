# FPS Wannabe – realistic edition

Browser FPS in a single HTML file. Open `index.html` or play the hosted link; nothing to install.

This is a separate edition of the original game: same rules, maps and controls, with realistic 3D fighters,
weapons and gloves, and a simpler menu.

* `src/original.html` – the original game, untouched. `python src/build.py` builds `index.html` from it.
* `src/soldier3d.js`, `src/guns3d.js` – fighters, first-person hands and weapons.
* `src/env3d.js`, `src/env_patch.py` – walls, crates and ground on all five maps (textures from `tools/map_textures.py`).
* `src/ui.py`, `src/ui.css`, `src/menu.html` – the menu.
* `tools/` – Blender scripts that produced the models and face textures.

Human base meshes, skins, hair and eyes: MakeHuman / MPFB assets (CC0).
