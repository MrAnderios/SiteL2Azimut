<script setup lang="ts">
import { banners, links } from '~/data/site'

const t = useContent()
const cabinetEnabled = useCabinetEnabled()
const { locale } = useI18n()

// Первый ряд — основные рейтинги, второй — остальные.
const bannerRows = [banners.filter(b => b.primary), banners.filter(b => !b.primary)]

function bannerLabel(banner: (typeof banners)[number]) {
  return banner.labelKey ? t.value.community.banners[banner.labelKey] : banner.label
}

function bannerImage(banner: (typeof banners)[number]) {
  return locale.value === 'en' && banner.imageEn ? banner.imageEn : banner.image
}

function bannerSrcset(banner: (typeof banners)[number]) {
  const image2x = locale.value === 'en' && banner.imageEn2x ? banner.imageEn2x : banner.image2x
  return image2x ? `${image2x} 2x` : undefined
}
</script>

<template>
  <section id="community" class="community">
    <div class="container">
      <div v-reveal class="community__card panel">
        <div class="community__content">
          <p class="community__eyebrow">{{ t.community.eyebrow }}</p>
          <h2 class="community__title text-gold">{{ t.community.title }}</h2>
          <p class="community__text">{{ t.community.text }}</p>
        </div>
        <div class="community__actions">
          <UiButton v-if="cabinetEnabled" href="/forum" size="lg">{{ t.community.forum }}</UiButton>
          <UiButton :href="links.telegram" size="lg" icon="telegram">{{ t.community.telegram }}</UiButton>
        </div>
      </div>

      <div v-reveal="120" class="community__banners" role="group" :aria-label="t.community.bannersAria">
        <ul v-for="(row, i) in bannerRows" :key="i" class="community__banner-row">
          <li v-for="banner in row" :key="banner.href">
            <a :href="banner.href" target="_blank" rel="noopener" :title="bannerLabel(banner)">
              <img
                :src="bannerImage(banner)"
                :srcset="bannerSrcset(banner)"
                :alt="bannerLabel(banner)"
                :width="banner.image2x ? 88 : undefined"
                :height="banner.image2x ? 31 : undefined"
                loading="lazy"
              >
            </a>
          </li>
        </ul>
      </div>
    </div>
  </section>
</template>

<style scoped>
.community {
  padding-block: calc(var(--section-gap) / 2) 0;
}

.community__card {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 40px;
  padding: clamp(32px, 5vw, 56px);
  background:
    radial-gradient(ellipse 50% 80% at 100% 50%, rgb(42 171 238 / 0.12), transparent 70%),
    radial-gradient(ellipse 50% 80% at 0% 0%, rgb(226 171 63 / 0.1), transparent 70%),
    var(--color-surface);
}

.community__content {
  max-width: 640px;
}

.community__actions {
  display: flex;
  flex-wrap: wrap;
  gap: 12px;
  flex-shrink: 0;
}

.community__eyebrow {
  color: var(--gold-500);
  font-size: 12px;
  font-weight: 600;
  letter-spacing: 0.32em;
  text-transform: uppercase;
}

.community__title {
  margin-top: 8px;
  font-size: clamp(32px, 4.5vw, 52px);
}

.community__text {
  margin-top: 16px;
  color: var(--color-text-muted);
}

.community__banners {
  display: flex;
  flex-direction: column;
  gap: 20px;
  margin-top: 40px;
}

.community__banner-row {
  display: flex;
  flex-wrap: wrap;
  justify-content: center;
  align-items: center;
  gap: 20px;
  list-style: none;
}

.community__banners img {
  height: 44px;
  width: auto;
  filter: grayscale(1) brightness(0.8);
  opacity: 0.6;
  transition: filter 0.3s, opacity 0.3s;
}

.community__banners a:hover img {
  filter: none;
  opacity: 1;
}

@media (max-width: 768px) {
  .community__card {
    flex-direction: column;
    align-items: flex-start;
  }
}
</style>
