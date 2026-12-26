<script setup>
const head = useLocaleHead()
const { tablette } = useTablette()
</script>

<template>
  <div class="min-h-screen bg-white">
    <Html :lang="head.htmlAttrs?.lang" :dir="head.htmlAttrs?.dir">
      <Head>
        <template v-for="link in head.link" :key="link.key">
          <Link :id="link.key" :rel="link.rel" :href="link.href" :hreflang="link.hreflang" />
        </template>
        <template v-for="meta in head.meta" :key="meta.key">
          <Meta :id="meta.key" :property="meta.property" :content="meta.content" />
        </template>
      </Head>
      <Body>
        <!-- Mode intégré : quand la page est affichée dans une autre application (ex. Mon PCC),
             l'en-tête, le pied de page et les bandeaux sont masqués (voir app.head et tailwind.css) -->
        <div class="mbb-chrome" data-derriere><AppHeader /></div>
        <!-- Chaque page a déjà son propre <main> -->
        <div data-derriere>
          <div class="">
            <slot />
          </div>
        </div>
        <div class="mbb-chrome" data-derriere>
          <AppFooter />
          <template v-if="!tablette">
            <InstallBanner />
            <ShareSite />
          </template>
        </div>
        <NotebookGate v-if="!tablette" />
      </Body>
    </Html>
  </div>
</template>