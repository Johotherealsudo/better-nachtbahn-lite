# Better Nachtbahn Lite

An unofficial mod for [NACHTBAHN](https://motatodev.itch.io/nachtbahn) by MotatoDev, made for version 1.8.1. Speed feels fast, the camera leans along, there are new skies and outfits, and you can race against computer riders.

**New name since 31 December 2026:** this mod was called Better Nachtbahn. That is now the name of [the big mod](https://github.com/Johotherealsudo/better-nachtbahn) with music and friends, before called Plus.

It is a normal mod for the game's own mod loader: one ZIP, no installer, no changed game files.

![Golden hour with the Racing outfit](docs/golden.jpg)

## Install

You need the full game, from [its own page](https://motatodev.itch.io/nachtbahn). The mod is free.

1. Download **[better-nachtbahn-lite-4.1.1.zip](https://github.com/Johotherealsudo/better-nachtbahn-lite/releases/download/v4.1.1/better-nachtbahn-lite-4.1.1.zip)**. Do not unpack it.
2. In the game open **Settings, Mods, Your mods** and drop the ZIP on the page.
3. Switch the mod on and click **Start modded**.

**Something does not work, or not sure which mod you need?** See the [help page](https://github.com/Johotherealsudo/better-nachtbahn/blob/main/HELP.md).

While riding, **G** opens the mod menu with all settings. To remove the mod, switch it off or click **Remove** under Settings, Mods, Your mods.

**You had 3.3 or older?** The game knows a mod by its name, so it puts Lite next to the old Better Nachtbahn. Remove the old one there, or every effect counts twice. Your settings of the mod start anew.

## What you get

- **Speed feel**: wider view, more blur, louder wind and a trembling view at high speed. One slider for everything and one for each effect. The bike itself is no faster.
- **Presets**: one choice sets light, camera, sky, trees and speed together, from Original game to Cinema film and Full speed. What you change yourself is kept as My own.
- **Preset codes**: press G, tab **Codes**, to send your preset to a friend as a text or to use one. Codes of the big Better Nachtbahn work too, and the other way round.
- **Real light**: sun, long shadows and a road that mirrors, in two strengths. Off at first, because it costs frames per second.
- **Cameras**: the ride looks as if it was filmed with an action camera, a body camera, a film camera or a phone.
- **Replay**: press **Z** while riding or in the pause menu. The last two minutes of a free ride play again from seven cameras, with slow motion at close passes and falls. You see a real body on your own bike, in your outfit, wheelies included.
- **Camera leans along** in bends, as far as you like.
- **Ride cam**: press **U** while riding. A small wide camera above the tank, with sliders for lens, lean, blur and engine shake. The key can be changed.
- **Eight skies** for dusk and for night, from Golden hour to Milky Way.
- **Colours**: seven looks, from Golden to Old film and Black and white.
- **Outfits**: six ready ones, or your own colours and pattern for sleeves and gloves.
- **Computer riders**: up to three ride with you in a free ride, in four levels from Easy to Insane.
- **Race**: press **G**, tab **Modes**, **Race**. Three computer riders, a countdown, and 2 to 20 km through the traffic.
- **More trees**: thicker woods.
- **Lyrics on the road**: the words of your song stand over the road as 3D letters, in thirteen looks. Only together with the big [Better Nachtbahn](https://github.com/Johotherealsudo/better-nachtbahn) 4.9 or newer, because a mod has no internet: press **F8**, **Lyrics**, and switch them on there. With 5.0 also remixes and songs without lyrics online have words.

![At the start line of a race](docs/race.jpg)

![Ride cam under the Pink sunset](docs/ridecam.jpg)

![A fall in the replay, in slow motion](docs/replay.jpg)

![Milky Way by night](docs/night.jpg)

## With music and friends: Better Nachtbahn

Mods in the game's mod loader have no internet, and that is a good rule. If you want SoundCloud, Spotify and rides with friends, there is the big mod with an installer: [Better Nachtbahn](https://github.com/Johotherealsudo/better-nachtbahn). It works together with this one. Choose **Music, friends, lyrics** in the menu of the modded game, or press **F8** (you can set another key in the mod menu); the song shows on your phone and your friends on the road.

## You had version 2 before?

Version 2 had an installer and lives on in the big [Better Nachtbahn](https://github.com/Johotherealsudo/better-nachtbahn), with SoundCloud, Spotify and online multiplayer. Its install command replaces version 2. If you only want Lite, remove version 2 first: Start menu, **Uninstall Better Nachtbahn**.

The code of the old version for NACHTBAHN 1.6.1 is still [in the history](https://github.com/Johotherealsudo/better-nachtbahn-lite/tree/61dabaf), without support.

## Good to know

- Scores do not count in the modded game. That is a rule of the game for all mods with code.
- After a game update a part of the mod may stop working until there is a new version of it.
- The mod does not touch power, grip, traffic or points.

## The code

Everything is in the folder [better-nachtbahn-lite](better-nachtbahn-lite), as readable text. The ZIP holds exactly these files. [skies.js](better-nachtbahn-lite/skies.js) hangs up the skies, [outfits.js](better-nachtbahn-lite/outfits.js) paints the clothes, [riders.js](better-nachtbahn-lite/riders.js) drives the computer riders, [light.js](better-nachtbahn-lite/light.js) and [film.js](better-nachtbahn-lite/film.js) make the light and the cameras, [presets.js](better-nachtbahn-lite/presets.js) holds the presets, [replay.js](better-nachtbahn-lite/replay.js) records and plays the ride, and [smooth.js](better-nachtbahn-lite/smooth.js) stops the stutter with VSync off. [song.js](better-nachtbahn-lite/song.js), [looks.js](better-nachtbahn-lite/looks.js) and [friends.js](better-nachtbahn-lite/friends.js) only do something with the big mod. The sky pictures were made with a shader of my own.

## Licence

The mod is [MIT](LICENSE). The body of the rider seen from outside is from [Microsoft Rocketbox](https://github.com/microsoft/Microsoft-Rocketbox), MIT too, see [figure-license.txt](better-nachtbahn-lite/figure-license.txt). NACHTBAHN belongs to MotatoDev, who has nothing to do with this mod.
