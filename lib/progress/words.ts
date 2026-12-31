import type { Locale } from "@/lib/i18n/locales";
import type { PluralForms } from "@/lib/i18n/plural";
import type { AccomplishmentKey, KudosKind, LevelReward } from "@/lib/progress/progress";

/**
 * The words of compliments, XP and rewards. Russian and Ukrainian are drafts
 * that a native speaker has not read yet, like the rest of Playllu's.
 */
export interface ProgressWords {
  /** Level 1 to 7. */
  levels: readonly string[];
  level: string;
  xp: string;
  /** {xp} */
  toNextLevel: string;
  topLevel: string;
  /** {reward} */
  nextReward: string;
  rewards: Record<LevelReward, string>;
  freeGame: string;
  /** {xp} */
  freeGameIn: string;
  freeGameReady: PluralForms;
  /** {city} */
  claimHint: string;
  claim: string;
  claiming: string;
  /** {city} */
  claimed: string;
  claimFailed: string;
  /** {percent} */
  passDiscount: string;
  passDiscountHint: string;
  seePasses: string;
  howTitle: string;
  how: {
    game: string;
    week: string;
    kudos: string;
    praise: string;
    guest: string;
    accomplishments: string;
  };
  levelsTitle: string;
  accomplishments: string;
  names: Record<AccomplishmentKey, string>;
  goals: Record<AccomplishmentKey, PluralForms>;
  complete: string;
  kudosTitle: string;
  kudosEmpty: string;
  kudosEmptyOther: string;
  kudos: Record<KudosKind, string>;
  /** The panel after a game. */
  give: {
    title: string;
    /** {max} */
    body: string;
    photo: string;
    failed: string;
    closed: string;
    after: string;
    button: string;
    notNow: string;
  };
  credits: string;
  creditsIn: string;
  /** {date} */
  creditsUntil: string;
  /** {n} credits, {date} */
  creditsPartUntil: string;
  noCredits: string;
}

const en: ProgressWords = {
  levels: ["Rookie", "Squad player", "Starter", "Playmaker", "Captain", "Star", "Legend"],
  level: "Level {n}",
  xp: "{n} XP",
  toNextLevel: "{xp} XP to {level}",
  topLevel: "You've reached the top level",
  nextReward: "Unlocks {reward}",
  rewards: {
    ring_sand: "a sand ring on your photo",
    ring_terracotta: "a terracotta ring on your photo",
    ring_gold: "a gold ring on your photo",
    pass_discount: "10% off a Game Pass",
  },
  freeGame: "Free game",
  freeGameIn: "{xp} XP to go",
  freeGameReady: { one: "You've earned {n} free game", few: "You've earned {n} free games", many: "You've earned {n} free games" },
  claimHint: "We add it to your credits for {city}. Use it within 60 days.",
  claim: "Get my free game",
  claiming: "Adding it…",
  claimed: "Done. It's in your credits for {city}.",
  claimFailed: "That didn't work. Try again in a moment.",
  passDiscount: "{percent}% off your next Game Pass",
  passDiscountHint: "Taken off when you pay.",
  seePasses: "See the passes",
  howTitle: "How to earn XP",
  how: {
    game: "Play a game",
    week: "Play again the week after",
    kudos: "Get a compliment (up to {max} a game)",
    praise: "Compliment the others after a game",
    guest: "Bring a guest (up to {max} a game)",
    accomplishments: "Finish a step of an accomplishment",
  },
  levelsTitle: "Levels",
  accomplishments: "Accomplishments",
  names: {
    games: "On the pitch",
    streak: "On a roll",
    kudos: "Crowd favourite",
    met: "Good company",
    pitches: "Explorer",
    guests: "Team builder",
  },
  goals: {
    games: { one: "Play {n} game", few: "Play {n} games", many: "Play {n} games" },
    streak: { one: "Play {n} week in a row", few: "Play {n} weeks in a row", many: "Play {n} weeks in a row" },
    kudos: { one: "Get {n} compliment", few: "Get {n} compliments", many: "Get {n} compliments" },
    met: { one: "Play with {n} person", few: "Play with {n} different people", many: "Play with {n} different people" },
    pitches: { one: "Play at {n} venue", few: "Play at {n} venues", many: "Play at {n} venues" },
    guests: { one: "Bring {n} guest", few: "Bring {n} guests", many: "Bring {n} guests" },
  },
  complete: "Complete",
  kudosTitle: "Compliments",
  kudosEmpty: "None yet. After a game, the people you played with can compliment you.",
  kudosEmptyOther: "None yet.",
  kudos: {
    passing: "Great passer",
    finishing: "Sharp finisher",
    defending: "Solid defender",
    goalkeeping: "Safe hands",
    workrate: "Never stops running",
    vibes: "Good vibes",
    setting: "Great setter",
    spiking: "Big spiker",
    blocking: "Strong block",
    digging: "Digs everything",
    serving: "Killer serve",
    shooting: "Sharp shooter",
    rebounding: "Rules the boards",
  },
  give: {
    title: "Who stood out?",
    body: "Tap a player and pick up to {max} compliments. They see what they got, not who it came from.",
    photo: "Photo of {name}",
    failed: "That wasn't saved. Try again.",
    closed: "Compliments for this game are closed.",
    after: "Thanks! Now compliment the people you played with.",
    button: "Give compliments",
    notNow: "Not now",
  },
  credits: "Your credits",
  creditsIn: "in {city}",
  creditsUntil: "Use by {date}",
  creditsPartUntil: "{credits} by {date}",
  noCredits: "No credits yet",
};

