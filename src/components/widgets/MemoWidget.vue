<script setup lang="ts">
import { ref, watch } from 'vue'

const KEY = 'cassette-desk:memo'
const DEFAULT = `・Rendre la VHS (avant vendredi !)
・Graver une compil sur MiniDisc
・Karaoké 19 h à Shibuya
・Faire des purikura ✿`

let saved: string | null = null
try {
  saved = localStorage.getItem(KEY)
} catch {}
const text = ref(saved ?? DEFAULT)
watch(text, (v) => {
  try {
    localStorage.setItem(KEY, v)
  } catch {}
})
</script>

<template>
  <div class="memo">
    <span class="washi" aria-hidden="true" />
    <div class="paper">
      <div class="hdr">
        <span>メモ帳</span>
        <span class="date">No.<u>&nbsp;27&nbsp;</u></span>
      </div>
      <textarea v-model="text" spellcheck="false" aria-label="Pense-bête" />
      <span class="sticker" aria-hidden="true">LOVE<br />♡</span>
    </div>
  </div>
</template>

<style scoped>
.memo {
  position: relative;
  padding-top: 8px;
}
.washi {
  position: absolute;
  top: 0;
  left: 50%;
  width: 90px;
  height: 20px;
  transform: translateX(-50%) rotate(-3deg);
  background: repeating-linear-gradient(45deg, rgba(238, 122, 166, 0.75) 0 6px, rgba(255, 255, 255, 0.6) 6px 12px);
  z-index: 1;
  box-shadow: 0 1px 2px rgba(0, 0, 0, 0.15);
}
.paper {
  position: relative;
  padding: 14px 12px 12px 34px;
  background:
    linear-gradient(90deg, transparent 26px, rgba(226, 65, 43, 0.5) 26px 27px, transparent 27px),
    repeating-linear-gradient(180deg, transparent 0 25px, rgba(35, 48, 94, 0.18) 25px 26px),
    #fffdf4;
  background-position: 0 0, 0 12px, 0 0;
  box-shadow: 0 1px 0 rgba(0, 0, 0, 0.1);
  transform: rotate(0.6deg);
}
.hdr {
  display: flex;
  justify-content: space-between;
  font: 400 13px/26px var(--f-pop);
  color: var(--navy);
}
.date {
  font: 13px/26px var(--f-hand);
}
textarea {
  display: block;
  width: 100%;
  min-height: 130px;
  border: 0;
  outline: 0;
  resize: none;
  background: transparent;
  font: 16px/26px var(--f-hand);
  color: #2b3a8c;
  user-select: text;
}
.sticker {
  position: absolute;
  right: -6px;
  bottom: -8px;
  width: 46px;
  height: 46px;
  border-radius: 50%;
  display: grid;
  place-items: center;
  text-align: center;
  font: 400 9px/1.1 var(--f-pop);
  color: #fff;
  background: var(--red);
  border: 3px solid #fff;
  transform: rotate(14deg);
  box-shadow: 0 2px 4px rgba(0, 0, 0, 0.25);
}
</style>
