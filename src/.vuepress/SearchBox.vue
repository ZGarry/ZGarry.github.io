<script setup lang="ts">
import { computed, onMounted, onUnmounted, ref, shallowRef, watch } from "vue";

type Post = { path: string; title: string; body: string };
const dialog = ref<HTMLDialogElement>();
const input = ref<HTMLInputElement>();
const posts = shallowRef<Post[]>();
const failed = ref(false);
const query = ref("");
const limit = ref(20);
const terms = computed(() => [...new Set(query.value.toLowerCase().split(/\s+/).filter(Boolean))]);

async function openSearch() {
  dialog.value?.showModal();
  input.value?.select();
  if (posts.value) return;
  failed.value = false;
  try {
    posts.value = (await import("@temp/blog-search.json")).default;
  } catch {
    failed.value = true;
  }
}

function shortcut(event: KeyboardEvent) {
  if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
    event.preventDefault();
    openSearch();
  }
}
onMounted(() => window.addEventListener("keydown", shortcut));
onUnmounted(() => window.removeEventListener("keydown", shortcut));

watch(query, () => {
  limit.value = 20;
  dialog.value?.querySelector("ol")?.scrollTo(0, 0);
});

const matches = computed(() => {
  if (!posts.value || !terms.value.length) return [];
  const results = [];
  for (const post of posts.value) {
    const title = post.title.toLowerCase();
    const body = post.body.toLowerCase();
    if (!terms.value.every(t => title.includes(t) || body.includes(t))) continue;
    const score = terms.value.filter(t => title.includes(t)).length;
    const key = terms.value.find(t => !title.includes(t)) ?? terms.value[0];
    const start = Math.max(0, body.indexOf(key) - 32);
    const excerpt = (start ? "…" : "") + post.body.slice(start, start + 112)
      + (post.body.length > start + 112 ? "…" : "");
    results.push({ ...post, score, excerpt });
  }
  return results.sort((a, b) => b.score - a.score);
});

const highlight = computed(() => {
  const escaped = terms.value.map(t => t.replace(/[.*+?^$()|[\]\\]/g, "\\$&"));
  return new RegExp("(" + escaped.join("|") + ")", "gi");
});
</script>

<template>
  <div class="blog-search">
    <button type="button" class="trigger" aria-label="搜索文章" aria-haspopup="dialog"
      title="搜索文章 (Ctrl / ⌘ K)" @click="openSearch">
      <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor"
        stroke-width="2" stroke-linecap="round" aria-hidden="true">
        <circle cx="10.5" cy="10.5" r="7.5"/><path d="M16 16l5 5"/>
      </svg>
      <span>搜索</span>
    </button>
    <dialog ref="dialog" aria-label="搜索文章" @click.self="dialog?.close()">
      <div class="panel" role="search">
        <div class="controls">
          <input ref="input" v-model="query" type="search" autofocus maxlength="100"
            placeholder="搜索标题和正文" aria-label="搜索标题和正文"
            @keydown.enter="!$event.isComposing && dialog?.querySelector('a')?.click()" />
          <button type="button" @click="dialog?.close()">关闭</button>
        </div>
        <div class="status" role="status">
          <template v-if="failed">加载失败，请刷新页面后重试。</template>
          <template v-else-if="!posts">正在加载文章…</template>
          <template v-else-if="!terms.length">共 {{ posts.length }} 篇文章，多个关键词用空格分隔。</template>
          <template v-else-if="matches.length">找到 {{ matches.length }} 篇文章</template>
          <template v-else>没有找到相关文章，试试更短的关键词。</template>
        </div>
        <ol v-if="matches.length">
          <li v-for="post in matches.slice(0, limit)" :key="post.path">
            <RouterLink :to="post.path" @click="dialog?.close()">
              <strong><template v-for="(part, i) in post.title.split(highlight)" :key="i">
                <mark v-if="i % 2">{{ part }}</mark><template v-else>{{ part }}</template>
              </template></strong>
              <p><template v-for="(part, i) in post.excerpt.split(highlight)" :key="i">
                <mark v-if="i % 2">{{ part }}</mark><template v-else>{{ part }}</template>
              </template></p>
            </RouterLink>
          </li>
          <li v-if="limit < matches.length"><button type="button" @click="limit += 20">显示更多</button></li>
        </ol>
      </div>
    </dialog>
  </div>
</template>

<style scoped>
button { background: transparent; border: none; cursor: pointer; color: inherit; font: inherit; padding: .5rem; }
.trigger { display: flex; align-items: center; gap: .4rem; color: var(--dark-grey); font-size: .9rem; }
.trigger:hover, button:hover { color: var(--theme-color); }
@media (max-width: 960px) { .trigger span { display: none; } }
dialog {
  position: fixed; width: min(38rem, 94vw); padding: 0; margin: 10dvh auto auto;
  border: 0; border-radius: 14px; background: var(--bg-color); color: var(--text-color);
  line-height: 1.6; white-space: normal; box-shadow: 0 14px 60px #0003;
}
dialog::backdrop { background: rgb(12 19 16 / 48%); }
.panel { display: flex; flex-direction: column; max-height: 78dvh; }
.controls { display: flex; padding: 1rem 1rem 0; gap: .5rem; align-items: center; }
input { flex: 1; min-width: 0; background: transparent; color: inherit; font-size: 1rem;
  padding: .7rem; border-radius: 8px; border: 1px solid var(--border-color); outline-color: var(--theme-color); }
.status, p { color: var(--dark-grey); font-size: .875rem; }
.status { padding: .75rem 1.25rem; }
ol { margin: 0; padding: 0; list-style: none; overflow-y: auto; overscroll-behavior: contain; }
li { border-top: 1px solid var(--border-color); text-align: center; }
li a { display: block; padding: .85rem 1.25rem; color: inherit; text-align: left; overflow-wrap: anywhere; }
li a:hover, li a:focus-visible { background: var(--bg-color-secondary); text-decoration: none; }
p { margin: .25rem 0 0; line-height: 1.65; }
mark { color: inherit; background: #efaa4259; border-radius: 3px; }
</style>
