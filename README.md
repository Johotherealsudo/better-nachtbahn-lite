# NACHTBAHN Mod

An unofficial mod for [NACHTBAHN](https://motatodev.itch.io/nachtbahn) by MotatoDev, made for version 1.5.0 on Windows. It makes speed feel fast and brings SoundCloud onto the phone on your handlebar.

![Riding with a song on the phone](docs/ride.jpg)

## Install

Install NACHTBAHN, close it, open PowerShell and paste:

```powershell
irm https://raw.githubusercontent.com/Johotherealsudo/nachtbahn-mod/main/install.ps1 | iex
```

Then start NACHTBAHN as always. The mod is in it.

## Uninstall

One click: Start menu, **Uninstall NACHTBAHN Mod**. It is also in the Windows list of installed apps. The game is then the original again, byte for byte. Your scores and settings stay, the SoundCloud login is deleted.

## What you get

- **Speed feel** (Settings, Game, Riding): wider view, more blur, louder wind and trembling at high speed, from 0 to 150 %. The bike itself is no faster.
- **Speed feel, advanced**: one slider for every effect, and the speeds where they start and are full.
- **Dusk sky and Night sky** (Settings, Game, Colour): eight skies from Golden hour to Milky Way, or your own 360° panorama. Light, haze and reflections follow the sky. It can be turned and made brighter or darker. By night every sky is dimmed to the dark. A preview beside the settings shows every sky as you choose.
- **Change music** in the main and pause menu opens the real SoundCloud inside the game. F8 does the same while riding. Songs play only when you are signed in.
- **The phone** shows cover, title and artist of the song in Free Ride. Without a song it shows the map.
- **Song buttons**: next, previous and pause on the controller (RB, LB and Y at first) and on the keyboard (N, B and V). Change them in Settings, Controls. With the manual gearbox RB and LB change gear and the cross skips songs.
- **Volume**: SoundCloud follows Master volume and Mute, and has its own slider in Settings, Audio.
- **Ad blocker** for the SoundCloud page.

![Golden hour](docs/sky.jpg)

![Milky Way by night](docs/night.jpg)

![Speed feel settings](docs/settings.jpg)

## Good to know

- After a game update the mod is gone. Run the install command again. If the mod does not fit the new version, the game says so and starts without it.
- The game somewhere else? `$env:NACHTBAHN_PATH = 'D:\Games\NACHTBAHN'`, then the install command.
- Look at [install.ps1](install.ps1) before you run it, as with every script from the internet.

## How it works

The installer puts the folder `mod` into the game as `resources\app`, renames the game's `app.asar` to `game.asar` and flips three of [Electron's switches](https://www.electronjs.org/docs/latest/tutorial/fuses) in `NACHTBAHN.exe`: load that folder, allow it, and encrypt cookies. The content of the game's package is never changed. The mod changes the code in memory while the game starts, see [patches.cjs](mod/patches.cjs). The skies are painted by a shader, see [sky.js](mod/sky.js). This repository holds no game files.

The SoundCloud page runs in its own sandbox. The mod reads the title, artist, cover and play state from it, presses next, previous and pause, and scales its volume. It never sees your password.

Work on it: `bun install`, `bun test`. `bun adblock.ts --fetch` renews the ad lists. To try it, run `install.ps1` from your copy.

## Licence

The mod's own code is [MIT](LICENSE). Parts by others are listed in [THIRD-PARTY.md](THIRD-PARTY.md). NACHTBAHN belongs to MotatoDev, SoundCloud to SoundCloud. Neither has anything to do with this mod.
