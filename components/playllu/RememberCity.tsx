"use client";

import { useEffect } from "react";
import { rememberCityAction } from "@/app/cities/actions";

/** Renders nothing. A page may not set a cookie while it renders, so the city page asks for it once it is open. */
export function RememberCity({ slug }: { slug: string }) {
  useEffect(() => {
    void rememberCityAction(slug);
  }, [slug]);
  return null;
}
