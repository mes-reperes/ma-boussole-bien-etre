<template>
  <div class="mybg transition-colors duration-300">
    <main id="main-content" tabindex="-1">
    <!-- Hero Section -->
    <section class="py-8 pt-20">
      <div class="mx-auto max-w-6xl text-center">
        <h1 class="mb-3 text-4xl font-bold text-gray-800 dark:text-slate-100 md:text-5xl transition-colors duration-200">
          {{ $t("hero.title") }}
        </h1>
        <p class="mx-auto mb-6 max-w-2xl text-base text-gray-600 dark:text-slate-300 transition-colors duration-200">
          {{ $t("hero.description") }}
        </p>
      </div>
    </section>

    <!-- Outils, en deux catégories (voir TOOL_CATEGORIES) -->
    <div id="techniques">
      <nav class="mx-auto mb-12 grid max-w-3xl gap-4 px-4 sm:grid-cols-2" :aria-label="$t('home.navLabel')">
        <a
          v-for="category in categories"
          :key="category.id"
          :href="`#${category.id}`"
          class="flex items-center gap-3 border-2 border-blue-600 bg-white p-4 font-semibold text-blue-700 hover:bg-blue-50 focus:outline-none focus:ring-2 focus:ring-blue-400 focus:ring-offset-2 dark:border-blue-400 dark:bg-slate-800 dark:text-blue-300 dark:hover:bg-slate-700"
        >
          <Icon :name="categoryIcons[category.id]" class="flex-shrink-0 text-2xl" />
          <span class="flex-1">{{ $t(`home.${category.id}.button`) }}</span>
          <Icon name="ph:arrow-down" class="flex-shrink-0" />
        </a>
      </nav>

      <section v-for="category in categories" :id="category.id" :key="category.id" class="scroll-offset pb-6" :aria-labelledby="`${category.id}-title`">
        <h2 :id="`${category.id}-title`" class="ptitle !mb-2">{{ $t(`home.${category.id}.title`) }}</h2>
        <p class="mx-auto mb-8 max-w-2xl text-center text-gray-600 dark:text-slate-300">{{ $t(`home.${category.id}.text`) }}</p>
        <div v-for="group in category.groups" :key="group.id" class="mb-8">
          <h3 class="mb-4 text-xl font-semibold text-gray-700 dark:text-slate-200">{{ $t(`home.groups.${group.id}`) }}</h3>
          <TechniquesGrid :techniques="group.techniques" />
        </div>
        <p v-if="category.id === 'now'" class="text-center text-gray-700 dark:text-slate-300">
          {{ $t("home.help") }}
          <NuxtLink :to="localePath('/resources')" class="font-medium text-blue-700 underline dark:text-blue-300">{{ $t("home.helpLink") }}</NuxtLink>
        </p>
      </section>
    </div>

    <!-- Questionnaires d'auto-évaluation -->
    <section v-if="questionnaires" id="self-tests" class="pt-12">
      <div class="mx-auto max-w-6xl sektion">
        <NuxtLink
          :to="localePath('/self-tests')"
          class="group flex flex-col gap-4 border border-gray-200 bg-white p-6 transition-all duration-200 hover:shadow-md dark:border-slate-600 dark:bg-slate-800 sm:flex-row sm:items-center"
        >
          <span class="flex h-14 w-14 flex-shrink-0 items-center justify-center bg-blue-100 dark:bg-blue-900/30">
            <Icon name="ph:clipboard-text" class="text-3xl text-blue-600 dark:text-blue-400" />
          </span>
          <span class="flex-1">
            <span class="mb-1 block text-xl font-semibold text-gray-800 group-hover:underline dark:text-slate-100">{{ $t("selfTests.homeTitle") }}</span>
            <span class="block text-gray-600 dark:text-slate-300">{{ $t("selfTests.homeText") }}</span>
          </span>
          <span class="inline-flex items-center gap-1 font-medium text-blue-600 dark:text-blue-400">
            {{ $t("selfTests.homeCta") }} <Icon name="ph:arrow-right" />
          </span>
        </NuxtLink>
      </div>
    </section>

    <!-- Carnet de bord : pas sur la tablette partagée -->
    <section v-if="!tablette" class="mbb-chrome pt-4">
      <div class="mx-auto max-w-6xl sektion">
        <NuxtLink
          :to="localePath('/notebook')"
          class="group flex flex-col gap-4 border border-gray-200 bg-white p-6 transition-all duration-200 hover:shadow-md dark:border-slate-600 dark:bg-slate-800 sm:flex-row sm:items-center"
        >
          <span class="flex h-14 w-14 flex-shrink-0 items-center justify-center bg-blue-100 dark:bg-blue-900/30">
            <Icon name="ph:notebook" class="text-3xl text-blue-600 dark:text-blue-400" />
          </span>
          <span class="flex-1">
            <span class="mb-1 block text-xl font-semibold text-gray-800 group-hover:underline dark:text-slate-100">{{ $t("carnet.home.title") }}</span>
            <span class="block text-gray-600 dark:text-slate-300">{{ $t("carnet.home.text") }}</span>
          </span>
          <span class="inline-flex items-center gap-1 font-medium text-blue-600 dark:text-blue-400">
            {{ $t("carnet.home.cta") }} <Icon name="ph:arrow-right" />
          </span>
        </NuxtLink>
      </div>
    </section>

    <!-- About Section -->
    <section id="about" class="pt-12">
      <div class="mx-auto max-w-6xl">
        <h2 class="ptitle">{{ $t("about.title") }}</h2>
        <p class="mb-6 text-center">
          <NuxtLink :to="localePath('/understanding-anxiety')" class="inline-flex items-center gap-2 border border-blue-600 px-5 py-2.5 font-medium text-blue-700 hover:bg-blue-50 dark:text-blue-300 dark:hover:bg-blue-900/30">
            <Icon name="ph:book-open-text" /> {{ $t("understanding.homeCta") }}
          </NuxtLink>
        </p>

        <div class="mb-6 grid grid-cols-1 gap-6 md:grid-cols-2">
          <div class="border border-amber-200 dark:border-amber-700 bg-amber-50 dark:bg-amber-900/20 p-4 transition-colors duration-200">
            <div>
              <div class="flex items-center justify-start gap-2 mb-2">
                <Icon name="ph:warning-fill" class="flex-shrink-0 text-lg text-amber-600 dark:text-amber-400" />
                <h3 class="font-semibold text-gray-800 dark:text-slate-100">
                  {{ $t("about.whatHappens.title") }}
                </h3>
              </div>
              <p class="text-sm leading-relaxed text-gray-700 dark:text-slate-300 px-1">
                {{ $t("about.whatHappens.description") }}
              </p>
            </div>
          </div>

          <div class="border border-green-200 dark:border-green-700 bg-green-50 dark:bg-green-900/20 p-4 transition-colors duration-200">
            <div>
              <div class="flex items-center justify-start gap-2 mb-2">
                <Icon
                  name="ph:check-circle-fill"
                  class="flex-shrink-0 text-lg text-green-600 dark:text-green-400"
                />
                <h3 class="font-semibold text-gray-800 dark:text-slate-100">{{ $t("about.howHelp.title") }}</h3>
              </div>
              <p class="text-sm leading-relaxed text-gray-700 dark:text-slate-300 px-1">
                {{ $t("about.howHelp.description") }}
              </p>
            </div>
          </div>

        </div>

        <div class="border border-blue-200 dark:border-blue-700 bg-blue-50 dark:bg-blue-900/20 p-4 transition-colors duration-200">
          <div>
            <div class="flex items-center justify-start gap-2 mb-2">
              <Icon
                name="ph:lightbulb-fill"
                class="flex-shrink-0 text-lg text-blue-600 dark:text-blue-400"
              />
              <h3 class="font-semibold text-gray-800 dark:text-slate-100">{{ $t("about.tips.title") }}</h3>
            </div>
            <ul class="list-inside list-disc space-y-1 text-sm text-gray-700 dark:text-slate-300 px-1">
              <li v-for="tip in $tm('about.tips.items')" :key="tip">{{ $rt(tip) }}</li>
            </ul>
          </div>
        </div>

      </div>
    </section>

    <!-- Resources Section -->
    <section id="resources" class="!mb-0 py-12 pb-24">
      <div class="mx-auto max-w-6xl">
        <h2 class="ptitle">{{ $t("resources.title") }}</h2>
        <p class="mb-6 text-center">
          <NuxtLink :to="localePath('/resources')" class="inline-flex items-center gap-2 bg-blue-600 px-5 py-2.5 font-medium text-white hover:bg-blue-700">
            <Icon name="ph:lifebuoy" /> {{ $t("resources.seeAll") }}
          </NuxtLink>
        </p>

        <div class="grid grid-cols-1 gap-4 md:grid-cols-2">
          <div class="border border-gray-200 dark:border-slate-600 bg-white/80 dark:bg-slate-800/80 p-4 transition-colors duration-200">
            <div class="flex items-center justify-start gap-2 mb-2">
              <Icon name="ph:user-circle-fill" class="flex-shrink-0 text-lg text-blue-600 dark:text-blue-400" />
              <h3 class="font-semibold text-gray-800 dark:text-slate-100">
                {{ $t("resources.professional.title") }}
              </h3>
            </div>
            <p class="mb-3 text-sm text-gray-700 dark:text-slate-300">
              {{ $t("resources.professional.description") }}
            </p>
            <ul class="list-inside list-disc space-y-1 text-sm text-gray-700 dark:text-slate-300">
              <li v-for="sign in $tm('resources.professional.signs')" :key="sign">
                {{ $rt(sign) }}
              </li>
            </ul>
          </div>

          <div v-if="organizations.length" class="border border-gray-200 dark:border-slate-600 bg-white/80 dark:bg-slate-800/80 p-4 transition-colors duration-200">
            <div class="flex items-center justify-start gap-2 mb-2">
              <Icon name="ph:buildings-fill" class="flex-shrink-0 text-lg text-green-600 dark:text-green-400" />
              <h3 class="font-semibold text-gray-800 dark:text-slate-100">{{ $t("resources.organizations.title") }}</h3>
            </div>
            <p class="mb-3 text-sm text-gray-700 dark:text-slate-300">
              {{ $t("resources.organizations.description") }}
            </p>
            <ul class="space-y-2 text-sm text-gray-700 dark:text-slate-300">
              <li v-for="org in organizations" :key="org.name">
                <div>
                  <a :href="org.url" target="_blank" rel="noopener noreferrer nofollow" class="font-medium text-blue-600 dark:text-blue-400 hover:text-blue-700 dark:hover:text-blue-300 transition-colors duration-200">
                    {{ org.name }}
                  </a>
                  <p class="text-gray-600 dark:text-slate-400 mt-1">{{ org.description }}</p>
                </div>
              </li>
            </ul>
          </div>
        </div>
      </div>
    </section>
    </main>
  </div>
</template>

<script setup>
const { tablette, questionnaires } = useTablette()
const { categories } = useTechniques();
const categoryIcons = { now: 'ph:wind-fill', time: 'ph:path' };
const localePath = useLocalePath();
const { t, tm, rt } = useI18n();
const { code: countryCode, country, say } = useCountry();

// France : la sélection de l'accueil ; ailleurs : les sites d'information du pays, s'il y en a
const organizations = computed(() => {
  if (countryCode.value === "FR") {
    return tm("resources.organizations.list").map((o) => ({ name: rt(o.name), url: rt(o.url), description: rt(o.description) }));
  }
  const info = country.value.sections.find((s) => s.id === "info");
  return (info?.items || []).map((o) => ({ name: say(o.name), url: o.url, description: say(o.description) }));
});

useSeoMeta({
  title: () => t("meta.home.title"),
  description: () => t("meta.home.description"),
  ogTitle: () => t("meta.home.title"),
  ogDescription: () => t("meta.home.description"),
  ogType: "website",
  ogSiteName: () => t('header.title'),
  twitterCard: "summary_large_image",
});
</script>
