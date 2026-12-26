<script setup lang="ts">
import { computed, ref } from 'vue'

type Sky = 'sun' | 'cloud' | 'rain' | 'snow'
interface City {
  jp: string
  en: string
  temp: number
  sky: Sky
  rain: number
  week: { d: string; sky: Sky; hi: number; lo: number }[]
}

const CITIES: City[] = [
  { jp: '東京', en: 'Tokyo', temp: 19, sky: 'sun', rain: 10, week: [
    { d: '水', sky: 'cloud', hi: 20, lo: 14 }, { d: '木', sky: 'rain', hi: 17, lo: 13 },
    { d: '金', sky: 'sun', hi: 21, lo: 13 }, { d: '土', sky: 'sun', hi: 22, lo: 15 } ] },
  { jp: '大阪', en: 'Osaka', temp: 21, sky: 'cloud', rain: 30, week: [
    { d: '水', sky: 'rain', hi: 19, lo: 15 }, { d: '木', sky: 'rain', hi: 18, lo: 14 },
    { d: '金', sky: 'cloud', hi: 21, lo: 14 }, { d: '土', sky: 'sun', hi: 23, lo: 16 } ] },
  { jp: '札幌', en: 'Sapporo', temp: 9, sky: 'snow', rain: 60, week: [
    { d: '水', sky: 'cloud', hi: 11, lo: 4 }, { d: '木', sky: 'snow', hi: 7, lo: 1 },
    { d: '金', sky: 'snow', hi: 6, lo: 0 }, { d: '土', sky: 'cloud', hi: 9, lo: 2 } ] },
  { jp: '那覇', en: 'Naha', temp: 27, sky: 'sun', rain: 0, week: [
    { d: '水', sky: 'sun', hi: 28, lo: 23 }, { d: '木', sky: 'sun', hi: 28, lo: 24 },
    { d: '金', sky: 'cloud', hi: 27, lo: 23 }, { d: '土', sky: 'rain', hi: 26, lo: 22 } ] },
]
const SKY_FR: Record<Sky, string> = { sun: 'Ensoleillé', cloud: 'Nuageux', rain: 'Pluie', snow: 'Neige' }
const DAY_FR: Record<string, string> = { 水: 'Mer', 木: 'Jeu', 金: 'Ven', 土: 'Sam' }

const i = ref(0)
const city = computed(() => CITIES[i.value] ?? CITIES[0]!)
</script>

<template>
  <div class="jcard">
    <div class="spine">
      <span>天気予報</span>
      <b>PRÉVISIONS 1996</b>
    </div>
    <div class="main">
      <nav class="tabs">
        <button v-for="(c, k) in CITIES" :key="c.en" :class="{ on: k === i }" @click="i = k">{{ c.en }}</button>
      </nav>
      <div class="now">
        <svg viewBox="0 0 80 80" class="icon big" :class="city.sky" aria-hidden="true">
          <template v-if="city.sky === 'sun'">
            <g class="rays"><rect v-for="r in 12" :key="r" x="38" y="2" width="4" height="12" rx="2" :transform="`rotate(${r * 30} 40 40)`" /></g>
            <circle cx="40" cy="40" r="18" class="sunc" />
            <circle cx="34" cy="38" r="2" fill="#1c1a2e" /><circle cx="46" cy="38" r="2" fill="#1c1a2e" />
            <path d="M34 45 Q40 50 46 45" stroke="#1c1a2e" stroke-width="2" fill="none" stroke-linecap="round" />
            <circle cx="30" cy="44" r="3" fill="#ee7aa6" opacity=".6" /><circle cx="50" cy="44" r="3" fill="#ee7aa6" opacity=".6" />
          </template>
          <template v-else>
            <path d="M18 52 a12 12 0 0 1 4-23 a16 16 0 0 1 30-4 a12 12 0 0 1 10 27 Z" class="cloudp" />
            <circle cx="33" cy="40" r="2" fill="#1c1a2e" /><circle cx="45" cy="40" r="2" fill="#1c1a2e" />
            <g v-if="city.sky === 'rain'" class="drops">
              <path v-for="x in [24, 38, 52]" :key="x" :d="`M${x} 60 q-3 6 0 9 q3 -3 0 -9z`" fill="#1f9e9a" />
            </g>
            <g v-if="city.sky === 'snow'" class="flakes">
              <text v-for="x in [22, 38, 54]" :key="x" :x="x" y="72" font-size="12" fill="#23305e">❄</text>
            </g>
          </template>
        </svg>
        <div>
          <div class="temp">{{ city.temp }}<small>°C</small></div>
          <div class="sky">{{ SKY_FR[city.sky] }} · pluie {{ city.rain }} %</div>
        </div>
      </div>
      <ul class="week">
        <li v-for="d in city.week" :key="d.d">
          <span class="dd">{{ DAY_FR[d.d] ?? d.d }}</span>
          <span class="mini" :class="d.sky">{{ { sun: '☀', cloud: '☁', rain: '☂', snow: '☃' }[d.sky] }}</span>
          <span class="hl"><b>{{ d.hi }}</b>/{{ d.lo }}</span>
        </li>
      </ul>
    </div>
  </div>
