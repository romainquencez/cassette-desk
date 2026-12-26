<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { TapeDeck, type Track } from '../../audio'

const TRACKS: Track[] = [
  { title: '湾岸ハイウェイ', artist: 'ミカ・サンセット', bpm: 104, length: 252, chords: [[53, 57, 60, 64], [52, 55, 59, 62], [50, 53, 57, 60], [48, 52, 55, 59]] },
  { title: 'プールサイドの約束', artist: '浜辺レコーズ', bpm: 92, length: 231, chords: [[49, 53, 56, 60], [48, 52, 55, 58], [53, 56, 60, 63], [46, 49, 53, 56]] },
  { title: 'ネオン・テレフォン', artist: 'ネオン少女隊', bpm: 118, length: 207, chords: [[57, 61, 64, 68], [56, 59, 63, 66], [54, 57, 61, 64], [52, 56, 59, 62]] },
  { title: '真夏のフロッピー', artist: '電子ガールズ', bpm: 84, length: 268, chords: [[48, 52, 55, 59], [45, 48, 52, 55], [50, 53, 57, 60], [43, 47, 50, 53]] },
  { title: '渋谷系ラブレター', artist: 'ピチカート坂', bpm: 110, length: 196, chords: [[55, 59, 62, 66], [52, 55, 59, 62], [48, 52, 55, 59], [50, 54, 57, 60]] },
]
const TOTAL = TRACKS.reduce((s, t) => s + t.length, 0)

const index = ref(0)
const elapsed = ref(0)
const playing = ref(false)
const volume = ref(0.6)
const vu = ref<[number, number]>([0, 0])
const angles = ref<[number, number]>([0, 0])

