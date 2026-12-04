const { chromium } = require('playwright')
const fs = require('fs')
const { spawn } = require('child_process')
;(async () => {
  const [dir, out, only] = process.argv.slice(2)
  const b = await chromium.launch()
  const pg = await b.newPage()
  pg.on('pageerror', (e) => console.log('err', e.message))
  await pg.route('http://demo.local/**', (r) => { const f = dir + new URL(r.request().url()).pathname; fs.existsSync(f) ? r.fulfill({ path: f }) : r.fulfill({ status: 404 }) })
  await pg.goto('http://demo.local/film.html')
  await pg.waitForFunction(() => window.ready, null, { timeout: 60000 })
  const dur = await pg.evaluate(() => window.DURATION)
  if (only) { for (const t of only.split(',')) { const d = await pg.evaluate((t) => window.render(+t), t); fs.writeFileSync(`${dir}/still-${t}.jpg`, Buffer.from(d.split(',')[1], 'base64')) } await b.close(); return }
  const ff = spawn('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'image2pipe', '-framerate', '30', '-c:v', 'mjpeg', '-i', '-', '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-crf', '20', '-movflags', '+faststart', out])
  const n = Math.ceil(dur * 30)
  for (let i = 0; i < n; i++) {
    const d = await pg.evaluate((t) => window.render(t), i / 30)
    if (!ff.stdin.write(Buffer.from(d.split(',')[1], 'base64'))) await new Promise((r) => ff.stdin.once('drain', r))
  }
  ff.stdin.end()
  await new Promise((r) => ff.on('close', r))
  console.log('frames', n, 'dur', dur.toFixed(1))
  await b.close()
})()
