# Better Nachtbahn

An unofficial mod for [NACHTBAHN](https://motatodev.itch.io/nachtbahn) by MotatoDev, made for version 1.7.1. Speed feels fast, the camera leans along, there are new skies and outfits, and you can race against computer riders.

Since 3.0 it is a normal mod for the game's own mod loader: one ZIP, no installer, no changed game files.

![Golden hour with the Racing outfit](docs/golden.jpg)

## Install

You need the full game, from [its own page](https://motatodev.itch.io/nachtbahn). The mod is free.

1. Download **[better-nachtbahn-3.3.zip](https://github.com/Johotherealsudo/better-nachtbahn/releases/download/v3.3/better-nachtbahn-3.3.zip)**. Do not unpack it.
2. In the game open **Settings, Mods** and drop the ZIP on the page.
3. Switch the mod on and click **Start modded**.

While riding, **G** opens the mod menu with all settings. To remove the mod, switch it off or click **Remove** under Settings, Mods.

## What you get

- **Speed feel**: wider view, more blur, louder wind and a trembling view at high speed. One slider for everything and one for each effect. The bike itself is no faster.
- **Presets**: one choice sets light, camera, sky, trees and speed together, from Original game to Cinema film and Full speed. What you change yourself is kept as My own.
- **Real light**: sun, long shadows and a road that mirrors, in two strengths. Off at first, because it costs frames per second.
- **Cameras**: the ride looks as if it was filmed with an action camera, a body camera, a film camera or a phone.
- **Replay**: press **Z** while riding or in the pause menu. The last two minutes of a free ride play again from seven cameras, with slow motion at close passes and falls.
- **Camera leans along** in bends, as far as you like.
- **Ride cam**: press **U** while riding. A small wide camera above the tank, with sliders for lens, lean, blur and engine shake. The key can be changed.
- **Eight skies** for dusk and for night, from Golden hour to Milky Way.
- **Colours**: seven looks, from Golden to Old film and Black and white.
- **Outfits**: six ready ones, or your own colours and pattern for sleeves and gloves.
- **Computer riders**: up to three ride with you in a free ride, in four levels from Easy to Insane.
- **Race**: press **G**, tab **Modes**, **Race**. Three computer riders, a countdown, and 2 to 20 km through the traffic.
- **More trees**: thicker woods.

![At the start line of a race](docs/race.jpg)

![Ride cam under the Pink sunset](docs/ridecam.jpg)

![A fall in the replay, in slow motion](docs/replay.jpg)

![Milky Way by night](docs/night.jpg)

## With music and friends: Plus

Mods in the game's mod loader have no internet, and that is a good rule. If you want SoundCloud, Spotify and rides with friends, there is a second mod with an installer: [Better Nachtbahn Plus](https://github.com/Johotherealsudo/better-nachtbahn-plus). It works together with this one. Press **F8** in the modded game for music and friends; the song shows on your phone and your friends on the road.

## You had version 2 before?

Remove it first: Start menu, **Uninstall Better Nachtbahn**. Then install the new one as above.

SoundCloud, Spotify and online multiplayer moved to Better Nachtbahn Plus, see above. The code of the old version for NACHTBAHN 1.6.1 is still [in the history](https://github.com/Johotherealsudo/better-nachtbahn/tree/61dabaf), without support.

## Good to know

- Scores do not count in the modded game. That is a rule of the game for all mods with code.
- After a game update a part of the mod may stop working until there is a new version of it.
- The mod does not touch power, grip, traffic or points.

## The code

Everything is in the folder [better-nachtbahn](better-nachtbahn), as readable text. The ZIP holds exactly these files. [skies.js](better-nachtbahn/skies.js) hangs up the skies, [outfits.js](better-nachtbahn/outfits.js) paints the clothes, [riders.js](better-nachtbahn/riders.js) drives the computer riders, [light.js](better-nachtbahn/light.js) and [film.js](better-nachtbahn/film.js) make the light and the cameras, [presets.js](better-nachtbahn/presets.js) holds the presets, [replay.js](better-nachtbahn/replay.js) records and plays the ride, and [smooth.js](better-nachtbahn/smooth.js) stops the stutter with VSync off. [song.js](better-nachtbahn/song.js), [looks.js](better-nachtbahn/looks.js) and [friends.js](better-nachtbahn/friends.js) only do something with Plus. The sky pictures were made with a shader of my own.

## Licence

The mod is [MIT](LICENSE). NACHTBAHN belongs to MotatoDev, who has nothing to do with this mod.
