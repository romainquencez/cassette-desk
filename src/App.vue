<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, reactive, ref, watch, type Component } from 'vue'
import WidgetFrame, { type Variant } from './components/WidgetFrame.vue'
import ClockWidget from './components/widgets/ClockWidget.vue'
import WalkmanWidget from './components/widgets/WalkmanWidget.vue'
import PagerWidget from './components/widgets/PagerWidget.vue'
import WeatherWidget from './components/widgets/WeatherWidget.vue'
import NikkeiWidget from './components/widgets/NikkeiWidget.vue'
import RadioWidget from './components/widgets/RadioWidget.vue'
import MemoWidget from './components/widgets/MemoWidget.vue'
import MixtapeWidget from './components/widgets/MixtapeWidget.vue'

interface Def {
  id: string
  title: string
  en: string
  model: string
  variant: Variant
  width: number
  spine: string
  comp: Component
  x: number
  y: number
}

// Default layout is drawn for a ~1440px desk and centered on wider screens
const DEFS: Def[] = [
  { id: 'walkman', title: 'ウォークマン', en: 'Baladeur', model: 'WM-91', variant: 'navy', width: 340, spine: '#23305e', comp: WalkmanWidget, x: 36, y: 56 },
  { id: 'clock', title: '時計', en: 'Montre', model: 'DW-96', variant: 'black', width: 300, spine: '#26252c', comp: ClockWidget, x: 404, y: 56 },
  { id: 'pager', title: 'ポケベル', en: 'Bipeur', model: 'PB-7', variant: 'pink', width: 300, spine: '#ee7aa6', comp: PagerWidget, x: 404, y: 318 },
  { id: 'mixtape', title: 'やること', en: 'À faire', model: 'C-46', variant: 'teal', width: 300, spine: '#1f9e9a', comp: MixtapeWidget, x: 404, y: 568 },
  { id: 'weather', title: '天気', en: 'Météo', model: 'TV-8ch', variant: 'cream', width: 320, spine: '#f5c518', comp: WeatherWidget, x: 732, y: 56 },
  { id: 'radio', title: 'FMラジオ', en: 'Tuner FM', model: 'ST-J9', variant: 'silver', width: 330, spine: '#b4b5ba', comp: RadioWidget, x: 732, y: 378 },
  { id: 'nikkei', title: '株価', en: 'Bourse', model: 'Q-89', variant: 'black', width: 310, spine: '#f08a24', comp: NikkeiWidget, x: 1090, y: 56 },
  { id: 'memo', title: 'メモ', en: 'Pense-bête', model: 'NOTE', variant: 'clear', width: 320, spine: '#9fd8c4', comp: MemoWidget, x: 1086, y: 410 },
]

interface WState {
  x: number
  y: number
  z: number
  open: boolean
}
const LAYOUT_KEY = 'cassette-desk:layout'

function defaults(): Record<string, WState> {
  const off = Math.max(0, Math.round((window.innerWidth - 1440) / 2))
  return Object.fromEntries(DEFS.map((d, i) => [d.id, { x: d.x + off, y: d.y, z: i + 1, open: true }]))
}
function load(): Record<string, WState> {
  const base = defaults()
  try {
    const saved = JSON.parse(localStorage.getItem(LAYOUT_KEY) ?? 'null') as Record<string, WState> | null
    if (saved) for (const id of Object.keys(base)) if (saved[id]) base[id] = saved[id]
  } catch {}
  return base
}

const state = reactive(load())
watch(
  state,
  (v) => {
    try {
      localStorage.setItem(LAYOUT_KEY, JSON.stringify(v))
    } catch {}
  },
  { deep: true },
)

let topZ = Math.max(...Object.values(state).map((s) => s.z))
function focus(id: string) {
  const s = state[id]
  if (s && s.z !== topZ) s.z = ++topZ
}
function move(id: string, x: number, y: number) {
  const s = state[id]
  if (s) Object.assign(s, { x, y })
}
function toggle(id: string) {
  const s = state[id]
  if (!s) return
  s.open = !s.open
  if (s.open) focus(id)
}
function arrange() {
  Object.assign(state, defaults())
  topZ = DEFS.length
}
function setAll(open: boolean) {
  for (const s of Object.values(state)) s.open = open
}

// small screens: stack the widgets instead of floating them
const flow = ref(false)
const mq = window.matchMedia('(max-width: 899px)')
const syncMq = () => (flow.value = mq.matches)
syncMq()
mq.addEventListener('change', syncMq)

