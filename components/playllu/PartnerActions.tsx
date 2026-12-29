"use client";

import { useRef, useState } from "react";
import { Arrow } from "@/components/playllu/Arrow";
import { Icon } from "@/components/Icon";
import { useLocale, useStrings } from "@/components/LocaleProvider";
import { playlluWords } from "@/lib/playllu/words";

/** The founders' WhatsApp for partners, from the design. */
const PARTNER_WHATSAPP = { href: "https://wa.me/420722298380", shown: "+420 722 298 380" };

/**
 * "Become an organiser", "City Manager" and "Partner with us": each opens the
 * same small dialog, with WhatsApp and email already carrying what it is about.
 *
 * A NATIVE `<dialog>`: the browser traps the focus, closes it on Escape and
 * puts it above the page's own stacking, which a `div` would have to imitate.
 */
export function PartnerActions({ email }: { email: string }) {
  const words = playlluWords(useLocale());
  const { common } = useStrings();
  const dialog = useRef<HTMLDialogElement>(null);
  const [topic, setTopic] = useState(0);
  const shown = words.partnerDialogs[topic] ?? words.partnerDialogs[0];

  function open(index: number) {
    setTopic(index);
    dialog.current?.showModal();
  }

  return (
    <>
      <div className="flex flex-col gap-3 md:flex-row md:flex-wrap">
        {words.partnerDialogs.map((item, index) => (
          <button
            key={item.title}
            type="button"
            data-testid={`partner-${index}`}
            onClick={() => open(index)}
            className={`inline-flex min-h-14 items-center justify-center rounded-pill px-7 text-[16px] font-extrabold text-oat ${
              index === 0 ? "bg-cocoa hover:bg-ground" : "border-2 border-oat hover:bg-oat/10"
            }`}
          >
            {item.title}
          </button>
        ))}
      </div>

      <dialog
        ref={dialog}
        data-testid="partner-dialog"
        aria-labelledby="partner-dialog-title"
        onClick={(event) => {
          // A click on the dialog itself is a click on the dark around its box.
          if (event.target === dialog.current) dialog.current?.close();
        }}
        className="m-auto w-[min(440px,calc(100vw-32px))] rounded-[26px] border border-bark bg-cocoa p-0 text-oat backdrop:bg-ground/80 backdrop:backdrop-blur-sm"
      >
        <div className="relative flex flex-col gap-5 p-7">
          <button
            type="button"
            aria-label={common.close}
            onClick={() => dialog.current?.close()}
            className="absolute right-3 top-3 flex h-11 w-11 items-center justify-center rounded-pill text-oat hover:bg-surface"
          >
            <svg aria-hidden viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.4} className="h-4 w-4">
              <path d="M6 6l12 12M18 6L6 18" />
            </svg>
          </button>
          <div className="flex flex-col gap-2.5 pr-10">
            <h3 id="partner-dialog-title" className="m-0 font-display text-[36px] leading-[0.95]">
              {shown.title}
            </h3>
            <p className="m-0 text-body text-sand">{shown.intro}</p>
          </div>
          <div className="flex flex-col gap-2.5">
            <a
              href={`${PARTNER_WHATSAPP.href}?text=${encodeURIComponent(shown.message)}`}
              target="_blank"
              rel="noreferrer"
              data-testid="partner-whatsapp"
              className="flex min-h-[68px] items-center gap-3.5 rounded-[16px] bg-terracotta px-4 text-oat no-underline"
            >
              <span className="flex-1">
                <span className="block text-[16px] font-extrabold">{words.partnerWhatsApp}</span>
                <span className="text-small">{PARTNER_WHATSAPP.shown}</span>
              </span>
              <Arrow />
            </a>
            <a
              href={`mailto:${email}?subject=${encodeURIComponent(shown.title)}`}
              data-testid="partner-email"
              className="flex min-h-[68px] items-center gap-3.5 rounded-[16px] border border-bark bg-surface px-4 text-oat no-underline"
            >
              <span className="min-w-0 flex-1">
                <span className="block text-[16px] font-extrabold">{words.partnerEmail}</span>
                <span className="block truncate text-small text-sand">{email}</span>
              </span>
              <span className="text-terracotta-light">
                <Icon name="link" className="h-[18px] w-[18px]" />
              </span>
            </a>
          </div>
          <p className="m-0 text-small text-sand">{words.partnerReply}</p>
        </div>
      </dialog>
    </>
  );
}
