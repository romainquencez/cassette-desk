<script setup lang="ts">
import { computed, onBeforeUnmount, ref } from 'vue'
import SevenSeg from '../SevenSeg.vue'
import { beep } from '../../audio'

const now = ref(new Date())
const mode = ref<'TIME' | 'CAL' | 'STW'>('TIME')
const light = ref(false)
const h24 = ref(true)

// stopwatch
const swRunning = ref(false)
const swElapsed = ref(0)
let swStart = 0

const tick = window.setInterval(() => {
  now.value = new Date()
  if (swRunning.value) swElapsed.value = performance.now() - swStart
}, 37)
onBeforeUnmount(() => window.clearInterval(tick))

const MODES = [
  { id: 'TIME', label: 'HEURE' },
  { id: 'CAL', label: 'DATE' },
  { id: 'STW', label: 'CHRONO' },
]

const pad = (n: number) => String(n).padStart(2, '0')
const WEEK = ['日', '月', '火', '水', '木', '金', '土']
const WEEK_FR = ['DI', 'LU', 'MA', 'ME', 'JE', 'VE', 'SA']

const big = computed(() => {
  const d = now.value
  if (mode.value === 'CAL') return `${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
  if (mode.value === 'STW') {
    const s = Math.floor(swElapsed.value / 1000)
    return `${pad(Math.floor(s / 60) % 100)}:${pad(s % 60)}`
  }
  const h = h24.value ? d.getHours() : d.getHours() % 12 || 12
  return `${pad(h)}:${pad(d.getMinutes())}`
})
const small = computed(() => {
  if (mode.value === 'STW') return pad(Math.floor((swElapsed.value % 1000) / 10))
  if (mode.value === 'CAL') return pad(now.value.getFullYear() % 100)
  return pad(now.value.getSeconds())
})
const topLine = computed(() => {
  const d = now.value
  if (mode.value === 'CAL') return `平成${d.getFullYear() - 1988}年 ${WEEK[d.getDay()]}曜日`
  if (mode.value === 'STW') return 'CHRONO'
  return `${WEEK_FR[d.getDay()]} ${d.getDate()}  ${h24.value ? '24H' : d.getHours() < 12 ? 'AM' : 'PM'}`
})

function nextMode() {
  beep(3100, 1)
  mode.value = mode.value === 'TIME' ? 'CAL' : mode.value === 'CAL' ? 'STW' : 'TIME'
}
function startStop() {
  beep(2600, 1)
  if (mode.value !== 'STW') {
    h24.value = !h24.value
    return
  }
  if (swRunning.value) swRunning.value = false
  else {
    swStart = performance.now() - swElapsed.value
    swRunning.value = true
  }
}
function reset() {
  beep(2600, 2)
  if (!swRunning.value) swElapsed.value = 0
}
</script>

<template>
  <div class="watch">
    <div class="brand">
      <span class="logo">KASHIWA</span>
      <span class="spec">ALARM CHRONOGRAPH</span>
    </div>
    <div class="lcd face" :class="{ lit: light }">
      <div class="top">
        <span>{{ topLine }}</span>
        <span class="modes">
          <i v-for="m in MODES" :key="m.id" :class="{ on: m.id === mode }">{{ m.label }}</i>
        </span>
      </div>
      <div class="digits">
        <SevenSeg :value="big" :height="54" />
        <SevenSeg :value="small" :height="28" class="secs" />
      </div>
    </div>
    <div class="controls">
      <button class="key" @pointerdown="light = true" @pointerup="light = false" @pointerleave="light = false">
        Lumière
      </button>
      <button class="key" @click="nextMode">Mode</button>
      <button class="key" @click="startStop">{{ mode === 'STW' ? 'Go/Stop' : '12/24' }}</button>
      <button class="key red" @click="reset">RAZ</button>
    </div>
    <div class="foot">
      <span>ÉTANCHE 50 M</span>
      <span class="jp">防水</span>
    </div>
  </div>
</template>

<style scoped>
.watch {
  padding: 2px 4px 0;
}
.brand {
  display: flex;
  justify-content: space-between;
  align-items: baseline;
  margin-bottom: 8px;
}
.logo {
  font: 400 15px/1 var(--f-tech);
  letter-spacing: 0.08em;
  color: #e9e3cf;
}
.spec {
  font: 400 7px/1 var(--f-tech);
  letter-spacing: 0.16em;
  color: var(--orange);
}
.face {
  padding: 8px 12px 10px;
  transition:
    background 0.1s,
    box-shadow 0.1s;
}
.face.lit {
  background:
    linear-gradient(170deg, rgba(255, 255, 255, 0.3), transparent 40%),
    #79d6c3;
  box-shadow:
    inset 0 2px 6px rgba(0, 0, 0, 0.25),
    0 0 18px rgba(121, 214, 195, 0.8);
}
.top {
  display: flex;
  justify-content: space-between;
  font: 13px/1 var(--f-dot);
  margin-bottom: 6px;
}
.modes {
  display: flex;
  gap: 4px;
  font: 400 6px/1 var(--f-tech);
}
.modes i {
  font-style: normal;
  opacity: 0.12;
}
.modes i.on {
  opacity: 1;
}
.digits {
  display: flex;
  align-items: flex-end;
  justify-content: center;
  gap: 4px;
}
.secs {
  margin-bottom: 2px;
}
.controls {
  display: flex;
  justify-content: space-between;
  margin-top: 12px;
}
.foot {
  display: flex;
  justify-content: space-between;
  margin-top: 10px;
  font: 400 6.5px/1 var(--f-tech);
  letter-spacing: 0.2em;
  color: #9d98a8;
}
.foot .jp {
  font: 10px/1 var(--f-dot);
  letter-spacing: 0.3em;
  color: var(--teal);
}
</style>
