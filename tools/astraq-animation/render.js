/* Renders scene.html to the clips used on the homepage.
   Needs Playwright and ffmpeg. Run from the repository root:
     node tools/astraq-animation/render.js */
const { chromium } = require('playwright');
const { spawn } = require('child_process');
const path = require('path');

const FPS = 30;
const OUT = path.resolve('projects/assets/astraq');
const PAGE = 'file://' + path.join(__dirname, 'scene.html') + '?render';

function encode(name) {
  const input = ['-y', '-loglevel', 'error', '-f', 'image2pipe', '-framerate', String(FPS), '-c:v', 'png', '-i', '-'];
  const common = ['-an', '-pix_fmt', 'yuv420p', '-vf', 'scale=out_color_matrix=bt709:out_range=tv', '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709'];
  return spawn('ffmpeg', [
    ...input,
    ...common, '-c:v', 'libx264', '-preset', 'slow', '-crf', '24', '-movflags', '+faststart', path.join(OUT, name + '.mp4'),
    ...common, '-c:v', 'libvpx-vp9', '-crf', '34', '-b:v', '0', '-row-mt', '1', path.join(OUT, name + '.webm')
  ], { stdio: ['pipe', 'inherit', 'inherit'] });
}

(async () => {
  const browser = await chromium.launch();
  for (const [name, query] of [['walkthrough', ''], ['walkthrough-tall', '&tall']]) {
    const page = await browser.newPage();
    await page.goto(PAGE + query);
    await page.evaluate(() => window.ready);
    const frames = FPS * await page.evaluate(() => LENGTH);
    const ffmpeg = encode(name);
    const done = new Promise((resolve, reject) => ffmpeg.on('close', code => code ? reject(new Error('ffmpeg ' + code)) : resolve()));
    for (let i = 0; i < frames; i++) {
      const url = await page.evaluate(t => { draw(t); return canvas.toDataURL('image/png'); }, i / FPS);
      if (!ffmpeg.stdin.write(Buffer.from(url.split(',')[1], 'base64'))) await new Promise(r => ffmpeg.stdin.once('drain', r));
    }
    ffmpeg.stdin.end();
    await done;
    /* The still shown before the clip loads. */
    const still = await page.evaluate(() => { draw(0); return canvas.toDataURL('image/jpeg', 0.86); });
    require('fs').writeFileSync(path.join(OUT, name + '.jpg'), Buffer.from(still.split(',')[1], 'base64'));
    console.log(name, frames, 'frames');
  }
  await browser.close();
})();
