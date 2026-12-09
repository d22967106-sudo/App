/**
 * 影片配樂。
 * - 內建音樂：用 Web Audio 現場合成（不用下載檔案、沒有版權問題），有幾首可以選（MUSIC_TRACKS）。
 *   每首是一組 4 小節的和弦＋旋律，配上鼓、低音、伴奏，重複到影片結束；前 2 小節只有伴奏當前奏。
 * - 自己的音樂檔：iPhone「檔案」App 裡的 mp3／m4a 等（Apple Music 的歌有保護，選不到）。
 */

export type MusicChoice = 'none' | 'builtin' | 'file'

type Wave = 'sine' | 'triangle' | 'square' | 'sawtooth' | 'piano' | 'uke' | 'ep'
type Drum = 'kick' | 'snare' | 'clap' | 'hat' | 'shaker' | 'rim'

interface Track {
  id: string
  name: string
  bpm: number
  /** 後半拍往後推多少（0＝不搖擺，0.1＝輕微搖擺） */
  swing: number
  /** 每小節一個和弦（MIDI 音高） */
  chords: number[][]
  /** 旋律：每小節 8 個八分音符，null＝休息；兩組輪流（第二組是變化） */
  melody: (number | null)[][][]
  lead: { wave: Wave; vol: number; dur: number; vibrato?: boolean }
  /** 伴奏：pattern 是每小節 8 個八分音符要不要彈和弦 */
  comp: { wave: Wave; vol: number; dur: number; pattern: number[] }
  /** 低音：pattern 每小節 8 格，1＝根音、5＝五度、8＝高八度、0＝不彈 */
  bass: { wave: Wave; vol: number; dur: number; pattern: number[]; cutoff: number }
  /** 鼓：每種鼓每小節 16 格（十六分音符） */
  drums: Partial<Record<Drum, string>>
}

