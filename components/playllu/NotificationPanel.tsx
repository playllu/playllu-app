"use client";

import { createPortal } from "react-dom";
import { dismissNotificationAction, dismissNotificationsAction } from "@/app/notifications/actions";
import { Icon } from "@/components/Icon";
import { useLocale, useStrings } from "@/components/LocaleProvider";
import type { NotificationRow } from "@/lib/notifications/queries";
import { timeAgo } from "@/lib/playllu/timeAgo";
import { playlluWords } from "@/lib/playllu/words";

const CLOSE = "M6 6l12 12M18 6L6 18";

/** The bell's panel on Playllu: what is new stands out until the panel is closed. */
export function NotificationPanel({
  items,
  seen,
  canDismiss,
  canDismissOne,
  onRead,
  onClose,
}: {
  items: NotificationRow[];
  seen: boolean;
  canDismiss: boolean;
  canDismissOne: boolean;
  onRead: () => void;
  onClose: () => void;
}) {
  const t = useStrings();
  const locale = useLocale();
  const words = playlluWords(locale);
  const hasNew = !seen && items.some((item) => !item.isRead);

  return createPortal(
    <>
      <button type="button" aria-label={t.common.close} onClick={onClose} className="fixed inset-0 z-[60] cursor-default bg-transparent" />
      <div
        role="dialog"
        aria-label={t.notifications.bellLabel}
        data-testid="notification-panel"
        className="fixed right-gutter top-[76px] z-[60] flex max-h-[72vh] w-[min(382px,calc(100vw-2*22px))] flex-col rounded-[22px] border border-hairline-strong bg-surface shadow-lift"
      >
        <div className="flex items-center justify-between gap-3 border-b border-hairline px-[18px] py-4">
          <p className="m-0 text-[18px] font-extrabold text-bone">{t.notifications.title}</p>
          <div className="flex items-center gap-2">
            {hasNew && (
              <button
                type="button"
                data-testid="notifications-read"
                onClick={onRead}
                className="min-h-9 rounded-pill border border-hairline-strong px-3 text-small font-bold text-bone hover:border-volt"
              >
                {words.markAllRead}
              </button>
            )}
            <button
              type="button"
              aria-label={t.common.close}
              onClick={onClose}
              className="flex h-9 w-9 items-center justify-center rounded-pill bg-surface-raised text-bone hover:bg-bark"
            >
              <svg aria-hidden viewBox="0 0 24 24" className="h-4 w-4" stroke="currentColor" strokeWidth={2.4} strokeLinecap="round">
                <path d={CLOSE} />
              </svg>
            </button>
          </div>
        </div>

        {items.length === 0 ? (
          <p data-testid="notification-empty" className="m-0 px-[18px] py-6 text-body text-sand">
            {t.notifications.empty}
          </p>
        ) : (
          <ul className="m-0 list-none overflow-y-auto p-1.5">
            {items.map((item) => {
              const isNew = !seen && !item.isRead;
              return (
                <li
                  key={item.id}
                  data-testid="notification-item"
                  data-notification-id={item.id}
                  data-new={isNew || undefined}
                  className={`relative flex gap-3 rounded-[16px] p-3 ${isNew ? "bg-volt/20" : ""}`}
                >
                  <span
                    aria-hidden
                    className={`flex h-[38px] w-[38px] shrink-0 items-center justify-center rounded-[12px] text-oat ${
                      item.kind === "no_show_warning" ? "bg-live" : isNew ? "bg-volt" : "bg-bark"
                    }`}
                  >
                    <Icon name={item.kind ? "calendar" : "bell"} className="h-[18px] w-[18px]" />
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-start justify-between gap-3">
                      <p className="m-0 text-body font-extrabold leading-tight text-bone">
                        {item.kind ? t.notifications.kinds[item.kind].title : item.title}
                      </p>
                      <span className="flex shrink-0 items-center gap-2 whitespace-nowrap text-[13px] text-sand">
                        {/* The clock on the phone and on the server differ by a moment; the wording is the phone's. */}
                        <time dateTime={item.createdAt} suppressHydrationWarning>
                          {timeAgo(item.createdAt, locale)}
                        </time>
                        {isNew && <span aria-hidden className="h-2 w-2 rounded-pill bg-live" />}
                      </span>
                    </div>
                    <p className={`m-0 mt-1 text-[14px] leading-snug text-sand ${canDismissOne ? "pr-8" : ""}`}>
                      {item.kind ? t.notifications.kinds[item.kind].body : item.body}
                    </p>
                  </div>
                  {canDismissOne && (
                    <form action={dismissNotificationAction} className="absolute bottom-0.5 right-0.5">
                      <input type="hidden" name="notificationId" value={item.id} />
                      <button
                        type="submit"
                        aria-label={t.notifications.deleteOne}
                        data-testid="notification-delete"
                        className="flex h-11 w-11 items-center justify-center rounded-pill text-stone hover:text-bone"
                      >
                        <svg aria-hidden viewBox="0 0 24 24" className="h-4 w-4" stroke="currentColor" strokeWidth={2.2} strokeLinecap="round">
                          <path d={CLOSE} />
                        </svg>
                      </button>
                    </form>
                  )}
                </li>
              );
            })}
          </ul>
        )}

        {canDismiss && items.length > 0 && (
          <form action={dismissNotificationsAction} className="border-t border-hairline text-center">
            <button
              type="submit"
              data-testid="notifications-clear"
              className="min-h-11 w-full text-small font-bold text-sand hover:text-bone"
            >
              {t.notifications.clearAll}
            </button>
          </form>
        )}
      </div>
    </>,
    document.body,
  );
}
