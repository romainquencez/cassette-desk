<script setup lang="ts">
import { computed, onBeforeUnmount, ref } from 'vue'
import { beep } from '../../audio'

// The secret number language of 90s high-schoolers
const CODES: { code: string; jp: string; fr: string }[] = [
  { code: '0840', jp: 'おはよう', fr: 'Bonjour !' },
  { code: '4649', jp: 'よろしく', fr: 'Je compte sur toi' },
  { code: '724106', jp: 'なにしてる?', fr: 'Tu fais quoi ?' },
  { code: '3341', jp: 'さみしい', fr: 'Tu me manques' },
  { code: '0906', jp: 'おくれる', fr: 'Je serai en retard' },
  { code: '14106', jp: 'あいしてる', fr: 'Je t’aime' },
  { code: '39', jp: 'サンキュー', fr: 'Merci' },
  { code: '49', jp: 'しきゅう!', fr: 'Urgent !' },
  { code: '8181', jp: 'バイバイ', fr: 'Bye bye' },
]

const pad = (n: number) => String(n).padStart(2, '0')
const stamp = (d = new Date()) => `${pad(d.getHours())}:${pad(d.getMinutes())}`

const inbox = ref([
  { ...CODES[0]!, at: '07:12', read: true },
  { ...CODES[2]!, at: '15:40', read: true },
])
const cursor = ref(inbox.value.length - 1)
const ringing = ref(false)
const reveal = ref(false)

const msg = computed(() => inbox.value[cursor.value])

function receive() {
  const pick = CODES[Math.floor(Math.random() * CODES.length)]!
  inbox.value.push({ ...pick, at: stamp(), read: false })
  cursor.value = inbox.value.length - 1
  reveal.value = false
  ringing.value = true
  beep(3600, 3, 0.08)
  window.setTimeout(() => (ringing.value = false), 1400)
}
function move(d: number) {
  cursor.value = Math.min(inbox.value.length - 1, Math.max(0, cursor.value + d))
  reveal.value = false
  beep(2400)
}
function decode() {
  reveal.value = !reveal.value
  if (msg.value) msg.value.read = true
}

const unread = computed(() => inbox.value.filter((m) => !m.read).length)

const auto = window.setInterval(() => {
  if (Math.random() < 0.35) receive()
}, 40000)
onBeforeUnmount(() => window.clearInterval(auto))
</script>

<template>
  <div class="pager" :class="{ ringing }">
    <div class="topbar">
      <span class="led" :class="{ on: ringing || unread > 0 }" />
      <span class="name">BIPEUR</span>
      <span class="unread">{{ unread ? `${unread} non lu${unread > 1 ? 's' : ''}` : '' }}</span>
    </div>
    <div class="lcd amber screen" @click="decode">
      <div class="meta">
        <span>{{ msg?.at }}</span>
        <span>{{ cursor + 1 }}/{{ inbox.length }}</span>
      </div>
      <div class="code">{{ reveal ? msg?.jp : msg?.code }}</div>
      <div class="hint">{{ reveal ? msg?.fr : '▼ touchez pour décoder' }}</div>
    </div>
    <div class="keys">
      <button class="key" aria-label="Message précédent" @click="move(-1)">◀</button>
      <button class="key" @click="decode">{{ reveal ? 'Code' : 'Décoder' }}</button>
      <button class="key" aria-label="Message suivant" @click="move(1)">▶</button>
      <button class="key red" title="Simuler un message entrant" @click="receive">Recevoir</button>
    </div>
  </div>
</template>

<style scoped>
.pager.ringing {
  animation: buzz 0.09s linear 12;
}
@keyframes buzz {
  0%, 100% { transform: translateX(0); }
  25% { transform: translateX(-2px) rotate(-0.5deg); }
  75% { transform: translateX(2px) rotate(0.5deg); }
}
.topbar {
  display: flex;
  align-items: center;
  gap: 8px;
  margin-bottom: 8px;
  font: 400 8px/1 var(--f-tech);
  letter-spacing: 0.2em;
}
.led {
  width: 9px;
  height: 9px;
  border-radius: 50%;
  background: #4a1d17;
  box-shadow: inset 0 1px 2px #000;
}
.led.on {
  background: #ff5236;
  box-shadow: 0 0 8px #ff5236;
  animation: blink 0.8s steps(2) infinite;
}
@keyframes blink {
  50% { opacity: 0.3; }
}
.unread {
  margin-left: auto;
  font: 12px/1 var(--f-dot);
  letter-spacing: 0;
  color: var(--pink);
}
.screen {
  padding: 8px 10px;
  cursor: pointer;
  font-family: var(--f-dot);
  background-image:
    repeating-linear-gradient(0deg, rgba(0, 0, 0, 0.25) 0 1px, transparent 1px 3px),
    linear-gradient(170deg, rgba(255, 255, 255, 0.06), transparent 40%);
  background-color: #1a1208;
}
.meta {
  display: flex;
  justify-content: space-between;
  font-size: 11px;
  opacity: 0.75;
}
.code {
  font-size: 34px;
  line-height: 1.2;
  white-space: nowrap;
  letter-spacing: 0.12em;
  min-height: 42px;
}
.hint {
  font-size: 11px;
  opacity: 0.7;
}
.keys {
  display: grid;
  grid-template-columns: 1fr 1.4fr 1fr 1.4fr;
  gap: 8px;
  margin-top: 12px;
}
.keys .key {
  font: 13px/1 var(--f-dot);
  letter-spacing: 0;
}
</style>
