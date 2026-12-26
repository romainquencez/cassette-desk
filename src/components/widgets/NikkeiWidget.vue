<script setup lang="ts">
import { computed, onBeforeUnmount, ref } from 'vue'

// Live Nikkei 225 through the Vite proxy (/api/nikkei → Yahoo Finance).
// If the feed is unreachable we fall back to the old bubble-era random walk.

interface Chart {
  meta: {
    regularMarketPrice: number
    previousClose?: number
    chartPreviousClose?: number
    regularMarketTime: number
    currentTradingPeriod?: { regular: { start: number; end: number } }
  }
  indicators: { quote: { close: (number | null)[] }[] }
}

const BUBBLE_PEAK = 38915.87 // 29 Dec. 1989

const source = ref<'loading' | 'live' | 'sim'>('loading')
const series = ref<number[]>([])
const prevClose = ref(0)
const quoteTime = ref(0)
const session = ref<{ start: number; end: number } | null>(null)
const now = ref(Date.now())

const last = computed(() => series.value[series.value.length - 1] ?? 0)
const ref0 = computed(() => (source.value === 'live' ? prevClose.value : (series.value[0] ?? 0)))
const diff = computed(() => last.value - ref0.value)
const pct = computed(() => (ref0.value ? (diff.value / ref0.value) * 100 : 0))
const isOpen = computed(() => {
  const s = session.value
  const t = now.value / 1000
  return !!s && t >= s.start && t < s.end
})
const quoteLabel = computed(() =>
  quoteTime.value
    ? new Date(quoteTime.value * 1000).toLocaleString('fr-FR', {
        timeZone: 'Asia/Tokyo',
        weekday: 'short',
        hour: '2-digit',
        minute: '2-digit',
      })
    : '',
)

let ctrl: AbortController | null = null
async function load() {
  ctrl?.abort()
  ctrl = new AbortController()
  try {
    const res = await fetch('/api/nikkei', { signal: ctrl.signal })
    if (!res.ok) throw new Error(`HTTP ${res.status}`)
    const data = (await res.json()) as { chart: { result: Chart[] | null } }
    const r = data.chart.result?.[0]
    if (!r) throw new Error('empty chart')
    const closes = (r.indicators.quote[0]?.close ?? []).filter((v): v is number => v != null)
    series.value = closes.length > 1 ? closes : [r.meta.regularMarketPrice, r.meta.regularMarketPrice]
    prevClose.value = r.meta.previousClose ?? r.meta.chartPreviousClose ?? series.value[0] ?? 0
    quoteTime.value = r.meta.regularMarketTime
    session.value = r.meta.currentTradingPeriod?.regular ?? null
    source.value = 'live'
  } catch (e) {
    if ((e as Error).name === 'AbortError') return
    if (source.value !== 'sim') startSim()
  }
}

function startSim() {
  source.value = 'sim'
  series.value = Array.from({ length: 48 }, (_, i) => 36000 + i * 60 + Math.sin(i / 3) * 500 + Math.random() * 300)
}

void load()
const poll = window.setInterval(load, 60_000)
const tick = window.setInterval(() => {
  now.value = Date.now()
  if (source.value === 'sim') {
    const next = last.value + (Math.random() - 0.47) * 180
    series.value = [...series.value.slice(1), next]
  }
}, 1500)
onBeforeUnmount(() => {
  window.clearInterval(poll)
  window.clearInterval(tick)
  ctrl?.abort()
})

const W = 260
const H = 70
const bounds = computed(() => {
  const vals = source.value === 'live' ? [...series.value, prevClose.value] : series.value
  return { min: Math.min(...vals), max: Math.max(...vals) }
})
const y = (v: number) => H - ((v - bounds.value.min) / (bounds.value.max - bounds.value.min || 1)) * (H - 8) - 4
const path = computed(() => {
  const s = series.value
  return s.map((v, i) => `${i ? 'L' : 'M'}${((i / (s.length - 1 || 1)) * W).toFixed(1)} ${y(v).toFixed(1)}`).join(' ')
})
const fmt = (n: number) => n.toLocaleString('ja-JP', { maximumFractionDigits: 2, minimumFractionDigits: 2 })

const tickers = [
  { n: 'ソニカ電機', v: '+3.2%' },
  { n: 'トーヨー自動車', v: '+1.1%' },
  { n: '日本テレ電', v: '-0.4%' },
  { n: 'NTTドコモン', v: '+5.8%' },
  { n: 'ファミ任天', v: '+2.6%' },
]
</script>

