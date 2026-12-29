/** A city's photograph and who took it. A city without one shows the plain ground. */
export interface CityPhoto {
  src: string;
  /** Where to look when the picture is cropped. */
  position: string;
  /** The licence asks for the photographer's name and the licence, wherever it is shown. */
  credit: string;
}

const PHOTOS: Readonly<Record<string, CityPhoto>> = {
  prague: { src: "/playllu/city-prague.webp", position: "33% 50%", credit: "Diliff, CC BY-SA 3.0, Wikimedia Commons" },
  zurich: { src: "/playllu/city-zurich.webp", position: "62% 40%", credit: "Kuhnmi, CC BY-SA 4.0, Wikimedia Commons" },
  bangkok: { src: "/playllu/city-bangkok.webp", position: "30% 50%", credit: "Trip.with.taste, CC BY-SA 4.0, Wikimedia Commons" },
  "ho-chi-minh-city": { src: "/playllu/city-ho-chi-minh-city.webp", position: "32% 60%", credit: "Pimnl, CC0, Wikimedia Commons" },
};

export function cityPhoto(slug: string): CityPhoto | null {
  return PHOTOS[slug] ?? null;
}