const cs: ProgressWords = {
  levels: ["Nováček", "Člen kádru", "Základní sestava", "Tvůrce hry", "Kapitán", "Hvězda", "Legenda"],
  level: "Úroveň {n}",
  xp: "{n} XP",
  toNextLevel: "{xp} XP do úrovně {level}",
  topLevel: "Máš nejvyšší úroveň",
  nextReward: "Odemkne {reward}",
  rewards: {
    ring_sand: "pískový rámeček kolem fotky",
    ring_terracotta: "terakotový rámeček kolem fotky",
    ring_gold: "zlatý rámeček kolem fotky",
    pass_discount: "slevu 10 % na Game Pass",
  },
  freeGame: "Zápas zdarma",
  freeGameIn: "zbývá {xp} XP",
  freeGameReady: { one: "Máš {n} zápas zdarma", few: "Máš {n} zápasy zdarma", many: "Máš {n} zápasů zdarma" },
  claimHint: "Přidáme ho ke kreditům ({city}). Využij ho do 60 dnů.",
  claim: "Chci zápas zdarma",
  claiming: "Přidáváme…",
  claimed: "Hotovo. Máš ho v kreditech ({city}).",
  claimFailed: "Nepovedlo se. Zkus to za chvíli znovu.",
  passDiscount: "Sleva {percent} % na další Game Pass",
  passDiscountHint: "Odečte se při placení.",
  seePasses: "Zobrazit Game Pass",
  howTitle: "Jak získat XP",
  how: {
    game: "Zahraj si zápas",
    week: "Zahraj si i další týden",
    kudos: "Dostaň pochvalu (nejvýš {max} za zápas)",
    praise: "Pochval po zápase ostatní",
    guest: "Přiveď hosta (nejvýš {max} na zápas)",
    accomplishments: "Splň stupeň úspěchu",
  },
  levelsTitle: "Úrovně",
  accomplishments: "Úspěchy",
  names: {
    games: "Na hřišti",
    streak: "V zápalu hry",
    kudos: "Oblíbenec",
    met: "Dobrá parta",
    pitches: "Objevitel",
    guests: "Náborář",
  },
  goals: {
    games: { one: "Odehraj {n} zápas", few: "Odehraj {n} zápasy", many: "Odehraj {n} zápasů" },
    streak: { one: "Hraj {n} týden v řadě", few: "Hraj {n} týdny v řadě", many: "Hraj {n} týdnů v řadě" },
    kudos: { one: "Dostaň {n} pochvalu", few: "Dostaň {n} pochvaly", many: "Dostaň {n} pochval" },
    met: { one: "Zahraj si s {n} hráčem", few: "Zahraj si s {n} různými hráči", many: "Zahraj si s {n} různými hráči" },
    pitches: { one: "Hraj na {n} hřišti", few: "Hraj na {n} hřištích", many: "Hraj na {n} hřištích" },
    guests: { one: "Přiveď {n} hosta", few: "Přiveď {n} hosty", many: "Přiveď {n} hostů" },
  },
  complete: "Splněno",
  kudosTitle: "Pochvaly",
  kudosEmpty: "Zatím žádné. Po zápase tě můžou pochválit ti, se kterými hraješ.",
  kudosEmptyOther: "Zatím žádné.",
  kudos: {
    passing: "Skvělé přihrávky",
    finishing: "Přesné zakončení",
    defending: "Pevná obrana",
    goalkeeping: "Jisté ruce",
    workrate: "Nezastaví se",
    vibes: "Pohodová energie",
    setting: "Skvělá nahrávka",
    spiking: "Tvrdá smeč",
    blocking: "Silný blok",
    digging: "Vybere všechno",
    serving: "Ničivé podání",
    shooting: "Přesná střelba",
    rebounding: "Král doskoků",
  },
  give: {
    title: "Kdo vynikl?",
    body: "Klepni na hráče a vyber až {max} pochvaly. Uvidí, co dostal, ale ne od koho.",
    photo: "Fotka: {name}",
    failed: "Neuložilo se to. Zkus to znovu.",
    closed: "Pochvaly k tomuto zápasu už jsou uzavřené.",
    after: "Díky! Teď pochval ty, se kterými jsi hrál(a).",
    button: "Rozdat pochvaly",
    notNow: "Teď ne",
  },
  credits: "Tvoje kredity",
  creditsIn: "{city}",
  creditsUntil: "Platí do {date}",
  creditsPartUntil: "{credits} do {date}",
  noCredits: "Zatím žádné kredity",
};

