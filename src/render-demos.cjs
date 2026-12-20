// Recreate the two original demo instrumentals with Node's built-in Blob API.
const fs = require('node:fs/promises');
const path = require('node:path');
const demoWave = require('./demo.js');
const out = path.join(__dirname, 'dist', 'demos');
const tracks = ['Midnight Relay.wav', 'Tin Roof Radio.wav'];

async function render() {
  await fs.mkdir(out, {recursive: true});
  for (const [i, name] of tracks.entries()) {
    const audio = await demoWave(i).arrayBuffer();
    await fs.writeFile(path.join(out, name), Buffer.from(audio));
  }
  await fs.writeFile(path.join(out, 'Metal Face Demos.m3u8'),
    ['#EXTM3U', ...tracks, ''].join('\r\n'));
  console.log('Demo playlist ready in', out);
}
render().catch(error => {console.error(error); process.exitCode = 1;});
