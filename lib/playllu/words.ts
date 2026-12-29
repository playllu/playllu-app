import type { Locale } from "@/lib/i18n/locales";
import type { PluralForms } from "@/lib/i18n/plural";

/**
 * Playllu's words for the screens of its 29 December 2026 design: the landing
 * page's later sections, the city and game pages, and the blog's frame.
 *
 * WHAT THE APP ALREADY SAYS STAYS IN `lib/strings.ts`. These are only the words
 * Hraj Fotbal has no use for. Russian and Ukrainian are drafts that a native
 * speaker has not read yet, like the rest of `lib/playllu/strings.ts`.
 */
export interface PlaylluWords {
  nav: { how: string; find: string; blog: string; faq: string; partner: string };
  gamesThisWeek: PluralForms;
  statsPoints: readonly string[];
  statsSlides: readonly [string, string, string];
  nextSlide: string;
  appPreview: string;
  faqElse: string;
  faqMessage: string;
  followTitle: string;
  followBody: string;
  joinCommunity: string;
  partnerEyebrow: string;
  partnerDialogs: readonly [PartnerDialog, PartnerDialog, PartnerDialog];
  partnerWhatsApp: string;
  partnerEmail: string;
  partnerReply: string;
  footerTagline: string;
  footerPlay: string;
  footerCompany: string;
  footerBrands: string;
  allFormats: string;
  formatLabel: string;
  noneInFormat: string;
  live: string;
  playingUntil: string;
  viewGame: string;
  waitlist: string;
  gameFinished: string;
  howWasGame: string;
  ratingWords: readonly [string, string, string, string, string, string];
  ratingComment: string;
  sendRating: string;
  markAllRead: string;
  kickOff: string;
  format: string;
  aSide: string;
  /** Under a three-team format such as 6v6v6. */
  threeTeams: string;
  pitch: string;
  /** The same tiles for a game that is not football: nobody kicks off a volleyball game. */
  start: string;
  court: string;
  courtAmenities: string;
  /** {hours} */
  cancelBeforeStart: string;
  /** After "You pay by card" on a city's passes that also take PromptPay. */
  promptPay: string;
  where: string;
  spoken: string;
  gameFull: string;
  booked: string;
  whosPlaying: string;
  players: PluralForms;
  nationalities: PluralForms;
  firstTimers: PluralForms;
  newPlayer: string;
  organiser: string;
  waiting: string;
  playOften: string;
  playOftenBody: string;
  save: string;
  /** `{credits}` is "5 credits", in the reader's language. */
  buy: string;
  signupPoints: readonly [string, string, string];
  blog: {
    eyebrow: string;
    teaser: string;
    title1: string;
    title2: string;
    intro: string;
    read: string;
    readArticle: string;
    all: string;
    allArticles: string;
    more: string;
    minutes: string;
    topics: Readonly<Record<"guides" | "community" | "tips" | "venues", string>>;
    readyTitle: string;
    readyBody: string;
    findGame: string;
    /** The articles are written in English; the frame around them is not. */
    language: string | null;
  };
}

interface PartnerDialog {
  title: string;
  intro: string;
  message: string;
}

