import type { DropdownOption } from "@/components/form/Dropdown";
import type { City } from "@/lib/cities/catalog";
import type { Locale } from "@/lib/i18n/locales";

/**
 * The words on the Playllu landing and city pages.
 *
 * English and Czech are from the founders' design and its translation. RUSSIAN
 * AND UKRAINIAN ARE DRAFTS: a native speaker reads them before go-live.
 *
 * `{hours}` is the refund cut-off the database enforces, never a typed number,
 * so the page cannot promise a rule the app does not keep.
 */
export interface PlaylluStrings {
  heroLine1: string;
  heroLine2: string;
  heroAccent: string;
  playersHint: string;
  reviewsTitle: string;
  playNow: string;
  formats: string;
  formatsHint: string;
  levels: string;
  levelsHint: string;
  howTitle: string;
  steps: ReadonlyArray<{ title: string; body: string }>;
  everyGame: string;
  included: readonly string[];
  citiesTitle: string;
  citiesHint: string;
  live: string;
  comingSoon: string;
  nearYou: string;
  seeGames: string;
  football: string;
  volleyball: string;
  basketball: string;
  crewTitle: string;
  crewHint: string;
  statsTitle1: string;
  statsTitle2: string;
  statsBody: string;
  faqTitle: string;
  faqs: ReadonlyArray<{ q: string; a: string }>;
  partnerTitle1: string;
  partnerTitle2: string;
  partnerPoints: readonly string[];
  partnerOrganiser: string;
  partnerManager: string;
  partnerBrand: string;
  closing: string;
  allCities: string;
  photoBy: string;
  comingSoonBody: string;
  yourCity: string;
  yourCityHint: string;
  chooseCity: string;
  /** Beside the city buttons on the pass page. */
  passCityNote: string;
  /** The wallet of one city. */
  creditsIn: string;
  cityNames: Readonly<Record<string, string>>;
}

const en: PlaylluStrings = {
  heroLine1: "Play football",
  heroLine2: "anywhere,",
  heroAccent: "anytime.",
  playersHint: "players in our communities",
  reviewsTitle: "From the players",
  playNow: "Play now",
  formats: "5v5–7v7",
  formatsHint: "formats to choose from",
  levels: "All levels",
  levelsHint: "beginner to expert",
  howTitle: "How it works",
  steps: [
    { title: "Choose a game", body: "Pick your city, then a time, a format (5v5 up to 7v7) and a level that suit you." },
    { title: "Book and pay in the app", body: "Your spot is held the moment you pay. Plans change? Cancel up to {hours} hours before kick-off." },
    { title: "Turn up and play", body: "Your organiser meets you at the pitch with balls and bibs. Come alone or bring a friend." },
  ],
  everyGame: "At every game",
  included: ["An organiser on the pitch", "Balls and bibs provided", "Beginner to expert", "Expats and locals"],
  citiesTitle: "Find a game",
  citiesHint: "Choose your city to see this week's games.",
  live: "Live",
  comingSoon: "Coming soon",
  nearYou: "Near you",
  seeGames: "See games",
  football: "Football",
  volleyball: "Volleyball",
  basketball: "Basketball",
  crewTitle: "The Prague crew",
  crewHint: "After an indoor game in Prague",
  statsTitle1: "Every game,",
  statsTitle2: "in numbers.",
  statsBody: "Your profile updates after every game you play. See your passing, possession and highlights, and watch your game change over the season.",
  faqTitle: "FAQ",
  faqs: [
    { q: "Do I need a team?", a: "No. Book a spot for yourself, or bring a friend. Teams are made on the day from everyone who booked." },
    { q: "I'm a beginner. Can I play?", a: "Yes. Games are open to every level, from first-timers to experienced players. You set your level when you sign up." },
    { q: "Which formats do you play?", a: "5v5, 6v6 and 7v7, depending on the game and the pitch. The format is shown on every game before you book." },
    { q: "What's provided?", a: "Every game has an organiser on the pitch, and balls and bibs are provided. Just bring boots for the surface and some water." },
    { q: "Who plays?", a: "Expats and locals. In Prague there are games in Czech and English, and games for the Ukrainian and Russian-speaking community." },
    { q: "How do I pay?", a: "In the app: by card, and in Bangkok also by PromptPay. A Game Pass of 5 to 20 games brings the price per game down." },
    { q: "What if I can't make it?", a: "Cancel up to {hours} hours before kick-off to get your credit back. If a game doesn't fill, we cancel it and give your credit back automatically." },
  ],
  partnerTitle1: "Partner",
  partnerTitle2: "with us.",
  partnerPoints: [
    "Players find your games in the app",
    "Bookings and payments handled for you",
    "Bring pickup football to a new city",
    "Put your brand in front of players every week",
  ],
  partnerOrganiser: "Become an organiser",
  partnerManager: "Become a City Manager",
  partnerBrand: "Partner with us",
  closing: "See you on the pitch.",
  allCities: "All cities",
  photoBy: "Photo",
  comingSoonBody: "We're getting ready to play here. Have a look at the cities that are live.",
  yourCity: "Your city",
  yourCityHint: "We open this city's games first. You can still look at any other city.",
  chooseCity: "Choose a city",
  passCityNote: "Credits work in the city where you buy them.",
  creditsIn: "Credits for {city}",
  cityNames: { prague: "Prague", zurich: "Zurich", bangkok: "Bangkok", "ho-chi-minh-city": "Ho Chi Minh City" },
};

