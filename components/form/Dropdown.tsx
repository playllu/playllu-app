"use client";

import { useEffect, useId, useRef, useState } from "react";
import { flushSync } from "react-dom";
import { CountryFlag } from "@/components/flags/CountryFlag";
import { countryFlag } from "@/lib/auth/countries";
import { typeahead } from "@/lib/form/typeahead";

export interface DropdownOption {
  value: string;
  label: string;
  /** Two letters: the flag drawn before the label. */
  flag?: string;
  /** Beside the label, quieter: a calling code, "coming soon". */
  note?: string;
}

/** Letters typed further apart than this start a new word, as in a native list. */
const TYPING_PAUSE_MS = 700;

/**
 * Playllu's dropdown: opens DOWNWARDS always, and jumps to what you type.
 *
 * A native `<select>` decides for itself which way to open, and matches typing
 * against the option's text, which begins with a flag. Neither can be changed,
 * so with a mouse and keyboard the list is ours.
 *
 * ON A TOUCH SCREEN IT IS STILL THE PHONE'S OWN PICKER. The native select lies
 * transparent over the button there. It also keeps `required` and the browser's
 * own message working. The VALUE travels in a hidden input: React resets a form
 * after its action, and a reset select falls back to its first country while
 * the button still shows the chosen one.
 */
