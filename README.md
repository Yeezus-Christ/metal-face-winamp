# Metal Face

An unofficial MF DOOM fan skin for **Winamp 5** and a standalone music player for the browser. The forehead gem and laser eyes pulse with the bass. Eighteen bars in each eye grow above and below the laser, while the speaker rings follow the left and right channels.

<p align="center">
  <img src="docs/metal-face.gif" width="620" alt="The gem, eyes and speakers cycle through six matching colors while the eyes demonstrate all six effects.">
</p>

<p align="center">
  <a href="downloads/Metal-Face.wal?raw=true"><strong>Download the Winamp skin</strong></a> &nbsp; · &nbsp;
  <a href="downloads/Metal-Face.html?raw=true"><strong>Download the offline player</strong></a> &nbsp; · &nbsp;
  <a href="docs/preview.mp4">Watch the demo</a> &nbsp; · &nbsp;
  <a href="docs/metal-face.png">Still image</a>
</p>

## Play a track

**Winamp on Windows** — Open `Metal-Face.wal` in Winamp 5 with Modern skin support. You can also put the intact file in your Winamp Skins folder and select Metal Face from the Skins menu. Drag the engraved DOOM lettering to move the player.

**Browser** — Save `Metal-Face.html` locally and open it in Chrome or Edge. Press Play for “Midnight Relay” or drag in your own music. The player generates two original demos locally and works offline. If GitHub shows a file preview, use its download button.

## Explore the mask

| Control | What it does |
| --- | --- |
| Center red button | Play, pause or resume the current track |
| Square to the left of Play | Stop and return to the start of the song |
| Arrows to the right of Play | Cycle through normal order, shuffle, repeat playlist and repeat one |
| Left or right speaker | Step backward or forward through ruby, amber, acid green, ice blue, violet and silver |
| Left or right eye | Select laser spectrum, plain lasers, dark, spectrum, waveform or dot wave |
| Forehead gem | Switch the speakers and gem between reactive and steady lighting |
| Lightning bolt in Winamp | Cycle between 100%, 150% and 200% |
| Small speaker by VOL | Mute or restore the volume |
| EQ | Open the preamp and ten-band equalizer |

The arrows turn red when a playback mode is active. A small **1** inside the loop means repeat one. The two switches in the top display still work independently.

The gem, eyes and speaker rings share one color, starting with ruby red. The gem keeps its color between beats, in steady mode and while paused.

In the browser, use **Space** for playback, **V** for eye effects, **L** for colors, **P** for pulse, **E** for EQ and **Q** for the queue. The color picker also accepts custom colors.

## How the lighting works

The **browser** analyzes any supported local track in real time using Web Audio. A 145 Hz crossover separates the bass from the mids and highs. A spectrum analyzer sets the height of each eye bar.

The **Winamp skin** uses a lighting map when the BASS indicator is lit. It reads bass, left and right upper frequencies, and 18 bands per channel every 25 ms. The map follows the playhead when you seek. The included maps recognize the two demos and the original WAV filenames for *SADEVILLAIN II*. For other tracks, the skin uses live stereo levels. The regular Spectrum and Waveform modes use Winamp's own visualizer.

The skin includes lighting values and matching filenames. Bring your own music. No album recordings are bundled.

## Build and test

With Node.js 24 and npm, run these commands from the repository root.

```sh
npm install
npm run build
npm test
```

The build writes both players to `src/dist/`. Tests use a local Chrome installation. Run `npm run demos` to generate both original instrumentals and a playlist for Winamp. See the [developer guide](docs/development.md) for custom lighting maps, MAKI compilation and preview recording.

## Credits

Metal Face is an independent fan project inspired by MF DOOM's mask and the era of freeform desktop players. The faceplate and city artwork were created with image generation. The graphics code draws the controls, speaker lights, eyes and display. The [demo synthesizer](src/demo.js) generates the music heard in the browser preview.
