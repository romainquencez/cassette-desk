<script setup lang="ts">
import { ref } from 'vue'

export type Variant = 'silver' | 'black' | 'cream' | 'navy' | 'pink' | 'clear' | 'teal'

const props = defineProps<{
  title: string
  en: string
  model: string
  variant: Variant
  x: number
  y: number
  z: number
  width: number
  flow: boolean
}>()

const emit = defineEmits<{
  move: [x: number, y: number]
  focus: []
  close: []
}>()

const dragging = ref(false)
let start = { px: 0, py: 0, x: 0, y: 0 }

function onDown(e: PointerEvent) {
  emit('focus')
  if (props.flow || (e.target as HTMLElement).closest('button')) return
  dragging.value = true
  start = { px: e.clientX, py: e.clientY, x: props.x, y: props.y }
  ;(e.currentTarget as HTMLElement).setPointerCapture(e.pointerId)
}
function onMove(e: PointerEvent) {
  if (!dragging.value) return
  const nx = Math.max(-props.width + 80, start.x + e.clientX - start.px)
  const ny = Math.max(34, start.y + e.clientY - start.py)
  emit('move', Math.round(nx), Math.round(ny))
}
function onUp() {
  dragging.value = false
}
</script>

<template>
  <section
    class="frame"
    :class="[`v-${variant}`, { dragging, flow }]"
    :style="flow ? { width: '100%', maxWidth: `${width}px` } : { left: `${x}px`, top: `${y}px`, zIndex: z, width: `${width}px` }"
    @pointerdown="emit('focus')"
  >
    <i class="screw tl" /><i class="screw tr" /><i class="screw bl" /><i class="screw br" />
    <header
      class="head"
      @pointerdown="onDown"
      @pointermove="onMove"
      @pointerup="onUp"
      @pointercancel="onUp"
    >
      <span class="stripe" aria-hidden="true"><b /><b /><b /><b /><b /></span>
      <h2 class="title">{{ title }}</h2>
      <span class="en">{{ en }}</span>
      <span class="model">{{ model }}</span>
      <button class="eject" title="Éjecter (fermer le widget)" aria-label="Fermer" @click="emit('close')">⏏</button>
    </header>
    <div class="body">
      <slot />
    </div>
  </section>
</template>

<style scoped>
.frame {
  --shell: linear-gradient(160deg, #f4f4f2 0%, #c9cacd 45%, #e7e7e5 70%, #b4b5ba 100%);
  --shell-ink: var(--ink);
  --head-bg: rgba(255, 255, 255, 0.55);
  --edge: rgba(0, 0, 0, 0.35);
  position: absolute;
  padding: 10px 12px 14px;
  border-radius: 14px;
  background: var(--shell);
  color: var(--shell-ink);
  box-shadow:
    inset 0 1px 0 rgba(255, 255, 255, 0.7),
    inset 0 -2px 0 rgba(0, 0, 0, 0.18),
    0 1px 0 var(--edge),
    6px 8px 0 rgba(28, 26, 46, 0.18),
    0 18px 30px -12px rgba(28, 26, 46, 0.5);
  transition:
    box-shadow 0.15s,
    transform 0.15s;
  user-select: none;
  touch-action: none;
}
.frame.flow {
  position: relative;
}
.frame.dragging {
  transform: rotate(-0.6deg) scale(1.015);
  box-shadow:
    inset 0 1px 0 rgba(255, 255, 255, 0.7),
    12px 18px 0 rgba(28, 26, 46, 0.2),
    0 30px 40px -14px rgba(28, 26, 46, 0.6);
}

.v-black {
  --shell: linear-gradient(160deg, #3b3a42 0%, #1f1e24 60%, #2c2b33 100%);
  --shell-ink: #efe6d2;
  --head-bg: rgba(255, 255, 255, 0.06);
}
.v-cream {
  --shell: linear-gradient(160deg, #fbf5e6 0%, #ebe0c6 100%);
}
.v-navy {
  --shell: linear-gradient(160deg, #3a4c8c 0%, #23305e 55%, #2f3f78 100%);
  --shell-ink: #f2e8d2;
  --head-bg: rgba(255, 255, 255, 0.08);
}
.v-pink {
  --shell: linear-gradient(160deg, #ffd3e2 0%, #f39abb 60%, #ffc0d6 100%);
}
.v-teal {
  --shell: linear-gradient(160deg, #b8ece0 0%, #69c2b3 60%, #a4e1d4 100%);
}
.v-clear {
  --shell: linear-gradient(160deg, rgba(160, 220, 230, 0.75) 0%, rgba(90, 170, 200, 0.6) 100%);
  --head-bg: rgba(255, 255, 255, 0.35);
  backdrop-filter: blur(6px) saturate(1.4);
}

.screw {
  position: absolute;
  width: 9px;
  height: 9px;
  border-radius: 50%;
  background: radial-gradient(circle at 35% 35%, #fff 0%, #aaa 45%, #555 100%);
  box-shadow: 0 1px 0 rgba(255, 255, 255, 0.4);
}
.screw::after {
  content: '';
  position: absolute;
  inset: 4px 1px;
  background: rgba(0, 0, 0, 0.55);
  transform: rotate(35deg);
}
.tl { top: 5px; left: 5px; }
.tr { top: 5px; right: 5px; }
.bl { bottom: 5px; left: 5px; }
.br { bottom: 5px; right: 5px; }
.bl::after { transform: rotate(-20deg); }
.tr::after { transform: rotate(80deg); }

.head {
  display: flex;
  align-items: center;
  gap: 8px;
  margin: 0 4px 10px;
  padding: 5px 6px 5px 8px;
  border-radius: 6px;
  background: var(--head-bg);
  cursor: grab;
}
.dragging .head {
  cursor: grabbing;
}
.flow .head {
  cursor: default;
}
.stripe {
  display: flex;
  gap: 1px;
  transform: skewX(-20deg);
}
.stripe b {
  width: 5px;
  height: 18px;
}
.stripe b:nth-child(1) { background: var(--red); }
.stripe b:nth-child(2) { background: var(--orange); }
.stripe b:nth-child(3) { background: var(--yellow); }
.stripe b:nth-child(4) { background: var(--teal); }
.stripe b:nth-child(5) { background: var(--navy); }
.v-navy .stripe b:nth-child(5),
.v-black .stripe b:nth-child(5) { background: var(--pink); }

.title {
  margin: 0;
  font: 400 15px/1 var(--f-pop);
  letter-spacing: 0.04em;
  white-space: nowrap;
}
.en {
  font: 700 10px/1 var(--f-body);
  letter-spacing: 0.04em;
  text-transform: uppercase;
  opacity: 0.65;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  min-width: 0;
}
.model {
  margin-left: auto;
  font: 400 8px/1 var(--f-tech);
  letter-spacing: 0.08em;
  padding: 3px 5px;
  border: 1px solid currentColor;
  border-radius: 3px;
  opacity: 0.55;
  white-space: nowrap;
}
.eject {
  flex: none;
  width: 24px;
  height: 20px;
  border: 0;
  border-radius: 4px;
  font-size: 12px;
  line-height: 1;
  background: linear-gradient(#fafafa, #bdbdc2);
  color: var(--ink);
  box-shadow:
    0 2px 0 #7b7b85,
    inset 0 1px 0 #fff;
}
.eject:hover {
  background: linear-gradient(#ffd7c9, var(--red));
  color: #fff;
}
.eject:active {
  transform: translateY(2px);
  box-shadow: 0 0 0 #7b7b85;
}
.body {
  padding: 0 4px;
}
</style>
