<script setup lang="ts">
import type { ForumRecentPost } from '#shared/forum'

defineProps<{
  posts: ForumRecentPost[]
}>()

const localePath = useLocalePath()
const { t, date } = useForum()

function memberTo(name: string) {
  return localePath(`/forum/u/${encodeURIComponent(name)}`)
}

function postTo(post: ForumRecentPost) {
  return {
    path: localePath(`/forum/t/${post.topicId}`),
    query: post.page > 1 ? { page: String(post.page) } : {},
    hash: `#p-${post.id}`,
  }
}
</script>

<template>
  <section class="forum-recent panel" :aria-label="t.recentTitle">
    <h2 class="forum-recent__title">{{ t.recentTitle }}</h2>
    <p v-if="!posts.length" class="forum-recent__empty">{{ t.recentEmpty }}</p>
    <ol v-else class="forum-recent__list">
      <li v-for="post in posts" :key="post.id" class="forum-recent__item">
        <ForumAvatar size="sm" :name="post.author" :src="post.avatar" />
        <div class="forum-recent__main">
          <NuxtLink class="forum-recent__topic" :to="postTo(post)">{{ post.topicTitle }}</NuxtLink>
          <p v-if="post.excerpt" class="forum-recent__excerpt">{{ post.excerpt }}</p>
          <p class="forum-recent__meta">
            <NuxtLink :to="memberTo(post.author)">{{ post.author }}</NuxtLink>
            <span aria-hidden="true">·</span>
            <NuxtLink :to="localePath(`/forum/${post.slug}`)">{{ t.categories[post.slug].title }}</NuxtLink>
            <span aria-hidden="true">·</span>
            <span>{{ date(post.createdAt) }}</span>
          </p>
        </div>
      </li>
    </ol>
  </section>
</template>
