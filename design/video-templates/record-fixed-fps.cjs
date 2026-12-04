const { chromium } = require('playwright')
const { spawn } = require('child_process')
;(async () => {
  const [style, out] = process.argv.slice(2)
  const b = await chromium.launch()
  const pg = await b.newPage()
  pg.on('pageerror', (e) => console.log('err', e.message))
  await pg.goto('http://localhost:5199/App/preview-photo.html?style=' + style)
  await pg.waitForFunction(() => window.cv && window.__cb, null, { timeout: 60000, polling: 100 })
  const dur = await pg.evaluate(() => window.DURATION)
  const ff = spawn('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'image2pipe', '-framerate', '30', '-c:v', 'mjpeg', '-i', '-', '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-crf', '23', '-movflags', '+faststart', out])
  const n = Math.floor(dur * 30) - 1
  for (let i = 0; i < n; i++) {
    const d = await pg.evaluate(async () => {
      await new Promise((r) => setTimeout(r, 0))
      window.__vt += 1000 / 30
      const cb = window.__cb
      window.__cb = null
      if (cb) cb(window.__vt)
      return window.cv.toDataURL('image/jpeg', 0.9)
    })
    if (!ff.stdin.write(Buffer.from(d.split(',')[1], 'base64'))) await new Promise((r) => ff.stdin.once('drain', r))
  }
  ff.stdin.end()
  await new Promise((r) => ff.on('close', r))
  console.log(style, n)
  await b.close()
})()
