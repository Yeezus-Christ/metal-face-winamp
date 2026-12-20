# Developing Metal Face

## Project layout

| Path | Purpose |
| --- | --- |
| `src/build.cjs` | Assembles the Winamp XML, bitmap assets, skin archive and standalone HTML file |
| `src/art.cjs` and `src/leds.js` | Draw the hardware, typography and reactive elements |
| `src/pulse.m` and `src/tracks.mi` | Control the native skin and match the local audio filenames |
| `src/bands.cjs` and `src/spectrum.cjs` | Generate lighting maps from local WAV files |
| `src/player.js` and `src/player.css` | Handle playback, Web Audio analysis and layout in the browser |
| `src/demo.js` | Synthesizes two original instrumentals |
| `src/test.cjs` | Checks native assets and exercises the browser player in muted headless Chrome |

## Local build

The repo includes `pulse.maki`, so a normal build only needs Node.js 24, npm and the system fonts Arial and Consolas. Run `npm install`, `npm run build` and `npm test` in the repository root. The HTML in `src/index.html` is a template. Use the built HTML for playback.

To generate the Winamp demos, run `npm run demos` and open `src/dist/demos/Metal Face Demos.m3u8`. To capture a short browser preview, run `npm run preview` after building. Chrome needs H.264 and AAC MediaRecorder support. The clip uses the original instrumental “Midnight Relay.”

Run `npm run showcase` to regenerate the 14-second color and eye preview from the current controls and the “Midnight Relay” lighting map. It writes a GIF, silent MP4 and contact sheet in `src/dist/showcase/`. Install FFmpeg with libx264 on the executable search path or set `FFMPEG` to the full path to the executable. The preview requires the original demo in both lighting maps.

## Add lighting maps for your own music

Run both analysis scripts from `src` on the same inputs in the same order. Choose mono or stereo 16-bit or 24-bit integer PCM WAVs with unique ASCII filenames. The folder scan is alphabetical and skips subfolders.

```sh
npm run demos
cd src
node bands.cjs "path-to-album-folder" "dist/demos"
node spectrum.cjs "path-to-album-folder" "dist/demos"
```

This replaces `bands.png`, `spectrum.png` and `tracks.mi` in your working copy. Include every track you want to support. The matcher uses the filename, so a different edit with the same filename can fall out of sync. Review the generated filename list before sharing your changes.

Each row of the first map holds up to 1,024 time steps. The red channel carries bass, green carries the left upper band and blue carries the right upper band. Each row in that map corresponds to a block of 18 rows in the spectrum map. The second map stores left and right levels in red and green. The MAKI script looks up the current track and position, then selects a vertically mirrored frame for each column.

## Compile native script changes

After editing either `pulse.m` or `tracks.mi`, copy both files alongside the [MAKI 1.2 compiler](https://github.com/captbaritone/webamp/tree/master/packages/webamp-modern/resources/maki_compiler/v1.2.0%20%28Winamp%205.66%29) with its runtime, `lib/std.mi` and `lib/config.mi`. Run `mc.exe pulse.m` from the compiler directory. Copy the new `pulse.maki` into `src` and rebuild from the repository root. The compiler is a separate tool.

The transport key follows the player's play, pause, resume and stop events. The order control reads Winamp's Shuffle and Repeat configuration attributes directly. Repeat uses 0 for off, 1 for the playlist and −1 for a single track. Verify the four modes against the display switches and seek to the end of a song to check repeat-one.

## Release checks

The forehead gem uses separate layers for the steady facets and the bass pulse. `src/leds.js` draws both for every preset. Winamp switches the two images together in `applyColor()`. The browser redraws them on a color change so custom RGB colors work too. Check both layers after switching colors, pausing and resuming.

1. Run `npm test` to check archive integrity, script references, all six palettes, mirrored bar heights, tone separation, local playback and control hit areas at six viewport sizes.
2. Open the new WAL in Winamp 5 on Windows. Test a recognized track and an ordinary local track. Watch for a continuous laser line, bars expanding vertically and separate left and right speaker lighting. Test pause, resume, seek and track changes.
3. Copy the verified builds from `src/dist` into `downloads` using the release filenames `Metal-Face.wal` and `Metal-Face.html`. Refresh the screenshot and demo in `docs` if the artwork changed.