<template>
  <div>
    <div class="lcd amber board">
      <div class="label">
        <span>NIKKEI 225</span>
        <span class="state" :class="source === 'live' ? (isOpen ? 'open' : 'closed') : source">
          <i />{{
            source === 'loading'
              ? '接続中…'
              : source === 'sim'
                ? 'SIMULATION'
                : isOpen
                  ? '取引中 · séance ouverte'
                  : '終了 · clôture'
          }}
        </span>
      </div>
      <div class="price">
        <span>{{ source === 'loading' ? '--,---.--' : `¥${fmt(last)}` }}</span>
        <span v-if="source !== 'loading'" class="up" :class="{ down: diff < 0 }">
          {{ diff >= 0 ? '▲' : '▼' }} {{ fmt(Math.abs(diff)) }}<small>{{ diff >= 0 ? '+' : '' }}{{ pct.toFixed(2) }}%</small>
        </span>
      </div>
      <svg :viewBox="`0 0 ${W} ${H}`" class="chart" preserveAspectRatio="none" aria-hidden="true">
        <line v-for="gy in [17, 35, 53]" :key="gy" x1="0" :x2="W" :y1="gy" :y2="gy" class="grid" />
        <line v-if="source === 'live'" x1="0" :x2="W" :y1="y(prevClose)" :y2="y(prevClose)" class="prev" />
        <path :d="`${path} L${W} ${H} L0 ${H} Z`" class="area" />
        <path :d="path" class="line" />
      </svg>
      <div class="when">
        <template v-if="source === 'live'">{{ quoteLabel }} JST · différé · ┄ clôture veille</template>
        <template v-else-if="source === 'sim'">Flux indisponible · données simulées</template>
        <template v-else>Connexion à la Bourse de Tokyo…</template>
      </div>
      <div class="ticker">
        <div class="inner">
          <span v-for="k in [0, 1]" :key="k">
            <span v-for="tk in tickers" :key="tk.n" class="tk">
              {{ tk.n }} <b :class="{ neg: tk.v.startsWith('-') }">{{ tk.v }}</b>
            </span>
          </span>
        </div>
      </div>
    </div>
    <p class="foot">
      {{
        source === 'live' && last > BUBBLE_PEAK
          ? 'バブル超え · au-dessus du record de 1989 !'
          : 'バブル経済 · la bulle ne finira jamais (en principe)'
      }}
    </p>
  </div>
</template>

<style scoped>
.board {
  padding: 8px 10px;
  font-family: var(--f-dot);
  overflow: hidden;
}
.label {
  display: flex;
  justify-content: space-between;
  font-size: 12px;
}
.up {
  color: #7dff9a;
  text-shadow: 0 0 6px rgba(125, 255, 154, 0.6);
}
.up.down {
  color: #ff5a4a;
  text-shadow: 0 0 6px rgba(255, 90, 74, 0.6);
}
.price {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: 8px;
  font-size: 30px;
  letter-spacing: 0.04em;
  margin: 2px 0 4px;
}
.price .up {
  font-size: 13px;
  letter-spacing: 0;
  white-space: nowrap;
}
.price small {
  display: block;
  text-align: right;
  font-size: 11px;
}
.state {
  display: flex;
  align-items: center;
  gap: 5px;
  font-size: 11px;
}
.state i {
  width: 7px;
  height: 7px;
  border-radius: 50%;
  background: currentColor;
}
.state.open {
  color: #7dff9a;
}
.state.open i {
  box-shadow: 0 0 6px #7dff9a;
  animation: live 1.2s steps(2) infinite;
}
@keyframes live {
  50% { opacity: 0.25; }
}
.state.closed,
.state.loading {
  opacity: 0.7;
}
.state.sim {
  color: #ff5a4a;
}
.prev {
  stroke: var(--amber);
  stroke-opacity: 0.45;
  stroke-dasharray: 4 3;
  vector-effect: non-scaling-stroke;
}
.when {
  font-size: 10px;
  opacity: 0.6;
  margin-top: 3px;
}
.chart {
  display: block;
  width: 100%;
  height: 70px;
}
.grid {
  stroke: var(--amber);
  stroke-opacity: 0.12;
  stroke-dasharray: 2 3;
}
.area {
  fill: var(--amber);
  fill-opacity: 0.12;
}
.line {
  fill: none;
  stroke: var(--amber);
  stroke-width: 1.6;
  vector-effect: non-scaling-stroke;
  filter: drop-shadow(0 0 3px rgba(255, 180, 58, 0.8));
}
.ticker {
  margin-top: 6px;
  overflow: hidden;
  white-space: nowrap;
  font-size: 12px;
  border-top: 1px dashed rgba(255, 180, 58, 0.3);
  padding-top: 5px;
}
.inner {
  display: inline-block;
  animation: tick 18s linear infinite;
}
@keyframes tick {
  to { transform: translateX(-50%); }
}
.tk {
  margin-right: 18px;
}
.tk b {
  font-weight: 400;
  color: #7dff9a;
}
.tk b.neg {
  color: #ff5a4a;
}
.foot {
  margin: 8px 0 0;
  text-align: center;
  font: 11px/1 var(--f-hand);
  opacity: 0.75;
}
</style>