</template>

<style scoped>
.jcard {
  display: flex;
  border-radius: 4px;
  overflow: hidden;
  background: var(--paper);
  box-shadow: inset 0 0 0 1px rgba(0, 0, 0, 0.12);
}
.spine {
  writing-mode: vertical-rl;
  display: flex;
  justify-content: space-between;
  padding: 8px 4px;
  background: repeating-linear-gradient(90deg, var(--red) 0 5px, var(--orange) 5px 10px, var(--yellow) 10px 15px, var(--teal) 15px 20px, var(--navy) 20px 25px);
  color: #fff;
  text-shadow: 0 1px 0 var(--navy);
}
.spine span {
  font: 400 13px/1 var(--f-pop);
  letter-spacing: 0.2em;
}
.spine b {
  font: 400 6px/1 var(--f-tech);
  letter-spacing: 0.2em;
}
.main {
  flex: 1;
  padding: 8px 10px 10px;
}
.tabs {
  display: flex;
  gap: 4px;
}
.tabs button {
  flex: 1;
  border: 1.5px solid var(--ink);
  background: transparent;
  border-radius: 999px;
  padding: 3px 0;
  font: 700 11px/1 var(--f-body);
}
.tabs button.on {
  background: var(--ink);
  color: var(--yellow);
}
.now {
  display: flex;
  align-items: center;
  gap: 10px;
  margin: 8px 0;
}
.icon.big {
  width: 76px;
  height: 76px;
  flex: none;
}
.rays {
  fill: var(--orange);
  transform-origin: 40px 40px;
  animation: spin 12s linear infinite;
}
@keyframes spin {
  to { transform: rotate(360deg); }
}
.sunc {
  fill: var(--yellow);
  stroke: var(--ink);
  stroke-width: 2;
}
.cloudp {
  fill: #fff;
  stroke: var(--ink);
  stroke-width: 2;
}
.drops path {
  animation: fall 1s linear infinite;
}
.drops path:nth-child(2) { animation-delay: 0.33s; }
.drops path:nth-child(3) { animation-delay: 0.66s; }
@keyframes fall {
  from { transform: translateY(-6px); opacity: 0; }
  50% { opacity: 1; }
  to { transform: translateY(6px); opacity: 0; }
}
.temp {
  font: 400 44px/1 var(--f-pop);
  color: var(--red);
  text-shadow: 3px 3px 0 var(--yellow);
}
.temp small {
  font-size: 16px;
  color: var(--ink);
  text-shadow: none;
}
.sky {
  font-size: 12px;
  font-weight: 700;
}
.week {
  list-style: none;
  margin: 0;
  padding: 6px 0 0;
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  border-top: 2px dashed rgba(28, 26, 46, 0.3);
}
.week li {
  display: grid;
  justify-items: center;
  gap: 2px;
  font-size: 11px;
}
.dd {
  font: 400 12px/1 var(--f-pop);
}
.mini {
  font-size: 18px;
  line-height: 1;
}
.mini.sun { color: var(--orange); }
.mini.rain { color: var(--teal); }
.mini.cloud { color: var(--ink-soft); }
.mini.snow { color: var(--navy); }
.hl b {
  color: var(--red);
}
</style>
