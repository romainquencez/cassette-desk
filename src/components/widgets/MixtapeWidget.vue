<script setup lang="ts">
import { computed, ref, watch } from 'vue'

interface Item {
  id: number
  text: string
  done: boolean
  len: string
}

const KEY = 'cassette-desk:mixtape'
const rndLen = () => `${2 + Math.floor(Math.random() * 3)}:${String(Math.floor(Math.random() * 60)).padStart(2, '0')}`

let saved: Item[] | null = null
try {
  saved = JSON.parse(localStorage.getItem(KEY) ?? 'null') as Item[] | null
} catch {}
const items = ref<Item[]>(
  saved ?? [
    { id: 1, text: 'Acheter le Jump', done: true, len: '3:12' },
    { id: 2, text: 'Nourrir le Tamagotchi', done: false, len: '2:48' },
    { id: 3, text: 'Radio FM à 22h', done: false, len: '4:05' },
    { id: 4, text: 'Répondre au bipeur', done: false, len: '3:33' },
  ],
)
watch(
  items,
  (v) => {
    try {
      localStorage.setItem(KEY, JSON.stringify(v))
    } catch {}
  },
  { deep: true },
)

const draft = ref('')
function add() {
  const text = draft.value.trim()
  if (!text) return
  items.value.push({ id: Date.now(), text, done: false, len: rndLen() })
  draft.value = ''
}
function remove(id: number) {
  items.value = items.value.filter((i) => i.id !== id)
}
const left = computed(() => items.value.filter((i) => !i.done).length)
</script>

<template>
  <div class="inlay">
    <div class="band">
      <span class="side">B</span>
      <div>
        <div class="t">やることリスト</div>
        <div class="s">À FAIRE · MIX VOL.2</div>
      </div>
      <span class="left">reste {{ left }} titre{{ left > 1 ? 's' : '' }}</span>
    </div>
    <ol>
      <li v-for="(it, n) in items" :key="it.id" :class="{ done: it.done }">
        <label>
          <input v-model="it.done" type="checkbox" />
          <span class="num">{{ String(n + 1).padStart(2, '0') }}</span>
          <span class="txt">{{ it.text }}</span>
        </label>
        <span class="len">{{ it.len }}</span>
        <button class="x" aria-label="Supprimer" title="Supprimer" @click="remove(it.id)">×</button>
      </li>
    </ol>
    <form class="add" @submit.prevent="add">
      <span class="rec">● REC</span>
      <input v-model="draft" placeholder="Ajouter une tâche… (Entrée)" />
    </form>
  </div>
</template>

<style scoped>
.inlay {
  background: #fffdf4;
  border-radius: 4px;
  overflow: hidden;
  box-shadow: inset 0 0 0 1px rgba(0, 0, 0, 0.1);
}
.band {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 8px 10px;
  background: linear-gradient(100deg, var(--pink) 0 60%, var(--yellow) 60% 70%, var(--mint) 70%);
  color: var(--ink);
}
.side {
  width: 28px;
  height: 28px;
  border-radius: 50%;
  display: grid;
  place-items: center;
  background: var(--ink);
  color: var(--yellow);
  font: 400 14px/1 var(--f-tech);
}
.t {
  font: 400 15px/1.1 var(--f-pop);
}
.s {
  font: 400 6px/1 var(--f-tech);
  letter-spacing: 0.18em;
  margin-top: 3px;
}
.left {
  margin-left: auto;
  font: 13px/1 var(--f-hand);
  background: #fff;
  padding: 4px 6px;
  border-radius: 3px;
  transform: rotate(4deg);
}
ol {
  list-style: none;
  margin: 0;
  padding: 6px 10px;
}
li {
  display: flex;
  align-items: center;
  gap: 6px;
  border-bottom: 1px dotted rgba(28, 26, 46, 0.25);
  padding: 4px 0;
}
label {
  flex: 1;
  display: flex;
  align-items: center;
  gap: 6px;
  cursor: pointer;
  min-width: 0;
}
input[type='checkbox'] {
  accent-color: var(--red);
  margin: 0;
}
.num {
  font: 400 8px/1 var(--f-tech);
  opacity: 0.55;
}
.txt {
  font: 16px/1.2 var(--f-hand);
  position: relative;
}
li.done .txt {
  color: rgba(28, 26, 46, 0.45);
  background: linear-gradient(transparent 55%, rgba(245, 197, 24, 0.55) 55% 90%, transparent 90%);
  text-decoration: line-through 2px var(--red);
}
.len {
  font: 12px/1 var(--f-dot);
  opacity: 0.6;
}
.x {
  border: 0;
  background: none;
  opacity: 0;
  font-size: 14px;
  line-height: 1;
  padding: 0 2px;
  color: var(--red);
}
li:hover .x,
.x:focus-visible {
  opacity: 1;
}
.add {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 6px 10px 10px;
}
.rec {
  font: 400 8px/1 var(--f-tech);
  color: var(--red);
  animation: pulse 1.2s ease-in-out infinite;
}
@keyframes pulse {
  50% { opacity: 0.35; }
}
.add input {
  flex: 1;
  border: 0;
  border-bottom: 2px solid var(--ink);
  background: transparent;
  font: 15px/1.4 var(--f-hand);
  outline: 0;
  padding: 2px 0;
}
.add input:focus {
  border-color: var(--red);
}
</style>