const cs: PlaylluStrings = {
  heroLine1: "Hraj fotbal",
  heroLine2: "kdekoli,",
  heroAccent: "kdykoli.",
  playersHint: "hráčů v našich komunitách",
  reviewsTitle: "Co říkají hráči",
  playNow: "Chci hrát",
  formats: "5v5–7v7",
  formatsHint: "formáty na výběr",
  levels: "Všechny úrovně",
  levelsHint: "od začátečníků po experty",
  howTitle: "Jak to funguje",
  steps: [
    { title: "Vyber si zápas", body: "Zvol město a pak čas, formát (5v5 až 7v7) a úroveň, které ti sedí." },
    { title: "Rezervuj a zaplať v aplikaci", body: "Místo je tvoje hned po zaplacení. Změna plánů? Zruš účast nejpozději {hours} hodin před výkopem." },
    { title: "Přijď a hraj", body: "Organizátor na tebe čeká na hřišti s míči a rozlišováky. Přijď sám, nebo vezmi kamaráda." },
  ],
  everyGame: "Na každém zápase",
  included: ["Organizátor na hřišti", "Míče a rozlišováky zajištěné", "Od začátečníků po experty", "Cizinci i místní"],
  citiesTitle: "Najdi si zápas",
  citiesHint: "Vyber město a uvidíš zápasy na tento týden.",
  live: "Hrajeme",
  comingSoon: "Už brzy",
  nearYou: "Ve tvém okolí",
  seeGames: "Zobrazit zápasy",
  football: "Fotbal",
  volleyball: "Volejbal",
  basketball: "Basketbal",
  crewTitle: "Pražská parta",
  crewHint: "Po zápase v pražské hale",
  statsTitle1: "Každý zápas",
  statsTitle2: "v číslech.",
  statsBody: "Tvůj profil se po každém zápase aktualizuje. Uvidíš své přihrávky, držení míče i nejlepší momenty a jak se tvoje hra během sezony mění.",
  faqTitle: "Časté dotazy",
  faqs: [
    { q: "Potřebuju tým?", a: "Ne. Rezervuj si místo pro sebe, nebo vezmi kamaráda. Týmy se skládají na místě ze všech přihlášených." },
    { q: "Jsem začátečník. Můžu hrát?", a: "Ano. Zápasy jsou pro všechny úrovně, od úplných začátečníků po zkušené hráče. Úroveň si nastavíš při registraci." },
    { q: "Jaké formáty hrajete?", a: "5v5, 6v6 a 7v7 podle zápasu a hřiště. Formát vidíš u každého zápasu ještě před rezervací." },
    { q: "Co je zajištěné?", a: "Na každém zápase je organizátor, míče a rozlišováky. Vezmi si jen boty na daný povrch a vodu." },
    { q: "Kdo hraje?", a: "Cizinci i místní. V Praze jsou zápasy v češtině a angličtině a také zápasy pro ukrajinsky a rusky mluvící komunitu." },
    { q: "Jak zaplatím?", a: "V aplikaci: kartou a v Bangkoku i přes PromptPay. S Game Passem na 5 až 20 zápasů vyjde jeden zápas levněji." },
    { q: "Co když nemůžu přijít?", a: "Zruš účast nejpozději {hours} hodin před výkopem a kredit se ti vrátí. Když se zápas nenaplní, zrušíme ho a kredit ti vrátíme automaticky." },
  ],
  partnerTitle1: "Staň se",
  partnerTitle2: "partnerem.",
  partnerPoints: [
    "Hráči najdou tvoje zápasy v aplikaci",
    "Rezervace a platby vyřešíme za tebe",
    "Přines fotbal do nového města",
    "Ukaž svou značku hráčům každý týden",
  ],
  partnerOrganiser: "Stát se organizátorem",
  partnerManager: "Stát se City Managerem",
  partnerBrand: "Navázat spolupráci",
  closing: "Uvidíme se na hřišti.",
  allCities: "Všechna města",
  photoBy: "Foto",
  comingSoonBody: "Chystáme se tu hrát. Zatím se podívej na města, kde už hrajeme.",
  yourCity: "Tvoje město",
  yourCityHint: "Zápasy z tohoto města otevřeme jako první. Na ostatní města se můžeš podívat kdykoli.",
  chooseCity: "Vyber město",
  passCityNote: "Kredity platí ve městě, kde je koupíš.",
  creditsIn: "Kredity: {city}",
  cityNames: { prague: "Praha", zurich: "Curych", bangkok: "Bangkok", "ho-chi-minh-city": "Ho Či Minovo Město" },
};