// menubar clock
const now = ref(new Date())
const clock = window.setInterval(() => (now.value = new Date()), 1000)
onBeforeUnmount(() => {
  window.clearInterval(clock)
  mq.removeEventListener('change', syncMq)
})
const WEEK = ['日', '月', '火', '水', '木', '金', '土']
const menuClock = computed(() => {
  const d = now.value
  const h = d.getHours()
  return `${d.getMonth() + 1}月${d.getDate()}日(${WEEK[d.getDay()]}) ${h < 12 ? '午前' : '午後'} ${h % 12 || 12}:${String(d.getMinutes()).padStart(2, '0')}`
})

// Battery Status API: Chromium only, and only in a secure context (HTTPS or localhost).
// Elsewhere the icon stays decorative and full.
interface BatteryManager extends EventTarget {
  level: number
  charging: boolean
}
const battery = reactive({ known: false, level: 1, charging: false })
const BATT_BARS = 4
const battLit = computed(() => Math.max(battery.level > 0 ? 1 : 0, Math.ceil(battery.level * BATT_BARS)))
const battTitle = computed(() =>
  battery.known
    ? `Batterie : ${Math.round(battery.level * 100)} %${battery.charging ? ' (en charge)' : ''}`
    : 'Batterie (niveau indisponible dans ce navigateur)',
)
let batt: BatteryManager | null = null
const syncBattery = () => {
  if (!batt) return
  Object.assign(battery, { known: true, level: batt.level, charging: batt.charging })
}
onMounted(async () => {
  const nav = navigator as Navigator & { getBattery?: () => Promise<BatteryManager> }
  if (!window.isSecureContext || !nav.getBattery) return
  try {
    batt = await nav.getBattery()
    syncBattery()
    batt.addEventListener('levelchange', syncBattery)
    batt.addEventListener('chargingchange', syncBattery)
  } catch {
    // blocked by a permissions policy: keep the decorative icon
  }
})
onBeforeUnmount(() => {
  batt?.removeEventListener('levelchange', syncBattery)
  batt?.removeEventListener('chargingchange', syncBattery)
})

// menus
const vhs = ref(false)
const rack = ref(false)
const openMenu = ref<string | null>(null)
const toast = ref('')
let toastT = 0
function say(msg: string) {
  toast.value = msg
  window.clearTimeout(toastT)
  toastT = window.setTimeout(() => (toast.value = ''), 2600)
}
interface MenuItem {
  label: string
  run?: () => void
  sep?: boolean
}
const MENUS: { id: string; label: string; items: MenuItem[] }[] = [
  { id: 'logo', label: '', items: [
    { label: 'À propos de カセット・デスク…', run: () => say('カセット・デスク v1.0 — © 1996 Heisei Soft') },
    { label: '', sep: true },
    { label: 'Rembobiner (avec un crayon)', run: () => say('✏️ くるくるくる… Cassette rembobinée !') },
  ] },
  { id: 'file', label: 'Fichier', items: [{ label: 'Nouvelle cassette' }, { label: 'Copier la cassette…' }, { label: 'Enregistrer sur disquette' }] },
  { id: 'edit', label: 'Édition', items: [{ label: 'Annuler' }, { label: 'Casser la languette (protéger)' }] },
  { id: 'view', label: 'Affichage', items: [
    { label: 'Réorganiser les widgets', run: arrange },
    { label: 'Tout afficher', run: () => setAll(true) },
    { label: 'Tout ranger', run: () => setAll(false) },
    { label: '', sep: true },
    { label: 'Mode VHS', run: () => (vhs.value = !vhs.value) },
  ] },
  { id: 'rack', label: 'Widgets', items: [{ label: 'Ouvrir le rack de cassettes', run: () => (rack.value = !rack.value) }] },
  { id: 'help', label: 'Aide', items: [{ label: 'Mode d’emploi égaré…' }] },
]
function pick(item: MenuItem) {
  item.run?.()
  openMenu.value = null
}
function closeMenus(e: MouseEvent) {
  if (!(e.target as HTMLElement).closest('.menus')) openMenu.value = null
}
onMounted(() => document.addEventListener('pointerdown', closeMenus))
onBeforeUnmount(() => document.removeEventListener('pointerdown', closeMenus))

