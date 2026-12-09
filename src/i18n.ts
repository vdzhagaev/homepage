export type Lang = 'en' | 'ru';

export const GITHUB = 'https://github.com/vdzhagaev';
export const EMAIL = 'slava.dzhagaev@proton.me';
export const TELEGRAM = 'https://t.me/vdzhagaev';
export const TELEGRAM_HANDLE = '@vdzhagaev';
/** CV PDF for a language. */
export const cvPdf = (lang: Lang) => (lang === 'en' ? '/cv.pdf' : '/cv-ru.pdf');

/** Prefix a site path with the language root. `path` must start with `/`. */
export function localePath(lang: Lang, path: string): string {
  return lang === 'ru' ? `/ru${path === '/' ? '/' : path}` : path;
}

/** Path of the same page in the other language. */
export function counterpartPath(lang: Lang, path: string): string {
  return localePath(lang === 'en' ? 'ru' : 'en', path);
}

export const t = {
  en: {
    name: 'Vyacheslav Dzhagaev',
    short: 'v.dzhagaev',
    role: 'Backend / Full-Stack Engineer · TypeScript / Node.js, Go, Python',
    meta: 'Volgograd, Russia · Remote preferred · open to relocating abroad (not immediately)',
    tagline: 'I like figuring out why a system behaves the way it does — and I write down why I chose one way over another.',
    nav: { cases: 'Cases', projects: 'Projects', cv: 'CV', now: 'Now', github: 'GitHub' },
    types: {
      architecture: 'architecture',
      reliability: 'reliability',
      incident: 'incident',
      performance: 'performance',
      ai: 'AI',
      integration: 'integration',
      frontend: 'frontend',
      process: 'process',
    },
    selected: 'Selected cases',
    allCases: 'All cases',
    projectsTitle: 'Projects',
    casesTitle: 'Cases',
    casesIntro: 'One decision, incident or optimisation per entry. Commercial work, no client or employer details.',
    projectsIntro: 'Commercial projects. Each case belongs to one of them.',
    filterProject: 'Project',
    filterType: 'Type',
    groupByProject: 'Group by project',
    projectLabel: 'project',
    typeLabel: 'type',
    chapters: 'Cases in this project',
    projectLog: 'Project decision log',
    backToCases: '<- All cases',
    prevInProject: 'Previous in project',
    nextInProject: 'Next in project',
    placeholderProject: 'Placeholder: this project page is not fully written up yet; more cases are coming.',
    noCasesYet: 'Cases from this project are being written up.',
    nowLabel: 'Now',
    offClockHint: 'personal projects',
    navLabel: 'Main',
    langSwitch: 'RU',
    langSwitchLabel: 'Русская версия',
    skip: 'Skip to content',
    about: 'About',
    journal: 'Journal',
    journalNote: 'Work cases as decision-log entries. Commercial work, no client or employer details.',
    problem: 'problem',
    decision: 'decision',
    offClock: 'Off the clock',
    offClockNote: 'Personal projects, not commercial work.',
    contact: 'Contact',
    email: 'Email',
    cvLabel: 'CV',
    footer: '© 2026 Vyacheslav Dzhagaev · self-hosted',
    colophon: 'colophon',
    backToJournal: '<- Journal',
    entry: 'Entry',
    period: 'period',
    roleLabel: 'role',
    stack: 'stack',
    tldr: 'TL;DR',
    result: 'result',
    prev: 'Previous entry',
    next: 'Next entry',
    overview: 'Overview',
    log: 'Decision log',
    logDecided: 'Decided',
    logWhy: 'Why',
    logLedTo: 'Led to',
    logRejected: 'Rejected',
    logSee: 'see',
    filterAll: 'All',
    filterLabel: 'Filter decision log',
    expandAll: 'Expand all',
    collapseAll: 'Collapse all',
    map: 'Map',
    entries: 'entries',
    tgButton: 'Message on Telegram',
    ctaLine: 'Want to discuss this case or a similar problem?',
    ctaProject: 'Want to discuss this project or a similar problem?',
    contactsLabel: 'Contacts',
    nowText: 'Building ClerkBot — a Go Telegram bot for notes, reminders and shopping lists. Open to interesting development projects.',
    draftCase: 'Draft: this case is a placeholder; the full write-up is in progress.',
    badges: { fixed: 'fixed', 'new problem': 'new problem', reversed: 'reversed', open: 'open' },
    logDraft: 'Draft: placeholder entries built from my notes; dates and details are still being filled in.',
    nextTitle: "What I'd do differently / next",
    related: 'Related',
  },
  ru: {
    name: 'Вячеслав Джагаев',
    short: 'v.dzhagaev',
    role: 'Backend / Full-Stack инженер · TypeScript / Node.js, Go, Python',
    meta: 'Волгоград, Россия · Предпочитаю удалёнку · готов к переезду в другую страну (не сразу)',
    tagline: 'Люблю разбираться, почему система ведёт себя именно так, — и записываю, почему решил так, а не иначе.',
    nav: { cases: 'Кейсы', projects: 'Проекты', cv: 'CV', now: 'Сейчас', github: 'GitHub' },
    types: {
      architecture: 'архитектура',
      reliability: 'надёжность',
      incident: 'инцидент',
      performance: 'производительность',
      ai: 'ИИ',
      integration: 'интеграция',
      frontend: 'фронтенд',
      process: 'процесс',
    },
    selected: 'Избранные кейсы',
    allCases: 'Все кейсы',
    projectsTitle: 'Проекты',
    casesTitle: 'Кейсы',
    casesIntro: 'Одно решение, инцидент или оптимизация на запись. Коммерческая работа, без деталей о клиентах и работодателе.',
    projectsIntro: 'Коммерческие проекты. Каждый кейс относится к одному из них.',
    filterProject: 'Проект',
    filterType: 'Тип',
    groupByProject: 'Группировать по проектам',
    projectLabel: 'проект',
    typeLabel: 'тип',
    chapters: 'Кейсы проекта',
    projectLog: 'Журнал решений проекта',
    backToCases: '<- Все кейсы',
    prevInProject: 'Предыдущий в проекте',
    nextInProject: 'Следующий в проекте',
    placeholderProject: 'Заготовка: страница проекта ещё не дописана, кейсы в работе.',
    noCasesYet: 'Кейсы этого проекта в работе.',
    nowLabel: 'Сейчас',
    offClockHint: 'личные проекты',
    navLabel: 'Основная навигация',
    langSwitch: 'EN',
    langSwitchLabel: 'English version',
    skip: 'Перейти к содержимому',
    about: 'Обо мне',
    journal: 'Журнал',
    journalNote: 'Рабочие кейсы в формате журнала решений. Коммерческая работа, без деталей о клиентах и работодателе.',
    problem: 'проблема',
    decision: 'решение',
    offClock: 'Вне работы',
    offClockNote: 'Личные проекты, не коммерческая работа.',
    contact: 'Контакты',
    email: 'Почта',
    cvLabel: 'CV',
    footer: '© 2026 Вячеслав Джагаев · self-hosted',
    colophon: 'как сделан сайт',
    backToJournal: '<- Журнал',
    entry: 'Запись',
    period: 'период',
    roleLabel: 'роль',
    stack: 'стек',
    tldr: 'Кратко',
    result: 'результат',
    prev: 'Предыдущая запись',
    next: 'Следующая запись',
    overview: 'Обзор',
    log: 'Журнал решений',
    logDecided: 'Решил',
    logWhy: 'Почему',
    logLedTo: 'К чему привело',
    logRejected: 'Отклонено',
    logSee: 'см.',
    filterAll: 'Все',
    filterLabel: 'Фильтр журнала решений',
    expandAll: 'Развернуть всё',
    collapseAll: 'Свернуть всё',
    map: 'Карта',
    entries: 'записей',
    tgButton: 'Написать в Telegram',
    ctaLine: 'Хотите обсудить этот кейс или похожую задачу?',
    ctaProject: 'Хотите обсудить этот проект или похожую задачу?',
    contactsLabel: 'Контакты',
    nowText: 'Пишу ClerkBot — Telegram-бота на Go для заметок, напоминаний и списков покупок. Открыт к интересным проектам в разработке.',
    draftCase: 'Черновик: кейс-заготовка, полное описание в работе.',
    badges: { fixed: 'исправлено', 'new problem': 'новая проблема', reversed: 'пересмотрено', open: 'открыто' },
    logDraft: 'Черновик: записи-заготовки по моим заметкам; даты и детали ещё дополняются.',
    nextTitle: 'Что бы я сделал иначе / дальше',
    related: 'Связанные записи',
  },
} as const;

/** "22 entries" / «22 записи». */
export function entriesLabel(lang: Lang, n: number): string {
  return plural(lang, n, ['entry', 'entries'], ['запись', 'записи', 'записей']);
}

/** "3 cases" / «3 кейса». */
export function casesLabel(lang: Lang, n: number): string {
  return plural(lang, n, ['case', 'cases'], ['кейс', 'кейса', 'кейсов']);
}

function plural(lang: Lang, n: number, en: [string, string], ru: [string, string, string]): string {
  if (lang === 'en') return `${n} ${n === 1 ? en[0] : en[1]}`;
  const m10 = n % 10;
  const m100 = n % 100;
  const word = m10 === 1 && m100 !== 11 ? ru[0] : m10 >= 2 && m10 <= 4 && (m100 < 12 || m100 > 14) ? ru[1] : ru[2];
  return `${n} ${word}`;
}