const ru: PlaylluStrings = {
  heroLine1: "Играй в футбол",
  heroLine2: "где угодно,",
  heroAccent: "когда угодно.",
  playersHint: "игроков в наших сообществах",
  reviewsTitle: "Что говорят игроки",
  playNow: "Играть",
  formats: "5v5–7v7",
  formatsHint: "форматы на выбор",
  levels: "Любой уровень",
  levelsHint: "от новичка до эксперта",
  howTitle: "Как это работает",
  steps: [
    { title: "Выбери игру", body: "Выбери город, затем время, формат (от 5v5 до 7v7) и подходящий уровень." },
    { title: "Забронируй и оплати в приложении", body: "Место закреплено за тобой сразу после оплаты. Планы изменились? Отмени не позднее чем за {hours} ч до начала." },
    { title: "Приходи и играй", body: "Организатор встретит тебя на поле с мячами и манишками. Приходи один или с другом." },
  ],
  everyGame: "На каждой игре",
  included: ["Организатор на поле", "Мячи и манишки", "От новичка до эксперта", "Экспаты и местные"],
  citiesTitle: "Найди игру",
  citiesHint: "Выбери город и посмотри игры на этой неделе.",
  live: "Играем",
  comingSoon: "Скоро",
  nearYou: "Рядом с тобой",
  seeGames: "Смотреть игры",
  football: "Футбол",
  volleyball: "Волейбол",
  basketball: "Баскетбол",
  crewTitle: "Команда Праги",
  crewHint: "После игры в пражском манеже",
  statsTitle1: "Каждая игра",
  statsTitle2: "в цифрах.",
  statsBody: "Профиль обновляется после каждой игры. Смотри свои передачи, владение и лучшие моменты и следи, как меняется твоя игра за сезон.",
  faqTitle: "Вопросы",
  faqs: [
    { q: "Нужна ли команда?", a: "Нет. Забронируй место для себя или приведи друга. Команды собираем на месте из всех, кто записался." },
    { q: "Я новичок. Можно играть?", a: "Да. Игры открыты для любого уровня. Свой уровень ты указываешь при регистрации." },
    { q: "Какие форматы?", a: "5v5, 6v6 и 7v7, в зависимости от игры и поля. Формат указан у каждой игры до бронирования." },
    { q: "Что предоставляется?", a: "На каждой игре есть организатор, мячи и манишки. Возьми обувь для покрытия и воду." },
    { q: "Кто играет?", a: "Экспаты и местные. В Праге есть игры на чешском и английском, а также игры для украинско- и русскоязычного сообщества." },
    { q: "Как оплатить?", a: "В приложении: картой, а в Бангкоке ещё и через PromptPay. С Game Pass на 5–20 игр одна игра выходит дешевле." },
    { q: "А если я не смогу прийти?", a: "Отмени не позднее чем за {hours} ч до начала, и кредит вернётся. Если игра не наберётся, мы отменим её и вернём кредит автоматически." },
  ],
  partnerTitle1: "Стань",
  partnerTitle2: "партнёром.",
  partnerPoints: [
    "Игроки найдут твои игры в приложении",
    "Бронирования и оплату берём на себя",
    "Открой футбол в новом городе",
    "Покажи свой бренд игрокам каждую неделю",
  ],
  partnerOrganiser: "Стать организатором",
  partnerManager: "Стать City Manager",
  partnerBrand: "Предложить партнёрство",
  closing: "Увидимся на поле.",
  allCities: "Все города",
  photoBy: "Фото",
  comingSoonBody: "Мы готовимся играть здесь. А пока посмотри города, где уже играем.",
  yourCity: "Твой город",
  yourCityHint: "Сначала мы открываем игры этого города. Остальные города можно смотреть в любое время.",
  chooseCity: "Выбери город",
  passCityNote: "Кредиты действуют в том городе, где куплены.",
  creditsIn: "Кредиты: {city}",
  cityNames: { prague: "Прага", zurich: "Цюрих", bangkok: "Бангкок", "ho-chi-minh-city": "Хошимин" },
};

