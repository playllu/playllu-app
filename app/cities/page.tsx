import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Landing } from "@/components/playllu/Landing";
import { isPlayllu } from "@/lib/brand";

// The same page as `/` for a newcomer, at an address that never forwards:
// "All cities" has to work for someone whose city is already known.
export const metadata: Metadata = { alternates: { canonical: "/" } };

export default function CitiesPage() {
  if (!isPlayllu()) notFound();
  return <Landing />;
}