export function Dropdown({
  id,
  name,
  options,
  defaultValue = "",
  placeholder = "",
  label,
  required = false,
  disabled = false,
  testId,
  className = "field",
  panelClassName = "w-full",
  onChange,
  children,
}: {
  id?: string;
  name: string;
  options: readonly DropdownOption[];
  defaultValue?: string;
  placeholder?: string;
  /** Its accessible name. */
  label: string;
  required?: boolean;
  disabled?: boolean;
  testId?: string;
  className?: string;
  panelClassName?: string;
  /** After the form already holds the new value. */
  onChange?: (value: string, form: HTMLFormElement | null) => void;
  /** Instead of the chosen label, on the closed control. */
  children?: (chosen: DropdownOption | undefined) => React.ReactNode;
}) {
  const [value, setValue] = useState(defaultValue);
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(-1);
  const root = useRef<HTMLDivElement>(null);
  const button = useRef<HTMLButtonElement>(null);
  const list = useRef<HTMLUListElement>(null);
  const select = useRef<HTMLSelectElement>(null);
  const typed = useRef({ text: "", at: 0 });
  /** After typing, the row goes to the top, with the rest of its letter below it. */
  const toTop = useRef(false);
  const listId = useId();
  const chosen = options.find((option) => option.value === value);

  const show = (index = options.findIndex((option) => option.value === value)) => {
    setActive(index);
    setOpen(true);
  };

  const choose = (next: string) => {
    flushSync(() => {
      setValue(next);
      setOpen(false);
    });
    if (next !== value) onChange?.(next, select.current?.form ?? null);
  };

  // The whole list in view: near the bottom of the window the page moves, not the list.
  useEffect(() => {
    if (open) list.current?.scrollIntoView({ block: "nearest" });
  }, [open]);

  useEffect(() => {
    const row = list.current?.children[active] as HTMLElement | undefined;
    if (!open || !row || !list.current) return;
    const { offsetTop, offsetHeight } = row;
    const { scrollTop, clientHeight } = list.current;
    if (toTop.current) list.current.scrollTop = offsetTop - 6;
    else if (offsetTop < scrollTop) list.current.scrollTop = offsetTop;
    else if (offsetTop + offsetHeight > scrollTop + clientHeight) list.current.scrollTop = offsetTop + offsetHeight - clientHeight;
    toTop.current = false;
  }, [open, active]);

  useEffect(() => {
    if (!open) return;
    const close = (event: PointerEvent) => {
      if (!root.current?.contains(event.target as Node)) setOpen(false);
    };
    document.addEventListener("pointerdown", close);
    return () => document.removeEventListener("pointerdown", close);
  }, [open]);

  useEffect(() => {
    const form = select.current?.form;
    const keep = () =>
      setTimeout(() => {
        if (select.current) select.current.value = value;
      });
    form?.addEventListener("reset", keep);
    return () => form?.removeEventListener("reset", keep);
  }, [value]);

  const jump = (letter: string, at: number) => {
    const text = at - typed.current.at > TYPING_PAUSE_MS ? letter : typed.current.text + letter;
    typed.current = { text, at };
    const from = open ? active : options.findIndex((option) => option.value === value);
    const index = typeahead(options.map((option) => option.label), text, from);
    toTop.current = index >= 0;
    if (index >= 0) show(index);
    else if (!open) show();
  };

  const onKeyDown = (event: React.KeyboardEvent) => {
    const { key } = event;
    const typing = key.length === 1 && !event.ctrlKey && !event.metaKey && !event.altKey;
    const spelling = key === " " && event.timeStamp - typed.current.at < TYPING_PAUSE_MS;
    if (typing && (key !== " " || spelling)) jump(key, event.timeStamp);
    else if (key === "Tab") return setOpen(false);
    else if (key === "Escape" && open) setOpen(false);
    else if (key === "Enter" || key === " ") {
      if (!open) show();
      else if (options[active]) choose(options[active].value);
    } else if (key === "ArrowDown" || key === "ArrowUp") {
      if (!open) show();
      else setActive(Math.min(options.length - 1, Math.max(0, active + (key === "ArrowDown" ? 1 : -1))));
    } else if (open && (key === "Home" || key === "End")) setActive(key === "Home" ? 0 : options.length - 1);
    else return;
    event.preventDefault();
  };

  return (
    <div ref={root} data-testid={testId} data-value={value} className="relative">
      <button
        ref={button}
        id={id}
        type="button"
        role="combobox"
        aria-label={label}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={listId}
        aria-activedescendant={open && active >= 0 ? `${listId}-${active}` : undefined}
        disabled={disabled}
        onClick={() => (open ? setOpen(false) : show())}
        onKeyDown={onKeyDown}
        className={`flex w-full cursor-pointer items-center gap-2.5 text-left disabled:opacity-60 ${className}`}
      >
        {children ? (
          children(chosen)
        ) : (
          <>
            {chosen?.flag && <CountryFlag code={chosen.flag} size="profile" />}
            <span className={`min-w-0 flex-1 truncate ${chosen ? "" : "text-muted"}`}>{chosen?.label ?? placeholder}</span>
          </>
        )}
        <svg
          aria-hidden
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth={2.6}
          className={`h-3.5 w-3.5 shrink-0 text-volt transition-transform ${open ? "rotate-180" : ""}`}
        >
          <path d="M6 9l6 6 6-6" />
        </svg>
      </button>

      <input type="hidden" name={name} value={value} disabled={disabled} />
      <select
        ref={select}
        required={required}
        disabled={disabled}
        value={value}
        tabIndex={-1}
        aria-hidden
        onChange={(event) => choose(event.target.value)}
        // The browser sends focus here when the answer is missing.
        onFocus={() => button.current?.focus({ preventScroll: true })}
        className="pointer-events-none absolute inset-0 h-full w-full appearance-none text-[16px] opacity-0 [@media(pointer:coarse)]:pointer-events-auto"
      >
        <option value="" disabled={required}>
          {placeholder}
        </option>
        {options.map((option) => (
          <option key={option.value} value={option.value}>
            {option.flag ? `${countryFlag(option.flag)} ` : ""}
            {option.note ? `${option.label} (${option.note})` : option.label}
          </option>
        ))}
      </select>

      {open && (
        <ul
          ref={list}
          id={listId}
          role="listbox"
          aria-label={label}
          className={`absolute left-0 top-full z-30 m-0 mt-2 max-h-[280px] list-none scroll-mb-6 overflow-y-auto overscroll-contain rounded-control border border-hairline-strong bg-surface-raised p-1.5 shadow-2xl ${panelClassName}`}
        >
          {options.map((option, index) => (
            <li
              key={option.value}
              id={`${listId}-${index}`}
              role="option"
              aria-selected={option.value === value}
              // Pointer down, so the button never loses focus.
              onPointerDown={(event) => {
                event.preventDefault();
                choose(option.value);
              }}
              onPointerMove={() => setActive(index)}
              className={`flex min-h-10 cursor-pointer items-center gap-2.5 rounded-[8px] px-3 text-body text-bone ${
                index === active ? "bg-volt/20" : ""
              } ${option.value === value ? "font-bold" : ""}`}
            >
              {option.flag && <CountryFlag code={option.flag} size="profile" />}
              <span className="min-w-0 flex-1">{option.label}</span>
              {option.note && <span className="shrink-0 text-small text-muted">{option.note}</span>}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
