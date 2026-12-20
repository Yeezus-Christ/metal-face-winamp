#include "lib/std.mi"
#include "lib/config.mi"
// METAL FACE 1.4 | Each column grows above and below a bass-driven beam.
Global Map bands, spectrum;
Global List rays;
Function setRay(Int n, Int level);
Function drawBars(Int x, Int y);
Function setBeam(Int lowL, Int lowR);
Global Int trackRow, trackFrames;
Global Layer bassBadge;
Function identifyTrack();
Function syncBands();
Global Timer meter;
Global Group panel;
Global Layer leftLens, rightLens, leftBloom, rightBloom, facet, stone;
Global Button previousColor, nextColor, reactive;
Global Button priorEyes, nextEyes, zoomKey;
Global Vis eyeL, eyeR;
Global Layer beamL, beamR;
Global Int eyes;
Global Button muteKey;
Global Button transportKey, orderKey;
Global ConfigAttribute shuffleSetting, repeatSetting;
Function showKey(Button targetKey, String face, String hint);
Function showTransport(Int running);
Function showOrder();
Global Layer muteLine;
Global Int oldVolume;
Global Int colorIndex, enabled, leftPower, rightPower;
Function applyColor();
Function updateMode();
Function setEyes();
Function blackout();
Function syncVolume(Int v);
Function eyeColors(Int red, Int green, Int blue);

System.onScriptLoaded() {
  panel = getScriptGroup();
  transportKey = panel.findObject("key.play");
  orderKey = panel.findObject("key.cycle");
  ConfigItem playback = Config.getItemByGuid("{45F3F7C1-A6F3-4EE6-A15E-125E92FC3F8D}");
  if (playback) {
    shuffleSetting = playback.getAttribute("Shuffle");
    repeatSetting = playback.getAttribute("Repeat");
  }
  showTransport(getStatus() == 1);
  showOrder();
  leftLens = panel.findObject("lensL");
  rightLens = panel.findObject("lensR");
  leftBloom = panel.findObject("bloomL");
  rightBloom = panel.findObject("bloomR");
  facet = panel.findObject("gem.base");
  stone = panel.findObject("gem.light");
  previousColor = panel.findObject("palette.back");
  nextColor = panel.findObject("palette.next");
  reactive = panel.findObject("pulse.switch");
  priorEyes = panel.findObject("eyes.back");
  nextEyes = panel.findObject("eyes.next");
  zoomKey = panel.findObject("size.switch");
  eyeL = panel.findObject("eye.l");
  eyeR = panel.findObject("eye.r");
  beamL = panel.findObject("laserL");
  beamR = panel.findObject("laserR");
  muteKey = panel.findObject("mute.switch");
  muteLine = panel.findObject("mute.line");
  oldVolume = getPrivateInt("MetalFace01","LastVolume",25);
  syncVolume(getVolume());
  bands = new Map;
  bands.loadMap("mf.envelopes");
  spectrum = new Map;
  spectrum.loadMap("mf.spectrum");
  rays = new List;
  Int i;
  for (i=0; i<36; i++) {
    AnimatedLayer segment = panel.findObject("ray" + integerToString(i));
    rays.addItem(segment);
  }
  bassBadge = panel.findObject("bands.badge");
  eyes = getPrivateInt("MetalFace01","Eyes14",3);
  colorIndex = getPrivateInt("MetalFace01", "Color", 0);
  enabled = getPrivateInt("MetalFace01", "Pulse", 1);
  meter = new Timer;
  meter.setDelay(25);
  syncBands();
  applyColor();
  setEyes();
}

#include "tracks.mi"
showKey(Button targetKey, String face, String hint) {
  String prefix = "btn." + face + ".";
  targetKey.setXmlParam("image",prefix + "base");
  targetKey.setXmlParam("hoverimage",prefix + "hover");
  targetKey.setXmlParam("downimage",prefix + "down");
  targetKey.setXmlParam("tooltip",hint);
}
showTransport(Int running) {
  if (running) showKey(transportKey,"pause","Pause");
  else showKey(transportKey,"play","Play");
}
transportKey.onLeftClick() {
  if (getStatus() == 0) play();
  else pause();
}
// Drive the same native settings as the two display switches. Winamp
// reports repeat as 0 (off), 1 (playlist) or -1 (current song).
showOrder() {
  if (!shuffleSetting || !repeatSetting) return;
  Int rep = stringToInteger(repeatSetting.getData());
  if (rep == -1) showKey(orderKey,"loopOne","Repeat one - click for normal order");
  else if (rep == 1) showKey(orderKey,"loopAll","Repeat playlist - click for repeat one");
  else if (stringToInteger(shuffleSetting.getData())) showKey(orderKey,"mix","Shuffle - click to repeat playlist");
  else showKey(orderKey,"cycle","Normal order - click to shuffle");
}
orderKey.onLeftClick() {
  if (!shuffleSetting || !repeatSetting) return;
  Int rep = stringToInteger(repeatSetting.getData());
  Int mixed = stringToInteger(shuffleSetting.getData());
  if (mixed) shuffleSetting.setData("0");
  if (rep == -1) repeatSetting.setData("0");
  else if (rep == 1) repeatSetting.setData("-1");
  else if (mixed) repeatSetting.setData("1");
  else shuffleSetting.setData("1");
  showOrder();
}
shuffleSetting.onDataChanged() { showOrder(); }
repeatSetting.onDataChanged() { showOrder(); }
syncBands() {
  identifyTrack();
  if (bands.getWidth() != 1024 || spectrum.getWidth() != 1024) trackRow = -1;
  if (spectrum.getHeight() != bands.getHeight()*18) trackRow = -1;
  if (trackRow >= 0) bassBadge.setAlpha(255);
  else bassBadge.setAlpha(0);
}

