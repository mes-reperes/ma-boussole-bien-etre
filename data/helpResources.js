/**
 * Ressources d'aide par pays, reprises de Mon PCC (même auteur, qui a demandé cette reprise) et reformulées en « vous ».
 * Le pays est choisi par composables/useCountry.js.
 *
 * Numéros et horaires revérifiés le 27 décembre 2026 sur les sites des services ou d'organismes publics : Psycom,
 * sante.fr, service-public.gouv.fr, education.gouv.fr (France), NHS et Mind (Royaume-Uni), HSE (Irlande), canada.ca,
 * quebec.ca, healthdirect (Australie), Mental Health Foundation (Nouvelle-Zélande), OFSP (Suisse).
 * À revérifier avant toute modification.
 *
 * Par pays :
 *   crisis.support : lignes ouvertes 24 h/24, reprises dans les messages d'aide (la première sert aux phrases courtes) ;
 *   crisis.danger : numéros en cas de danger immédiat ;
 *   sections : rubriques de la page « Trouver de l'aide ». Un texte est soit une chaîne, soit { fr, en } ;
 *   substances : service dont le site est aussi proposé dans « Mieux dormir », sous l'information alcool et cannabis.
 */
export const VERIFIED = { fr: '27 décembre 2026', en: '27 December 2026' }

const H24 = { fr: '24 h/24, 7 j/7', en: '24/7' }

