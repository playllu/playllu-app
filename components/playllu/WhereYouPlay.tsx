"use client";

import { Dropdown } from "@/components/form/Dropdown";
import { useLocale } from "@/components/LocaleProvider";
import type { City } from "@/lib/cities/catalog";
import { asksGender, asksSport, citySports, GENDERS } from "@/lib/cities/signUp";
import { cityOptions, type CityWords } from "@/lib/playllu/strings";
import { playlluWords } from "@/lib/playllu/words";

/**
 * Sign-up's first questions after the account itself: the city, and below it
 * only what that city needs. Two sports are a choice, one is not; gender is
 * asked where volleyball is played.
 */
export function WhereYouPlay({
  t,
  cities,
  city,
  onCity,
  sports,
  gender,
  error,
}: {
  t: CityWords;
  cities: readonly City[];
  city: string;
  onCity: (slug: string) => void;
  /** What a refused form had, so nothing is typed twice. */
  sports: readonly string[];
  gender: string;
  error: (field: "city" | "sports" | "gender") => React.ReactNode;
}) {
  const words = playlluWords(useLocale()).signup;
  const chosen = cities.find(({ slug }) => slug === city);

  return (
    <>
      <div className="flex flex-col gap-2">
        <label htmlFor="signup-city" className="field-label">
          {words.city}
        </label>
        <Dropdown
          id="signup-city"
          name="city"
          testId="signup-city"
          label={words.city}
          options={cityOptions(cities, t)}
          placeholder={t.chooseCity}
          defaultValue={city}
          required
          onChange={onCity}
        />
        <span className="text-xs opacity-50">{words.cityHint}</span>
        {error("city")}
      </div>

      {chosen && asksSport(chosen) && (
        <SportChoice t={t} city={chosen} chosen={sports} error={error("sports")} />
      )}
      {chosen && asksGender(chosen) && <GenderChoice chosen={gender} required error={error("gender")} />}
    </>
  );
}

/** Which of a city's sports somebody plays. One that has not started yet says so. */
export function SportChoice({
  t,
  city,
  chosen,
  error,
}: {
  t: CityWords;
  city: Pick<City, "sports" | "comingSports">;
  chosen: readonly string[];
  error?: React.ReactNode;
}) {
  const words = playlluWords(useLocale()).signup;
  return (
    <Choice legend={words.sport} hint={words.sportHint} error={error}>
      {citySports(city).map((sport) => (
        <Chip key={sport} type="checkbox" name="sports" value={sport} checked={chosen.includes(sport)}>
          {t[sport]}
          {city.comingSports.includes(sport) && <span className="text-small text-muted">{t.comingSoon.toLocaleLowerCase()}</span>}
        </Chip>
      ))}
    </Choice>
  );
}

export function GenderChoice({
  chosen,
  required = false,
  error,
}: {
  chosen: string;
  required?: boolean;
  error?: React.ReactNode;
}) {
  const words = playlluWords(useLocale()).signup;
  return (
    <Choice legend={words.gender} hint={words.genderHint} error={error}>
      {GENDERS.map((gender) => (
        <Chip key={gender} type="radio" name="gender" value={gender} checked={chosen === gender} required={required}>
          {words.genders[gender]}
        </Chip>
      ))}
    </Choice>
  );
}

function Choice({ legend, hint, error, children }: { legend: string; hint: string; error?: React.ReactNode; children: React.ReactNode }) {
  return (
    <fieldset className="m-0 flex flex-col gap-2 border-0 p-0">
      <legend className="field-label">{legend}</legend>
      <div className="mt-1 flex flex-wrap gap-2">{children}</div>
      <span className="text-xs opacity-50">{hint}</span>
      {error}
    </fieldset>
  );
}

function Chip({
  checked,
  children,
  ...input
}: {
  type: "checkbox" | "radio";
  name: string;
  value: string;
  checked: boolean;
  required?: boolean;
  children: React.ReactNode;
}) {
  return (
    <label className="flex min-h-10 cursor-pointer items-center gap-2 rounded-pill border border-hairline-strong px-3 text-sm has-[:checked]:border-volt has-[:checked]:text-volt">
      <input {...input} defaultChecked={checked} className="accent-volt" />
      {children}
    </label>
  );
}
