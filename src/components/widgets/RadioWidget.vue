<script setup lang="ts">
import { computed, onBeforeUnmount, ref, watch } from 'vue'
import { Static } from '../../audio'

const STATIONS = [
  { f: 77.4, name: 'FM ワンガン', show: 'ミッドナイト・シティ' },
  { f: 80.6, name: 'J-WAVY', show: 'TOKIO HOT 100' },
  { f: 83.1, name: 'ラジオ渋谷', show: 'リクエスト・アワー' },
  { f: 85.9, name: 'FM ヨコハマ港', show: 'サンセット・ドライブ' },
  { f: 88.5, name: 'NIPPON 放送局', show: 'オールナイト談話室' },
]
const MIN = 76
const MAX = 90

const freq = ref(80.2)
const power = ref(false)
let hiss: Static | null = null

const nearest = computed(() =>
  STATIONS.reduce((a, b) => (Math.abs(b.f - freq.value) < Math.abs(a.f - freq.value) ? b : a)),
)
const dist = computed(() => Math.abs(nearest.value.f - freq.value))
const locked = computed(() => power.value && dist.value < 0.15)
const signal = computed(() => (power.value ? Math.max(0, 1 - dist.value / 0.6) : 0))
const pos = (f: number) => ((f - MIN) / (MAX - MIN)) * 100

watch([freq, power], () => {
  if (power.value) hiss ??= new Static()
  if (hiss) hiss.level = power.value ? Math.min(1, dist.value / 0.5) : 0
})
onBeforeUnmount(() => hiss?.dispose())

function seek() {
  const ahead = STATIONS.find((s) => s.f > freq.value + 0.05) ?? STATIONS[0]!
  freq.value = ahead.f
}
</script>

<template>
  <div class="radio">
    <div class="dial">
      <div class="scale">
        <span v-for="n in 15" :key="n" class="mark" :style="{ left: `${pos(MIN + n - 1)}%` }">
          <i />
          <em v-if="(n - 1) % 2 === 0">{{ MIN + n - 1 }}</em>
        </span>
        <span v-for="s in STATIONS" :key="s.f" class="st" :style="{ left: `${pos(s.f)}%` }" />
        <div class="needle" :style="{ left: `${pos(freq)}%` }" />
      </div>
      <input v-model.number="freq" type="range" :min="MIN" :max="MAX" step="0.1" aria-label="Fréquence" />
      <span class="band">FM MHz</span>
    </div>

    <div class="panel">
      <div class="lcd readout" :class="{ off: !power }">
        <div class="f">{{ power ? freq.toFixed(1) : '--.-' }}<small>MHz</small></div>
        <div class="name">{{ locked ? nearest.name : power ? 'ザー… (friture)' : 'ÉTEINT' }}</div>
        <div class="show">{{ locked ? `♪ ${nearest.show}` : ' ' }}</div>
      </div>
      <div class="side">
        <div class="lamps">
          <span class="lamp" :class="{ on: power }">ON</span>
          <span class="lamp st" :class="{ on: locked }">STEREO</span>
        </div>
        <div class="meter">
          <i v-for="k in 6" :key="k" :class="{ on: signal * 6 >= k }" />
        </div>
        <div class="knob" :style="{ transform: `rotate(${(freq - MIN) * 50}deg)` }" />
      </div>
    </div>

    <div class="btns">
      <button class="key" :class="{ red: power, down: power }" @click="power = !power">{{ power ? 'Arrêt' : 'Marche' }}</button>
      <button class="key" @click="freq = Math.max(MIN, +(freq - 0.1).toFixed(1))">− Fréq</button>
      <button class="key" @click="freq = Math.min(MAX, +(freq + 0.1).toFixed(1))">Fréq +</button>
      <button class="key" @click="seek" title="Station suivante">Scan ▶</button>
    </div>
  </div>
</template>