zoomKey.onLeftClick() {
  Layout mainLayout = zoomKey.getParentLayout();
  Double z = mainLayout.getScale();
  if (z < 1.45) z = 1.5;
  else if (z < 1.95) z = 2.0;
  else z = 1.0;
  mainLayout.setScale(z);
  Container rack = getContainer("Equalizer");
  if (rack) {
    Layout rackLayout = rack.getLayout("normal");
    if (rackLayout) rackLayout.setScale(z);
  }
}
syncVolume(Int v) {
  if (v > 0) {
    oldVolume = v;
    muteLine.setAlpha(0);
    muteKey.setXmlParam("tooltip","Mute");
  } else {
    muteLine.setAlpha(255);
    muteKey.setXmlParam("tooltip","Unmute");
  }
}
System.onVolumeChanged(Int v) { syncVolume(v); }
muteKey.onLeftClick() {
  if (getVolume() == 0) setVolume(oldVolume);
  else { oldVolume = getVolume(); setVolume(0); }
}

eyeColors(Int red, Int green, Int blue) {
  Int n, f;
  String attr, val;
  for (n=1; n<=16; n++) {
    attr = "colorband" + integerToString(n);
    f = 52 + 3*n;
    val = integerToString(red*f/100)+","+integerToString(green*f/100)+","+integerToString(blue*f/100);
    eyeL.setXmlParam(attr,val); eyeR.setXmlParam(attr,val);
  }
  for (n=1; n<=5; n++) {
    attr = "colorosc" + integerToString(n);
    f = (5-n)*11;
    val = integerToString(red+(255-red)*f/100)+","+integerToString(green+(255-green)*f/100)+","+integerToString(blue+(255-blue)*f/100);
    eyeL.setXmlParam(attr,val); eyeR.setXmlParam(attr,val);
  }
}

priorEyes.onLeftClick() { eyes = eyes - 1; setEyes(); }
nextEyes.onLeftClick() { eyes = eyes + 1; setEyes(); }
setEyes() {
  if (eyes < 0) eyes = 5;
  if (eyes > 5) eyes = 0;
  String label = "Spectrum";
  if (eyes == 0) {
    eyeL.setXmlParam("bandwidth","wide"); eyeR.setXmlParam("bandwidth","wide");
    eyeL.setMode(1); eyeR.setMode(1);
  } else if (eyes == 1 || eyes == 2) {
    String style = "lines";
    label = "Waveform";
    if (eyes == 2) { style = "dots"; label = "Dot wave"; }
    eyeL.setXmlParam("oscstyle",style); eyeR.setXmlParam("oscstyle",style);
    eyeL.setMode(2); eyeR.setMode(2);
  } else {
    eyeL.setMode(0); eyeR.setMode(0);
    if (eyes == 3) label = "Laser spectrum";
    else if (eyes == 4) label = "Laser eyes";
    else label = "Dark";
  }
  priorEyes.setXmlParam("tooltip",label + " - previous eye effect");
  nextEyes.setXmlParam("tooltip",label + " - next eye effect");
  setPrivateInt("MetalFace01","Eyes14",eyes);
  updateMode();
}

applyColor() {
  if (colorIndex > 5) colorIndex = 0;
  if (colorIndex < 0) colorIndex = 5;
  String suffix = integerToString(colorIndex);
  leftLens.setXmlParam("image", "lamp.l." + suffix);
  rightLens.setXmlParam("image", "lamp.r." + suffix);
  leftBloom.setXmlParam("image", "glow.l." + suffix);
  rightBloom.setXmlParam("image", "glow.r." + suffix);
  facet.setXmlParam("image","gem.base." + suffix);
  stone.setXmlParam("image","gem.light." + suffix);
  beamL.setXmlParam("image","beam." + suffix);
  beamR.setXmlParam("image","beam." + suffix);
  if (colorIndex == 0) eyeColors(255,47,32);
  if (colorIndex == 1) eyeColors(255,153,18);
  if (colorIndex == 2) eyeColors(200,255,22);
  if (colorIndex == 3) eyeColors(0,221,255);
  if (colorIndex == 4) eyeColors(170,86,255);
  if (colorIndex == 5) eyeColors(241,246,255);
  setPrivateInt("MetalFace01", "Color", colorIndex);
}

