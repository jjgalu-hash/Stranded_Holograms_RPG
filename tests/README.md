# Checks for the stories

They play the game in a headless browser and need Playwright, an unpacked `three@0.180.0` npm package (`THREE=<folder>`) and an island file saved from the game (`SAVE=<file>`). Never commit an island file: it holds somebody's chats.

- `node serve.mjs <island folder> <port>` serves a copy of the game.
- `node drive.mjs <port> <out.json> save|new` plays 1200 steps with fixed luck. Run it on the old and the new version, then `python3 cmp.py old.json new.json`: the first story must come out the same.
- `node ship.mjs` plays the shipwreck. `node logic.mjs` switches stories, checks that saves and files never mix, and feeds the reader broken cartridges. Both use port 8102 (or `GAME=<address>`).
- `node camp.mjs` checks the camp rules without a browser. `node beach.mjs` plays the first days on the beach, and also uses port 8102.
