import type { Social } from "@/components/playllu/SocialIcon";
import type { Strings } from "@/lib/strings";

export interface CommunityLink {
  icon: Social;
  label: string;
  href: string;
}

/** The Ukrainian and Russian-speaking players' own account, from the design. */
const INSTAGRAM_UA_RU = "https://www.instagram.com/hrajfotbal.ukr/";

/** Where a city's players talk between games. Empty for a city that has no group yet. */
export function communityLinks(city: string, t: Strings): CommunityLink[] {
  const { community } = t.landing;
  if (city === "bangkok") {
    return [
      { icon: "whatsapp", label: community.whatsapp, href: "https://chat.whatsapp.com/CFmhA9NB9gKENQKRzUHBCh" },
      { icon: "instagram", label: community.instagram, href: "https://www.instagram.com/playco.live/" },
    ];
  }
  if (city !== "prague") return [];
  return [
    { icon: "instagram", label: `${community.instagram} · CZ/EN`, href: community.instagramUrl },
    { icon: "whatsapp", label: community.whatsapp, href: community.whatsappUrl },
    { icon: "telegram", label: community.telegram, href: community.telegramUrl },
    { icon: "instagram", label: `${community.instagram} · UA/RU`, href: INSTAGRAM_UA_RU },
  ];
}
