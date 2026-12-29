import { setAdminCityAction } from "@/app/admin/cityAction";
import { ADMIN_CITIES, adminCity } from "@/lib/admin/city";
import { isPlayllu } from "@/lib/brand";
import { cityMoney } from "@/lib/cities/money";

const NAMES: Readonly<Record<string, string>> = { prague: "Prague", bangkok: "Bangkok" };

/** Which city the admin pages show. A plain form, so it works before the page's script has loaded. */
export async function AdminCitySwitch() {
  if (!isPlayllu() || ADMIN_CITIES.length < 2) return null;
  const current = await adminCity();
  return (
    <form action={setAdminCityAction} data-testid="admin-city" className="mb-3 flex flex-wrap gap-2">
      {ADMIN_CITIES.map((city) => (
        <button
          key={city}
          type="submit"
          name="city"
          value={city}
          aria-pressed={city === current}
          className={`min-h-11 rounded-pill border px-4 text-small font-bold ${
            city === current ? "border-volt bg-volt text-ink" : "border-hairline-strong text-muted hover:border-volt"
          }`}
        >
          {NAMES[city] ?? city} · {cityMoney(city).currency}
        </button>
      ))}
    </form>
  );
}