const uk: PlaylluStrings = {
  heroLine1: "Грай у футбол",
  heroLine2: "де завгодно,",
  heroAccent: "коли завгодно.",
  playersHint: "гравців у наших спільнотах",
  reviewsTitle: "Що кажуть гравці",
  playNow: "Грати",
  formats: "5v5–7v7",
  formatsHint: "формати на вибір",
  levels: "Будь-який рівень",
  levelsHint: "від новачка до експерта",
  howTitle: "Як це працює",
  steps: [
    { title: "Обери гру", body: "Обери місто, потім час, формат (від 5v5 до 7v7) і рівень, що тобі підходить." },
    { title: "Забронюй і сплати в застосунку", body: "Місце твоє одразу після оплати. Плани змінилися? Скасуй не пізніше ніж за {hours} год до початку." },
    { title: "Приходь і грай", body: "Організатор зустріне тебе на полі з м'ячами та манішками. Приходь сам або з другом." },
  ],
  everyGame: "На кожній грі",
  included: ["Організатор на полі", "М'ячі та манішки", "Від новачка до експерта", "Експати та місцеві"],
  citiesTitle: "Знайди гру",
  citiesHint: "Обери місто й подивися ігри на цьому тижні.",
  live: "Граємо",
  comingSoon: "Незабаром",
  nearYou: "Поруч із тобою",
  seeGames: "Дивитися ігри",
  football: "Футбол",
  volleyball: "Волейбол",
  basketball: "Баскетбол",
  crewTitle: "Команда Праги",
  crewHint: "Після гри в празькому манежі",
  statsTitle1: "Кожна гра",
  statsTitle2: "в цифрах.",
  statsBody: "Профіль оновлюється після кожної гри. Дивися свої передачі, володіння та найкращі моменти й стеж, як змінюється твоя гра за сезон.",
  faqTitle: "Запитання",
  faqs: [
    { q: "Чи потрібна команда?", a: "Ні. Забронюй місце для себе або приведи друга. Команди складаємо на місці з усіх, хто записався." },
    { q: "Я новачок. Можна грати?", a: "Так. Ігри відкриті для будь-якого рівня. Свій рівень ти вказуєш під час реєстрації." },
    { q: "Які формати?", a: "5v5, 6v6 і 7v7, залежно від гри та поля. Формат указано біля кожної гри до бронювання." },
    { q: "Що надається?", a: "На кожній грі є організатор, м'ячі та манішки. Візьми взуття для покриття та воду." },
    { q: "Хто грає?", a: "Експати та місцеві. У Празі є ігри чеською та англійською, а також ігри для україно- та російськомовної спільноти." },
    { q: "Як сплатити?", a: "У застосунку: карткою, а в Бангкоку ще й через PromptPay. З Game Pass на 5–20 ігор одна гра виходить дешевше." },
    { q: "А якщо я не зможу прийти?", a: "Скасуй не пізніше ніж за {hours} год до початку, і кредит повернеться. Якщо гра не набереться, ми скасуємо її та повернемо кредит автоматично." },
  ],
  partnerTitle1: "Стань",
  partnerTitle2: "партнером.",
  partnerPoints: [
    "Гравці знайдуть твої ігри в застосунку",
    "Бронювання та оплату беремо на себе",
    "Відкрий футбол у новому місті",
    "Покажи свій бренд гравцям щотижня",
  ],
  partnerOrganiser: "Стати організатором",
  partnerManager: "Стати City Manager",
  partnerBrand: "Запропонувати партнерство",
  closing: "Побачимося на полі.",
  allCities: "Усі міста",
  photoBy: "Фото",
  comingSoonBody: "Ми готуємося грати тут. А поки подивися міста, де вже граємо.",
  yourCity: "Твоє місто",
  yourCityHint: "Спочатку ми відкриваємо ігри цього міста. Інші міста можна переглядати будь-коли.",
  chooseCity: "Обери місто",
  passCityNote: "Кредити діють у тому місті, де куплені.",
  creditsIn: "Кредити: {city}",
  cityNames: { prague: "Прага", zurich: "Цюрих", bangkok: "Бангкок", "ho-chi-minh-city": "Хошимін" },
};

