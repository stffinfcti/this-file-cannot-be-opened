# This file cannot be opened.

**What it is for:** the old letters, school work, games and songs that nothing opens any more, because the programs are gone. You put such a file into a folder. This agent finds out which program it needs, builds the old computer that program ran on, opens the file there, and gives it back as one page that runs in any browser.

**Live: https://sprite-gamma-caqib.sprites.app**

[![A computer of 1995 on red. On its screen Doom has just finished a level that somebody played one night in June 1995.](docs/page.jpg)](https://sprite-gamma-caqib.sprites.app)

You give it a file from 1991. It looks at the bytes, thinks about which program made them, fetches that program from the archives that still have it, builds a whole PC around it (DOS, sound card, the exact version), sits down in front of it and types. When the screen shows what the file says, the computer is kept. You get it back as something you can switch on: in the page, or as one single HTML file that will still work when this site is gone.

A converter keeps a guess of the file. This keeps the computer.

## Try it in a minute

1. Open the page and press **Build the computer that can**. What you see on the glass is not a video. A PC of 1995 boots in your browser and plays a file of 4,478 bytes: the keys somebody pressed in Doom on June 24, 1995. At the end a note is opened that the player had left beside the file. Compare it with the screen.
2. Scroll down to **files that are open again**. The donkey game that came with the first IBM PC can be driven, the monthly report of 1990 can be edited in the real Word 5.5, the song from Finland can be heard.
3. Press **Keep this computer**. You get one HTML file of 1 to 4 MB with the file, the program, DOS and the PC in it. Switch off your internet and open it.
4. Got an old file of your own? Drop it in. If a computer on the shelf can open it, it never leaves your machine. If none can, give it to the agent and watch its screen while it tries.

## How a file is opened

```
 a visitor drops a file ──┐                          Fly's connectors, no key on the Sprite
 Box folder "Old files" ──┤                            model     thinks, and reads the screens
                          ▼                            Pinecone  the notebook
 Sprite    inbox ──> agent ──> a PC ──> its screen     Box       old files in, open ones out
                       ▲                    │
                       │   not proven:      │
                       └── note why, throw ─┤
                           it away, think   │
                                            ▼ proven
           a disk and a recipe ──> the same PC in your browser
                               └─> "The computer.html", one file, no internet
```

**It builds, it does not convert.** The agent has no function that reads a file format, and it gets no shell. It has a bench: fetch a package, read its manual, build a PC, type, press a key, look. Its keyboard ends inside the old computer.

**It has to prove it.** The first version was happy too early. Doom 1.1 took the recording without a word and showed somebody stumbling through the level, and the agent called it open. It was the wrong version: the same keys, another game. (You can watch it on the page. Under _How it got there_, switch on Doom 1.2: the player turns in circles, walks into a wall and stays there.) So now:

- A second model sees only the picture of the screen, never the story, and writes down what it reads. That is held against the note that came with the file. The agent was told that such a note exists, not what it says.
- When there is no note, what the second model reads on the screen has to stand in the bytes of the file, and not in the program that shows them.
- A picture has no words. In its first night with the Box folder the agent played an animation of 1992, but it played the copy that had come with the player, and nobody would have noticed. So the recipe is now played a second time with an empty file of the same name. Only if the picture does not come then, it comes from the old file.
- A song has to be heard. One player showed the right title and played silence, and the agent believed that, too. Now the sound card is measured.
- The agent writes down the shortest recipe, and ordinary code plays it from zero on a fresh copy of the computer until the screen shows the same picture again.
- Then it builds a few other computers that a reasonable person would have tried, and shows what they do with the file.

**It remembers.** After every night the notebook gets what opened the file and what did not, and why. Before the next one the agent looks up what sounds like the new file.

**It sleeps.** Nobody pays for an empty bench. A visitor wakes it, or an [automation](https://docs.fly.io/sprites/sprites-2/automations) at three at night, New York time. Then it looks into the Box folder, works through what is there, lays a new folder beside every old file, and goes back to sleep.

## The four on the shelf

| File           |                                                                                                                                              | Computers built | Minutes | Model | What opened it                                                                                                                                                |
| -------------- | -------------------------------------------------------------------------------------------------------------------------------------------- | --------------- | ------- | ----- | ------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `E1M1-010.LMP` | ten seconds of Doom, June 24, 1995                                                                                                           | 4               | 6       | $0.32 | Doom 1.9. Doom 1.8 refused, Doom 1.2 ran into a wall and stayed there                                                                                         |
| `DONKEY.BAS`   | the game that came with the first PC. [Bill Gates and Neil Konzen wrote it at four in the morning](https://en.wikipedia.org/wiki/DONKEY.BAS) | 4               | 2       | $0.16 | GW-BASIC                                                                                                                                                      |
| `OCTOBER.DOC`  | a monthly report of 1990 in the format of Word for DOS                                                                                       | 4               | 3       | $0.36 | Word 5.5. At first a small line at the bottom said "The style sheet is not available". The agent found the sheet in the package and laid it beside the report |
| `MUSIC1.S3M`   | the song of Second Reality, which won Assembly in 1993                                                                                       | 8               | 10      | $1.45 | Cubic Player 1.7. Seven others crashed, wanted a mouse, or ran out of memory                                                                                  |

And one that came by itself. `WANKEL.FLI`, an animation of a rotary engine from January 10, 1992, lay in the Box folder on December 29, 2026. Three and a half minutes, two computers and $0.33 later a folder lay beside it: the computer as one page, the notes and a picture of the screen. AAPLAY 1.0 could, the GRASP runtime could not. [See that night](https://sprite-gamma-caqib.sprites.app/#night=vbH0oBZuBIluH8Mu).

Every step of these nights is on the page, under **Read the whole night**, with every failure. Two things were done by hand: the song was locked by its makers in 1993, and we took the lock off before its night (`tools/unlock.mjs`). And the Doom on the shelf got a settings file that switches its sound card on.

## Why a Sprite

- **An old program can be anything**, also a virus from 1991. It should run on a computer that belongs to nobody.
- **A night takes minutes, and then nothing happens for hours.** The Sprite wakes up when a file comes, with its disk as it was, and costs next to nothing in between.
- **There is no key on it.** The model, the notebook and the Box folder are connectors. If somebody broke out of the old PC, they would find a few old files and no password to take away.

## What we learned about Sprites

- A service alone does not keep a Sprite awake. `sprite-env keep-awake --for 45m` from the inside does. So a visitor can close the page and the agent works on.
- The Box connector lists, reads, makes folders and uploads. Renaming, deleting and sharing are refused. For this agent that is exactly right: it cannot harm the old files even if it wanted to.
- A Sprite is a fine place for an old PC. The agent and your browser use the same emulator, and the disk that the agent has built is the disk that your browser starts from.
- Yes, it runs Doom.

## What it will not do

- **Look anywhere else.** Old programs come from eight places (`agent/shops.mjs`): their makers, and public archives that have been open since the 1990s.
- **Hand out what is not free.** The agent looks for the sentence in the package that allows passing it on, and code checks that the sentence really stands there. When there is none, only the owner of the file gets the computer. That happened with Doom 1.9: its package says nothing, so we looked up the licence of id Software ourselves before it came onto the shelf. Word is on no disk here: your browser fetches it from Microsoft and builds the disk itself.
- **Let an old virus out.** The old programs run inside a PC that has no way to a network, on a Sprite.
- **Keep your files.** What a visitor leaves can be reached only under a number nobody can guess, and is deleted after a week. The notebook gets the type of the file and what worked, never what it says.
- **Run up a bill.** There is a limit per file, per visitor and per day.

It cannot do everything. It knows PCs with DOS, files that fit on a floppy disk, and programs that somebody still gives away. No Mac, no Amiga, no Windows yet.

## Run it yourself

You need a Sprite and any model with an OpenAI-style API that can see pictures and use tools. Pinecone and Box are optional: without them it has no memory and no folder, and everything else is the same. There is nothing to install but `unzip`, `lha` and `bsdtar`, and Node 22 or newer.

```
npm test                                            # among others two whole nights with real computers; no model, no key
npm start                                           # the page, at http://localhost:8080

export MODEL_URL=... MODEL_NAME=...                 # an address that ends before /chat/completions
node agent/night.mjs files/DONKEY.BAS               # one night
node agent/night.mjs files/E1M1-010.LMP files/E1M1-010.NOTE.txt      # with a sealed note
```

On Fly: put the ids of your connectors into `agent/mind.mjs`, `notebook.mjs` and `box.mjs`, then `ORG=... SPRITE=... URL=... server/deploy.sh service`.

| Folder                                       | What it does                                                                      |
| -------------------------------------------- | --------------------------------------------------------------------------------- |
| `agent/night.mjs`                            | one night: the talk with the model, from the first byte to the notebook           |
| `agent/tools.mjs`, `bench.mjs`               | what the agent can do, and the bench that does it                                 |
| `agent/witness.mjs`                          | the second pair of eyes                                                           |
| `agent/shift.mjs`, `box.mjs`, `notebook.mjs` | the files that wait, the Box folder, the memory                                   |
| `pc/`                                        | a PC for a program instead of a person: type, press, look, listen                 |
| `server/home.mjs`                            | hands out the page, takes in files, wakes the agent                               |
| `web/`                                       | the page, without a framework. `carry.js` puts the whole computer into one file   |
| `set/`                                       | the photo studio: the computers and films are our own models, rendered in Blender |

Everything borrowed is listed in [third-party/README.md](third-party/README.md), with its licence and its source: above all [v86](https://github.com/copy/v86) by Fabian Hemmer and the [FreeDOS](https://www.freedos.org) project. The rest is MIT.