const NEWS = [
  '【速報】渋谷109前、福袋目当てに徹夜組 3000人',
  'ルーズソックス、今年も女子高生の間で大流行',
  '新型ゲーム機 "プレイボックス64" 年末商戦へ',
  '日経平均、本日も最高値更新か — 専門家「バブルは終わらない」',
  'あしたの東京 晴れ時々くもり · 降水確率 10%',
  'ポケベル契約数 1000万台を突破',
  'カラオケボックス 深夜料金値下げ',
]
</script>

<template>
  <div class="desk" :class="{ vhs, flow }">
    <!-- the paper J-card backdrop -->
    <div class="bg" aria-hidden="true">
      <div class="sun" />
      <div class="band"><b /><b /><b /><b /><b /></div>
      <div class="kana">カセット</div>
      <div class="dots" />
      <div class="spec top">STEREO CASSETTE DESK · CD-96 · TYPE II CrO₂ HIGH BIAS 70μs · 日本製</div>
      <div class="spec side">SIDE A · 46 MIN · AUTO REVERSE · ノイズリダクション</div>
      <div class="tracking" />
    </div>

    <header class="menubar">
      <nav class="menus">
        <div v-for="m in MENUS" :key="m.id" class="menu" :class="{ open: openMenu === m.id }">
          <button
            class="mbtn"
            :class="{ logo: m.id === 'logo' }"
            @click="openMenu = openMenu === m.id ? null : m.id"
            @pointerenter="openMenu && (openMenu = m.id)"
          >
            <svg v-if="m.id === 'logo'" viewBox="0 0 28 18" width="24" height="16" aria-label="Menu カセット・デスク">
              <rect x="1" y="1" width="26" height="16" rx="2" fill="#1c1a2e" />
              <rect x="3" y="3" width="22" height="7" rx="1" fill="#f5c518" />
              <rect x="3" y="5" width="22" height="1.5" fill="#e2412b" />
              <circle cx="9" cy="12.5" r="2.2" fill="#f2e8d2" />
              <circle cx="19" cy="12.5" r="2.2" fill="#f2e8d2" />
            </svg>
            <template v-else>{{ m.label }}</template>
          </button>
          <ul v-if="openMenu === m.id" class="drop">
            <template v-for="(it, k) in m.items" :key="k">
              <li v-if="it.sep" class="sep" />
              <li v-else>
                <button :disabled="!it.run" @click="pick(it)">
                  {{ it.label }}<span v-if="it.label === 'Mode VHS' && vhs"> ✓</span>
                </button>
              </li>
            </template>
          </ul>
        </div>
      </nav>
      <div class="status">
        <span class="isdn">ISDN 64k</span>
        <span
          class="batt"
          :class="{ low: battery.known && battery.level <= 0.2 && !battery.charging, charging: battery.charging }"
          :title="battTitle"
          role="img"
          :aria-label="battTitle"
        >
          <span class="cells"><i v-for="n in BATT_BARS" :key="n" :class="{ on: n <= battLit }" /></span>
          <span v-if="battery.charging" class="bolt" aria-hidden="true">⚡</span>
          <span v-if="battery.known" class="pct">{{ Math.round(battery.level * 100) }}%</span>
        </span>
        <span class="mclock">{{ menuClock }}</span>
      </div>
    </header>

    <main class="widgets">
      <template v-for="d in DEFS" :key="d.id">
        <Transition name="pop">
          <WidgetFrame
            v-if="state[d.id]?.open"
            :title="d.title"
            :en="d.en"
            :model="d.model"
            :variant="d.variant"
            :x="state[d.id]!.x"
            :y="state[d.id]!.y"
            :z="state[d.id]!.z"
            :width="d.width"
            :flow="flow"
            @focus="focus(d.id)"
            @move="(x, y) => move(d.id, x, y)"
            @close="toggle(d.id)"
          >
            <component :is="d.comp" />
          </WidgetFrame>
        </Transition>
      </template>
    </main>

    <!-- tape rack: the Dashboard "+" widget bar -->
    <Transition name="rack">
      <aside v-if="rack" class="rack" aria-label="Rack de widgets">
        <div class="shelf">
          <button
            v-for="d in DEFS"
            :key="d.id"
            class="spine"
            :class="{ out: state[d.id]?.open }"
            :style="{ '--c': d.spine }"
            @click="toggle(d.id)"
          >
            <span class="sp-title">{{ d.title }}</span>
            <span class="sp-model">{{ d.en }}</span>
            <span class="sp-lamp" />
          </button>
        </div>
        <p class="rack-hint">Cliquez sur une cassette pour ajouter ou retirer un widget</p>
      </aside>
    </Transition>

    <footer class="bottom">
      <button class="rec" :class="{ on: rack }" :aria-pressed="rack" title="Ajouter / retirer des widgets" @click="rack = !rack">
        <span class="dot" />{{ rack ? 'FERMER' : 'WIDGETS' }}
      </button>
      <div class="news">
        <span class="news-tag" title="Flash info">ニュース速報</span>
        <div class="news-track">
          <div class="news-inner">
            <span v-for="k in [0, 1]" :key="k">
              <span v-for="n in NEWS" :key="n" class="item">{{ n }}</span>
            </span>
          </div>
        </div>
      </div>
    </footer>

    <Transition name="toast">
      <div v-if="toast" class="toast">{{ toast }}</div>
    </Transition>
  </div>
