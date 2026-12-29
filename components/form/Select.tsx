"use client";

import { Dropdown, type DropdownOption } from "@/components/form/Dropdown";
import { isPlayllu } from "@/lib/brand";
import { countryFlag } from "@/lib/auth/countries";

/** One choice from a list: Playllu's dropdown, and Hraj Fotbal's native `<select>` as it always was. */
export function Select({
  options,
  placeholder,
  label,
  defaultValue,
  testId,
  submitOnChange = false,
  ...field
}: {
  id?: string;
  name: string;
  options: readonly DropdownOption[];
  label: string;
  /** The empty first row. Without one, something is always chosen. */
  placeholder?: string;
  defaultValue: string;
  required?: boolean;
  disabled?: boolean;
  testId?: string;
  className?: string;
  submitOnChange?: boolean;
}) {
  if (isPlayllu()) {
    return (
      <Dropdown
        {...field}
        label={label}
        options={options}
        placeholder={placeholder}
        defaultValue={defaultValue}
        testId={testId}
        onChange={submitOnChange ? (_value, form) => form?.requestSubmit() : undefined}
      />
    );
  }
  return (
    <select
      {...field}
      data-testid={testId}
      defaultValue={defaultValue}
      onChange={submitOnChange ? (event) => event.currentTarget.form?.requestSubmit() : undefined}
    >
      {placeholder !== undefined && (
        <option value="" disabled={field.required}>
          {placeholder}
        </option>
      )}
      {options.map((option) => (
        <option key={option.value} value={option.value}>
          {option.flag ? `${countryFlag(option.flag)} ` : ""}
          {option.label}
        </option>
      ))}
    </select>
  );
}
