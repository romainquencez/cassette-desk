<script setup lang="ts">
import { computed } from 'vue'

const props = withDefaults(defineProps<{ value: string; height?: number }>(), { height: 48 })

// segment order: a b c d e f g
const MAP: Record<string, string> = {
  '0': 'abcdef',
  '1': 'bc',
  '2': 'abdeg',
  '3': 'abcdg',
  '4': 'bcfg',
  '5': 'acdfg',
  '6': 'acdefg',
  '7': 'abc',
  '8': 'abcdefg',
  '9': 'abcdfg',
  '-': 'g',
  A: 'abcefg',
  P: 'abefg',
  E: 'adefg',
  H: 'bcefg',
  L: 'def',
  ' ': '',
}

const h = (cx: number, cy: number) =>
  `${cx - 13},${cy} ${cx - 10},${cy - 3.2} ${cx + 10},${cy - 3.2} ${cx + 13},${cy} ${cx + 10},${cy + 3.2} ${cx - 10},${cy + 3.2}`
const v = (cx: number, cy: number) =>
  `${cx},${cy - 14} ${cx + 3.2},${cy - 11} ${cx + 3.2},${cy + 11} ${cx},${cy + 14} ${cx - 3.2},${cy + 11} ${cx - 3.2},${cy - 11}`

const SEGS: Record<string, string> = {
  a: h(20, 5),
  b: v(34, 20),
  c: v(34, 50),
  d: h(20, 65),
  e: v(6, 50),
  f: v(6, 20),
  g: h(20, 35),
}

const cells = computed(() => {
  let x = 0
  return [...props.value].map((ch) => {
    const cell = { ch, x, colon: ch === ':' || ch === '.' }
    x += cell.colon ? 14 : 44
    return cell
  })
})
const width = computed(() => cells.value.reduce((w, c) => w + (c.colon ? 14 : 44), 0))
</script>

<template>
  <svg
    class="seg"
    :viewBox="`-4 0 ${width + 4} 70`"
    :height="height"
    :width="(height * (width + 4)) / 70"
    role="img"
    :aria-label="value"
  >
    <g transform="skewX(-7) translate(8 0)">
      <g v-for="(c, i) in cells" :key="i" :transform="`translate(${c.x} 0)`">
        <template v-if="c.colon">
          <template v-if="c.ch === ':'">
            <rect x="3" y="20" width="6" height="6" class="on" />
            <rect x="3" y="44" width="6" height="6" class="on" />
          </template>
          <rect v-else x="3" y="60" width="6" height="6" class="on" />
        </template>
        <template v-else>
          <polygon
            v-for="(pts, s) in SEGS"
            :key="s"
            :points="pts"
            :class="(MAP[c.ch.toUpperCase()] ?? '').includes(s) ? 'on' : 'off'"
          />
        </template>
      </g>
    </g>
  </svg>
</template>

<style scoped>
.seg {
  display: block;
  overflow: visible;
}
.on {
  fill: currentColor;
}
.off {
  fill: currentColor;
  opacity: 0.07;
}
</style>