const track = computed(() => TRACKS[index.value] ?? TRACKS[0]!)
const before = computed(() => TRACKS.slice(0, index.value).reduce((s, t) => s + t.length, 0))
const progress = computed(() => (before.value + elapsed.value) / TOTAL)
const counter = computed(() => String(Math.floor(progress.value * 999)).padStart(3, '0'))
const fmt = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`

const CORE = 13
const MAX = 38
const radius = (f: number) => Math.sqrt(CORE * CORE + (MAX * MAX - CORE * CORE) * f)
const leftR = computed(() => radius(1 - progress.value))
const rightR = computed(() => radius(progress.value))

let deck: TapeDeck | null = null
let raf = 0
let last = 0
const buf = new Uint8Array(256)

function loop(t: number) {
  const dt = last ? (t - last) / 1000 : 0
  last = t
  if (playing.value) {
    elapsed.value += dt
    if (elapsed.value >= track.value.length) next()
    // constant tape speed: smaller spool turns faster
    const speed = 900
    angles.value = [angles.value[0] + (dt * speed) / leftR.value, angles.value[1] + (dt * speed) / rightR.value]
  }
  if (deck && playing.value) {
    deck.analyser.getByteTimeDomainData(buf)
    let sum = 0
    for (const b of buf) sum += ((b - 128) / 128) ** 2
    const rms = Math.min(1, Math.sqrt(sum / buf.length) * 5)
    vu.value = [vu.value[0] * 0.6 + rms * 0.4 * (0.9 + Math.random() * 0.2), vu.value[1] * 0.6 + rms * 0.4 * (0.9 + Math.random() * 0.2)]
  } else {
    vu.value = [vu.value[0] * 0.85, vu.value[1] * 0.85]
  }
  raf = requestAnimationFrame(loop)
}
onMounted(() => (raf = requestAnimationFrame(loop)))
onBeforeUnmount(() => {
  cancelAnimationFrame(raf)
  deck?.stop()
})

function play() {
  deck ??= new TapeDeck()
  deck.volume = volume.value
  deck.play(track.value)
  playing.value = true
}
function stop() {
  deck?.stop()
  playing.value = false
}
function toggle() {
  if (playing.value) stop()
  else play()
}
function go(i: number) {
  index.value = (i + TRACKS.length) % TRACKS.length
  elapsed.value = 0
  if (playing.value) play()
}
function next() {
  go(index.value + 1)
}
function prev() {
  if (elapsed.value > 3) go(index.value)
  else go(index.value - 1)
}
watch(volume, (v) => {
  if (deck) deck.volume = v
})

const segs = Array.from({ length: 12 }, (_, i) => i)
</script>

<template>
  <div class="walkman">
    <div class="window">
      <svg viewBox="0 0 300 186" class="tape" aria-hidden="true">
        <defs>
          <clipPath id="wm-win"><rect x="76" y="70" width="148" height="44" rx="5" /></clipPath>
        </defs>
        <rect x="2" y="2" width="296" height="182" rx="10" fill="#2a2830" />
        <rect x="2" y="2" width="296" height="182" rx="10" fill="none" stroke="#000" stroke-opacity=".4" />
        <!-- label -->
        <rect x="14" y="12" width="272" height="118" rx="5" fill="#f6efdc" />
        <g>
          <rect x="14" y="48" width="272" height="5" fill="#e2412b" />
          <rect x="14" y="54" width="272" height="5" fill="#f08a24" />
          <rect x="14" y="60" width="272" height="5" fill="#f5c518" />
          <rect x="14" y="120" width="272" height="10" fill="#23305e" />
        </g>
        <circle cx="34" cy="31" r="12" fill="#23305e" />
        <text x="34" y="36" text-anchor="middle" fill="#f6efdc" font-family="Michroma" font-size="13">A</text>
        <text x="54" y="37" fill="#1c1a2e" font-family="Zen Kurenaido" font-size="17">シティポップ MIX '91 ♡</text>
        <text x="280" y="127" text-anchor="end" fill="#f6efdc" font-family="Michroma" font-size="5.5" letter-spacing="1.5">TYPE II · HIGH POSITION · 46</text>
        <text x="22" y="127" fill="#f5c518" font-family="Michroma" font-size="5.5" letter-spacing="1.5">CrO₂</text>
        <!-- window -->
        <rect x="74" y="68" width="152" height="48" rx="6" fill="#111" />
        <g clip-path="url(#wm-win)">
          <rect x="76" y="70" width="148" height="44" fill="#3a3540" />
          <circle cx="112" cy="92" :r="leftR" fill="#4a2a1c" />
          <circle cx="188" cy="92" :r="rightR" fill="#4a2a1c" />
          <circle cx="112" cy="92" :r="leftR" fill="none" stroke="#000" stroke-opacity=".25" stroke-dasharray="1 2" />
          <circle cx="188" cy="92" :r="rightR" fill="none" stroke="#000" stroke-opacity=".25" stroke-dasharray="1 2" />
          <rect x="76" y="70" width="148" height="20" fill="#fff" opacity=".07" />
        </g>
        <g v-for="(cx, i) in [112, 188]" :key="cx" :transform="`rotate(${angles[i]} ${cx} 92)`">
          <circle :cx="cx" cy="92" r="11" fill="#eee" />
          <circle :cx="cx" cy="92" r="6" fill="#2a2830" />
          <rect v-for="k in 6" :key="k" :x="cx - 1.5" y="82" width="3" height="5" fill="#2a2830" :transform="`rotate(${k * 60} ${cx} 92)`" />
        </g>
        <!-- bottom bridge -->
        <path d="M58 184 L74 146 H226 L242 184 Z" fill="#1c1b21" />
        <circle cx="96" cy="166" r="5" fill="#000" />
        <circle cx="204" cy="166" r="5" fill="#000" />
        <rect x="134" y="160" width="32" height="12" rx="2" fill="#000" />
        <circle cx="12" cy="174" r="4" fill="#111" />
        <circle cx="288" cy="174" r="4" fill="#111" />
      </svg>
    </div>

    <div class="deck">
      <div class="lcd screen">
        <div class="row1">
          <span class="side">A面</span>
          <span class="marquee"><span :class="{ run: playing }">♪ {{ track.title }} — {{ track.artist }} ♪</span></span>
        </div>
        <div class="row2">
          <span>{{ index + 1 }}/{{ TRACKS.length }}</span>
          <span>{{ fmt(elapsed) }} / {{ fmt(track.length) }}</span>
          <span class="nr">NR B</span>
        </div>
      </div>
      <div class="counter" title="Compteur de bande">
        <span v-for="(d, i) in counter" :key="i">{{ d }}</span>
      </div>
    </div>

    <div class="vu">
      <div v-for="(lvl, ch) in vu" :key="ch" class="vurow">
        <span>{{ ch ? 'R' : 'L' }}</span>
        <i v-for="s in segs" :key="s" :class="{ on: lvl * 12 > s, hot: s > 8 }" />
      </div>
    </div>

    <div class="transport">
      <button class="key" aria-label="Piste précédente" title="Piste précédente" @click="prev">◀◀</button>
      <button class="key play" :class="{ down: playing }" aria-label="Lecture / pause" title="Lecture / pause" @click="toggle">
        {{ playing ? '❚❚' : '▶' }}
      </button>
      <button class="key" aria-label="Stop" title="Stop" @click="stop">■</button>
      <button class="key" aria-label="Piste suivante" title="Piste suivante" @click="next">▶▶</button>
      <label class="vol">
        <span>VOL</span>
        <input v-model.number="volume" type="range" min="0" max="1" step="0.01" />
      </label>
    </div>

    <ol class="list">
      <li v-for="(t, i) in TRACKS" :key="t.title" :class="{ cur: i === index }" @click="go(i)">
        <span class="n">A{{ i + 1 }}</span>
        <span class="t">{{ t.title }}</span>
        <span class="d">{{ fmt(t.length) }}</span>
      </li>
    </ol>
    <p class="badge">AUTO-REVERSE · DOLBY B · <b>MEGA BASS</b></p>
  </div>
</template>

<style scoped>
.window {
  padding: 8px;
  border-radius: 10px;
  background: linear-gradient(180deg, #11131d, #2a2f48);
  box-shadow: inset 0 2px 8px rgba(0, 0, 0, 0.7);
}
.tape {
  display: block;
  width: 100%;
}
.deck {
  display: flex;
  gap: 8px;
  margin-top: 10px;
}
.screen {
  flex: 1;
  min-width: 0;
  padding: 6px 8px;
  font-family: var(--f-dot);
}
.row1 {
  display: flex;
  gap: 6px;
  align-items: center;
  font-size: 14px;
}
.side {
  flex: none;
  background: var(--lcd-ink);
  color: var(--lcd);
  padding: 1px 4px;
  border-radius: 3px;
  font-size: 11px;
}
.marquee {
  overflow: hidden;
  white-space: nowrap;
  flex: 1;
}
.marquee span {
  display: inline-block;
}
.marquee span.run {
  padding-left: 100%;
  animation: scroll 9s linear infinite;
}
@keyframes scroll {
  to {
    transform: translateX(-100%);
  }
}
.row2 {
  display: flex;
  justify-content: space-between;
  font-size: 11px;
  margin-top: 4px;
  opacity: 0.8;
}
.nr {
  border: 1px solid currentColor;
  padding: 0 3px;
  font-size: 9px;
}
.counter {
  display: flex;
  align-items: center;
  gap: 2px;
  padding: 0 6px;
  border-radius: 6px;
  background: #15151b;
  box-shadow: inset 0 2px 4px #000;
}
.counter span {
  width: 16px;
  padding: 5px 0;
  text-align: center;
  font: 400 15px/1 var(--f-tech);
  color: #fff;
  background: linear-gradient(#000, #3a3a44 50%, #000);
  border-radius: 2px;
}
.vu {
  margin-top: 10px;
  display: grid;
  gap: 3px;
}
.vurow {
  display: flex;
  align-items: center;
  gap: 2px;
  font: 400 7px/1 var(--f-tech);
}
.vurow span {
  width: 10px;
  opacity: 0.7;
}
.vurow i {
  flex: 1;
  height: 6px;
  border-radius: 1px;
  background: rgba(255, 255, 255, 0.12);
}
.vurow i.on {
  background: var(--mint);
  box-shadow: 0 0 6px var(--mint);
}
.vurow i.on.hot {
  background: var(--red);
  box-shadow: 0 0 6px var(--red);
}
.transport {
  display: flex;
  gap: 7px;
  align-items: center;
  margin-top: 14px;
}
.transport .key {
  font-size: 10px;
  min-width: 34px;
  padding: 7px 6px;
}
.transport .play {
  background: linear-gradient(#ffe48a, var(--yellow));
}
.vol {
  margin-left: auto;
  display: flex;
  align-items: center;
  gap: 4px;
  font: 400 7px/1 var(--f-tech);
  letter-spacing: 0.15em;
}
.vol input {
  width: 64px;
  accent-color: var(--orange);
}
.list {
  list-style: none;
  margin: 12px 0 0;
  padding: 6px;
  border-radius: 6px;
  background: rgba(0, 0, 0, 0.22);
  font-size: 12px;
}
.list li {
  display: flex;
  gap: 8px;
  padding: 3px 6px;
  border-radius: 4px;
  cursor: pointer;
}
.list li:hover {
  background: rgba(255, 255, 255, 0.08);
}
.list li.cur {
  background: var(--yellow);
  color: var(--ink);
}
.n {
  font: 400 8px/16px var(--f-tech);
  opacity: 0.7;
}
.t {
  flex: 1;
}
.d {
  font-family: var(--f-dot);
  opacity: 0.7;
}
.badge {
  margin: 10px 0 0;
  text-align: center;
  font: 400 6.5px/1 var(--f-tech);
  letter-spacing: 0.2em;
  opacity: 0.6;
}
.badge b {
  color: var(--orange);
  opacity: 1;
}
</style>