const ru: ProgressWords = {
  levels: ["Новичок", "Игрок состава", "Основной состав", "Плеймейкер", "Капитан", "Звезда", "Легенда"],
  level: "Уровень {n}",
  xp: "{n} XP",
  toNextLevel: "{xp} XP до уровня «{level}»",
  topLevel: "У тебя высший уровень",
  nextReward: "Откроет: {reward}",
  rewards: {
    ring_sand: "песочная рамка вокруг фото",
    ring_terracotta: "терракотовая рамка вокруг фото",
    ring_gold: "золотая рамка вокруг фото",
    pass_discount: "скидка 10% на Game Pass",
  },
  freeGame: "Бесплатная игра",
  freeGameIn: "осталось {xp} XP",
  freeGameReady: { one: "У тебя {n} бесплатная игра", few: "У тебя {n} бесплатные игры", many: "У тебя {n} бесплатных игр" },
  claimHint: "Добавим к кредитам ({city}). Используй в течение 60 дней.",
  claim: "Забрать бесплатную игру",
  claiming: "Добавляем…",
  claimed: "Готово. Она в твоих кредитах ({city}).",
  claimFailed: "Не получилось. Попробуй ещё раз чуть позже.",
  passDiscount: "Скидка {percent}% на следующий Game Pass",
  passDiscountHint: "Вычтем при оплате.",
  seePasses: "Посмотреть Game Pass",
  howTitle: "Как получить XP",
  how: {
    game: "Сыграй в игре",
    week: "Сыграй и на следующей неделе",
    kudos: "Получи комплимент (до {max} за игру)",
    praise: "Похвали других после игры",
    guest: "Приведи гостя (до {max} на игру)",
    accomplishments: "Выполни ступень достижения",
  },
  levelsTitle: "Уровни",
  accomplishments: "Достижения",
  names: {
    games: "На поле",
    streak: "В ударе",
    kudos: "Любимец публики",
    met: "Хорошая компания",
    pitches: "Исследователь",
    guests: "Собиратель команды",
  },
  goals: {
    games: { one: "Сыграй {n} игру", few: "Сыграй {n} игры", many: "Сыграй {n} игр" },
    streak: { one: "Играй {n} неделю подряд", few: "Играй {n} недели подряд", many: "Играй {n} недель подряд" },
    kudos: { one: "Получи {n} комплимент", few: "Получи {n} комплимента", many: "Получи {n} комплиментов" },
    met: { one: "Сыграй с {n} игроком", few: "Сыграй с {n} разными игроками", many: "Сыграй с {n} разными игроками" },
    pitches: { one: "Сыграй на {n} площадке", few: "Сыграй на {n} площадках", many: "Сыграй на {n} площадках" },
    guests: { one: "Приведи {n} гостя", few: "Приведи {n} гостей", many: "Приведи {n} гостей" },
  },
  complete: "Выполнено",
  kudosTitle: "Комплименты",
  kudosEmpty: "Пока нет. После игры тебя могут похвалить те, с кем ты играешь.",
  kudosEmptyOther: "Пока нет.",
  kudos: {
    passing: "Отличный пас",
    finishing: "Точный удар",
    defending: "Надёжная защита",
    goalkeeping: "Надёжные руки",
    workrate: "Бегает без остановки",
    vibes: "Отличное настроение",
    setting: "Отличная передача",
    spiking: "Мощная атака",
    blocking: "Сильный блок",
    digging: "Достаёт всё",
    serving: "Убойная подача",
    shooting: "Меткий бросок",
    rebounding: "Все подборы",
  },
  give: {
    title: "Кто выделился?",
    body: "Нажми на игрока и выбери до {max} комплиментов. Он увидит их, но не узнает от кого.",
    photo: "Фото: {name}",
    failed: "Не сохранилось. Попробуй ещё раз.",
    closed: "Комплименты за эту игру уже закрыты.",
    after: "Спасибо! А теперь похвали тех, с кем ты играл(а).",
    button: "Сделать комплименты",
    notNow: "Не сейчас",
  },
  credits: "Твои кредиты",
  creditsIn: "{city}",
  creditsUntil: "Действуют до {date}",
  creditsPartUntil: "{credits} до {date}",
  noCredits: "Кредитов пока нет",
};

