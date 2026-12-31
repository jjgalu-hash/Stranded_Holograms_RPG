# Checks for the stories

They play the game in a headless browser and need Playwright, an unpacked `three@0.180.0` npm package (`THREE=<folder>`) and an island file saved from the game (`SAVE=<file>`). Never commit an island file: it holds somebody's chats.

- `node serve.mjs <island folder> <port>` serves a copy of the game.
- `node drive.mjs <port> <out.json> save|new` plays 1200 steps with fixed luck. Run it on the old and the new version, then `python3 cmp.py old.json new.json`: the first story must come out the same.
- `node ship.mjs` plays the shipwreck. `node logic.mjs` switches stories, checks that saves and files never mix, and feeds the reader broken cartridges. Both use port 8102 (or `GAME=<address>`).
- `node cast.cjs 0` to `7`, and `node cast.cjs new`: all eight parts are played by other people of the other gender. It puts them in every state (here, buried, a star, a child, reborn, awake, aboard, buried after a rebirth), opens every scene, asks a stand-in for Claude and presses 200 buttons. A name, picture or drawing of the usual eight that turns up is a `BAD` line. `node cast-ship.cjs` and `node cast-ship.cjs cast` do the same for the shipwreck, and `node cast-rebirth.cjs` checks that every life keeps its own picture. Run them after any change to how people look or are named. In the game, looks are only asked for through `lookOf` and `faceOf` in `js/main.js`.
