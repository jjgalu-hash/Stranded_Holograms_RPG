# Stranded Holograms RPG

A browser game about building an island and living on it with hologram people. Also called BigBangBuilder.

## What is here

| Folder | What it holds |
| --- | --- |
| `island/` | The game: `index.html`, the code in `js/`, the character art in `art/`, the soundtrack in `music/` |
| `island/art/originals/` | The original character sheets and walk videos, made with Grok |
| `island/art/tools/` | Scripts that prepare the character art |
| `characters/` | JJ's characters from the character creator, each with its pictures, walk videos and recipe |
| `woodelves/` | JJ's nine woodelves from the character creator, each with pictures, walk and gesture videos and recipe |
| `character-creator/` | The tool that makes characters with ComfyUI. `CharacterCreator.zip` is the finished download |
| `download/` | The version players run on their own computer. `BigBangBuilder.zip` is the finished download, `BigBangBuilder-Easy-Ollama.zip` is an easier Windows one that uses the free Ollama, `BigBangBuilder-Website.zip` is for putting the game on an ordinary website, the rest is what makes and tests it |
| `hologram-demo/` | The first test of the hologram look, with Kira's original art and the tools that turn sheets and videos into characters |
| `music-originals/` | The full-size soundtrack files and the original sound effects code |
| `pictures/`, `island-previews/` | Screenshots |

## Run the game from this folder

There is no build step. Start a small web server and open http://localhost:8000:

```
python3 -m http.server 8000 -d island
```

The page loads three.js and a font from the internet. The people's live Claude replies work only on the claude.ai page, or in the download version with a player's own key.

## Download version

On Windows, don't start the `.bat` file from this repo, because the game isn't next to it here. Unpack `download/BigBangBuilder.zip` and follow `READ ME FIRST.txt` inside.

To rebuild the zip, first copy `download/blank-keys.env` to `download/files/keys.env`, then run `download/build.sh "$PWD/island" "$PWD/BigBangBuilder.zip"` from this folder. It needs node, npm and zip. `download/release.sh`, the tests and some art tools still use folder paths from the machine they were made on.

**Never commit API keys.** `keys.env` is ignored by git, so real keys belong only there.

## Stories and cartridges

`island/js/story.js` decides which story the page plays. The first story (Stranded Holograms) keeps its scenes in the code. Its people and their words are data, in `island/cartridges/island/story.json`: backstories, quests, what each of the eight says, the scenes around the ring and the ship, the old course and the ending. `jobs` in that file says who is the stranded one, the shipbuilder, the courier and the coldest of the eight; the code goes by these jobs (`STRANDED` and `BUILDER`), never by a name. `island/js/tale.js` reads and checks that file, and the game doesn't start without it. Any other story is a cartridge: one data file, `island/cartridges/<id>/cartridge.json`, plus a line in `LIST` in `story.js`.

- To make one, start with the template, the form and the checker in [`storykit/`](storykit/README.md).
- A cartridge names eight roles, its own words, and which of the first story's systems it wants (`SYSTEMS` in `story.js`). What it doesn't name is off.
- It is read as data and cleaned field by field. It can't bring code, addresses, keys, spending or a choice of model, and it can't change the child safety rules.
- Every story has its own save, its own "island from before" and its own pictures. Saved files say which story they belong to.
- New behaviour for cartridges goes into files of its own. In `main.js` there should only be a short `CT.on('system')` or `CT.cart` where the two paths part.
- The shipwreck is unfinished and hidden. Open the game with `#stories` at the end of its address, then Options, "Save, load and start over", Stories.