export const COUNTRIES = {
  FR: {
    name: 'France',
    crisis: {
      support: [
        { phone: '3114', name: { fr: 'numéro national de prévention du suicide', en: 'French national suicide prevention line' }, free: true },
      ],
      danger: [{ phone: '15', note: 'SAMU' }, { phone: '112' }],
    },
    sections: [
      {
        id: 'emergency',
        icon: 'ph:siren',
        tone: 'red',
        title: { fr: 'Urgence', en: 'Emergency' },
        intro: { fr: 'Si vous ou un proche êtes en danger, ou avez des idées suicidaires, appelez sans attendre.', en: 'If you or someone close to you is in danger or having suicidal thoughts, call right away.' },
        items: [
          {
            name: 'SAMU',
            phone: '15',
            hours: H24,
            description: { fr: 'Urgence médicale.', en: 'Medical emergency.' },
          },
          {
            name: { fr: 'Numéro d’urgence européen', en: 'European emergency number' },
            phone: '112',
            hours: H24,
            description: { fr: 'Toute urgence, depuis n’importe quel pays de l’Union européenne.', en: 'Any emergency, from any country in the European Union.' },
          },
          {
            name: { fr: '3114 — prévention du suicide', en: '3114 — suicide prevention' },
            phone: '3114',
            hours: H24,
            description: { fr: 'Pour les personnes qui pensent au suicide, leurs proches, les personnes endeuillées et les professionnel·les. Gratuit et confidentiel.', en: 'For people thinking about suicide, their loved ones, bereaved people and professionals. Free and confidential (in French).' },
            url: 'https://3114.fr/',
          },
          {
            name: { fr: 'Urgences pour personnes sourdes ou malentendantes', en: 'Emergencies for deaf or hard of hearing people' },
            sms: { to: '114' },
            hours: H24,
            description: { fr: 'Par SMS, visio, tchat ou fax.', en: 'By text, video, chat or fax.' },
          },
        ],
      },
      {
        id: 'listen',
        icon: 'ph:phone-call',
        tone: 'blue',
        title: { fr: 'Besoin de parler', en: 'Need to talk' },
        intro: { fr: 'Des lignes d’écoute anonymes, quand ça ne va pas.', en: 'Anonymous listening lines for when things are hard.' },
        items: [
          {
            name: 'SOS Amitié',
            phone: '09 72 39 40 50',
            hours: { fr: 'Téléphone 24 h/24 ; tchat tous les jours de 13 h à 3 h', en: 'Phone 24/7; chat every day from 1 pm to 3 am' },
            description: { fr: 'Pour toute personne qui traverse une période difficile. Gratuit, anonyme et confidentiel. Écoute en anglais : 01 46 21 46 46.', en: 'For anyone going through a difficult time. Free, anonymous and confidential. English-speaking line: 01 46 21 46 46.' },
            url: 'https://www.sos-amitie.com/',
          },
          {
            name: { fr: 'Croix-Rouge Écoute', en: 'Croix-Rouge Écoute (Red Cross)' },
            phone: '0 800 858 858',
            hours: { fr: 'Gratuit ; du lundi au vendredi de 9 h à 19 h, le week-end de 12 h à 18 h', en: 'Free; Monday to Friday 9 am to 7 pm, weekends 12 pm to 6 pm' },
            description: { fr: 'Soutien psychologique anonyme.', en: 'Anonymous psychological support (in French).' },
          },
          {
            name: 'Suicide Écoute',
            phone: '01 45 39 40 00',
            hours: H24,
            description: { fr: 'Pour toute personne concernée par le suicide. Anonyme.', en: 'For anyone affected by suicide. Anonymous (in French).' },
            url: 'https://suicideecoute.pads.fr/',
          },
          {
            name: 'SOS Suicide Phénix',
            phone: '01 40 44 46 45',
            hours: { fr: 'Tous les jours de 13 h à 23 h', en: 'Every day from 1 pm to 11 pm' },
            description: { fr: 'Écoute et messagerie pour toute personne concernée par le suicide.', en: 'Listening and messaging for anyone affected by suicide (in French).' },
            url: 'https://sos-suicide-phenix.org/',
          },
        ],
      },
      {
        id: 'youth',
        icon: 'ph:student',
        tone: 'blue',
        title: { fr: 'Jeunes et étudiant·es', en: 'Young people and students' },
        items: [
          {
            name: 'Fil Santé Jeunes',
            phone: '0 800 235 236',
            hours: { fr: 'Téléphone tous les jours de 9 h à 23 h ; tchat de 9 h à 22 h', en: 'Phone every day from 9 am to 11 pm; chat from 9 am to 10 pm' },
            description: { fr: 'Pour les 12-25 ans : santé, sexualité, amour, mal-être. Gratuit et anonyme.', en: 'For 12 to 25-year-olds: health, sexuality, love, feeling low. Free and anonymous (in French).' },
            url: 'https://www.filsantejeunes.com/',
          },
          {
            name: 'Nightline',
            phone: '0 809 104 104',
            hours: { fr: 'Tous les soirs de 21 h à 2 h 30', en: 'Every night from 9 pm to 2:30 am' },
            description: { fr: 'Écoute par et pour les étudiant·es, par des bénévoles formé·es, en français ou en anglais, par téléphone ou tchat. Ligne en anglais : 0 809 104 105. Gratuit, anonyme, sans jugement.', en: 'Listening by and for students, from trained volunteers, in French or English, by phone or chat. English line: 0 809 104 105. Free, anonymous, non-judgemental.' },
            url: 'https://www.nightline.fr/',
          },
          {
            name: { fr: '3040 — écoute étudiante', en: '3040 — student helpline' },
            phone: '3040',
            hours: { fr: 'Du lundi au vendredi de 10 h à 21 h, le samedi de 10 h à 14 h (métropole)', en: 'Monday to Friday 10 am to 9 pm, Saturday 10 am to 2 pm (mainland France)' },
            description: { fr: 'Numéro national pour les étudiant·es en difficulté : écoute, information, orientation, signalement de violences ou de discriminations. Gratuit et confidentiel.', en: 'National line for students in difficulty: listening, information, referral, reporting violence or discrimination. Free and confidential.' },
          },
          {
            name: 'Santé Psy Étudiant',
            description: { fr: 'Jusqu’à 12 séances gratuites par an avec un·e psychologue partenaire, pour tous les étudiant·es.', en: 'Up to 12 free sessions a year with a partner psychologist, for all students.' },
            url: 'https://santepsy.etudiant.gouv.fr/',
          },
          {
            name: 'Phare Enfants-Parents',
            phone: '01 43 46 00 62',
            hours: { fr: 'Du lundi au vendredi de 10 h à 17 h', en: 'Monday to Friday, 10 am to 5 pm' },
            description: { fr: 'Pour les parents et les jeunes confrontés au mal-être et au risque suicidaire.', en: 'For parents and young people facing distress and suicide risk.' },
            url: 'https://phare.pads.fr/',
          },
        ],
      },
      {
        id: 'farming',
        icon: 'ph:plant',
        tone: 'green',
        title: { fr: 'Monde agricole', en: 'Farming community' },
        items: [
          {
            name: 'Agri’écoute (MSA)',
            phone: '09 69 39 29 19',
            hours: H24,
            description: { fr: 'Pour les agriculteur·rices, les salarié·es agricoles et leurs proches : écoute anonyme par des psychologues formé·es au monde agricole. Aussi par tchat, e-mail ou visio. Gratuit.', en: 'For farmers, farm workers and their families: anonymous listening by psychologists trained in farming issues. Also by chat, email or video. Free.' },
            url: 'https://agriecoute.fr/',
          },
        ],
      },
      {
        id: 'relatives',
        icon: 'ph:users-three',
        tone: 'green',
        title: { fr: 'Pour les proches', en: 'For family and friends' },
        items: [
          {
            name: { fr: 'Unafam — Écoute famille', en: 'Unafam — family helpline' },
            phone: '01 42 63 03 03',
            hours: { fr: 'Du lundi au vendredi de 9 h à 13 h et de 14 h à 18 h (17 h le vendredi)', en: 'Monday to Friday 9 am to 1 pm and 2 pm to 6 pm (5 pm on Friday)' },
            description: { fr: 'Pour l’entourage d’une personne vivant avec des troubles psychiques : écoute par des psychologues cliniciens. Anonyme et gratuit.', en: 'For the family and friends of someone living with a mental illness: listening by clinical psychologists. Anonymous and free.' },
            url: 'https://www.unafam.org/',
          },
          {
            name: { fr: 'Programme BREF', en: 'BREF programme' },
            description: { fr: 'Programme court de psychoéducation pour les proches d’une personne vivant avec des troubles psychiques, quel que soit le diagnostic : trois séances en famille, sans la personne concernée, animées par des soignant·es (la dernière avec un·e bénévole de l’Unafam), puis un appel de suivi quelques mois plus tard. Pour en bénéficier : le demander à l’équipe qui soigne votre proche ou à la délégation Unafam de votre département.', en: 'A short psychoeducation programme for the family of someone living with a mental illness, whatever the diagnosis: three family sessions, without the person concerned, led by health professionals (the last one with an Unafam volunteer), then a follow-up call a few months later. To take part, ask the team caring for your loved one or your local Unafam branch.' },
            url: 'https://www.unafam.org/',
          },
          {
            name: 'Dites Je suis là',
            description: { fr: 'Pour aider un·e proche en crise suicidaire : conseils et lieux de soutien.', en: 'Helping someone in a suicidal crisis: advice and places of support (in French).' },
            url: 'https://www.ditesjesuisla.fr/',
          },
        ],
      },
      {
        id: 'addictions',
        icon: 'ph:compass',
        tone: 'blue',
        title: 'Addictions',
        items: [
          {
            name: 'Alcool Info Service',
            phone: '0 980 980 930',
            hours: { fr: 'Tous les jours de 8 h à 23 h', en: 'Every day from 8 am to 11 pm' },
            description: { fr: 'Anonyme, appel non surtaxé.', en: 'Anonymous, standard call rate.' },
            url: 'https://www.alcool-info-service.fr/',
            substances: true,
          },
          {
            name: 'Drogues Info Service',
            phone: '0 800 23 13 13',
            hours: { fr: 'Tous les jours de 8 h à 23 h', en: 'Every day from 8 am to 11 pm' },
            description: { fr: 'Anonyme et gratuit.', en: 'Anonymous and free.' },
            url: 'https://www.drogues-info-service.fr/',
            substances: true,
          },
          {
            name: 'Joueurs Info Service',
            phone: '09 74 75 13 13',
            hours: { fr: 'Tous les jours de 8 h à 23 h', en: 'Every day from 8 am to 11 pm' },
            description: { fr: 'Anonyme, appel non surtaxé.', en: 'Anonymous, standard call rate.' },
            url: 'https://www.joueurs-info-service.fr/',
          },
        ],
      },
      {
        id: 'violence',
        icon: 'ph:shield-check',
        tone: 'blue',
        title: { fr: 'Violences et harcèlement', en: 'Violence and harassment' },
        items: [
          {
            name: 'Violences Femmes Info',
            phone: '3919',
            hours: H24,
            description: { fr: 'Pour les femmes victimes de violences, leur entourage et les professionnel·les.', en: 'For women experiencing violence, their friends and family, and professionals.' },
          },
          {
            name: { fr: 'Enfance en danger', en: 'Children at risk' },
            phone: '119',
            hours: H24,
            description: { fr: 'Pour les victimes ou témoins de violences envers un enfant. Gratuit, possible anonymement ; tchat pour les moins de 21 ans.', en: 'For victims or witnesses of violence against a child. Free, can be anonymous; chat for under-21s.' },
          },
          {
            name: { fr: '3018 — harcèlement et violences numériques', en: '3018 — bullying and online violence' },
            phone: '3018',
            hours: { fr: 'Tous les jours de 9 h à 23 h', en: 'Every day from 9 am to 11 pm' },
            description: { fr: 'Harcèlement à l’école, cyberharcèlement et violences en ligne : pour les jeunes, leurs parents et les témoins. Aussi par tchat. Gratuit, anonyme et confidentiel.', en: 'Bullying at school, cyberbullying and online violence: for young people, parents and witnesses. Also by chat. Free, anonymous and confidential.' },
            url: 'https://www.3018.fr/',
          },
        ],
      },
      {
        id: 'care',
        icon: 'ph:stethoscope',
        tone: 'green',
        title: { fr: 'Consulter', en: 'Getting care' },
        intro: { fr: 'Pour être accompagné·e dans la durée, plusieurs portes d’entrée existent.', en: 'Several entry points exist for longer-term support.' },
        items: [
          {
            name: { fr: 'Votre médecin traitant', en: 'Your GP' },
            description: { fr: 'C’est souvent le premier interlocuteur : il peut évaluer la situation, proposer un traitement et orienter vers un psychologue ou un psychiatre.', en: 'Often the first person to see: they can assess the situation, suggest treatment and refer you to a psychologist or psychiatrist.' },
          },
          {
            name: { fr: 'Mon soutien psy', en: 'Mon soutien psy (reimbursed psychologist sessions)' },
            hours: { fr: 'Dès 3 ans ; jusqu’à 12 séances par an', en: 'From age 3; up to 12 sessions per year' },
            description: { fr: 'Séances chez un psychologue partenaire, remboursées par l’Assurance Maladie (60 %, le reste par la complémentaire), avec ou sans courrier du médecin, pour une souffrance psychique légère à modérée.', en: 'Sessions with a partner psychologist, reimbursed by French health insurance (60%, the rest by top-up insurance), with or without a doctor’s letter, for mild to moderate psychological distress.' },
            url: 'https://monsoutienpsy.ameli.fr/recherche-psychologue',
          },
          {
            name: { fr: 'Centre médico-psychologique (CMP)', en: 'Community mental health centre (CMP)' },
            description: { fr: 'Consultations publiques et sans frais (psychiatres, psychologues, infirmiers), rattachées à l’hôpital de votre secteur.', en: 'Free public consultations (psychiatrists, psychologists, nurses), linked to your local hospital.' },
            url: 'https://www.psycom.org/sorienter/les-annuaires-locaux/',
          },
        ],
      },
      {
        id: 'info',
        icon: 'ph:info',
        tone: 'gray',
        title: { fr: 'S’informer', en: 'Information' },
        items: [
          {
            name: 'Psycom',
            description: { fr: 'Information de référence sur la santé mentale, les troubles, les soins, les droits et les lieux d’aide.', en: 'Reference information on mental health, conditions, care, rights and where to get help (in French).' },
            url: 'https://www.psycom.org/',
          },
          {
            name: 'Santé mentale Info Service',
            description: { fr: 'Site de Santé publique France pour prendre soin de sa santé mentale, s’informer et trouver de l’aide.', en: 'Santé publique France website to look after your mental health, get information and find help (in French).' },
            url: 'https://www.santementale-info-service.fr/',
          },
          {
            name: 'Plan de Crise Conjoint',
            description: { fr: 'Pour préparer à l’avance, avec ses soignant·es, ce qui aide en cas de crise : informations, formulaires officiels et formation en ligne gratuite.', en: 'To prepare in advance, with your care team, what helps in a crisis: information, official forms and free online training (in French).' },
            url: 'https://plandecriseconjoint.ch/',
          },
        ],
      },
    ],
  },
  GB: {
    name: { fr: 'Royaume-Uni', en: 'United Kingdom' },
    crisis: {
      support: [
        { phone: '116 123', name: { fr: 'Samaritans, écoute confidentielle', en: 'Samaritans, confidential listening' }, free: true },
      ],
      danger: [{ phone: '999' }],
    },
    sections: [
      {
        id: 'emergency',
        icon: 'ph:siren',
        tone: 'red',
        title: { fr: 'Urgence', en: 'Emergency' },
        intro: { fr: 'En cas de danger immédiat, ou si vous avez besoin d’aide tout de suite.', en: 'If you or someone else is in immediate danger, or you need help right now.' },
        items: [
          {
            name: { fr: 'Services d’urgence', en: 'Emergency services' },
            phone: '999',
            hours: H24,
            description: { fr: 'Danger immédiat pour la vie. Vous pouvez aussi vous rendre aux urgences (A&E).', en: 'Immediate risk to life. You can also go to A&E.' },
          },
          {
            name: { fr: 'NHS 111, option santé mentale', en: 'NHS 111, mental health option' },
            phone: '111',
            hours: H24,
            description: { fr: 'Aide urgente en santé mentale (Angleterre et pays de Galles) : appelez le 111 et choisissez l’option santé mentale pour parler à un·e professionnel·le. Pour vous ou pour quelqu’un d’autre.', en: 'Urgent mental health help (England and Wales): call 111 and choose the mental health option to speak to a mental health professional. For yourself or someone else.' },
          },
          {
            name: 'Samaritans',
            phone: '116 123',
            hours: H24,
            description: { fr: 'Écoute confidentielle pour toute personne en détresse. Gratuit.', en: 'Confidential support for anyone who is struggling. Free.' },
            url: 'https://www.samaritans.org/',
          },
          {
            name: 'Shout',
            sms: { to: '85258', body: 'SHOUT' },
            hours: H24,
            description: { fr: 'Soutien par SMS : envoyez « SHOUT » au 85258. Gratuit et confidentiel, partout au Royaume-Uni.', en: 'Text support: text SHOUT to 85258. Free and confidential, anywhere in the UK.' },
            url: 'https://giveusashout.org/',
          },
        ],
      },
      {
        id: 'listen',
        icon: 'ph:phone-call',
        tone: 'blue',
        title: { fr: 'Besoin de parler', en: 'Need to talk' },
        items: [
          {
            name: 'CALM',
            phone: '0800 58 58 58',
            hours: { fr: 'Tous les jours de 17 h à minuit', en: 'Every day, 5 pm to midnight' },
            description: { fr: 'Ligne de prévention du suicide et d’écoute, avec un tchat.', en: 'Suicide prevention and support line, with webchat.' },
            url: 'https://www.thecalmzone.net/',
          },
          {
            name: 'SANEline',
            phone: '0300 304 7000',
            hours: { fr: 'Tous les jours de 16 h à 22 h', en: 'Every day, 4 pm to 10 pm' },
            description: { fr: 'Pour les personnes touchées par une maladie psychique, leurs familles et leurs aidant·es.', en: 'For people affected by mental illness, their families and carers.' },
          },
          {
            name: 'Breathing Space (Scotland)',
            phone: '0800 83 85 87',
            hours: { fr: 'Du lundi au jeudi de 18 h à 2 h ; du vendredi 18 h au lundi 6 h', en: 'Monday to Thursday 6 pm to 2 am; Friday 6 pm to Monday 6 am' },
            description: { fr: 'Écoute gratuite et confidentielle en Écosse, aussi par tchat.', en: 'Free, confidential listening in Scotland, also by webchat.' },
            url: 'https://breathingspace.scot/',
          },
          {
            name: 'C.A.L.L. (Wales)',
            phone: '0800 132 737',
            hours: H24,
            description: { fr: 'Ligne d’écoute en santé mentale au pays de Galles.', en: 'Mental health helpline for Wales.' },
          },
          {
            name: 'Lifeline (Northern Ireland)',
            phone: '0808 808 8000',
            hours: H24,
            description: { fr: 'Ligne de crise en Irlande du Nord, pour tous les âges. Conseillers formés.', en: 'Crisis line for Northern Ireland, for people of every age. Trained counsellors.' },
            url: 'https://www.lifelinehelpline.info/',
          },
        ],
      },
      {
        id: 'youth',
        icon: 'ph:student',
        tone: 'blue',
        title: { fr: 'Jeunes', en: 'Young people' },
        items: [
          {
            name: 'Childline',
            phone: '0800 1111',
            hours: H24,
            description: { fr: 'Pour les moins de 19 ans, partout au Royaume-Uni. Gratuit et confidentiel.', en: 'For anyone under 19 in the UK. Free and confidential.' },
            url: 'https://www.childline.org.uk/',
          },
        ],
      },
      {
        id: 'farming',
        icon: 'ph:plant',
        tone: 'green',
        title: { fr: 'Monde agricole', en: 'Farming community' },
        items: [
          {
            name: 'The Farming Community Network',
            phone: '03000 111 999',
            hours: { fr: 'Tous les jours de 7 h à 23 h', en: 'Every day, 7 am to 11 pm' },
            description: { fr: 'Soutien gratuit et confidentiel pour les agriculteur·rices et leurs familles, sur des questions personnelles ou professionnelles.', en: 'Free, confidential support for farmers and their families, on personal or business issues.' },
            url: 'https://fcn.org.uk/',
          },
        ],
      },
      {
        id: 'relatives',
        icon: 'ph:users-three',
        tone: 'green',
        title: { fr: 'Pour les proches et les aidant·es', en: 'For family, friends and carers' },
        items: [
          {
            name: { fr: 'Carers UK — ligne d’aide', en: 'Carers UK Helpline' },
            phone: '0808 808 7777',
            hours: { fr: 'Du lundi au vendredi de 9 h à 18 h', en: 'Monday to Friday, 9 am to 6 pm' },
            description: { fr: 'Conseils et information pour les aidant·es.', en: 'Advice and information for carers.' },
            url: 'https://www.carersuk.org/',
          },
        ],
      },
      {
        id: 'addictions',
        icon: 'ph:compass',
        tone: 'blue',
        title: 'Addictions',
        items: [
          {
            name: 'FRANK',
            phone: '0300 123 6600',
            hours: H24,
            description: { fr: 'Information et conseils sur les drogues. Aussi par SMS au 82111.', en: 'Information and advice about drugs. You can also text 82111.' },
            url: 'https://www.talktofrank.com/',
            substances: true,
          },
          {
            name: { fr: 'Ligne nationale jeux d’argent', en: 'National Gambling Helpline' },
            phone: '0808 8020 133',
            hours: H24,
            description: { fr: 'Pour les personnes touchées par les jeux d’argent et leurs proches.', en: 'For anyone affected by gambling harms, and their loved ones.' },
          },
        ],
      },
      {
        id: 'violence',
        icon: 'ph:shield-check',
        tone: 'blue',
        title: { fr: 'Violences', en: 'Violence and abuse' },
        items: [
          {
            name: { fr: 'Ligne nationale violences conjugales (Refuge)', en: 'National Domestic Abuse Helpline (Refuge)' },
            phone: '0808 2000 247',
            hours: H24,
            description: { fr: 'Pour les personnes victimes de violences conjugales.', en: 'For anyone experiencing domestic abuse.' },
          },
          {
            name: 'Rape Crisis',
            phone: '0808 500 2222',
            hours: H24,
            description: { fr: 'Pour les personnes touchées par des violences sexuelles.', en: 'For anyone affected by sexual violence or abuse.' },
          },
        ],
      },
      {
        id: 'info',
        icon: 'ph:info',
        tone: 'gray',
        title: { fr: 'S’informer, trouver un soin', en: 'Information and finding care' },
        items: [
          {
            name: 'Mind',
            description: { fr: 'Information sur la santé mentale, les droits et les soins (Angleterre et pays de Galles).', en: 'Information on mental health, rights and care (England and Wales).' },
            url: 'https://www.mind.org.uk/',
          },
          {
            name: 'Rethink Mental Illness',
            description: { fr: 'Information et conseils pour les personnes vivant avec une maladie psychique et leurs proches.', en: 'Information and advice for people living with mental illness and those who care about them.' },
            url: 'https://www.rethink.org/',
          },
          {
            name: 'Hub of Hope',
            description: { fr: 'Annuaire des services de soutien en santé mentale près de chez vous.', en: 'Directory of mental health support services near you.' },
            url: 'https://hubofhope.co.uk/',
          },
        ],
      },
    ],
  },
  IE: {
    name: { fr: 'Irlande', en: 'Ireland' },
    crisis: {
      support: [
        { phone: '116 123', name: { fr: 'Samaritans, écoute confidentielle', en: 'Samaritans, confidential listening' }, free: true },
        { phone: '1800 247 247', name: { fr: 'Pieta, prévention du suicide', en: 'Pieta, suicide prevention' }, free: true },
      ],
      danger: [{ phone: '112' }, { phone: '999' }],
    },
    sections: [
      {
        id: 'emergency',
        icon: 'ph:siren',
        tone: 'red',
        title: { fr: 'Urgence', en: 'Emergency' },
        intro: { fr: 'En cas de danger immédiat, vous pouvez aussi vous rendre au service des urgences le plus proche.', en: 'In immediate danger, you can also go to the nearest emergency department.' },
        items: [
          {
            name: { fr: 'Services d’urgence', en: 'Emergency services' },
            phone: '112',
            hours: H24,
            description: { fr: 'Aussi joignables au 999.', en: 'You can also call 999.' },
          },
          {
            name: 'Samaritans',
            phone: '116 123',
            hours: H24,
            description: { fr: 'Écoute confidentielle, aussi par e-mail (jo@samaritans.ie). Gratuit.', en: 'Confidential, non-judgemental support, also by email (jo@samaritans.ie). Free.' },
            url: 'https://www.samaritans.org/ireland/',
          },
          {
            name: 'Pieta',
            phone: '1800 247 247',
            hours: H24,
            description: { fr: 'Pour les personnes qui pensent au suicide ou s’automutilent, et leurs proches. Aussi par SMS « HELP » au 51444.', en: 'For people thinking about suicide or self-harm, and those worried about them. You can also text HELP to 51444.' },
            url: 'https://www.pieta.ie/',
          },
          {
            name: 'Text About It',
            sms: { to: '50808', body: 'HELLO' },
            hours: H24,
            description: { fr: 'Échange anonyme par SMS avec un·e bénévole formé·e : envoyez « HELLO » au 50808. Gratuit.', en: 'Anonymous text chat with a trained volunteer: text HELLO to 50808. Free.' },
          },
        ],
      },
      {
        id: 'listen',
        icon: 'ph:phone-call',
        tone: 'blue',
        title: { fr: 'Besoin de parler', en: 'Need to talk' },
        items: [
          {
            name: { fr: 'Aware — ligne de soutien', en: 'Aware Support Line' },
            phone: '1800 80 48 48',
            hours: { fr: 'Tous les jours de 10 h à 22 h', en: 'Every day, 10 am to 10 pm' },
            description: { fr: 'Pour les adultes concernés par l’anxiété, la dépression ou le trouble bipolaire, pour eux-mêmes ou un proche.', en: 'For adults affected by anxiety, depression or bipolar disorder, for themselves or a loved one.' },
            url: 'https://www.aware.ie/',
          },
          {
            name: { fr: 'Ligne d’information HSE en santé mentale', en: 'Your Mental Health Information Line (HSE)' },
            phone: '1800 111 888',
            hours: H24,
            description: { fr: 'Pour savoir quels services de santé mentale sont disponibles et comment y accéder. Ce n’est pas une ligne d’écoute.', en: 'Find out which mental health services are available and how to access them. Not a counselling service.' },
          },
        ],
      },
      {
        id: 'youth',
        icon: 'ph:student',
        tone: 'blue',
        title: { fr: 'Jeunes', en: 'Young people' },
        items: [
          {
            name: 'Childline',
            phone: '1800 66 66 66',
            hours: H24,
            description: { fr: 'Pour les enfants et les jeunes, aussi par tchat en ligne. Gratuit.', en: 'For children and young people, also by online chat. Free.' },
            url: 'https://www.childline.ie/',
          },
          {
            name: 'Jigsaw',
            description: { fr: 'Service national de santé mentale pour les 12-25 ans.', en: 'National youth mental health service for 12 to 25-year-olds.' },
            url: 'https://jigsaw.ie/',
          },
        ],
      },
      {
        id: 'addictions',
        icon: 'ph:compass',
        tone: 'blue',
        title: 'Addictions',
        items: [
          {
            name: { fr: 'Ligne drogues et alcool (HSE)', en: 'HSE Drugs and Alcohol Helpline' },
            phone: '1800 459 459',
            hours: { fr: 'Du lundi au vendredi de 9 h 30 à 17 h 30', en: 'Monday to Friday, 9:30 am to 5:30 pm' },
            description: { fr: 'Information et soutien. Aussi par e-mail : helpline@hse.ie.', en: 'Information and support. Also by email: helpline@hse.ie.' },
          },
        ],
      },
      {
        id: 'violence',
        icon: 'ph:shield-check',
        tone: 'blue',
        title: { fr: 'Violences', en: 'Violence and abuse' },
        items: [
          {
            name: 'Women’s Aid',
            phone: '1800 341 900',
            hours: H24,
            description: { fr: 'Pour les femmes victimes de violences conjugales.', en: 'For women experiencing domestic violence and abuse.' },
            url: 'https://www.womensaid.ie/',
          },
        ],
      },
      {
        id: 'info',
        icon: 'ph:info',
        tone: 'gray',
        title: { fr: 'S’informer, trouver un soin', en: 'Information and finding care' },
        items: [
          {
            name: 'HSE — Mental health',
            description: { fr: 'Information du service de santé irlandais sur la santé mentale et les services.', en: 'Information from the Irish health service on mental health and services.' },
            url: 'https://www2.hse.ie/mental-health/',
          },
        ],
      },
    ],
  },
  US: {
    name: { fr: 'États-Unis', en: 'United States' },
    crisis: {
      support: [
        { phone: '988', name: { fr: 'ligne nationale de crise et de prévention du suicide', en: '988 Suicide & Crisis Lifeline' }, free: true },
      ],
      danger: [{ phone: '911' }],
    },
    sections: [
      {
        id: 'emergency',
        icon: 'ph:siren',
        tone: 'red',
        title: { fr: 'Urgence', en: 'Emergency' },
        items: [
          {
            name: { fr: 'Services d’urgence', en: 'Emergency services' },
            phone: '911',
            hours: H24,
            description: { fr: 'Danger immédiat.', en: 'Immediate danger.' },
          },
          {
            name: '988 Suicide & Crisis Lifeline',
            phone: '988',
            hours: H24,
            description: { fr: 'Appel, SMS ou tchat (chat.988lifeline.org). Gratuit et confidentiel. En espagnol : touche 2. Vétérans : touche 1, ou SMS au 838255.', en: 'Call, text or chat (chat.988lifeline.org). Free and confidential. Spanish: press 2. Veterans: press 1, or text 838255.' },
            url: 'https://988lifeline.org/',
          },
          {
            name: 'Crisis Text Line',
            sms: { to: '741741', body: 'HOME' },
            hours: H24,
            description: { fr: 'Soutien par SMS avec un·e bénévole formé·e : envoyez « HOME » au 741741. Gratuit (tarifs SMS de l’opérateur possibles).', en: 'Text support with a trained volunteer: text HOME to 741741. Free (carrier message rates may apply).' },
            url: 'https://www.crisistextline.org/',
          },
        ],
      },
      {
        id: 'listen',
        icon: 'ph:phone-call',
        tone: 'blue',
        title: { fr: 'Information et orientation', en: 'Information and referral' },
        items: [
          {
            name: 'NAMI HelpLine',
            phone: '1-800-950-6264',
            hours: { fr: 'Du lundi au vendredi de 10 h à 22 h (heure de l’Est)', en: 'Monday to Friday, 10 am to 10 pm ET' },
            description: { fr: 'Information, soutien et orientation, aussi par SMS « NAMI » au 62640. Ce n’est pas une ligne de crise.', en: 'Information, support and referrals; you can also text NAMI to 62640. Not a crisis line.' },
            url: 'https://www.nami.org/nami-helpline/',
          },
          {
            name: 'SAMHSA National Helpline',
            phone: '1-800-662-4357',
            hours: H24,
            description: { fr: 'Orientation vers des soins en santé mentale et en addictologie, en anglais et en espagnol. Gratuit et confidentiel.', en: 'Treatment referral and information for mental health and substance use, in English and Spanish. Free and confidential.' },
          },
        ],
      },
      {
        id: 'youth',
        icon: 'ph:student',
        tone: 'blue',
        title: { fr: 'Jeunes', en: 'Young people' },
        items: [
          {
            name: 'The Trevor Project',
            phone: '1-866-488-7386',
            hours: H24,
            description: { fr: 'Pour les jeunes LGBTQ+ : appel, tchat, ou SMS « START » au 678-678.', en: 'For LGBTQ+ young people: call, chat, or text START to 678-678.' },
            url: 'https://www.thetrevorproject.org/get-help/',
          },
        ],
      },
      {
        id: 'violence',
        icon: 'ph:shield-check',
        tone: 'blue',
        title: { fr: 'Violences', en: 'Violence and abuse' },
        items: [
          {
            name: 'National Domestic Violence Hotline',
            phone: '1-800-799-7233',
            hours: H24,
            description: { fr: 'Pour les victimes de violences conjugales. Aussi par SMS « START » au 88788 ou par tchat.', en: 'For anyone experiencing domestic violence. You can also text START to 88788 or chat online.' },
            url: 'https://www.thehotline.org/',
          },
        ],
      },
    ],
  },
  CA: {
    name: 'Canada',
    crisis: {
      support: [
        { phone: '988', name: { fr: 'ligne d’aide en cas de crise de suicide', en: 'Suicide Crisis Helpline' }, free: true },
      ],
      danger: [{ phone: '911' }],
    },
    sections: [
      {
        id: 'emergency',
        icon: 'ph:siren',
        tone: 'red',
        title: { fr: 'Urgence', en: 'Emergency' },
        items: [
          {
            name: { fr: 'Services d’urgence', en: 'Emergency services' },
            phone: '911',
            hours: H24,
            description: { fr: 'Danger immédiat ou besoin médical urgent.', en: 'Immediate danger or urgent medical help.' },
          },
          {
            name: { fr: '9-8-8 : Ligne d’aide en cas de crise de suicide', en: '9-8-8: Suicide Crisis Helpline' },
            phone: '988',
            hours: H24,
            description: { fr: 'Appel ou texto, partout au Canada, en français et en anglais. Soutien spécialisé possible pour les jeunes et pour les Premières Nations, les Inuit et les Métis.', en: 'Call or text, anywhere in Canada, in English and French. Specialised support available for young people and for First Nations, Inuit and Métis people.' },
            url: 'https://988.ca/',
          },
        ],
      },
      {
        id: 'youth',
        icon: 'ph:student',
        tone: 'blue',
        title: { fr: 'Jeunes', en: 'Young people' },
        items: [
          {
            name: { fr: 'Jeunesse, J’écoute', en: 'Kids Help Phone' },
            phone: '1-800-668-6868',
            hours: H24,
            description: { fr: 'Pour les 5-29 ans. Aussi par texto « CONNECT » au 686868, ou par tchat. Confidentiel et anonyme.', en: 'For 5 to 29-year-olds. You can also text CONNECT to 686868, or chat online. Confidential and anonymous.' },
            url: 'https://kidshelpphone.ca/',
          },
        ],
      },
      {
        id: 'indigenous',
        icon: 'ph:feather',
        tone: 'blue',
        title: { fr: 'Premières Nations, Inuit et Métis', en: 'First Nations, Inuit and Métis' },
        items: [
          {
            name: { fr: 'Ligne d’écoute d’espoir pour le mieux-être', en: 'Hope for Wellness Help Line' },
            phone: '1-855-242-3310',
            hours: H24,
            description: { fr: 'Soutien émotionnel et intervention en situation de crise, aussi par tchat. En français et en anglais ; en cri, ojibwé ou inuktitut sur demande.', en: 'Emotional support and crisis intervention, also by chat. In English and French; Cree, Ojibway or Inuktitut on request.' },
          },
        ],
      },
      {
        id: 'info',
        icon: 'ph:info',
        tone: 'gray',
        title: { fr: 'S’informer, trouver un soin', en: 'Information and finding care' },
        items: [
          {
            name: { fr: 'Association canadienne pour la santé mentale', en: 'Canadian Mental Health Association' },
            description: { fr: 'Information et filiales locales partout au Canada.', en: 'Information and local branches across Canada.' },
            url: 'https://cmha.ca/',
          },
          {
            name: { fr: 'Gouvernement du Canada — obtenir de l’aide', en: 'Government of Canada — get help' },
            description: { fr: 'Services de soutien nationaux et de chaque province ou territoire.', en: 'National supports and services in each province and territory.' },
            url: 'https://www.canada.ca/en/public-health/services/mental-health-services/mental-health-get-help.html',
          },
        ],
      },
    ],
  },
  AU: {
    name: { fr: 'Australie', en: 'Australia' },
    crisis: {
      support: [
        { phone: '13 11 14', name: { fr: 'Lifeline, soutien en situation de crise', en: 'Lifeline, crisis support' }, free: false },
      ],
      danger: [{ phone: '000' }],
    },
    sections: [
      {
        id: 'emergency',
        icon: 'ph:siren',
        tone: 'red',
        title: { fr: 'Urgence et crise', en: 'Emergency and crisis' },
        items: [
          {
            name: { fr: 'Services d’urgence', en: 'Emergency services' },
            phone: '000',
            hours: H24,
            description: { fr: 'Danger immédiat pour la vie.', en: 'Immediate danger to life.' },
          },
          {
            name: 'Lifeline',
            phone: '13 11 14',
            hours: H24,
            description: { fr: 'Soutien en situation de crise. Aussi par SMS au 0477 13 11 14 et par tchat.', en: 'Crisis support. You can also text 0477 13 11 14 or chat online.' },
            url: 'https://www.lifeline.org.au/',
          },
          {
            name: 'Suicide Call Back Service',
            phone: '1300 659 467',
            hours: H24,
            description: { fr: 'Pour les personnes à risque suicidaire, leurs proches et les personnes endeuillées par un suicide. Gratuit.', en: 'For people at risk of suicide, people worried about someone, and people bereaved by suicide. Free.' },
            url: 'https://www.suicidecallbackservice.org.au/',
          },
          {
            name: '13YARN',
            phone: '13 92 76',
            hours: H24,
            description: { fr: 'Ligne de crise pour les Aborigènes et les insulaires du détroit de Torres. SMS au 0447 13 92 76 de 16 h à minuit.', en: 'Crisis support line for Aboriginal and Torres Strait Islander people. Text 0447 13 92 76 from 4 pm to midnight.' },
            url: 'https://www.13yarn.org.au/',
          },
        ],
      },
      {
        id: 'listen',
        icon: 'ph:phone-call',
        tone: 'blue',
        title: { fr: 'Besoin de parler', en: 'Need to talk' },
        items: [
          {
            name: 'Beyond Blue',
            phone: '1300 22 4636',
            hours: H24,
            description: { fr: 'Courtes séances d’écoute avec un·e conseiller·ère, aussi par tchat. Gratuit et confidentiel.', en: 'Brief counselling, also by chat. Free and confidential.' },
            url: 'https://www.beyondblue.org.au/',
          },
        ],
      },
      {
        id: 'youth',
        icon: 'ph:student',
        tone: 'blue',
        title: { fr: 'Jeunes', en: 'Young people' },
        items: [
          {
            name: 'Kids Helpline',
            phone: '1800 55 1800',
            hours: H24,
            description: { fr: 'Pour les 5-25 ans. Gratuit, depuis un portable ou un fixe.', en: 'For 5 to 25-year-olds. Free from mobiles and landlines.' },
            url: 'https://kidshelpline.com.au/',
          },
        ],
      },
      {
        id: 'violence',
        icon: 'ph:shield-check',
        tone: 'blue',
        title: { fr: 'Violences', en: 'Violence and abuse' },
        items: [
          {
            name: '1800RESPECT',
            phone: '1800 737 732',
            hours: H24,
            description: { fr: 'Violences conjugales, familiales ou sexuelles : pour les victimes, leurs proches et les professionnel·les. Aussi par SMS au 0458 737 732.', en: 'Domestic, family and sexual violence: for people affected, those supporting them and professionals. You can also text 0458 737 732.' },
            url: 'https://1800respect.org.au/',
          },
        ],
      },
    ],
  },
  NZ: {
    name: { fr: 'Nouvelle-Zélande', en: 'New Zealand' },
    crisis: {
      support: [
        { phone: '1737', name: { fr: 'parler à un·e conseiller·ère formé·e', en: 'talk to a trained counsellor' }, free: true },
      ],
      danger: [{ phone: '111' }],
    },
    sections: [
      {
        id: 'emergency',
        icon: 'ph:siren',
        tone: 'red',
        title: { fr: 'Urgence et crise', en: 'Emergency and crisis' },
        items: [
          {
            name: { fr: 'Services d’urgence', en: 'Emergency services' },
            phone: '111',
            hours: H24,
            description: { fr: 'Danger immédiat.', en: 'Immediate danger.' },
          },
          {
            name: { fr: '1737 (besoin de parler ?)', en: '1737 Need to talk?' },
            phone: '1737',
            hours: H24,
            description: { fr: 'Appel ou SMS gratuit pour parler à un·e conseiller·ère formé·e. Soutien par des pair·es tous les jours de 14 h à 22 h.', en: 'Free call or text to talk to a trained counsellor. Peer support every day from 2 pm to 10 pm.' },
          },
          {
            name: { fr: 'Ligne de crise suicidaire', en: 'Suicide Crisis Helpline' },
            phone: '0508 828 865',
            hours: { fr: 'De 7 h à minuit', en: '7 am to midnight' },
            description: { fr: 'Pour les personnes qui pensent au suicide, ou leurs proches.', en: 'For anyone thinking about suicide, or someone who knows them.' },
          },
        ],
      },
      {
        id: 'listen',
        icon: 'ph:phone-call',
        tone: 'blue',
        title: { fr: 'Besoin de parler', en: 'Need to talk' },
        items: [
          {
            name: 'Lifeline',
            phone: '0800 543 354',
            hours: { fr: 'De 7 h à minuit', en: '7 am to midnight' },
            description: { fr: 'Écoute et aide. Aussi par SMS au 4357.', en: 'Listening and support. You can also text 4357.' },
          },
          {
            name: 'Samaritans',
            phone: '0800 726 666',
            hours: H24,
            description: { fr: 'Pour toute personne seule ou en détresse.', en: 'For anyone who is lonely or in distress.' },
          },
          {
            name: { fr: 'Ligne dépression', en: 'Depression Helpline' },
            phone: '0800 111 757',
            hours: H24,
            description: { fr: 'Parler à un·e conseiller·ère. Aussi par SMS au 4202.', en: 'Talk to a counsellor. You can also text 4202.' },
          },
          {
            name: 'Healthline',
            phone: '0800 611 116',
            hours: H24,
            description: { fr: 'Conseils et informations santé par des professionnel·les.', en: 'Health advice and information from health professionals.' },
          },
        ],
      },
      {
        id: 'youth',
        icon: 'ph:student',
        tone: 'blue',
        title: { fr: 'Jeunes', en: 'Young people' },
        items: [
          {
            name: 'Youthline',
            phone: '0800 376 633',
            hours: H24,
            description: { fr: 'Pour les jeunes et leurs proches. Aussi par SMS au 234 et par tchat.', en: 'For young people and their families and friends. You can also text 234 or chat online.' },
            url: 'https://www.youthline.co.nz/',
          },
        ],
      },
      {
        id: 'farming',
        icon: 'ph:plant',
        tone: 'green',
        title: { fr: 'Monde rural', en: 'Rural communities' },
        items: [
          {
            name: 'Rural Support Trust',
            phone: '0800 787 254',
            hours: { fr: 'De 8 h à 18 h', en: '8 am to 6 pm' },
            description: { fr: 'Soutien confidentiel pour les personnes vivant en milieu rural.', en: 'Confidential support for rural New Zealanders.' },
            url: 'https://www.rural-support.org.nz/',
          },
        ],
      },
      {
        id: 'addictions',
        icon: 'ph:compass',
        tone: 'blue',
        title: 'Addictions',
        items: [
          {
            name: { fr: 'Ligne alcool et drogues', en: 'Alcohol Drug Helpline' },
            phone: '0800 787 797',
            hours: H24,
            description: { fr: 'Information et soutien, aussi par tchat.', en: 'Information and support, also by webchat.' },
            url: 'https://alcoholdrughelp.org.nz/',
            substances: true,
          },
        ],
      },
      {
        id: 'violence',
        icon: 'ph:shield-check',
        tone: 'blue',
        title: { fr: 'Violences', en: 'Violence and abuse' },
        items: [
          {
            name: 'Women’s Refuge',
            phone: '0800 733 843',
            hours: H24,
            description: { fr: 'Ligne de crise pour les victimes de violences familiales, aussi par tchat.', en: 'Crisis line for people experiencing family violence, also by chat.' },
            url: 'https://womensrefuge.org.nz/',
          },
        ],
      },
      {
        id: 'info',
        icon: 'ph:info',
        tone: 'gray',
        title: { fr: 'S’informer', en: 'Information' },
        items: [
          {
            name: 'Mental Health Foundation',
            description: { fr: 'Liste des lignes d’aide et informations sur la santé mentale.', en: 'Helplines and mental health information.' },
            url: 'https://mentalhealth.org.nz/get-help-support/helplines-support/',
          },
        ],
      },
    ],
  },
  CH: {
    name: { fr: 'Suisse', en: 'Switzerland' },
    crisis: {
      support: [
        { phone: '143', name: { fr: 'La Main Tendue, écoute', en: 'La Main Tendue, listening support' }, free: false },
      ],
      danger: [{ phone: '144' }, { phone: '112' }],
    },
    sections: [
      {
        id: 'emergency',
        icon: 'ph:siren',
        tone: 'red',
        title: { fr: 'Urgence', en: 'Emergency' },
        items: [
          {
            name: 'Ambulance',
            phone: '144',
            hours: H24,
            description: { fr: 'Urgence médicale.', en: 'Medical emergency.' },
          },
          {
            name: { fr: 'Numéro d’urgence européen', en: 'European emergency number' },
            phone: '112',
            hours: H24,
            description: { fr: 'Toute urgence.', en: 'Any emergency.' },
          },
          {
            name: 'Tox Info Suisse',
            phone: '145',
            description: { fr: 'En cas d’intoxication.', en: 'In case of poisoning.' },
          },
        ],
      },
      {
        id: 'listen',
        icon: 'ph:phone-call',
        tone: 'blue',
        title: { fr: 'Besoin de parler', en: 'Need to talk' },
        items: [
          {
            name: 'La Main Tendue',
            phone: '143',
            hours: H24,
            description: { fr: 'Écoute pour les adultes, en français, allemand ou italien. Aussi par chat et par e-mail. Appel à petit prix.', en: 'Listening support for adults, in French, German or Italian. Also by chat and email. Low-cost call. English line: 0800 143 000, every day from 6 pm to 11 pm.' },
            url: 'https://www.143.ch/',
          },
        ],
      },
      {
        id: 'youth',
        icon: 'ph:student',
        tone: 'blue',
        title: { fr: 'Jeunes et parents', en: 'Young people and parents' },
        items: [
          {
            name: '147 — Pro Juventute',
            phone: '147',
            hours: H24,
            description: { fr: 'Pour les enfants et les jeunes. Aussi par WhatsApp, e-mail ou chat.', en: 'For children and young people. Also by WhatsApp, email or chat.' },
            url: 'https://www.147.ch/fr',
          },
          {
            name: { fr: 'Pro Juventute — conseil aux parents', en: 'Pro Juventute — parent advice' },
            phone: '058 261 61 61',
            hours: H24,
            description: { fr: 'Pour les parents : éducation, développement, organisation familiale.', en: 'For parents: upbringing, development, family organisation.' },
          },
        ],
      },
      {
        id: 'violence',
        icon: 'ph:shield-check',
        tone: 'blue',
        title: { fr: 'Violences', en: 'Violence and abuse' },
        items: [
          {
            name: { fr: 'Aide aux victimes', en: 'Victim support' },
            phone: '142',
            description: { fr: 'Pour les victimes de violences ou d’abus : conseil gratuit, confidentiel et anonyme.', en: 'For victims of violence or abuse: free, confidential and anonymous advice.' },
            url: 'https://www.opferhilfe-schweiz.ch/fr/',
          },
        ],
      },
      {
        id: 'info',
        icon: 'ph:info',
        tone: 'gray',
        title: { fr: 'S’informer', en: 'Information' },
        items: [
          {
            name: { fr: 'OFSP — offres d’aide en santé mentale', en: 'FOPH — mental health support' },
            description: { fr: 'Liste officielle des offres d’aide en Suisse.', en: 'Official list of support services in Switzerland.' },
            url: 'https://www.bag.admin.ch/fr/offres-daide-sante-mentale',
          },
          {
            name: 'Parler peut sauver',
            description: { fr: 'Plateforme de prévention du suicide : informations et soutien.', en: 'Suicide prevention platform: information and support.' },
            url: 'https://www.parler-peut-sauver.ch',
          },
          {
            name: 'Plan de Crise Conjoint',
            description: { fr: 'Pour préparer à l’avance, avec ses soignant·es, ce qui aide en cas de crise : informations, formulaires officiels et formation en ligne gratuite.', en: 'To prepare in advance, with your care team, what helps in a crisis: information, official forms and free online training (in French).' },
            url: 'https://plandecriseconjoint.ch/',
          },
        ],
      },
    ],
  },
  BE: {
    name: { fr: 'Belgique', en: 'Belgium' },
    crisis: {
      support: [
        { phone: '0800 32 123', name: { fr: 'Centre de Prévention du Suicide', en: 'Suicide Prevention Centre, in French' }, free: true },
        { phone: '1813', name: { fr: 'ligne de prévention du suicide en néerlandais', en: 'suicide prevention line in Dutch' }, free: true },
      ],
      danger: [{ phone: '112' }],
    },
    sections: [
      {
        id: 'emergency',
        icon: 'ph:siren',
        tone: 'red',
        title: { fr: 'Urgence et crise', en: 'Emergency and crisis' },
        items: [
          {
            name: { fr: 'Numéro d’urgence', en: 'Emergency number' },
            phone: '112',
            hours: H24,
            description: { fr: 'Toute urgence, danger immédiat.', en: 'Any emergency, immediate danger.' },
          },
          {
            name: { fr: 'Centre de Prévention du Suicide', en: 'Suicide Prevention Centre' },
            phone: '0800 32 123',
            hours: H24,
            description: { fr: 'Ligne d’écoute pour les personnes en crise suicidaire (Belgique francophone). Gratuit et anonyme ; si c’est occupé, rappelez.', en: 'Line for people in a suicidal crisis (French-speaking Belgium). Free and anonymous; if it’s busy, call again.' },
            url: 'https://www.preventionsuicide.be/',
          },
          {
            name: 'Zelfmoordlijn 1813',
            phone: '1813',
            hours: H24,
            description: { fr: 'Ligne de prévention du suicide en néerlandais. Gratuit et anonyme, aussi par chat.', en: 'Suicide prevention line in Dutch. Free and anonymous, also by chat.' },
            url: 'https://www.zelfmoord1813.be/',
          },
        ],
      },
      {
        id: 'listen',
        icon: 'ph:phone-call',
        tone: 'blue',
        title: { fr: 'Besoin de parler', en: 'Need to talk' },
        items: [
          {
            name: 'Télé-Accueil',
            phone: '107',
            hours: H24,
            description: { fr: 'Pour toute personne qui a besoin de parler. Gratuit.', en: 'For anyone who needs to talk (in French). Free.' },
            url: 'https://tele-accueil.be/',
          },
        ],
      },
      {
        id: 'youth',
        icon: 'ph:student',
        tone: 'blue',
        title: { fr: 'Jeunes', en: 'Young people' },
        items: [
          {
            name: { fr: '103 Écoute-Enfants', en: '103 children’s helpline' },
            phone: '103',
            hours: { fr: 'Tous les jours de 10 h à minuit', en: 'Every day, 10 am to midnight' },
            description: { fr: 'Pour les enfants et les ados en difficulté, et les adultes qui les accompagnent. Gratuit et anonyme, aussi par chat.', en: 'For children and teenagers in difficulty, and the adults supporting them (in French). Free and anonymous, also by chat.' },
            url: 'https://www.103ecoute.be/',
          },
        ],
      },
    ],
  },
  QC: {
    name: { fr: 'Québec (Canada)', en: 'Quebec (Canada)' },
    crisis: {
      support: [
        { phone: '1 866 277-3553', name: { fr: 'ligne québécoise de prévention du suicide', en: 'Quebec suicide prevention line' }, free: true },
      ],
      danger: [{ phone: '911' }],
    },
    sections: [
      {
        id: 'emergency',
        icon: 'ph:siren',
        tone: 'red',
        title: { fr: 'Urgence et crise', en: 'Emergency and crisis' },
        items: [
          {
            name: { fr: 'Services d’urgence', en: 'Emergency services' },
            phone: '911',
            hours: H24,
            description: { fr: 'Si vous craignez pour votre sécurité ou celle de quelqu’un.', en: 'If you fear for your safety or someone else’s.' },
          },
          {
            name: { fr: 'Ligne d’aide en prévention du suicide', en: 'Suicide prevention helpline' },
            phone: '1 866 277-3553',
            hours: { fr: 'En tout temps', en: 'At any time' },
            description: { fr: 'Pour les personnes qui pensent au suicide ou qui s’inquiètent pour quelqu’un. Aussi par texto au 535353 et par clavardage sur suicide.ca. Le 9-8-8 fonctionne aussi.', en: 'For people thinking about suicide or worried about someone. Also by text to 535353 and by chat on suicide.ca. 9-8-8 also works.' },
            url: 'https://suicide.ca/',
          },
          {
            name: 'Info-Social 811',
            phone: '811',
            hours: H24,
            description: { fr: 'Consultation téléphonique gratuite et confidentielle avec un·e intervenant·e psychosocial·e, pour vous ou un proche.', en: 'Free, confidential phone consultation with a psychosocial worker, for you or someone close (French and English).' },
          },
        ],
      },
      {
        id: 'youth',
        icon: 'ph:student',
        tone: 'blue',
        title: { fr: 'Jeunes et parents', en: 'Young people and parents' },
        items: [
          {
            name: 'Tel-jeunes',
            phone: '1 800 263-2266',
            hours: { fr: 'Téléphone de 6 h à 2 h ; texto et clavardage de 8 h à 22 h 30', en: 'Phone 6 am to 2 am; text and chat 8 am to 10:30 pm' },
            description: { fr: 'Pour les 12-17 ans. Texto ou clavardage : 514 600-1002.', en: 'For 12 to 17-year-olds. Text or chat: 514 600-1002.' },
          },
          {
            name: { fr: 'Jeunesse, J’écoute', en: 'Kids Help Phone' },
            phone: '1-800-668-6868',
            hours: H24,
            description: { fr: 'Pour les 5-29 ans, partout au Canada. Aussi par texto au 686868.', en: 'For 5 to 29-year-olds, anywhere in Canada. You can also text CONNECT to 686868.' },
            url: 'https://jeunessejecoute.ca/',
          },
          {
            name: 'LigneParents',
            phone: '1 800 361-5085',
            hours: { fr: 'De 6 h à minuit', en: '6 am to midnight' },
            description: { fr: 'Pour les parents d’enfants de 0 à 20 ans.', en: 'For parents of children aged 0 to 20.' },
          },
        ],
      },
      {
        id: 'relatives',
        icon: 'ph:users-three',
        tone: 'green',
        title: { fr: 'Pour les proches', en: 'For family and friends' },
        items: [
          {
            name: { fr: 'Pair·e·s aidant·e·s famille', en: 'Family peer helpers' },
            phone: '1 800 349-9915',
            hours: { fr: 'Lundi de 13 h à 16 h ; mardi, mercredi, jeudi et samedi de 13 h à 18 h', en: 'Monday 1 pm to 4 pm; Tuesday, Wednesday, Thursday and Saturday 1 pm to 6 pm' },
            description: { fr: 'Pour les membres de l’entourage d’une personne vivant avec un trouble mental. Gratuit et confidentiel.', en: 'For the family of someone living with a mental disorder. Free and confidential.' },
          },
        ],
      },
      {
        id: 'info',
        icon: 'ph:info',
        tone: 'gray',
        title: { fr: 'S’informer, trouver un soin', en: 'Information and finding care' },
        items: [
          {
            name: { fr: 'Québec.ca — ressources en santé mentale', en: 'Québec.ca — mental health resources' },
            description: { fr: 'Liste officielle des ressources d’aide, dont les centres de crise par région.', en: 'Official list of support resources, including crisis centres by region.' },
            url: 'https://www.quebec.ca/sante/conseils-et-prevention/sante-mentale/obtenir-aide-en-sante-mentale/ressources-aide-et-soutien-en-sante-mentale',
          },
        ],
      },
    ],
  },
  INT: {
    name: { fr: 'Autre pays', en: 'Other country' },
    crisis: {
      support: [],
      danger: [{ phone: '112' }],
    },
    sections: [
      {
        id: 'emergency',
        icon: 'ph:siren',
        tone: 'red',
        title: { fr: 'Trouver de l’aide', en: 'Finding help' },
        intro: { fr: 'Ma boussole ne propose pas encore de liste pour ce pays. En cas de danger, appelez le numéro d’urgence de votre pays.', en: 'Ma boussole does not yet have a list for this country. If you are in danger, call your local emergency number.' },
        items: [
          {
            name: { fr: 'Numéro d’urgence européen', en: 'European emergency number' },
            phone: '112',
            hours: H24,
            description: { fr: 'Fonctionne dans toute l’Union européenne et dans de nombreux autres pays, depuis un portable.', en: 'Works across the European Union and in many other countries, from a mobile phone.' },
          },
          {
            name: 'Find A Helpline',
            description: { fr: 'Annuaire de lignes d’écoute gratuites dans plus de 100 pays.', en: 'Directory of free helplines in more than 100 countries.' },
            url: 'https://findahelpline.com/',
          },
        ],
      },
    ],
  },
}

