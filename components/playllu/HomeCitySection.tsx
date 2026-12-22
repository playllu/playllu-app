import { HomeCityPreference } from "@/components/playllu/HomeCityPreference";
import { listCities } from "@/lib/cities/server";
import { getPlaylluStrings } from "@/lib/playllu/server";
import { cityName } from "@/lib/playllu/strings";

/** The account page's city setting, with the live cities in the reader's language. */
export async function HomeCitySection({ current }: { current: string | null }) {
  const [t, cities] = await Promise.all([getPlaylluStrings(), listCities()]);
  return (
    <HomeCityPreference
      current={current}
      cities={cities
        .filter((city) => city.status === "live")
        .map((city) => ({ slug: city.slug, name: cityName(t, city) }))}
      label={t.yourCity}
      hint={t.yourCityHint}
      choose={t.chooseCity}
    />
  );
}
