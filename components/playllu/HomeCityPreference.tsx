"use client";

import { useActionState } from "react";
import { setHomeCityAction, type HomeCityState } from "@/app/cities/actions";
import { useStrings } from "@/components/LocaleProvider";

const INITIAL: HomeCityState = { status: "idle" };

/** "Your city", on the account page. Saves on change, like the email language beside it. */
export function HomeCityPreference({
  current,
  cities,
  label,
  hint,
  choose,
}: {
  current: string | null;
  cities: ReadonlyArray<{ slug: string; name: string }>;
  label: string;
  hint: string;
  choose: string;
}) {
  const t = useStrings();
  const [state, formAction, pending] = useActionState(setHomeCityAction, INITIAL);

  return (
    <section data-testid="home-city-preference" className="lifted rounded-card p-5">
      <form action={formAction} className="flex flex-col gap-2">
        <label htmlFor="home-city" className="text-body text-bone">
          {label}
        </label>
        <select
          id="home-city"
          name="city"
          defaultValue={current ?? ""}
          disabled={pending}
          onChange={(event) => event.currentTarget.form?.requestSubmit()}
          className="field"
        >
          {current === null && (
            <option value="" disabled>
              {choose}
            </option>
          )}
          {cities.map((city) => (
            <option key={city.slug} value={city.slug}>
              {city.name}
            </option>
          ))}
        </select>
        <span className="text-small text-muted">{hint}</span>
      </form>
      {state.status === "saved" && (
        <p role="status" className="mb-0 mt-3 text-small text-volt">
          {t.profile.emailLocaleSaved}
        </p>
      )}
      {state.status === "error" && (
        <p role="alert" className="mb-0 mt-3 text-small text-danger">
          {t.errors.generic}
        </p>
      )}
    </section>
  );
}
