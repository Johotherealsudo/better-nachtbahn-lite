# Better Nachtbahn

An unofficial mod for [NACHTBAHN](https://motatodev.itch.io/nachtbahn) by MotatoDev, made for version 1.6.1 on Windows. It makes speed feel fast, brings SoundCloud and Spotify onto the phone on your handlebar and lets you ride online with up to 3 friends.

![Riding with a song on the phone](docs/ride.jpg)

## Install

Install NACHTBAHN or unpack its ZIP (right click, **Extract All**), close the game, open PowerShell and paste:

```powershell
irm https://raw.githubusercontent.com/Johotherealsudo/better-nachtbahn/main/install.ps1 | iex
```

Then start NACHTBAHN as always. The mod is in it.

## Uninstall

One click: Start menu, **Uninstall Better Nachtbahn**. It is also in the Windows list of installed apps. The game is then the original again, byte for byte. Your scores and settings stay, the SoundCloud login is deleted.

## What you get

- **Multiplayer** (main and pause menu): up to 4 riders on one road, in the same traffic. See below.
- **Computer riders**: nobody online? Ride and race against up to three of them, in four levels from Easy to Insane, without any network. Or lean back and watch one, from four cameras.
- **Speed feel** (Settings, Game, Riding): wider view, more blur, louder wind and trembling at high speed, from 0 to 150 %. The bike itself is no faster.
- **Speed feel, advanced**: one slider for every effect, and the speeds where they start and are full.
- **Ride cam** (Settings, Game, or **F7** while riding): a small wide camera on the tank. The bike leans deep in the picture and the camera goes with it, cars and trees smear, the speedometer is a blur, the lens bends and the engine shakes. Every part has its own slider. The bike rides as before.
- **Colour looks** (Settings, Game, Colour): seven more, from Grey day and Golden hour to Old film and Black and white.
- **Foliage** (Settings, Graphics): more trees, bushes and grass beside the road, in three steps up to Jungle.
- **Weather volume** (Settings, Audio): a slider of its own for the rain and your wet tyres, apart from the wind.
- **Clothing** (Settings, Game, Clothing): six ready outfits, or your own mix: hoodie or leather, five patterns, any colour for jacket, gloves and trousers, and your own picture on the sleeves. A preview shows it beside the settings. Friends in multiplayer see the colours of your outfit, computer riders wear outfits too.
- **Dusk sky and Night sky** (Settings, Game, Colour): eight skies from Golden hour to Milky Way, or your own 360° panorama. Light, haze and reflections follow the sky. It can be turned and made brighter or darker. By night every sky is dimmed to the dark. A preview beside the settings shows every sky as you choose.
- **Music** in the main and pause menu, or F8 while riding, opens the mod's own SoundCloud page: search with filters, Discover, Charts, your feed, likes, playlists, albums, stations, follows and history, with mouse, keyboard or controller. Songs have their own page with comments and related songs, artists have theirs with all their music. Like, repost, follow, Next up, stations and copying a link work right there; adding to a playlist and writing a comment open SoundCloud's own page. Songs play only when you are signed in; you sign in on SoundCloud's own page.
- **Spotify** (Music, Spotify): your own Spotify app plays on this PC, the phone shows its cover, title and artist, and the song buttons work. You pick songs in the Spotify app or on your real phone, with this PC as the device. Search, playlists, likes and the volume stay in Spotify. The mod needs no Spotify login.
- **The phone** shows the song while you ride, in the look you choose under Music, Phone display: cover, full cover, a turning record, big text, map and song, or only the map. Nine colours, one of them taken from the cover, and four backgrounds. Without a song it shows the map.
- **Song buttons**: next, previous and pause on the controller (RB, LB and Y at first) and on the keyboard (N, B and V). Change them in Settings, Controls. With the manual gearbox RB and LB change gear and the cross skips songs.
- **Volume**: SoundCloud follows Master volume and Mute, and has its own slider in Settings, Audio.
- **Ad blocker** for the SoundCloud page.

## Computer riders

Open **Multiplayer** and click **Ride with them**, **Race them** or **Watch them race**. The ride starts at once, from the menu, the pause or a time trial. They ride through the same traffic as you, overtake, split lanes and lean into the bends.

- **Level**: Easy, Normal, Hard or Insane. Insane goes up to about 290 km/h and brakes and swerves late.
- **Watch** puts you beside a computer rider. **Tab** changes the camera: behind, low beside, from the front, from the saddle. **Ride yourself again** gives you your bike back.
- They also fill the free seats when friends join. A friend who comes later gets the seat of a computer rider.

## Multiplayer

![At the start line](docs/race.jpg)

One of you clicks **Multiplayer**, **Host a ride** and sends the invite code to the others. You click **Start riding**, they enter the code and click **Join**, and everyone lands on the road next to the others. Everyone needs this mod in the same version.

- The names float over the other bikes, and the phone shows how far away everyone is. **Ride to** brings you to a friend.
- **Race**: the host picks 3, 5, 10 or 20 km. Everybody is put on one line, then comes the countdown.
- **Slipstream**: close behind a friend you go faster.
- **G** or a press on the left stick is the horn, **1** to **4** or cross down greets the others.
- You ride through each other, there are no collisions between players. Everyone chooses dusk or night alone.

There is no game server. The host's PC runs the ride and the others connect straight to it, in most home networks without any router settings. Some networks, such as mobile data or offices, do not allow that. When the host leaves, the ride ends.

**Privacy:** play with people you trust, because players can find out each other's IP address. To meet, the PCs use two public WebTorrent trackers and the STUN servers of Cloudflare and Google. Those see your IP address. What the PCs tell each other there is encrypted with the invite code, which the servers never get. Nothing is sent while you do not host or join.

![Ride cam](docs/ridecam.jpg)

![Golden hour](docs/sky.jpg)

![Milky Way by night](docs/night.jpg)

![Phone display](docs/phone.jpg)

![Speed feel settings](docs/settings.jpg)

## Good to know

- **Update the mod**: Settings, Game, Better Nachtbahn. If there is a newer version, the button is in the main menu too. The game closes, the installer runs, and the game opens again. The mod looks once per start, unless **Look for updates** is off.
- After a game update the mod is gone. Run the install command again. If the mod does not fit the new version yet, the game says so and starts without it. That window has a button that installs a version that fits as soon as there is one.
- The game from the ZIP: the installer finds it in Downloads, Desktop and Documents. Put the folder where it should stay before you install the mod, because the uninstaller remembers the place. For a new version of the game, unpack the new ZIP and run the install command again.
- The game somewhere else? `$env:NACHTBAHN_PATH = 'D:\Games\NACHTBAHN'`, then the install command.
- Look at [install.ps1](install.ps1) before you run it, as with every script from the internet.

## How it works

The installer puts the folder `mod` into the game as `resources\app`, renames the game's `app.asar` to `game.asar` and flips three of [Electron's switches](https://www.electronjs.org/docs/latest/tutorial/fuses) in `NACHTBAHN.exe`: load that folder, allow it, and encrypt cookies. The content of the game's package is never changed. The mod changes the code in memory while the game starts, see [patches.cjs](mod/patches.cjs). The skies are painted by a shader, see [sky.js](mod/sky.js). Multiplayer is WebRTC, see [mp.js](mod/mp.js) and [signal.cjs](mod/signal.cjs). This repository holds no game files.

SoundCloud's website runs in its own sandbox, unseen behind the music page. The mod reads its lists and what is playing, presses its buttons and scales its volume, see [site.cjs](mod/site.cjs). It uses no key and no login of its own and never sees your password. For Spotify the mod asks Windows what is playing, through the same media controls as on the lock screen, see [spotify.ps1](mod/spotify.ps1). It never talks to Spotify's servers. When SoundCloud changes its website a list may stay empty until the mod is updated; **SoundCloud website** on the page always opens the original.

The ad blocker is a few lines of code, see [ads.cjs](mod/ads.cjs), and a list of addresses, see [ads.txt](mod/ads.txt). Every file of the mod is readable text, nothing is compiled.

Work on it: `bun test`. `bun adblock.ts --fetch` renews the ad list. To try it, run `install.ps1` from your copy.

## Licence

The mod's own code is [MIT](LICENSE). Parts by others are listed in [THIRD-PARTY.md](THIRD-PARTY.md). NACHTBAHN belongs to MotatoDev, SoundCloud to SoundCloud and Spotify to Spotify. None of them has anything to do with this mod.
