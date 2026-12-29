import { Arrow } from "@/components/playllu/Arrow";
import { SocialIcon } from "@/components/playllu/SocialIcon";
import { communityLinks } from "@/lib/cities/community";
import { getStrings } from "@/lib/i18n/server";
import { getPlaylluWords } from "@/lib/playllu/server";

/** Where this city's players talk between games. Nothing for a city without a group. */
export async function CommunityLinks({ city = "prague" }: { city?: string }) {
  const [t, words] = await Promise.all([getStrings(), getPlaylluWords()]);
  const links = communityLinks(city, t);
  if (links.length === 0) return null;
  return (
    <section data-testid="community-links" className="mt-14">
      <h2 className="m-0 font-display text-[clamp(32px,5vw,40px)] leading-[0.95] text-bone">{words.joinCommunity}</h2>
      <ul className="m-0 mt-5 grid list-none gap-3 p-0 md:grid-cols-2">
        {links.map((link) => (
          <li key={link.href}>
            <a
              href={link.href}
              target="_blank"
              rel="noreferrer"
              className="flex min-h-16 items-center gap-3.5 rounded-[20px] border border-bark bg-surface px-4 text-[16px] font-extrabold text-bone no-underline transition-colors hover:border-terracotta"
            >
              <span className="flex h-[42px] w-[42px] items-center justify-center rounded-[12px] border border-hairline-volt bg-volt/10 text-volt">
                <SocialIcon name={link.icon} />
              </span>
              <span className="flex-1">{link.label}</span>
              <span className="text-volt">
                <Arrow />
              </span>
            </a>
          </li>
        ))}
      </ul>
    </section>
  );
}