const en: PlaylluWords = {
  nav: { how: "How it works", find: "Find a game", blog: "Blog", faq: "FAQ", partner: "Partner with us" },
  gamesThisWeek: { one: "{n} game this week", few: "{n} games this week", many: "{n} games this week" },
  statsPoints: [
    "Stats updated after every game",
    "Goals, assists, passing strings and possession",
    "Heatmaps, pass networks and pitch control",
    "Video highlights of your best moments",
  ],
  statsSlides: ["Heatmap", "Pass network", "Pitch control"],
  nextSlide: "Next screen",
  appPreview: "The Prague games page in Playllu",
  faqElse: "Something else?",
  faqMessage: "Message us",
  followTitle: "Follow the games",
  followBody: "Game nights, goals, highlights and new games every week.",
  joinCommunity: "Join the community",
  partnerEyebrow: "Organisers · City Managers · Brands",
  partnerDialogs: [
    {
      title: "Become an organiser",
      intro: "Run pickup games in your area with Playllu. Tell us where you play and how often, and we will get back to you.",
      message: "Hi Playllu, I would like to become an organiser.",
    },
    {
      title: "Become a City Manager",
      intro: "Bring Playllu to a new city. Tell us which city and a little about yourself.",
      message: "Hi Playllu, I would like to become a City Manager.",
    },
    {
      title: "Partner with us",
      intro: "Put your brand in front of players every week. Tell us about your brand and what you have in mind.",
      message: "Hi Playllu, I would like to talk about a brand partnership.",
    },
  ],
  partnerWhatsApp: "Message us on WhatsApp",
  partnerEmail: "Send us an email",
  partnerReply: "We usually reply within a day.",
  footerTagline: "Pickup football for expats and locals. No team needed.",
  footerPlay: "Play",
  footerCompany: "Company",
  footerBrands: "Brand partnerships",
  allFormats: "All formats",
  formatLabel: "Format",
  noneInFormat: "No games in this format right now. Try another one.",
  live: "Live",
  playingUntil: "Playing now · until {time}",
  viewGame: "View game",
  waitlist: "Waitlist",
  gameFinished: "Game finished",
  howWasGame: "How was your game?",
  ratingWords: ["Tap a star", "Poor", "Okay", "Good", "Great", "Amazing"],
  ratingComment: "Leave a comment for the organiser (optional)",
  sendRating: "Send rating",
  markAllRead: "Mark all read",
  kickOff: "Kick-off",
  format: "Format",
  aSide: "a side",
  threeTeams: "3 teams",
  pitch: "Pitch",
  start: "Start",
  court: "Court",
  courtAmenities: "At the venue",
  cancelBeforeStart: "Cancel up to {hours}h before the start and your credits come back in full.",
  promptPay: "In Bangkok you can also pay by PromptPay.",
  where: "Where",
  spoken: "Spoken",
  gameFull: "Game full",
  booked: "{n} of {max} players booked",
  whosPlaying: "Who's playing",
  players: { one: "{n} player", few: "{n} players", many: "{n} players" },
  nationalities: { one: "{n} nationality", few: "{n} nationalities", many: "{n} nationalities" },
  firstTimers: { one: "{n} first-timer", few: "{n} first-timers", many: "{n} first-timers" },
  newPlayer: "New",
  organiser: "Organiser",
  waiting: "Waiting",
  playOften: "Play often?",
  playOftenBody: "Game Pass makes every game cheaper",
  save: "Save {n}%",
  buy: "Buy {credits}",
  signupPoints: ["Book and pay in one tap", "Join waitlists for full games", "Your games and credits in one place"],
  blog: {
    eyebrow: "The Playllu blog",
    teaser: "From the blog",
    title1: "Stories from",
    title2: "the pitch",
    intro: "Community updates, pitch guides and tips for pickup football in Prague, Zurich and beyond.",
    read: "Read the blog",
    readArticle: "Read article",
    all: "All",
    allArticles: "All articles",
    more: "Keep reading",
    minutes: "{n} min read",
    topics: { guides: "Guides", community: "Community updates", tips: "Tips", venues: "Venues" },
    readyTitle: "Ready to play?",
    readyBody: "Find a pickup game near you this week.",
    findGame: "Find a game",
    language: null,
  },
};

