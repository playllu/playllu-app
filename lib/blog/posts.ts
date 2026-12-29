/**
 * The blog's articles, newest first, from the design of 29 December 2026.
 *
 * A NEW ARTICLE IS A NEW ENTRY HERE: its page, its card, the topic filter, the
 * landing page's row and the sitemap all follow. Pictures live in
 * `public/playllu`. The text is English in every language of the app.
 */
export type BlogTopic = "guides" | "community" | "tips" | "venues";

export type BlogBlock =
  | { kind: "text"; text: string }
  | { kind: "heading"; text: string }
  | { kind: "list"; items: readonly string[] };

export interface BlogPost {
  slug: string;
  topic: BlogTopic;
  /** The day it was published, `2026-12-18`. */
  date: string;
  minutes: number;
  title: string;
  excerpt: string;
  image: string;
  /** Where to look when the picture is cropped. */
  imagePosition: string;
  body: readonly BlogBlock[];
}

export const BLOG_TOPICS: readonly BlogTopic[] = ["community", "guides", "tips", "venues"];

export const BLOG_POSTS: readonly BlogPost[] = [
  {
    slug: "pickup-football-in-prague",
    topic: "guides",
    date: "2026-12-18",
    minutes: 5,
    title: "Pickup football in Prague: how to find a game this week",
    excerpt: "New to the city or just without a team? Here is how pickup football works in Prague, where people play and how to book a spot in two minutes.",
    image: "/playllu/city-prague.webp",
    imagePosition: "35% 50%",
    body: [
      { kind: "text", text: "Prague has a big football scene, but if you are new in town or your old team has split up, finding a regular game is harder than it should be. Pickup football fixes that: you book a single spot, turn up, and get put into balanced teams with other players." },
      { kind: "heading", text: "Where pickup games happen" },
      { kind: "text", text: "Most games run on 5v5 and 7v7 pitches across the city. In winter that means heated domes like ŽŠ Botičská and Gutovka, and in summer the outdoor cages and artificial pitches come back into play." },
      { kind: "heading", text: "How to join a game" },
      { kind: "text", text: "Pick a city, choose a day and a format, and claim your spot. You pay for one spot only, bibs and balls are provided, and the organiser sorts the teams. If a game is full, join the waitlist and you will be messaged the moment a spot opens." },
      { kind: "text", text: "Most players come back every week. Before long you will know half the lineup by name." },
    ],
  },
  {
    slug: "playllu-is-coming-to-zurich",
    topic: "community",
    date: "2026-12-16",
    minutes: 3,
    title: "Playllu is coming to Zurich",
    excerpt: "Our first games in Switzerland start this winter. Here is what to expect from pickup football in Zurich and how to get in early.",
    image: "/playllu/city-zurich.webp",
    imagePosition: "50% 40%",
    body: [
      { kind: "text", text: "After Prague, Zurich is the next city where you can book a Playllu game. The format stays the same: small-sided games, balanced teams and a friendly crowd of locals and expats." },
      { kind: "heading", text: "What is the plan" },
      { kind: "text", text: "We are starting with one 7v7 game a week and adding more as the community grows. Games are in English and German, and every level is welcome." },
      { kind: "text", text: "Join the Zurich WhatsApp group to hear about new games first, and bring a friend to your first one." },
    ],
  },
  {
    slug: "winter-football-at-zs-boticska",
    topic: "venues",
    date: "2026-12-12",
    minutes: 4,
    title: "Inside the dome: winter football at ŽŠ Botičská",
    excerpt: "Cold outside, 5v5 inside. A look at one of our favourite winter pitches in Prague and why players keep coming back.",
    image: "/playllu/venue-dome.webp",
    imagePosition: "50% 60%",
    body: [
      { kind: "text", text: "When the temperature drops, the inflatable dome at ŽŠ Botičská becomes one of the busiest pitches in Prague. The turf is fast, the lights are bright and the walls keep the ball in play." },
      { kind: "heading", text: "Good to know" },
      { kind: "text", text: "Arrive ten minutes before kick-off, wear turf or indoor shoes, and bring a dark and a light shirt. Changing rooms are on site." },
      { kind: "text", text: "Games here are 5v5 and usually fill up fast, so book early in the week." },
    ],
  },
  {
    slug: "your-first-pickup-game",
    topic: "tips",
    date: "2026-12-08",
    minutes: 4,
    title: "Your first pickup game: 7 tips so you fit right in",
    excerpt: "Nervous about playing with strangers? You will not be after reading this. Simple tips from players who have been there.",
    image: "/playllu/crew-prague.webp",
    imagePosition: "50% 60%",
    body: [
      { kind: "text", text: "Everyone was new once. Pickup football is built for people who turn up on their own, so you will not be the only one." },
      { kind: "heading", text: "The short list" },
      {
        kind: "list",
        items: [
          "Arrive ten minutes early.",
          "Say hi to the organiser.",
          "Bring water.",
          "Pass more than you dribble in the first game.",
          "Call for the ball in English.",
          "Rotate in goal when it is your turn.",
          "Stay for the group photo.",
        ],
      },
      { kind: "text", text: "That is it. Most people book their second game before they have left the pitch." },
    ],
  },
  {
    slug: "5v5-or-7v7",
    topic: "tips",
    date: "2026-12-02",
    minutes: 3,
    title: "5v5 or 7v7: which format suits you?",
    excerpt: "Smaller pitch, more touches, or more space and more structure? A quick guide to choosing your format.",
    image: "/playllu/pitch-aerial.webp",
    imagePosition: "50% 50%",
    body: [
      { kind: "text", text: "5v5 is fast. You touch the ball all the time, there is no hiding, and you will be tired after an hour. It is great for fitness and for getting better on the ball." },
      { kind: "text", text: "7v7 gives you more space, more passing options and a bit more tactics. If you used to play 11-a-side, it will feel familiar." },
      { kind: "text", text: "Not sure? Try both. You can filter games by format on every city page." },
    ],
  },
  {
    slug: "community-recap-november-2026",
    topic: "community",
    date: "2026-11-28",
    minutes: 3,
    title: "Community recap: a busy month on the pitch",
    excerpt: "New players, new pitches and plenty of late goals. Here is what happened in the Playllu community this month.",
    image: "/playllu/social-evening.webp",
    imagePosition: "50% 60%",
    body: [
      { kind: "text", text: "This month we welcomed a wave of first-timers, moved our evening games into the winter domes and saw a lot of familiar faces become weekly regulars." },
      { kind: "heading", text: "Thank you, organisers" },
      { kind: "text", text: "None of this works without the people who open the pitch, bring the bibs and keep the teams fair. If you want to run a game yourself, get in touch through the Partner with us page." },
      { kind: "text", text: "See you on the pitch next week." },
    ],
  },
  {
    slug: "gutovka-cage-pitch",
    topic: "venues",
    date: "2026-11-22",
    minutes: 3,
    title: "Gutovka: Prague’s favourite cage pitch",
    excerpt: "Fenced in, floodlit and right next to the city. Why Gutovka is a pickup classic all year round.",
    image: "/playllu/venue-gutovka.webp",
    imagePosition: "50% 68%",
    body: [
      { kind: "text", text: "Gutovka is the kind of pitch pickup football was made for: a fenced 5v5 cage, good turf and floodlights for evening games." },
      { kind: "text", text: "In the colder months the games move under the dome, so the Sunday sessions keep going all winter." },
      { kind: "text", text: "Getting there is easy by tram. Bring water and turf shoes." },
    ],
  },
];

export function isBlogTopic(value: unknown): value is BlogTopic {
  return typeof value === "string" && (BLOG_TOPICS as readonly string[]).includes(value);
}

export function postsAbout(topic: BlogTopic | null): readonly BlogPost[] {
  return topic ? BLOG_POSTS.filter((post) => post.topic === topic) : BLOG_POSTS;
}

export function findPost(slug: string): BlogPost | null {
  return BLOG_POSTS.find((post) => post.slug === slug) ?? null;
}

/** The three articles the landing page shows. */
const FEATURED = ["pickup-football-in-prague", "playllu-is-coming-to-zurich", "your-first-pickup-game"];

export function featuredPosts(): readonly BlogPost[] {
  return FEATURED.flatMap((slug) => findPost(slug) ?? []);
}

/** What to read after an article: the same topic first, then the newest. */
export function readNext(post: BlogPost, count = 2): readonly BlogPost[] {
  const others = BLOG_POSTS.filter((other) => other.slug !== post.slug);
  return [
    ...others.filter((other) => other.topic === post.topic),
    ...others.filter((other) => other.topic !== post.topic),
  ].slice(0, count);
}
