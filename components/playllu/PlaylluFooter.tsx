import Image from "next/image";
import Link from "next/link";
import { CookieSettingsLink } from "@/components/consent/CookieSettingsLink";
import { gtmEnabled } from "@/lib/analytics/gtm";
import { getStrings } from "@/lib/i18n/server";
import { getPlaylluStrings, getPlaylluWords } from "@/lib/playllu/server";

const LINK = "flex min-h-10 items-center text-body text-sand no-underline transition-colors hover:text-oat";

/**
 * Playllu's footer: where to play, how to work with us, and the company pages.
 *
 * `max-w-shell` LIKE THE HEADER, so the two keep the same edges; the landing
 * page widens both with one rule in `app/globals.css`. `z-[2]` for the reason
 * given in `components/chrome/Footer.tsx`: nothing fixed may end up under it.
 */
export async function PlaylluFooter() {
  const [t, strings, words] = await Promise.all([getPlaylluStrings(), getStrings(), getPlaylluWords()]);
  const { siteFooter, legal, meta } = strings;
  const columns = [
    {
      title: words.footerPlay,
      links: [
        { href: "/cities#how", label: words.nav.how },
        { href: "/cities#cities", label: words.nav.find },
        { href: "/blog", label: words.nav.blog },
        { href: "/pass", label: meta.passTitle },
        { href: "/cities#faq", label: words.nav.faq },
      ],
    },
    {
      title: words.nav.partner,
      links: [
        { href: "/cities#partner", label: t.partnerOrganiser },
        { href: "/cities#partner", label: t.partnerManager },
        { href: "/cities#partner", label: words.footerBrands },
      ],
    },
    {
      title: words.footerCompany,
      links: [
        { href: "/terms", label: legal.termsTitle },
        { href: "/privacy", label: legal.privacyTitle },
        { href: "/cookies", label: legal.cookiesTitle },
        { href: "/contact", label: siteFooter.contact },
      ],
    },
  ];

  return (
    <div className="relative z-[2] border-t border-hairline bg-cocoa">
      <footer data-testid="site-footer" className="mx-auto w-full max-w-shell px-gutter pb-8 pt-10">
        <div className="flex flex-col gap-9 md:flex-row md:justify-between">
          <div className="max-w-[300px]">
            <Image src="/playllu/mark.svg" alt="" width={48} height={48} className="rounded-[12px]" />
            <p className="mb-0 mt-3.5 text-body text-sand">{words.footerTagline}</p>
          </div>
          <nav aria-label={legal.footerNavLabel} className="grid grid-cols-2 gap-x-10 gap-y-7 md:grid-cols-3 md:gap-x-14">
            {columns.map((column) => (
              <div key={column.title}>
                <h2 className="m-0 mb-1 text-body font-extrabold text-oat">{column.title}</h2>
                <ul className="m-0 list-none p-0">
                  {column.links.map((link) => (
                    <li key={link.label}>
                      <Link href={link.href} className={LINK}>
                        {link.label}
                      </Link>
                    </li>
                  ))}
                  {column.title === words.footerCompany && gtmEnabled() && (
                    <li>
                      <CookieSettingsLink />
                    </li>
                  )}
                </ul>
              </div>
            ))}
          </nav>
        </div>
        <p className="mb-0 mt-8 border-t border-hairline pt-5 text-small text-sand">{siteFooter.copyright}</p>
      </footer>
    </div>
  );
}
