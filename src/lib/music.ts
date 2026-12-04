/**
 * 影片配樂。
 * - 內建輕音樂：用 Web Audio 現場合成（不用下載檔案、沒有版權問題）：
 *   C → G → Am → F 的和弦鋪底、低音、八分音符的撥弦琶音，加一點回音。
 * - 自己的音樂檔：iPhone「檔案」App 裡的 mp3／m4a 等（Apple Music 的歌有保護，選不到）。
 */

export type MusicChoice = 'none' | 'builtin' | 'file'

const BPM = 84
// 每小節一個和弦（MIDI 音高）：C、G、Am、F
const CHORDS = [
  [60, 64, 67],
  [55, 59, 62],
  [57, 60, 64],
  [53, 57, 60],
]
const hz = (m: number) => 440 * 2 ** ((m - 69) / 12)

/** 合成內建輕音樂，長度 sec 秒（最後 2.5 秒淡出） */
export async function builtinMusic(sec: number, sampleRate = 44100): Promise<AudioBuffer> {
  const len = Math.max(1, Math.ceil(sec * sampleRate))
  const ctx = new OfflineAudioContext(2, len, sampleRate)
  const master = ctx.createGain()
  master.gain.value = 1.8
  // 回音：讓撥弦不那麼乾
  const delay = ctx.createDelay(1)
  delay.delayTime.value = (60 / BPM) * 0.75
  const fb = ctx.createGain()
  fb.gain.value = 0.28
  const wet = ctx.createGain()
  wet.gain.value = 0.35
  delay.connect(fb).connect(delay)
  delay.connect(wet).connect(master)
  const tone = ctx.createBiquadFilter()
  tone.type = 'lowpass'
  tone.frequency.value = 2600
  tone.connect(master)
  master.connect(ctx.destination)

  const note = (freq: number, t: number, dur: number, vol: number, type: OscillatorType, attack: number, toDelay: boolean) => {
    if (t >= sec) return
    const o = ctx.createOscillator()
    o.type = type
    o.frequency.value = freq
    const g = ctx.createGain()
    g.gain.setValueAtTime(0, t)
    g.gain.linearRampToValueAtTime(vol, t + attack)
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur)
    o.connect(g).connect(tone)
    if (toDelay) g.connect(delay)
    o.start(t)
    o.stop(t + dur + 0.05)
  }

  const beat = 60 / BPM
  const bar = beat * 4
  for (let b = 0; b * bar < sec; b++) {
    const t = b * bar
    const chord = CHORDS[b % CHORDS.length]
    // 和弦鋪底：慢慢浮出來
    for (const m of chord) note(hz(m), t, bar * 1.1, 0.045, 'triangle', bar * 0.35, false)
    // 低音：第 1、3 拍
    note(hz(chord[0] - 24), t, beat * 1.8, 0.16, 'sine', 0.02, false)
    note(hz(chord[0] - 24), t + beat * 2, beat * 1.8, 0.12, 'sine', 0.02, false)
    // 撥弦琶音：八分音符，高八度，前兩小節之後才進來
    if (b >= 2) {
      const arp = [chord[0], chord[1], chord[2], chord[1] + 12, chord[2], chord[1], chord[0] + 12, chord[2]]
      arp.forEach((m, k) => note(hz(m + 12), t + (k * beat) / 2, beat * 1.2, k % 2 ? 0.05 : 0.07, 'sine', 0.005, true))
    }
  }
  // 頭尾淡入淡出
  const fadeOut = Math.min(2.5, sec / 3)
  master.gain.setValueAtTime(0, 0)
  master.gain.linearRampToValueAtTime(1.8, Math.min(1, sec / 4))
  master.gain.setValueAtTime(1.8, Math.max(0, sec - fadeOut))
  master.gain.linearRampToValueAtTime(0, sec)
  return ctx.startRendering()
}