/** Numéros à appeler en phrase : « 15 ou 112 ». */
export const dangerText = (country, lang) => country.crisis.danger.map((d) => d.phone).join(lang === 'fr' ? ' ou ' : ' or ')

/** Ligne à citer dans une phrase courte. Sans ligne nationale connue : le numéro d'urgence. */
export function crisisLine(country, lang) {
  const fr = lang === 'fr'
  const line = country.crisis.support[0]
  if (!line) {
    return { phone: country.crisis.danger[0].phone, details: fr ? 'ou le numéro d’urgence de votre pays' : 'or your local emergency number' }
  }
  const hours = fr ? '24 h/24' : '24/7'
  return { phone: line.phone, details: line.free ? `${fr ? 'gratuit' : 'free'}, ${hours}` : hours }
}

/** Phrase du PDF d'un questionnaire (en français, comme les questionnaires). */
export function reportHelp(country) {
  const danger = `Danger immédiat : ${dangerText(country, 'fr')}.`
  const line = country.crisis.support[0]
  if (!line) return `${danger.slice(0, -1)}, ou le numéro d’urgence de votre pays.`
  const name = line.name.fr.charAt(0).toUpperCase() + line.name.fr.slice(1)
  return `${name} : ${line.phone} (${crisisLine(country, 'fr').details}). ${danger}`
}

export const telHref = (phone) => `tel:${phone.replace(/[^\d+]/g, '')}`
export const smsHref = ({ to, body }) => `sms:${to}${body ? `?&body=${encodeURIComponent(body)}` : ''}`