export const MUSIC_TRACKS: Track[] = [
  {
    id: 'sunny',
    name: '晴天小跳步',
    bpm: 118,
    swing: 0,
    chords: [
      [60, 64, 67],
      [55, 59, 62],
      [57, 60, 64],
      [53, 57, 60],
    ],
    melody: [
      [
        [76, null, 79, 76, 74, 72, 74, null],
        [74, null, 79, 74, 71, null, 67, null],
        [72, null, 76, 72, 69, 71, 72, null],
        [69, null, 72, 74, 76, null, null, null],
      ],
      [
        [76, null, 79, 76, 74, 72, 74, null],
        [74, null, 79, 74, 71, null, 67, null],
        [72, null, 76, 72, 69, 71, 72, null],
        [72, 74, 76, 77, 79, null, null, null],
      ],
    ],
    lead: { wave: 'sine', vol: 0.16, dur: 0.5 },
    comp: { wave: 'uke', vol: 0.05, dur: 0.35, pattern: [1, 0, 1, 1, 0, 1, 1, 0] },
    bass: { wave: 'sine', vol: 0.3, dur: 0.4, pattern: [1, 0, 0, 5, 1, 0, 5, 0], cutoff: 900 },
    drums: { kick: 'x-------x-x-----', clap: '----x-------x---', shaker: 'xxxxxxxxxxxxxxxx' },
  },
  {
    id: 'drive',
    name: '公路兜風',
    bpm: 112,
    swing: 0,
    chords: [
      [57, 60, 64],
      [53, 57, 60],
      [55, 60, 64],
      [55, 59, 62],
    ],
    melody: [
      [
        [69, null, 72, null, 76, null, 74, 72],
        [72, null, 69, null, 65, null, 69, null],
        [67, null, 72, null, 76, null, 79, 77],
        [76, null, 74, null, 71, null, 74, null],
      ],
      [
        [81, null, 79, null, 76, null, 74, 72],
        [72, null, 74, null, 77, null, 76, 74],
        [72, null, 76, null, 79, null, 84, null],
        [83, null, 79, null, 74, null, null, null],
      ],
    ],
    lead: { wave: 'square', vol: 0.06, dur: 0.4 },
    comp: { wave: 'sawtooth', vol: 0.018, dur: 0.9, pattern: [1, 0, 0, 0, 1, 0, 0, 0] },
    bass: { wave: 'sawtooth', vol: 0.16, dur: 0.22, pattern: [1, 1, 1, 1, 1, 1, 8, 1], cutoff: 520 },
    drums: { kick: 'x---x---x---x---', snare: '----x-------x---', hat: '--x---x---x---x-' },
  },
  {
    id: 'whistle',
    name: '海邊口哨',
    bpm: 100,
    swing: 0.12,
    chords: [
      [53, 57, 60, 64],
      [50, 53, 57, 60],
      [55, 58, 62, 65],
      [48, 52, 55, 58],
    ],
    melody: [
      [
        [81, null, 79, 77, 76, null, 77, null],
        [81, null, null, 84, 81, null, 77, null],
        [79, null, 77, 74, 77, null, 79, null],
        [76, null, null, null, 72, null, null, null],
      ],
      [
        [81, null, 79, 77, 76, null, 77, null],
        [81, null, null, 84, 86, null, 84, null],
        [82, null, 81, 79, 77, null, 76, null],
        [77, null, null, null, null, null, null, null],
      ],
    ],
    lead: { wave: 'sine', vol: 0.14, dur: 0.55, vibrato: true },
    comp: { wave: 'ep', vol: 0.045, dur: 0.3, pattern: [0, 0, 0, 1, 0, 0, 1, 0] },
    bass: { wave: 'sine', vol: 0.3, dur: 0.5, pattern: [1, 0, 5, 0, 8, 0, 5, 0], cutoff: 800 },
    drums: { kick: 'x-----x---x-----', rim: '----x-------x--x', shaker: '--x---x---x---x-' },
  },
  {
    id: 'piano',
    name: '彈跳鋼琴',
    bpm: 128,
    swing: 0.06,
    chords: [
      [60, 64, 67],
      [57, 60, 65],
      [55, 59, 62],
      [57, 60, 65],
    ],
    melody: [
      [
        [72, 76, 79, 76, 84, null, 79, null],
        [81, null, 77, null, 81, 84, 81, null],
        [79, null, 74, null, 79, 83, 79, 77],
        [76, null, 77, null, 76, 74, 72, null],
      ],
      [
        [72, 76, 79, 76, 84, null, 79, null],
        [81, null, 77, null, 81, 84, 81, null],
        [79, null, 83, null, 86, 84, 83, 79],
        [84, null, null, null, 72, null, null, null],
      ],
    ],
    lead: { wave: 'piano', vol: 0.11, dur: 0.6 },
    comp: { wave: 'piano', vol: 0.045, dur: 0.25, pattern: [0, 0, 1, 0, 0, 0, 1, 0] },
    bass: { wave: 'piano', vol: 0.16, dur: 0.4, pattern: [1, 0, 0, 0, 5, 0, 0, 0], cutoff: 1400 },
    drums: { kick: 'x-------x-------', snare: '----x-------x---', hat: 'x-x-x-x-x-x-x-x-' },
  },
]

export const DEFAULT_TRACK = MUSIC_TRACKS[0].id

const hz = (m: number) => 440 * 2 ** ((m - 69) / 12)

/** 最長合成幾秒：影片更長就重複播（從前奏之後接回去），手機上才不會算很久 */
const MAX_RENDER_SEC = 60
const INTRO_BARS = 2

/**
 * 合成內建音樂，長度 sec 秒（頭尾淡入淡出、音量調到剛好）。
 * 影片比 MAX_RENDER_SEC 長時只合成前奏＋整數段旋律，回傳 loopStart（重複播時從這裡接回去），尾巴不淡出（錄影時再淡出）。
 */
