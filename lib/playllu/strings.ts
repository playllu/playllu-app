import { cityMoney, creditPrice } from "@/lib/cities/money";
import type { DropdownOption } from "@/components/form/Dropdown";
import type { City } from "@/lib/cities/catalog";
import type { Locale } from "@/lib/i18n/locales";

/**
 * The words on the Playllu landing and city pages.
 *
 * English and Czech are from the founders' design and its translation. RUSSIAN
 * AND UKRAINIAN ARE DRAFTS: a native speaker reads them before go-live.
 *
 * `{prague}` and `{bangkok}` are what a game costs there (`lib/cities/money.ts`).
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
  allCities: string;
  photoBy: string;
  comingSoonBody: string;
  yourCity: string;
  yourCityHint: string;
  chooseCity: string;
  /** Beside the city buttons on the pass page. */
  passCityNote: string;
  /** The wallet of one city. */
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
    { title: "Pick a game", body: "Choose your city and see what's on this week: the time, the place, the level and who's already in." },
    { title: "Book your spot", body: "Pay by card or with a credit and you're in. Plans change? Cancel up to {hours} hours before and your credit comes back." },
    { title: "Show up and play", body: "Come alone or bring friends. Your organiser has the balls and bibs, makes the teams and gets the game going." },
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
    { q: "Can I come on my own?", a: "Yes, most people do. The organiser makes the teams on the day from everyone who booked. You can also bring friends: add them as guests when you book." },
    { q: "I'm a beginner. Can I play?", a: "Yes. Most games are open to every level. If a game is meant for a certain level, you'll see it on the game before you book." },
    { q: "How do the games work?", a: "Football is 5v5, 6v6 or 7v7 and usually lasts 90 minutes. Volleyball in Bangkok is two hours. With three teams, one rests while two play, and in football everyone takes a turn in goal." },
    { q: "How much does it cost?", a: "A game is usually {prague} in Prague and {bangkok} in Bangkok. You pay in the app by card, and in Bangkok also by PromptPay. With a Game Pass you buy 5 to 20 games at once and each one costs less." },
    { q: "What should I bring?", a: "Boots or trainers that suit the pitch, sports clothes and water. We bring the balls, the bibs and, for football, the goalkeeper gloves." },
    { q: "What if I can't make it?", a: "Cancel up to {hours} hours before the start and your credit comes back, ready for another game. After that the spot can't be refunded, but cancel anyway so someone else can play." },
    { q: "What if the game is cancelled?", a: "If too few people sign up or the weather is too bad, we cancel and email you. You get your credit back automatically, with 7 more days to use it. We refund in credits, not to your card." },
    { q: "What if the game is full?", a: "Join the waitlist. When a spot opens, everyone on the list gets an email, and the first one to book it plays." },
    { q: "Who can play?", a: "Anyone aged 18 or over, women and men, locals and expats. From 15 you can play with a parent's consent." },
    { q: "What do I get for playing often?", a: "XP for every game. It moves you up levels, unlocks a free game now and then, and gets you money off a Game Pass. You'll find it all in your profile." },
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
  allCities: "All cities",
  photoBy: "Photo",
  comingSoonBody: "We're getting ready to play here. Have a look at the cities that are live.",
  yourCity: "Your city",
  yourCityHint: "We open this city's games first. You can still look at any other city.",
  chooseCity: "Choose a city",
  passCityNote: "Credits work in the city where you buy them.",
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
    { title: "Vyber si zápas", body: "Zvol město a uvidíš, co se tento týden hraje: čas, místo, úroveň a kdo už jde." },
    { title: "Rezervuj si místo", body: "Zaplať kartou nebo kreditem a máš místo jisté. Změna plánů? Zruš účast nejpozději {hours} hodin předem a kredit se ti vrátí." },
    { title: "Přijď a hraj", body: "Přijď sám, sama nebo s kamarády. Organizátor má míče a rozlišováky, rozdělí týmy a rozjede hru." },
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
    { q: "Můžu přijít bez kamarádů?", a: "Ano, většina lidí chodí sama. Týmy rozdělí organizátor na místě ze všech přihlášených. Můžeš vzít i kamarády: přidej je při rezervaci jako hosty." },
    { q: "Jsem začátečník. Můžu hrát?", a: "Ano. Většina zápasů je pro všechny úrovně. Když je zápas pro určitou úroveň, uvidíš to u něj ještě před rezervací." },
    { q: "Jak zápasy probíhají?", a: "Fotbal se hraje 5v5, 6v6 nebo 7v7 a většinou trvá 90 minut. Volejbal v Bangkoku trvá dvě hodiny. Když jsou týmy tři, dva hrají a jeden odpočívá, a ve fotbale se v bráně střídáme." },
    { q: "Kolik to stojí?", a: "Zápas stojí většinou {prague} v Praze a {bangkok} v Bangkoku. Platíš v aplikaci kartou, v Bangkoku i přes PromptPay. S Game Passem koupíš 5 až 20 zápasů najednou a každý vyjde levněji." },
    { q: "Co si mám vzít s sebou?", a: "Kopačky nebo sportovní boty podle povrchu, sportovní oblečení a vodu. Míče, rozlišováky a na fotbal i brankářské rukavice máme my." },
    { q: "Co když nemůžu přijít?", a: "Zruš účast nejpozději {hours} hodin před začátkem a kredit se ti vrátí na další zápas. Později už ho vrátit nemůžeme, ale účast i tak zruš, ať si může zahrát někdo jiný." },
    { q: "Co když se zápas zruší?", a: "Když se přihlásí málo lidí nebo je moc špatné počasí, zápas zrušíme a pošleme ti e-mail. Kredit dostaneš automaticky zpátky a platí o 7 dní déle. Vracíme kredity, ne peníze na kartu." },
    { q: "Co když je zápas plný?", a: "Zapiš se na čekací listinu. Když se místo uvolní, dostanou všichni na listině e-mail a hraje ten, kdo si ho rezervuje první." },
    { q: "Kdo může hrát?", a: "Každý od 18 let, ženy i muži, místní i cizinci. Od 15 let můžeš hrát se souhlasem rodiče." },
    { q: "Co získám, když hraju často?", a: "Za každý zápas dostaneš XP. Posouvají tě na vyšší úrovně, občas ti odemknou zápas zdarma a získáš slevu na Game Pass. Všechno najdeš ve svém profilu." },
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
  allCities: "Všechna města",
  photoBy: "Foto",
  comingSoonBody: "Chystáme se tu hrát. Zatím se podívej na města, kde už hrajeme.",
  yourCity: "Tvoje město",
  yourCityHint: "Zápasy z tohoto města otevřeme jako první. Na ostatní města se můžeš podívat kdykoli.",
  chooseCity: "Vyber město",
  passCityNote: "Kredity platí ve městě, kde je koupíš.",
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
    { title: "Выбери игру", body: "Выбери город и посмотри, что идёт на этой неделе: время, место, уровень и кто уже записан." },
    { title: "Забронируй место", body: "Оплати картой или кредитом, и место твоё. Планы изменились? Отмени не позднее чем за {hours} ч, и кредит вернётся." },
    { title: "Приходи и играй", body: "Приходи один, одна или с друзьями. У организатора есть мячи и манишки, он разделит команды и начнёт игру." },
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
    { q: "Можно прийти одному?", a: "Да, большинство так и делает. Организатор делит на команды всех, кто записался. Можно привести друзей: добавь их как гостей при бронировании." },
    { q: "Я новичок. Можно играть?", a: "Да. Большинство игр открыты для любого уровня. Если игра для определённого уровня, это видно на её странице до бронирования." },
    { q: "Как проходят игры?", a: "Футбол: 5v5, 6v6 или 7v7, обычно 90 минут. Волейбол в Бангкоке идёт два часа. Если команд три, две играют, одна отдыхает, а в футболе на воротах стоят по очереди." },
    { q: "Сколько это стоит?", a: "Игра обычно стоит {prague} в Праге и {bangkok} в Бангкоке. Оплата в приложении картой, в Бангкоке также через PromptPay. С Game Pass ты покупаешь сразу от 5 до 20 игр, и каждая выходит дешевле." },
    { q: "Что взять с собой?", a: "Бутсы или кроссовки под покрытие, спортивную одежду и воду. Мячи, манишки и вратарские перчатки для футбола есть у нас." },
    { q: "А если я не смогу прийти?", a: "Отмени не позднее чем за {hours} ч до начала, и кредит вернётся на другую игру. Позже вернуть его нельзя, но всё равно отмени, чтобы сыграл кто-то другой." },
    { q: "А если игру отменят?", a: "Если записалось мало людей или погода слишком плохая, мы отменим игру и пришлём письмо. Кредит вернётся автоматически, и у него будет ещё 7 дней. Мы возвращаем кредиты, а не деньги на карту." },
    { q: "А если мест нет?", a: "Запишись в лист ожидания. Когда место освободится, все в списке получат письмо, и сыграет тот, кто забронирует первым." },
    { q: "Кто может играть?", a: "Все от 18 лет, женщины и мужчины, местные и приезжие. С 15 лет можно играть с согласия родителя." },
    { q: "Что я получу, если играю часто?", a: "XP за каждую игру. Они поднимают твой уровень, иногда открывают бесплатную игру и дают скидку на Game Pass. Всё это есть в твоём профиле." },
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
  allCities: "Все города",
  photoBy: "Фото",
  comingSoonBody: "Мы готовимся играть здесь. А пока посмотри города, где уже играем.",
  yourCity: "Твой город",
  yourCityHint: "Сначала мы открываем игры этого города. Остальные города можно смотреть в любое время.",
  chooseCity: "Выбери город",
  passCityNote: "Кредиты действуют в том городе, где куплены.",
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
    { title: "Обери гру", body: "Обери місто й подивись, що відбувається цього тижня: час, місце, рівень і хто вже записаний." },
    { title: "Забронюй місце", body: "Сплати карткою або кредитом, і місце твоє. Плани змінилися? Скасуй не пізніше ніж за {hours} год, і кредит повернеться." },
    { title: "Приходь і грай", body: "Приходь сам, сама або з друзями. В організатора є м'ячі та манішки, він поділить команди й почне гру." },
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
    { q: "Можна прийти самому?", a: "Так, більшість так і робить. Організатор ділить на команди всіх, хто записався. Можна привести друзів: додай їх як гостей під час бронювання." },
    { q: "Я новачок. Можна грати?", a: "Так. Більшість ігор відкриті для будь-якого рівня. Якщо гра для певного рівня, це видно на її сторінці ще до бронювання." },
    { q: "Як проходять ігри?", a: "Футбол: 5v5, 6v6 або 7v7, зазвичай 90 хвилин. Волейбол у Бангкоку триває дві години. Якщо команд три, дві грають, одна відпочиває, а у футболі на воротах стоять по черзі." },
    { q: "Скільки це коштує?", a: "Гра зазвичай коштує {prague} у Празі та {bangkok} у Бангкоку. Оплата в застосунку карткою, у Бангкоку також через PromptPay. З Game Pass ти купуєш одразу від 5 до 20 ігор, і кожна виходить дешевше." },
    { q: "Що взяти з собою?", a: "Бутси або кросівки під покриття, спортивний одяг і воду. М'ячі, манішки та воротарські рукавиці для футболу є в нас." },
    { q: "А якщо я не зможу прийти?", a: "Скасуй не пізніше ніж за {hours} год до початку, і кредит повернеться на іншу гру. Пізніше повернути його не можна, але все одно скасуй, щоб зіграв хтось інший." },
    { q: "А якщо гру скасують?", a: "Якщо записалося мало людей або погода надто погана, ми скасуємо гру й надішлемо лист. Кредит повернеться автоматично, і в нього буде ще 7 днів. Ми повертаємо кредити, а не гроші на картку." },
    { q: "А якщо місць немає?", a: "Запишись у список очікування. Коли місце звільниться, усі в списку отримають лист, і зіграє той, хто забронює першим." },
    { q: "Хто може грати?", a: "Усі від 18 років, жінки й чоловіки, місцеві та приїжджі. З 15 років можна грати за згодою батьків." },
    { q: "Що я отримаю, якщо граю часто?", a: "XP за кожну гру. Вони піднімають твій рівень, інколи відкривають безкоштовну гру й дають знижку на Game Pass. Усе це є у твоєму профілі." },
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
  allCities: "Усі міста",
  photoBy: "Фото",
  comingSoonBody: "Ми готуємося грати тут. А поки подивися міста, де вже граємо.",
  yourCity: "Твоє місто",
  yourCityHint: "Спочатку ми відкриваємо ігри цього міста. Інші міста можна переглядати будь-коли.",
  chooseCity: "Обери місто",
  passCityNote: "Кредити діють у тому місті, де куплені.",
  cityNames: { prague: "Прага", zurich: "Цюрих", bangkok: "Бангкок", "ho-chi-minh-city": "Хошимін" },
};

const TABLES: Record<Locale, PlaylluStrings> = { en, cs, ru, uk };

/** The table for one language, with the refund cut-off written into it. */
export function playlluStrings(locale: Locale, refundCutoffHours: number): PlaylluStrings {
  const table = TABLES[locale];
  const price = (city: string) => `${creditPrice(city)} ${cityMoney(city).currency}`;
  const fill = (text: string) =>
    text.replaceAll("{hours}", String(refundCutoffHours)).replace("{prague}", price("prague")).replace("{bangkok}", price("bangkok"));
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