const uk: ProgressWords = {
  levels: ["Новачок", "Гравець складу", "Основний склад", "Плеймейкер", "Капітан", "Зірка", "Легенда"],
  level: "Рівень {n}",
  xp: "{n} XP",
  toNextLevel: "{xp} XP до рівня «{level}»",
  topLevel: "У тебе найвищий рівень",
  nextReward: "Відкриє: {reward}",
  rewards: {
    ring_sand: "піщана рамка навколо фото",
    ring_terracotta: "теракотова рамка навколо фото",
    ring_gold: "золота рамка навколо фото",
    pass_discount: "знижка 10% на Game Pass",
  },
  freeGame: "Безкоштовна гра",
  freeGameIn: "залишилось {xp} XP",
  freeGameReady: { one: "У тебе {n} безкоштовна гра", few: "У тебе {n} безкоштовні гри", many: "У тебе {n} безкоштовних ігор" },
  claimHint: "Додамо до кредитів ({city}). Використай протягом 60 днів.",
  claim: "Забрати безкоштовну гру",
  claiming: "Додаємо…",
  claimed: "Готово. Вона у твоїх кредитах ({city}).",
  claimFailed: "Не вийшло. Спробуй ще раз трохи згодом.",
  passDiscount: "Знижка {percent}% на наступний Game Pass",
  passDiscountHint: "Віднімемо під час оплати.",
  seePasses: "Переглянути Game Pass",
  howTitle: "Як отримати XP",
  how: {
    game: "Зіграй у грі",
    week: "Зіграй і наступного тижня",
    kudos: "Отримай комплімент (до {max} за гру)",
    praise: "Похвали інших після гри",
    guest: "Приведи гостя (до {max} на гру)",
    accomplishments: "Виконай сходинку досягнення",
  },
  levelsTitle: "Рівні",
  accomplishments: "Досягнення",
  names: {
    games: "На полі",
    streak: "В ударі",
    kudos: "Улюбленець публіки",
    met: "Гарна компанія",
    pitches: "Дослідник",
    guests: "Збирач команди",
  },
  goals: {
    games: { one: "Зіграй {n} гру", few: "Зіграй {n} гри", many: "Зіграй {n} ігор" },
    streak: { one: "Грай {n} тиждень поспіль", few: "Грай {n} тижні поспіль", many: "Грай {n} тижнів поспіль" },
    kudos: { one: "Отримай {n} комплімент", few: "Отримай {n} компліменти", many: "Отримай {n} компліментів" },
    met: { one: "Зіграй з {n} гравцем", few: "Зіграй з {n} різними гравцями", many: "Зіграй з {n} різними гравцями" },
    pitches: { one: "Зіграй на {n} майданчику", few: "Зіграй на {n} майданчиках", many: "Зіграй на {n} майданчиках" },
    guests: { one: "Приведи {n} гостя", few: "Приведи {n} гостей", many: "Приведи {n} гостей" },
  },
  complete: "Виконано",
  kudosTitle: "Компліменти",
  kudosEmpty: "Поки немає. Після гри тебе можуть похвалити ті, з ким ти граєш.",
  kudosEmptyOther: "Поки немає.",
  kudos: {
    passing: "Чудовий пас",
    finishing: "Точний удар",
    defending: "Надійний захист",
    goalkeeping: "Надійні руки",
    workrate: "Бігає без упину",
    vibes: "Чудовий настрій",
    setting: "Чудова передача",
    spiking: "Потужна атака",
    blocking: "Сильний блок",
    digging: "Дістає все",
    serving: "Вбивча подача",
    shooting: "Влучний кидок",
    rebounding: "Усі підбирання",
  },
  give: {
    title: "Хто вирізнився?",
    body: "Натисни на гравця й обери до {max} компліментів. Він побачить їх, але не дізнається від кого.",
    photo: "Фото: {name}",
    failed: "Не збереглося. Спробуй ще раз.",
    closed: "Компліменти за цю гру вже закриті.",
    after: "Дякуємо! А тепер похвали тих, з ким ти грав(ла).",
    button: "Зробити компліменти",
    notNow: "Не зараз",
  },
  credits: "Твої кредити",
  creditsIn: "{city}",
  creditsUntil: "Діють до {date}",
  creditsPartUntil: "{credits} до {date}",
  noCredits: "Кредитів поки немає",
};

const WORDS: Readonly<Record<Locale, ProgressWords>> = { en, cs, ru, uk };

export function progressWords(locale: Locale): ProgressWords {
  return WORDS[locale];
}