<style scoped>
.dial {
  position: relative;
  height: 56px;
  border-radius: 6px;
  background:
    linear-gradient(180deg, rgba(255, 255, 255, 0.08), transparent),
    #121218;
  box-shadow: inset 0 2px 6px #000;
  overflow: hidden;
}
.scale {
  position: absolute;
  inset: 8px 16px 10px;
}
.mark {
  position: absolute;
  top: 0;
  transform: translateX(-50%);
  display: grid;
  justify-items: center;
}
.mark i {
  width: 1px;
  height: 10px;
  background: #e8e2cf;
}
.mark em {
  font: normal 400 8px/1 var(--f-tech);
  color: #e8e2cf;
  margin-top: 4px;
}
.st {
  position: absolute;
  bottom: 0;
  width: 4px;
  height: 4px;
  border-radius: 50%;
  background: var(--orange);
  transform: translateX(-50%);
}
.needle {
  position: absolute;
  top: -5px;
  bottom: -7px;
  width: 2px;
  background: #ff3b24;
  box-shadow: 0 0 8px #ff3b24;
  transform: translateX(-50%);
  transition: left 0.12s;
  pointer-events: none;
}
input[type='range'] {
  position: absolute;
  inset: 0 16px;
  width: calc(100% - 32px);
  height: 100%;
  margin: 0;
  opacity: 0;
  cursor: ew-resize;
}
.band {
  position: absolute;
  right: 6px;
  bottom: 3px;
  font: 400 6px/1 var(--f-tech);
  color: var(--orange);
  letter-spacing: 0.2em;
}
.panel {
  display: flex;
  gap: 10px;
  margin-top: 10px;
}
.readout {
  flex: 1;
  padding: 6px 10px;
  font-family: var(--f-dot);
}
.readout.off {
  filter: grayscale(1) brightness(0.7);
}
.f {
  font-size: 26px;
  line-height: 1;
}
.f small {
  font-size: 10px;
  margin-left: 4px;
}
.name {
  font-size: 14px;
  margin-top: 3px;
}
.show {
  font-size: 11px;
  opacity: 0.75;
}
.side {
  display: grid;
  justify-items: center;
  gap: 6px;
}
.lamps {
  display: flex;
  gap: 4px;
}
.lamp {
  font: 400 6px/1 var(--f-tech);
  letter-spacing: 0.1em;
  padding: 3px 4px;
  border-radius: 2px;
  background: rgba(0, 0, 0, 0.25);
  color: rgba(255, 255, 255, 0.35);
}
.lamp.on {
  background: #5cff8a;
  color: #0b3015;
  box-shadow: 0 0 8px #5cff8a;
}
.lamp.st.on {
  background: #ff4c3b;
  color: #fff;
  box-shadow: 0 0 8px #ff4c3b;
}
.meter {
  display: flex;
  gap: 2px;
  align-items: flex-end;
  height: 14px;
}
.meter i {
  width: 5px;
  background: rgba(0, 0, 0, 0.25);
}
.meter i:nth-child(1) { height: 4px; }
.meter i:nth-child(2) { height: 6px; }
.meter i:nth-child(3) { height: 8px; }
.meter i:nth-child(4) { height: 10px; }
.meter i:nth-child(5) { height: 12px; }
.meter i:nth-child(6) { height: 14px; }
.meter i.on {
  background: var(--yellow);
}
.knob {
  width: 38px;
  height: 38px;
  border-radius: 50%;
  background:
    linear-gradient(var(--red), var(--red)) center 3px / 3px 10px no-repeat,
    repeating-conic-gradient(#ddd 0 6deg, #9a9aa2 6deg 12deg);
  box-shadow:
    0 3px 0 #555,
    0 4px 8px rgba(0, 0, 0, 0.4),
    inset 0 0 0 5px rgba(255, 255, 255, 0.35);
}
.btns {
  display: flex;
  gap: 7px;
  margin-top: 12px;
}
.btns .key {
  flex: 1;
  padding: 7px 2px;
}
</style>
