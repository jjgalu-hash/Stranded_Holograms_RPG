# Making a new story

A story is one file, `cartridge.json`: the name, the world, eight people with their words, and which parts of the first game it wants. No code.

- `index.html` is a form that fills it in, lists what is missing and copies the finished file. `node tests/serve.mjs storykit 8104` opens it on your own computer at http://127.0.0.1:8104/.
- `blank.json` is the empty template, `example.json` a small finished story.
- `node storykit/new.mjs lighthouse "The Last Light"` makes a folder for a new story and puts it on the game's list, hidden. A filled-in file can follow as the third word.
- `node storykit/check.mjs lighthouse` (or a file) lists what stops the game from opening it, what is missing or gets cut off, and what is worth a thought.

Write a part's id, like `Xcook`, wherever a text means that person, because somebody else may get the part. `{Xcook.they}` and `{Xcook.has/have}` follow along. In `about`, it's just `{they}` and `{has/have}`.

Old age: `"aging": "same"` (or nothing) keeps the first story's rule, `"never"` switches it off, and a list changes the numbers it names, in hours of play:

    "aging": {"generations": 2, "late": 2, "lifetimes": [[70, 1, 2], [30, 2, 4]]}

`generations`: how many generations must follow before one grows old. `late`: how long anybody born after that lives at least before their time is drawn. `lifetimes`: how many people out of a hundred, and between how many hours they still have. Children never die, and whoever dies is born again as a child.

What a file can't do yet: its own quests, goals or ending, its own enemies, another island. Those need code. With Claude connected, somebody who hasn't spoken yet still greets with the first story's line, "I'm awake, for real this time".