const cs: PlaylluWords = {
  nav: { how: "Jak to funguje", find: "Najdi zápas", blog: "Blog", faq: "Časté dotazy", partner: "Spolupráce" },
  gamesThisWeek: { one: "{n} zápas tento týden", few: "{n} zápasy tento týden", many: "{n} zápasů tento týden" },
  statsPoints: [
    "Statistiky po každém zápase",
    "Góly, asistence, přihrávky a držení míče",
    "Heatmapy, síť přihrávek a kontrola hřiště",
    "Videa tvých nejlepších momentů",
  ],
  statsSlides: ["Heatmapa", "Síť přihrávek", "Kontrola hřiště"],
  nextSlide: "Další obrazovka",
  appPreview: "Stránka pražských zápasů v Playllu",
  faqElse: "Něco jiného?",
  faqMessage: "Napiš nám",
  followTitle: "Sleduj zápasy",
  followBody: "Zápasové večery, góly, sestřihy a každý týden nové zápasy.",
  joinCommunity: "Přidej se ke komunitě",
  partnerEyebrow: "Organizátoři · City manažeři · Značky",
  partnerDialogs: [
    {
      title: "Staň se organizátorem",
      intro: "Pořádej zápasy ve svém okolí s Playllu. Napiš nám, kde a jak často hraješ, a ozveme se ti.",
      message: "Ahoj Playllu, chci se stát organizátorem.",
    },
    {
      title: "Staň se city manažerem",
      intro: "Přiveď Playllu do nového města. Napiš nám, do kterého, a něco málo o sobě.",
      message: "Ahoj Playllu, chci se stát city manažerem.",
    },
    {
      title: "Spolupracuj s námi",
      intro: "Ukaž svou značku hráčům každý týden. Napiš nám o své značce a o tom, co máš na mysli.",
      message: "Ahoj Playllu, zajímá mě partnerství pro značku.",
    },
  ],
  partnerWhatsApp: "Napiš nám na WhatsApp",
  partnerEmail: "Pošli nám e-mail",
  partnerReply: "Většinou odpovídáme do jednoho dne.",
  footerTagline: "Fotbal pro expaty i místní. Tým nepotřebuješ.",
  footerPlay: "Hraj",
  footerCompany: "Společnost",
  footerBrands: "Partnerství pro značky",
  allFormats: "Všechny formáty",
  formatLabel: "Formát",
  noneInFormat: "V tomto formátu teď žádný zápas není. Zkus jiný.",
  live: "Živě",
  playingUntil: "Právě se hraje · do {time}",
  viewGame: "Zobrazit zápas",
  waitlist: "Čekací listina",
  gameFinished: "Zápas skončil",
  howWasGame: "Jaký byl zápas?",
  ratingWords: ["Klepni na hvězdu", "Slabý", "Ujde", "Dobrý", "Skvělý", "Úžasný"],
  ratingComment: "Nech vzkaz organizátorovi (nepovinné)",
  sendRating: "Odeslat hodnocení",
  markAllRead: "Označit vše jako přečtené",
  kickOff: "Výkop",
  format: "Formát",
  aSide: "na každé straně",
  threeTeams: "3 týmy",
  pitch: "Hřiště",
  start: "Začátek",
  court: "Kurt",
  courtAmenities: "Na místě",
  cancelBeforeStart: "Zruš účast nejpozději {hours} h před začátkem a kredity se ti vrátí v plné výši.",
  promptPay: "V Bangkoku můžeš zaplatit i přes PromptPay.",
  where: "Kde",
  spoken: "Mluví se",
  gameFull: "Plno",
  booked: "Přihlášeno {n} z {max} hráčů",
  whosPlaying: "Kdo hraje",
  players: { one: "{n} hráč", few: "{n} hráči", many: "{n} hráčů" },
  nationalities: { one: "{n} národnost", few: "{n} národnosti", many: "{n} národností" },
  firstTimers: { one: "{n} nováček", few: "{n} nováčci", many: "{n} nováčků" },
  newPlayer: "Nový",
  organiser: "Organizátor",
  waiting: "Čeká",
  playOften: "Hraješ často?",
  playOftenBody: "S Game Passem je každý zápas levnější",
  save: "Ušetříš {n} %",
  buy: "Koupit {credits}",
  signupPoints: ["Rezervuj a zaplať jedním klepnutím", "Čekací listina, když je plno", "Tvoje zápasy a kredity na jednom místě"],
  blog: {
    eyebrow: "Blog Playllu",
    teaser: "Z blogu",
    title1: "Příběhy",
    title2: "ze hřiště",
    intro: "Novinky z komunity, průvodce hřišti a tipy pro fotbal v Praze, Curychu i jinde.",
    read: "Číst blog",
    readArticle: "Číst článek",
    all: "Vše",
    allArticles: "Všechny články",
    more: "Čti dál",
    minutes: "{n} min čtení",
    topics: { guides: "Průvodce", community: "Novinky z komunity", tips: "Tipy", venues: "Hřiště" },
    readyTitle: "Jdeš hrát?",
    readyBody: "Najdi si tento týden zápas poblíž.",
    findGame: "Najdi zápas",
    language: "Články jsou v angličtině.",
  },
};

