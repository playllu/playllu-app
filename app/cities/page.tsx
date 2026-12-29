import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Landing } from "@/components/playllu/Landing";
import { isPlayllu } from "@/lib/brand";

// The same page as `/` for a newcomer, at an address that never forwards:
// "All cities" has to work for someone whose city is already known.
export const metadata: Metadata = { alternates: { canonical: "/" } };

export default async function CitiesPage({ searchParams }: { searchParams: Promise<{ all?: string }> }) {
  if (!isPlayllu()) notFound();
  return <Landing showAllCities={(await searchParams).all !== undefined} />;
}