export async function builtinMusic(
  want: number,
  sampleRate = 44100,
  trackId: string = DEFAULT_TRACK,
): Promise<{ buffer: AudioBuffer; loopStart?: number }> {
  const tr = MUSIC_TRACKS.find((x) => x.id === trackId) ?? MUSIC_TRACKS[0]
  const bar0 = (60 / tr.bpm) * 4
  const phrase = bar0 * tr.chords.length * tr.melody.length
  const loop = want > MAX_RENDER_SEC
  const sec = loop ? INTRO_BARS * bar0 + Math.max(1, Math.floor((MAX_RENDER_SEC - INTRO_BARS * bar0) / phrase)) * phrase : want
  const len = Math.max(1, Math.ceil(sec * sampleRate))
  const ctx = new OfflineAudioContext(2, len, sampleRate)
  const out = ctx.createDynamicsCompressor()
  out.threshold.value = -14
  out.ratio.value = 3
  out.connect(ctx.destination)
  // 一點回音，讓聲音不那麼乾
  const delay = ctx.createDelay(1)
  delay.delayTime.value = (60 / tr.bpm) * 0.75
  const fb = ctx.createGain()
  fb.gain.value = 0.25
  const wet = ctx.createGain()
  wet.gain.value = 0.3
  delay.connect(fb).connect(delay)
  delay.connect(wet).connect(out)

  const periodic = (harm: number[]) => ctx.createPeriodicWave(new Float32Array(harm.length), Float32Array.from(harm))
  const waves: Partial<Record<Wave, PeriodicWave>> = {
    piano: periodic([0, 1, 0.45, 0.25, 0.12, 0.08, 0.04]),
    uke: periodic([0, 1, 0.75, 0.4, 0.28, 0.12, 0.08, 0.05]),
    ep: periodic([0, 1, 0.3, 0.05, 0.12]),
  }
  const noise = ctx.createBuffer(1, sampleRate, sampleRate)
  const nd = noise.getChannelData(0)
  let seed = 7
  for (let i = 0; i < nd.length; i++) {
    seed = (seed * 16807) % 2147483647
    nd[i] = (seed / 2147483647) * 2 - 1
  }

  const beat = 60 / tr.bpm
  const bar = beat * 4
  const eighth = (k: number) => (k * beat) / 2 + (k % 2 ? tr.swing * beat : 0)

  const tone = (m: number, t: number, dur: number, vol: number, wave: Wave, opt: { cutoff?: number; echo?: boolean; vibrato?: boolean; pan?: number } = {}) => {
    if (t >= sec) return
    const o = ctx.createOscillator()
    const pw = waves[wave]
    if (pw) o.setPeriodicWave(pw)
    else o.type = wave as OscillatorType
    o.frequency.value = hz(m)
    if (opt.vibrato) {
      const lfo = ctx.createOscillator()
      lfo.frequency.value = 5.5
      const depth = ctx.createGain()
      depth.gain.setValueAtTime(0, t)
      depth.gain.linearRampToValueAtTime(hz(m) * 0.012, t + dur * 0.6)
      lfo.connect(depth).connect(o.frequency)
      lfo.start(t)
      lfo.stop(t + dur + 0.1)
    }
    const g = ctx.createGain()
    const atk = wave === 'sine' && opt.vibrato ? 0.04 : 0.006
    g.gain.setValueAtTime(0, t)
    g.gain.linearRampToValueAtTime(vol, t + atk)
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur)
    let node: AudioNode = o.connect(g)
    if (opt.cutoff) {
      const f = ctx.createBiquadFilter()
      f.type = 'lowpass'
      f.frequency.value = opt.cutoff
      node = node.connect(f)
    }
    if (opt.pan) {
      const p = ctx.createStereoPanner()
      p.pan.value = opt.pan
      node = node.connect(p)
    }
    node.connect(out)
    if (opt.echo) node.connect(delay)
    o.start(t)
    o.stop(t + dur + 0.05)
  }

  const hit = (kind: Drum, t: number, accent: number) => {
    if (t >= sec) return
    if (kind === 'kick') {
      const o = ctx.createOscillator()
      o.frequency.setValueAtTime(140, t)
      o.frequency.exponentialRampToValueAtTime(45, t + 0.12)
      const g = ctx.createGain()
      g.gain.setValueAtTime(0.55 * accent, t)
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.3)
      o.connect(g).connect(out)
      o.start(t)
      o.stop(t + 0.32)
      return
    }
    const spec = {
      snare: { f: 1800, q: 0.8, type: 'bandpass', vol: 0.22, dur: 0.16, pan: 0 },
      clap: { f: 1400, q: 1.2, type: 'bandpass', vol: 0.28, dur: 0.12, pan: 0 },
      hat: { f: 8000, q: 0.7, type: 'highpass', vol: 0.07, dur: 0.04, pan: 0.25 },
      shaker: { f: 6500, q: 1, type: 'bandpass', vol: 0.05, dur: 0.05, pan: -0.25 },
      rim: { f: 2600, q: 6, type: 'bandpass', vol: 0.3, dur: 0.05, pan: 0.15 },
    }[kind]
    const s = ctx.createBufferSource()
    s.buffer = noise
    const f = ctx.createBiquadFilter()
    f.type = spec.type as BiquadFilterType
    f.frequency.value = spec.f
    f.Q.value = spec.q
    const g = ctx.createGain()
    g.gain.setValueAtTime(spec.vol * accent, t)
    g.gain.exponentialRampToValueAtTime(0.0001, t + spec.dur)
    const p = ctx.createStereoPanner()
    p.pan.value = spec.pan
    s.connect(f).connect(g).connect(p).connect(out)
    s.start(t, (t * 7.31) % 0.8, spec.dur + 0.02)
  }

  for (let b = 0; b * bar < sec; b++) {
    const t0 = b * bar
    const k = b % tr.chords.length
    const chord = tr.chords[k]
    const full = b >= INTRO_BARS
    // 伴奏
    tr.comp.pattern.forEach((on, i) => {
      if (!on) return
      chord.forEach((m, j) => tone(m, t0 + eighth(i) + j * 0.008, tr.comp.dur, tr.comp.vol, tr.comp.wave, { pan: j % 2 ? 0.2 : -0.2 }))
    })
    // 低音
    tr.bass.pattern.forEach((n, i) => {
      if (!n) return
      const root = chord[0] - 24
      const m = n === 5 ? root + 7 : n === 8 ? root + 12 : root
      tone(m, t0 + eighth(i), tr.bass.dur, tr.bass.vol * (i % 2 ? 0.8 : 1), tr.bass.wave, { cutoff: tr.bass.cutoff })
    })
    // 鼓：前奏只有輕的
    for (const [kind, pat] of Object.entries(tr.drums) as [Drum, string][]) {
      if (!full && (kind === 'kick' || kind === 'snare' || kind === 'clap')) continue
      for (let i = 0; i < 16; i++) {
        if (pat[i] !== 'x') continue
        const swing = i % 4 === 2 ? tr.swing * beat : 0
        hit(kind, t0 + (i * beat) / 4 + swing, i % 4 === 0 ? 1 : 0.75)
      }
    }
    // 旋律：前奏之後才進來，兩組輪流
    if (full) {
      const phrase = tr.melody[Math.floor((b - INTRO_BARS) / tr.chords.length) % tr.melody.length]
      const line = phrase[k]
      line.forEach((m, i) => {
        if (m == null) return
        // 音長延到下一個音（最長到小節尾）
        let n = 1
        while (i + n < line.length && line[i + n] == null) n++
        const dur = Math.max(tr.lead.dur, (n * beat) / 2) * 1.1
        tone(m, t0 + eighth(i), dur, tr.lead.vol, tr.lead.wave, { echo: true, vibrato: tr.lead.vibrato })
      })
    }
  }

  const buf = await ctx.startRendering()
  // 音量調到最大聲的地方約 -1 dB，頭 0.3 秒淡入、尾巴淡出
  const chs = [buf.getChannelData(0), buf.getChannelData(1)]
  let peak = 0
  for (const c of chs) for (let i = 0; i < c.length; i++) peak = Math.max(peak, Math.abs(c[i]))
  const k = peak > 0 ? 0.89 / peak : 1
  const fadeIn = Math.floor(Math.min(0.3, sec / 10) * sampleRate)
  const fadeOut = loop ? 0 : Math.floor(Math.min(2.5, sec / 3) * sampleRate)
  for (const c of chs)
    for (let i = 0; i < c.length; i++) {
      let g = k
      if (i < fadeIn) g *= i / fadeIn
      if (fadeOut && i > c.length - fadeOut) g *= (c.length - i) / fadeOut
      c[i] *= g
    }
  return loop ? { buffer: buf, loopStart: INTRO_BARS * bar0 } : { buffer: buf }
}