const ru: PlaylluWords = {
  nav: { how: "Как это работает", find: "Найти игру", blog: "Блог", faq: "Вопросы", partner: "Партнёрам" },
  gamesThisWeek: { one: "{n} игра на этой неделе", few: "{n} игры на этой неделе", many: "{n} игр на этой неделе" },
  statsPoints: [
    "Статистика после каждой игры",
    "Голы, передачи, серии пасов и владение мячом",
    "Тепловые карты, сеть передач и контроль поля",
    "Видео твоих лучших моментов",
  ],
  statsSlides: ["Тепловая карта", "Сеть передач", "Контроль поля"],
  nextSlide: "Следующий экран",
  appPreview: "Страница игр в Праге в Playllu",
  faqElse: "Другой вопрос?",
  faqMessage: "Напиши нам",
  followTitle: "Следи за играми",
  followBody: "Игровые вечера, голы, лучшие моменты и новые игры каждую неделю.",
  joinCommunity: "Присоединяйся к сообществу",
  partnerEyebrow: "Организаторы · Менеджеры городов · Бренды",
  partnerDialogs: [
    {
      title: "Стать организатором",
      intro: "Проводи игры в своём районе вместе с Playllu. Напиши, где и как часто играешь, и мы ответим.",
      message: "Привет, Playllu! Хочу стать организатором.",
    },
    {
      title: "Стать менеджером города",
      intro: "Приведи Playllu в новый город. Напиши, в какой, и немного о себе.",
      message: "Привет, Playllu! Хочу стать менеджером города.",
    },
    {
      title: "Стать партнёром",
      intro: "Покажи свой бренд игрокам каждую неделю. Расскажи о бренде и о своей идее.",
      message: "Привет, Playllu! Хочу обсудить партнёрство для бренда.",
    },
  ],
  partnerWhatsApp: "Написать в WhatsApp",
  partnerEmail: "Написать на почту",
  partnerReply: "Обычно отвечаем в течение дня.",
  footerTagline: "Футбол для экспатов и местных. Команда не нужна.",
  footerPlay: "Играть",
  footerCompany: "Компания",
  footerBrands: "Партнёрство для брендов",
  allFormats: "Все форматы",
  formatLabel: "Формат",
  noneInFormat: "В этом формате сейчас нет игр. Попробуй другой.",
  live: "Идёт игра",
  playingUntil: "Сейчас играют · до {time}",
  viewGame: "Открыть игру",
  waitlist: "Лист ожидания",
  gameFinished: "Игра окончена",
  howWasGame: "Как прошла игра?",
  ratingWords: ["Выбери звезду", "Плохо", "Нормально", "Хорошо", "Отлично", "Супер"],
  ratingComment: "Комментарий для организатора (необязательно)",
  sendRating: "Отправить оценку",
  markAllRead: "Прочитать все",
  kickOff: "Начало",
  format: "Формат",
  aSide: "в команде",
  threeTeams: "3 команды",
  pitch: "Поле",
  start: "Начало",
  court: "Площадка",
  courtAmenities: "На месте",
  cancelBeforeStart: "Отмени не позже чем за {hours} ч до начала, и кредиты вернутся полностью.",
  promptPay: "В Бангкоке можно заплатить и через PromptPay.",
  where: "Где",
  spoken: "Языки",
  gameFull: "Мест нет",
  booked: "Записано {n} из {max}",
  whosPlaying: "Кто играет",
  players: { one: "{n} игрок", few: "{n} игрока", many: "{n} игроков" },
  nationalities: { one: "{n} национальность", few: "{n} национальности", many: "{n} национальностей" },
  firstTimers: { one: "{n} новичок", few: "{n} новичка", many: "{n} новичков" },
  newPlayer: "Новичок",
  organiser: "Организатор",
  waiting: "Ждёт",
  playOften: "Играешь часто?",
  playOftenBody: "С Game Pass каждая игра дешевле",
  save: "−{n} %",
  buy: "Купить {credits}",
  signupPoints: ["Запись и оплата в одно касание", "Лист ожидания, если мест нет", "Твои игры и кредиты в одном месте"],
  blog: {
    eyebrow: "Блог Playllu",
    teaser: "Из блога",
    title1: "Истории",
    title2: "с поля",
    intro: "Новости сообщества, гиды по полям и советы для тех, кто играет в Праге, Цюрихе и не только.",
    read: "Читать блог",
    readArticle: "Читать статью",
    all: "Все",
    allArticles: "Все статьи",
    more: "Читать дальше",
    minutes: "{n} мин",
    topics: { guides: "Гиды", community: "Новости сообщества", tips: "Советы", venues: "Поля" },
    readyTitle: "Готов играть?",
    readyBody: "Найди игру рядом на этой неделе.",
    findGame: "Найти игру",
    language: "Статьи на английском.",
  },
};

