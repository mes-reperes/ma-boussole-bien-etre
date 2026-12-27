<template>
  <div class="mybg transition-colors duration-300">
    <main id="main-content" tabindex="-1">
      <div class="py-8 pt-20">
        <div class="sektion mx-auto max-w-4xl">
          <h1 class="ptitle">{{ L.title }}</h1>
          <p class="mx-auto mb-8 max-w-3xl text-center text-lg text-gray-600 dark:text-slate-300">{{ L.intro }}</p>
          <p v-if="tablette" class="mx-auto mb-8 max-w-3xl border-l-4 border-blue-600 bg-blue-50 p-4 text-lg font-medium text-gray-800 dark:bg-blue-900/20 dark:text-slate-100">{{ tabletteText.phones }}</p>

          <CountrySelect class="mb-6" />

          <!-- Étiquettes : aller directement à une rubrique -->
          <nav :aria-label="L.categories" class="mb-10">
            <ul class="flex flex-wrap gap-2">
              <li v-for="s in country.sections" :key="s.id">
                <a
                  :href="`#${s.id}`"
                  class="inline-flex items-center gap-2 border px-3 py-2 text-sm font-medium hover:underline"
                  :class="[tones[s.tone].card, tones[s.tone].phone]"
                  @click.prevent="goTo(s.id)"
                >
                  <Icon :name="s.icon" class="text-lg" aria-hidden="true" /> {{ say(s.title) }}
                </a>
              </li>
            </ul>
          </nav>

          <div class="space-y-10">
            <section v-for="s in country.sections" :key="s.id" :aria-labelledby="s.id" class="!px-0">
              <h2 :id="s.id" tabindex="-1" class="mb-2 flex scroll-mt-24 items-center gap-2 text-2xl font-semibold text-gray-800 focus:outline-none dark:text-slate-100">
                <Icon :name="s.icon" class="flex-shrink-0" :class="tones[s.tone].icon" aria-hidden="true" /> {{ say(s.title) }}
              </h2>
              <p v-if="s.intro" class="text-gray-600 dark:text-slate-300">{{ say(s.intro) }}</p>
              <div class="mt-4 grid gap-4 md:grid-cols-2">
                <article
                  v-for="item in s.items"
                  :key="say(item.name)"
                  class="border p-5 transition-colors duration-200"
                  :class="tones[s.tone].card"
                >
                  <h3 class="mb-1 font-semibold text-gray-800 dark:text-slate-100">{{ say(item.name) }}</h3>
                  <a
                    v-if="item.phone || item.sms"
                    :href="item.phone ? telHref(item.phone) : smsHref(item.sms)"
                    class="mb-1 inline-flex items-center gap-2 text-2xl font-bold"
                    :class="tones[s.tone].phone"
                  >
                    <Icon :name="item.phone ? 'ph:phone-fill' : 'ph:chat-circle-text-fill'" class="flex-shrink-0 text-xl" aria-hidden="true" />
                    <span>{{ item.phone || `${L.text} ${item.sms.to}` }}</span>
                  </a>
                  <p v-if="item.hours" class="mb-2 text-sm font-medium text-gray-700 dark:text-slate-300">{{ say(item.hours) }}</p>
                  <p class="text-sm leading-relaxed text-gray-700 dark:text-slate-300">{{ say(item.description) }}</p>
                  <a
                    v-if="item.url"
                    :href="item.url"
                    target="_blank"
                    rel="noopener noreferrer"
                    :aria-label="`${L.website} : ${say(item.name)}`"
                    class="mt-2 inline-flex items-center gap-1 py-1 text-sm text-blue-700 underline dark:text-blue-300"
                  >
                    {{ L.website }} <Icon name="ph:arrow-square-out" aria-hidden="true" />
                  </a>
                </article>
              </div>
            </section>
          </div>

          <p class="mt-10 text-center text-xs text-gray-600 dark:text-slate-400">{{ L.verified }} {{ say(VERIFIED) }}. {{ L.mayChange }}</p>
        </div>
      </div>
    </main>
  </div>
</template>

<script setup>
import { VERIFIED, smsHref, telHref } from '~/data/helpResources'

const { country, lang, say } = useCountry()
const { tablette, tabletteText } = useTablette()

const TEXT = {
  fr: {
    title: 'Trouver de l’aide',
    intro: 'Vous n’avez pas à traverser cela seul. Voici où appeler, parler ou consulter, selon votre situation.',
    categories: 'Rubriques',
    text: 'SMS au',
    website: 'Site internet',
    verified: 'Numéros et horaires vérifiés le',
    mayChange: 'Les horaires peuvent changer : en cas de doute, consultez le site du service.',
    metaTitle: 'Trouver de l’aide - numéros d’urgence et d’écoute',
    metaDescription: '3114, SOS Amitié, Fil Santé Jeunes, Mon soutien psy, CMP : les numéros et services d’aide en santé mentale en France, en Belgique, en Suisse, au Québec et ailleurs.',
  },
  en: {
    title: 'Getting help',
    intro: 'You don’t have to go through this alone. Here is where to call, talk or get care, depending on your situation.',
    categories: 'Sections',
    text: 'Text',
    website: 'Website',
    verified: 'Numbers and hours checked on',
    mayChange: 'Opening hours may change: if in doubt, check the service’s website.',
    metaTitle: 'Getting help - emergency and helpline numbers',
    metaDescription: 'Emergency numbers, helplines and mental health services in France, the UK, Ireland, the US, Canada, Australia, New Zealand, Switzerland and Belgium.',
  },
}
const L = computed(() => TEXT[lang.value])

const tones = {
  red: { icon: 'text-red-600 dark:text-red-400', card: 'border-red-200 bg-red-50 dark:border-red-700 dark:bg-red-900/20', phone: 'text-red-700 dark:text-red-300' },
  blue: { icon: 'text-blue-600 dark:text-blue-400', card: 'border-blue-200 bg-blue-50 dark:border-blue-700 dark:bg-blue-900/20', phone: 'text-blue-700 dark:text-blue-300' },
  green: { icon: 'text-green-600 dark:text-green-400', card: 'border-green-200 bg-green-50 dark:border-green-700 dark:bg-green-900/20', phone: 'text-green-700 dark:text-green-300' },
  gray: { icon: 'text-gray-600 dark:text-slate-300', card: 'border-gray-200 bg-white dark:border-slate-600 dark:bg-slate-800', phone: 'text-gray-800 dark:text-slate-100' },
}

/** Sans changer l'adresse : le bouton « retour » ramène à la page précédente, pas à la rubrique d'avant. */
function goTo(id) {
  const heading = document.getElementById(id)
  const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches
  heading.scrollIntoView({ behavior: calm ? 'auto' : 'smooth' })
  heading.focus({ preventScroll: true })
}

useSeoMeta({
  title: () => L.value.metaTitle,
  description: () => L.value.metaDescription,
})
</script>