previousColor.onLeftClick() {
  colorIndex = colorIndex - 1;
  applyColor();
}
nextColor.onLeftClick() {
  colorIndex = colorIndex + 1;
  applyColor();
}
reactive.onLeftClick() {
  enabled = 1 - enabled;
  setPrivateInt("MetalFace01","Pulse",enabled);
  updateMode();
}

setRay(Int n, Int level) {
  AnimatedLayer segment = rays.enumItem(n);
  Int target = 0;
  if (level > 8) level = 8;
  if (level > 0) target = colorIndex*9 + level;
  if (segment.getCurFrame() != target) segment.gotoFrame(target);
}

setBeam(Int lowL, Int lowR) {
  beamL.setAlpha(80 + (175 * lowL) / 255);
  beamR.setAlpha(80 + (175 * lowR) / 255);
}

drawBars(Int x, Int y) {
  Int k, a, b;
  for (k=0; k<18; k++) {
    if (trackRow >= 0) {
      a = spectrum.getARGBValue(x,y*18+k,2);
      b = spectrum.getARGBValue(x,y*18+k,1);
    } else {
      a = leftPower * (24-k)/24;
      b = rightPower * (24-k)/24;
    }
    setRay(k,(a*8+127)/255);
    setRay(35-k,(b*8+127)/255);
  }
}

blackout() {
  meter.stop();
  leftPower = 0;
  rightPower = 0;
  leftBloom.setAlpha(0);
  rightBloom.setAlpha(0);
  stone.setAlpha(0);
  Int j;
  for (j=0; j<36; j++) setRay(j,0);
  if (eyes == 3 || eyes == 4) setBeam(0,0);
  else { beamL.setAlpha(0); beamR.setAlpha(0); }
}
updateMode() {
  blackout();
  if ((enabled || eyes == 3 || eyes == 4) && getStatus() == 1) meter.start();
  if (enabled) {
    reactive.setXmlParam("tooltip", "Pulse on - click for steady lights");
  } else {
    reactive.setXmlParam("tooltip", "Pulse off - click for reactive lights");
  }
}
System.onPlay() { showTransport(1); syncBands(); if (enabled || eyes == 3 || eyes == 4) meter.start(); }
System.onResume() { showTransport(1); syncBands(); if (enabled || eyes == 3 || eyes == 4) meter.start(); }
System.onTitleChange(String newtitle) { syncBands(); }
System.onSeek(Int newpos) { leftPower = 0; rightPower = 0; }
System.onPause() { showTransport(0); blackout(); }
System.onStop() { showTransport(0); blackout(); }

meter.onTimer() {
  if (trackRow >= 0) {
    Int index = getPosition() / 25;
    if (index < 0) index = 0;
    if (index >= trackFrames) index = trackFrames - 1;
    Int row = index / 1024;
    Int col = index - row * 1024;
    row = row + trackRow;
    Int bass = bands.getARGBValue(col, row, 2);
    Int hiL = bands.getARGBValue(col, row, 1);
    Int hiR = bands.getARGBValue(col, row, 0);
    if (eyes == 3 || eyes == 4) setBeam(bass,bass);
    if (eyes == 3) drawBars(col,row);
    if (enabled) {
      leftBloom.setAlpha(hiL);
      rightBloom.setAlpha(hiR);
      stone.setAlpha((bass * bass) / 255);
    }
    return;
  }
  Int l = getLeftVuMeter();
  Int r = getRightVuMeter();
  leftPower = (leftPower * 77) / 100;
  rightPower = (rightPower * 77) / 100;
  if (l > leftPower) leftPower = l;
  if (r > rightPower) rightPower = r;
  if (eyes == 3 || eyes == 4) setBeam(leftPower,rightPower);
  if (eyes == 3) drawBars(0,0);
  if (enabled) {
    leftBloom.setAlpha(leftPower);
    rightBloom.setAlpha(rightPower);
    Int peak = (leftPower + rightPower) / 2;
    stone.setAlpha((peak * peak) / 255);
  }
}
System.onScriptUnloading() {
  setPrivateInt("MetalFace01","LastVolume",oldVolume);
  meter.stop();
  delete meter;
  delete bands;
  delete spectrum;
  delete rays;
}
