// Render raisin.html to an mp4 with the original audio track.
//   node render_raisin.cjs [out.mp4] [audio.m4a]
//   node render_raisin.cjs --frames 0.3,1.5,9.6 outdir   (PNG stills for checking)
const { chromium } = require('playwright');
const { spawn } = require('child_process');
const fs = require('fs');
const path = require('path');

const FPS = 30, DUR = 15.14;

(async () => {
  const args = process.argv.slice(2);
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 606, height: 1080 } });
  page.on('pageerror', e => { console.error('page error:', e.message); process.exitCode = 1; });
  await page.goto('file://' + path.join(__dirname, 'raisin.html'));
  await page.waitForFunction('window.ready === true');
  const grab = t => page.evaluate(tt => { render(tt); return C.toDataURL('image/jpeg', 0.95); }, t);

  if (args[0] === '--frames') {
    const dir = args[2] || '.';
    fs.mkdirSync(dir, { recursive: true });
    for (const [i, t] of args[1].split(',').map(Number).entries()) {
      const d = await grab(t);
      fs.writeFileSync(path.join(dir, `f_${String(i).padStart(2, '0')}.jpg`), Buffer.from(d.split(',')[1], 'base64'));
    }
    await browser.close();
    return;
  }

  const out = args[0] || path.join(__dirname, 'giga_raisin.mp4');
  const audio = args[1] || path.join(__dirname, 'giga_raisin_audio.m4a');
  const ff = spawn('ffmpeg', ['-y', '-v', 'error', '-f', 'image2pipe', '-c:v', 'mjpeg', '-r', String(FPS), '-i', '-',
    '-i', audio, '-map', '0:v', '-map', '1:a', '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-crf', '23',
    '-preset', 'medium', '-c:a', 'copy', '-shortest', out], { stdio: ['pipe', 'inherit', 'inherit'] });
  const n = Math.round(DUR * FPS);
  for (let i = 0; i < n; i++) {
    const d = await grab(i / FPS);
    if (!ff.stdin.write(Buffer.from(d.split(',')[1], 'base64'))) await new Promise(r => ff.stdin.once('drain', r));
  }
  ff.stdin.end();
  await new Promise(r => ff.on('close', r));
  await browser.close();
})();
