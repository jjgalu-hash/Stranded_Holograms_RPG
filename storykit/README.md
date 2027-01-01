# Making a new story

A story is one file, `cartridge.json`: the name, the world, eight people with their words, and which parts of the first game it wants. No code.

- `index.html` is a form that fills it in, lists what is missing and copies the finished file. `node tests/serve.mjs storykit 8104` opens it on your own computer at http://127.0.0.1:8104/.
- `blank.json` is the empty template, `example.json` a small finished story.
- `node storykit/new.mjs lighthouse "The Last Light"` makes a folder for a new story and puts it on the game's list, hidden. A filled-in file can follow as the third word.
- `node storykit/check.mjs lighthouse` (or a file) lists what stops the game from opening it, what is missing or gets cut off, and what is worth a thought.

Write a part's id, like `Xcook`, wherever a text means that person, because somebody else may get the part. `{Xcook.they}` and `{Xcook.has/have}` follow along. In `about`, it's just `{they}` and `{has/have}`.

What a file can't do yet: its own quests, goals or ending, its own enemies, another island. Those need code. With Claude connected, somebody who hasn't spoken yet still greets with the first story's line, "I'm awake, for real this time".