const TABLES: Record<Locale, PlaylluStrings> = { en, cs, ru, uk };

/** The table for one language, with the refund cut-off written into it. */
export function playlluStrings(locale: Locale, refundCutoffHours: number): PlaylluStrings {
  const table = TABLES[locale];
  const fill = (text: string) => text.replaceAll("{hours}", String(refundCutoffHours));
  return {
    ...table,
    steps: table.steps.map((step) => ({ ...step, body: fill(step.body) })),
    faqs: table.faqs.map((faq) => ({ ...faq, a: fill(faq.a) })),
  };
}

/** What a city's name and sports are called: the little of this table that a form in the browser needs. */
export type CityWords = Pick<
  PlaylluStrings,
  "football" | "volleyball" | "basketball" | "comingSoon" | "chooseCity" | "cityNames"
>;

export function cityWords(t: PlaylluStrings): CityWords {
  const { football, volleyball, basketball, comingSoon, chooseCity, cityNames } = t;
  return { football, volleyball, basketball, comingSoon, chooseCity, cityNames };
}

/** A city's name in the reader's language; a new city shows the name on its row. */
export function cityName(t: Pick<CityWords, "cityNames">, city: { slug: string; name: string }): string {
  return t.cityNames[city.slug] ?? city.name;
}

/** The cities in a dropdown, the ones that are only announced marked as such. */
export function cityOptions(cities: readonly City[], t: CityWords): DropdownOption[] {
  return cities.map((city) => ({
    value: city.slug,
    label: cityName(t, city),
    flag: city.countryCode,
    note: city.status === "live" ? undefined : t.comingSoon.toLocaleLowerCase(),
  }));
}