const uk: PlaylluWords = {
  nav: { how: "Як це працює", find: "Знайти гру", blog: "Блог", faq: "Питання", partner: "Партнерам" },
  gamesThisWeek: { one: "{n} гра цього тижня", few: "{n} гри цього тижня", many: "{n} ігор цього тижня" },
  statsPoints: [
    "Статистика після кожної гри",
    "Голи, передачі, серії пасів і володіння м'ячем",
    "Теплові карти, мережа передач і контроль поля",
    "Відео твоїх найкращих моментів",
  ],
  statsSlides: ["Теплова карта", "Мережа передач", "Контроль поля"],
  nextSlide: "Наступний екран",
  appPreview: "Сторінка ігор у Празі в Playllu",
  faqElse: "Інше питання?",
  faqMessage: "Напиши нам",
  followTitle: "Стеж за іграми",
  followBody: "Ігрові вечори, голи, найкращі моменти й нові ігри щотижня.",
  joinCommunity: "Приєднуйся до спільноти",
  partnerEyebrow: "Організатори · Менеджери міст · Бренди",
  partnerDialogs: [
    {
      title: "Стати організатором",
      intro: "Проводь ігри у своєму районі разом із Playllu. Напиши, де і як часто граєш, і ми відповімо.",
      message: "Привіт, Playllu! Хочу стати організатором.",
    },
    {
      title: "Стати менеджером міста",
      intro: "Приведи Playllu до нового міста. Напиши, до якого, і трохи про себе.",
      message: "Привіт, Playllu! Хочу стати менеджером міста.",
    },
    {
      title: "Стати партнером",
      intro: "Показуй свій бренд гравцям щотижня. Розкажи про бренд і свою ідею.",
      message: "Привіт, Playllu! Хочу обговорити партнерство для бренду.",
    },
  ],
  partnerWhatsApp: "Написати у WhatsApp",
  partnerEmail: "Написати на пошту",
  partnerReply: "Зазвичай відповідаємо протягом дня.",
  footerTagline: "Футбол для експатів і місцевих. Команда не потрібна.",
  footerPlay: "Грати",
  footerCompany: "Компанія",
  footerBrands: "Партнерство для брендів",
  allFormats: "Усі формати",
  formatLabel: "Формат",
  noneInFormat: "У цьому форматі зараз немає ігор. Спробуй інший.",
  live: "Йде гра",
  playingUntil: "Зараз грають · до {time}",
  viewGame: "Відкрити гру",
  waitlist: "Список очікування",
  gameFinished: "Гру завершено",
  howWasGame: "Як пройшла гра?",
  ratingWords: ["Обери зірку", "Погано", "Нормально", "Добре", "Чудово", "Супер"],
  ratingComment: "Коментар для організатора (необов'язково)",
  sendRating: "Надіслати оцінку",
  markAllRead: "Прочитати всі",
  kickOff: "Початок",
  format: "Формат",
  aSide: "у команді",
  threeTeams: "3 команди",
  pitch: "Поле",
  start: "Початок",
  court: "Майданчик",
  courtAmenities: "На місці",
  cancelBeforeStart: "Скасуй не пізніше ніж за {hours} год до початку, і кредити повернуться повністю.",
  promptPay: "У Бангкоку можна заплатити й через PromptPay.",
  where: "Де",
  spoken: "Мови",
  gameFull: "Місць немає",
  booked: "Записано {n} з {max}",
  whosPlaying: "Хто грає",
  players: { one: "{n} гравець", few: "{n} гравці", many: "{n} гравців" },
  nationalities: { one: "{n} національність", few: "{n} національності", many: "{n} національностей" },
  firstTimers: { one: "{n} новачок", few: "{n} новачки", many: "{n} новачків" },
  newPlayer: "Новачок",
  organiser: "Організатор",
  waiting: "Чекає",
  playOften: "Граєш часто?",
  playOftenBody: "З Game Pass кожна гра дешевша",
  save: "−{n} %",
  buy: "Купити {credits}",
  signupPoints: ["Запис і оплата в один дотик", "Список очікування, якщо місць немає", "Твої ігри та кредити в одному місці"],
  blog: {
    eyebrow: "Блог Playllu",
    teaser: "З блогу",
    title1: "Історії",
    title2: "з поля",
    intro: "Новини спільноти, гіди полями та поради для тих, хто грає у Празі, Цюриху й не тільки.",
    read: "Читати блог",
    readArticle: "Читати статтю",
    all: "Усі",
    allArticles: "Усі статті",
    more: "Читати далі",
    minutes: "{n} хв",
    topics: { guides: "Гіди", community: "Новини спільноти", tips: "Поради", venues: "Поля" },
    readyTitle: "Готовий грати?",
    readyBody: "Знайди гру поруч цього тижня.",
    findGame: "Знайти гру",
    language: "Статті англійською.",
  },
};

const TABLES: Record<Locale, PlaylluWords> = { en, cs, ru, uk };

export function playlluWords(locale: Locale): PlaylluWords {
  return TABLES[locale];
}