</template>

<style scoped>
.desk {
  position: relative;
  height: 100vh;
  overflow: hidden;
}
.desk.flow {
  height: auto;
  min-height: 100vh;
  overflow: visible;
}

/* ───────── backdrop ───────── */
.bg {
  position: fixed;
  inset: 0;
  overflow: hidden;
  background:
    url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='160' height='160'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='.85' numOctaves='2' stitchTiles='stitch'/%3E%3CfeColorMatrix values='0 0 0 0 0.2 0 0 0 0 0.15 0 0 0 0 0.1 0 0 0 .18 0'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)'/%3E%3C/svg%3E"),
    radial-gradient(ellipse at 20% 10%, #fbf4e3, transparent 60%),
    var(--paper);
}
.sun {
  position: absolute;
  right: 9vw;
  top: 12vh;
  width: 38vmin;
  height: 38vmin;
  border-radius: 50%;
  background: linear-gradient(180deg, var(--yellow), var(--orange) 45%, var(--red) 80%);
  -webkit-mask: linear-gradient(180deg, #000 0 52%, transparent 52% 56%, #000 56% 64%, transparent 64% 69%, #000 69% 76%, transparent 76% 83%, #000 83% 88%, transparent 88%);
  mask: linear-gradient(180deg, #000 0 52%, transparent 52% 56%, #000 56% 64%, transparent 64% 69%, #000 69% 76%, transparent 76% 83%, #000 83% 88%, transparent 88%);
  opacity: 0.9;
}
.band {
  position: absolute;
  left: -20vw;
  right: -20vw;
  top: 58vh;
  display: grid;
  transform: rotate(-11deg);
}
.band b {
  height: 4.2vh;
}
.band b:nth-child(1) { background: var(--red); }
.band b:nth-child(2) { background: var(--orange); }
.band b:nth-child(3) { background: var(--yellow); }
.band b:nth-child(4) { background: var(--teal); }
.band b:nth-child(5) { background: var(--navy); }
.kana {
  position: absolute;
  right: -2vw;
  bottom: -6vh;
  writing-mode: vertical-rl;
  font: 400 24vh/1 var(--f-pop);
  color: transparent;
  -webkit-text-stroke: 2px rgba(28, 26, 46, 0.16);
  letter-spacing: -0.04em;
}
.dots {
  position: absolute;
  left: 0;
  bottom: 0;
  width: 55vw;
  height: 55vh;
  background: radial-gradient(circle, var(--pink) 34%, transparent 36%) 0 0 / 14px 14px;
  -webkit-mask: radial-gradient(circle at 0 100%, #000 10%, transparent 70%);
  mask: radial-gradient(circle at 0 100%, #000 10%, transparent 70%);
  opacity: 0.55;
}
.spec {
  position: absolute;
  font: 400 9px/1 var(--f-tech);
  letter-spacing: 0.3em;
  color: rgba(28, 26, 46, 0.4);
  white-space: nowrap;
}
.spec.top {
  top: 40px;
  right: 24px;
}
.spec.side {
  left: 12px;
  top: 50%;
  writing-mode: vertical-rl;
  transform: translateY(-50%) rotate(180deg);
}
.tracking {
  display: none;
}
.vhs .tracking {
  display: block;
  position: absolute;
  left: 0;
  right: 0;
  height: 60px;
  background: linear-gradient(transparent, rgba(255, 255, 255, 0.35), transparent);
  mix-blend-mode: overlay;
  animation: track 7s linear infinite;
}
@keyframes track {
  from { top: -60px; }
  to { top: 100%; }
}
.vhs::after {
  content: '';
  position: fixed;
  inset: 0;
  pointer-events: none;
  z-index: 9000;
  background:
    repeating-linear-gradient(0deg, rgba(0, 0, 0, 0.08) 0 1px, transparent 1px 3px),
    radial-gradient(ellipse at center, transparent 55%, rgba(0, 0, 0, 0.35));
  mix-blend-mode: multiply;
}
.vhs .widgets {
  filter: saturate(1.25) contrast(1.05);
  text-shadow: 1px 0 rgba(255, 0, 60, 0.25), -1px 0 rgba(0, 200, 255, 0.25);
}

/* ───────── menubar ───────── */
.menubar {
  position: fixed;
  inset: 0 0 auto;
  height: 30px;
  z-index: 5000;
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 0 10px;
  background: linear-gradient(#fffaf0, #eadfc6);
  border-bottom: 2px solid var(--ink);
  box-shadow: 0 2px 0 var(--red);
  font-size: 13px;
}
.menus {
  display: flex;
  height: 100%;
}
.menu {
  position: relative;
}
.mbtn {
  height: 30px;
  border: 0;
  background: none;
  padding: 0 11px;
  font-weight: 700;
}
.mbtn.logo {
  display: flex;
  align-items: center;
}
.menu.open .mbtn,
.mbtn:hover {
  background: var(--ink);
  color: var(--yellow);
}
.drop {
  position: absolute;
  top: 30px;
  left: 0;
  min-width: 210px;
  list-style: none;
  margin: 0;
  padding: 4px 0;
  background: #fffaf0;
  border: 2px solid var(--ink);
  box-shadow: 4px 4px 0 var(--ink);
}
.drop button {
  display: block;
  width: 100%;
  text-align: left;
  border: 0;
  background: none;
  padding: 5px 16px;
  font-weight: 700;
}
.drop button:hover:not(:disabled) {
  background: var(--red);
  color: #fff;
}
.drop button:disabled {
  color: rgba(28, 26, 46, 0.35);
  cursor: default;
}
.sep {
  height: 0;
  margin: 4px 0;
  border-top: 1px dashed rgba(28, 26, 46, 0.35);
}
.status {
  display: flex;
  align-items: center;
  gap: 14px;
  font-weight: 700;
  white-space: nowrap;
}
.isdn {
  font: 400 8px/1 var(--f-tech);
  letter-spacing: 0.1em;
  padding: 3px 5px;
  border: 1.5px solid var(--ink);
  border-radius: 3px;
}
.batt {
  display: flex;
  align-items: center;
  gap: 7px;
}
.cells {
  position: relative;
  display: flex;
  gap: 1px;
  padding: 2px;
  border: 1.5px solid var(--ink);
  border-radius: 2px;
}
.cells::after {
  content: '';
  position: absolute;
  right: -4px;
  top: 3px;
  width: 2px;
  height: 5px;
  background: var(--ink);
}
.cells i {
  width: 5px;
  height: 7px;
  background: rgba(28, 26, 46, 0.12);
}
.cells i.on {
  background: var(--teal);
}
.batt.charging .cells i.on {
  background: var(--yellow);
}
.batt.low .cells i.on {
  background: var(--red);
  animation: recblink 0.9s steps(2) infinite;
}
.bolt {
  margin-left: -5px;
  font-size: 11px;
  line-height: 1;
}
.pct {
  font: 13px/1 var(--f-dot);
}
.batt.low .pct {
  color: var(--red);
}

/* ───────── widgets ───────── */
.widgets {
  position: absolute;
  inset: 0;
}
.flow .widgets {
  position: relative;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 20px;
  padding: 50px 16px 120px;
}

.pop-enter-active {
  animation: insert 0.35s cubic-bezier(0.2, 1.4, 0.4, 1);
}
.pop-leave-active {
  animation: insert 0.25s ease-in reverse;
}
@keyframes insert {
  from {
    opacity: 0;
    transform: translateY(40px) scale(0.9) rotate(-2deg);
  }
}

/* ───────── rack ───────── */
.rack {
  position: fixed;
  left: 0;
  right: 0;
  bottom: 38px;
  z-index: 4000;
  padding: 18px 20px 10px;
  background:
    linear-gradient(180deg, transparent 0 calc(100% - 34px), #8a5a33 calc(100% - 34px), #6b4325 100%),
    rgba(28, 26, 46, 0.86);
  backdrop-filter: blur(4px);
  border-top: 3px solid var(--yellow);
}
.shelf {
  display: flex;
  justify-content: center;
  align-items: flex-end;
  gap: 6px;
  overflow-x: auto;
  padding-top: 26px;
}
.spine {
  --c: var(--navy);
  position: relative;
  flex: none;
  width: 44px;
  height: 150px;
  border: 0;
  border-radius: 3px;
  padding: 10px 0;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: space-between;
  writing-mode: vertical-rl;
  background:
    linear-gradient(90deg, rgba(255, 255, 255, 0.35), transparent 30%, transparent 70%, rgba(0, 0, 0, 0.25)),
    linear-gradient(180deg, transparent 0 72%, #fff 72% 74%, transparent 74%),
    var(--c);
  color: #fff;
  text-shadow: 0 1px 0 rgba(0, 0, 0, 0.5);
  box-shadow: 0 2px 0 rgba(0, 0, 0, 0.4);
  transition: transform 0.2s cubic-bezier(0.2, 1.4, 0.4, 1);
}
.spine:hover {
  transform: translateY(-8px);
}
.spine.out {
  transform: translateY(-24px);
}
.sp-title {
  font: 400 14px/1 var(--f-pop);
  letter-spacing: 0.1em;
}
.sp-model {
  font: 400 7px/1 var(--f-tech);
  letter-spacing: 0.15em;
}
.sp-lamp {
  position: absolute;
  top: -10px;
  width: 8px;
  height: 8px;
  border-radius: 50%;
  background: #333;
}
.spine.out .sp-lamp {
  background: #5cff8a;
  box-shadow: 0 0 8px #5cff8a;
}
.rack-hint {
  margin: 8px 0 0;
  text-align: center;
  font: 12px/1 var(--f-hand);
  color: #f7e9c9;
}
.rack-enter-active,
.rack-leave-active {
  transition: transform 0.3s cubic-bezier(0.2, 1.1, 0.4, 1);
}
.rack-enter-from,
.rack-leave-to {
  transform: translateY(110%);
}

/* ───────── bottom bar ───────── */
.bottom {
  position: fixed;
  left: 0;
  right: 0;
  bottom: 0;
  height: 38px;
  z-index: 4500;
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 0 10px;
  background: var(--ink);
  color: var(--paper);
}
.rec {
  display: flex;
  align-items: center;
  gap: 6px;
  height: 26px;
  padding: 0 12px;
  border: 0;
  border-radius: 13px;
  font: 400 9px/1 var(--f-tech);
  letter-spacing: 0.2em;
  background: linear-gradient(#fdfdfb, #cfcfd4);
  color: var(--ink);
  box-shadow: 0 2px 0 #77777f;
}
.rec .dot {
  width: 10px;
  height: 10px;
  border-radius: 50%;
  background: var(--red);
  box-shadow: 0 0 0 2px rgba(226, 65, 43, 0.25);
}
.rec.on .dot {
  animation: recblink 0.9s steps(2) infinite;
  box-shadow: 0 0 8px var(--red);
}
@keyframes recblink {
  50% { opacity: 0.2; }
}
.rec:active {
  transform: translateY(2px);
  box-shadow: none;
}
.news {
  flex: 1;
  display: flex;
  align-items: center;
  min-width: 0;
  font-family: var(--f-dot);
  font-size: 14px;
}
.news-tag {
  flex: none;
  padding: 3px 8px;
  background: var(--red);
  color: #fff;
  font-family: var(--f-body);
  font-weight: 900;
  font-size: 12px;
}
.news-track {
  flex: 1;
  overflow: hidden;
  white-space: nowrap;
  background: #000;
  padding: 4px 0;
  color: var(--yellow);
}
.news-inner {
  display: inline-block;
  animation: news 70s linear infinite;
}
@keyframes news {
  to { transform: translateX(-50%); }
}
.item {
  margin-right: 48px;
}
.item::before {
  content: '◆ ';
  color: var(--teal);
}

/* ───────── toast ───────── */
.toast {
  position: fixed;
  top: 46px;
  left: 50%;
  transform: translateX(-50%);
  z-index: 6000;
  padding: 10px 18px;
  background: var(--yellow);
  border: 2px solid var(--ink);
  box-shadow: 4px 4px 0 var(--ink);
  font-weight: 700;
}
.toast-enter-active,
.toast-leave-active {
  transition: all 0.25s;
}
.toast-enter-from,
.toast-leave-to {
  opacity: 0;
  transform: translate(-50%, -12px);
}

@media (max-width: 899px) {
  .status .isdn,
  .status .batt,
  .menu:not(:first-child, :nth-child(4)) {
    display: none;
  }
  .kana {
    font-size: 16vh;
  }
}
</style>
