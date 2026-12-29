import { HomeCityPreference } from "@/components/playllu/HomeCityPreference";
import { listCities } from "@/lib/cities/server";
import { getPlaylluStrings } from "@/lib/playllu/server";
import { cityOptions } from "@/lib/playllu/strings";

/** The account page's city setting, with the cities in the reader's language. */
export async function HomeCitySection({ current }: { current: string | null }) {
  const [t, cities] = await Promise.all([getPlaylluStrings(), listCities()]);
  return (
    <HomeCityPreference
      current={current}
      cities={cityOptions(cities, t)}
      label={t.yourCity}
      hint={t.yourCityHint}
      choose={t.chooseCity}
    />
  );
}
