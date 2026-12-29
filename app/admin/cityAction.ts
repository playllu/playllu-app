"use server";

import { revalidatePath } from "next/cache";
import { cookies } from "next/headers";
import { ADMIN_CITY_COOKIE, isAdminCity } from "@/lib/admin/city";
import { requireAdmin } from "@/lib/auth/requireAdmin";

const YEAR_SECONDS = 60 * 60 * 24 * 365;

export async function setAdminCityAction(formData: FormData): Promise<void> {
  await requireAdmin();
  const city = formData.get("city");
  if (!isAdminCity(city)) return;
  (await cookies()).set(ADMIN_CITY_COOKIE, city, {
    path: "/admin",
    maxAge: YEAR_SECONDS,
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
  });
  revalidatePath("/admin", "layout");
}
