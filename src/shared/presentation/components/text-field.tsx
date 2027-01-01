import type { InputHTMLAttributes, ReactNode } from "react";

export type TextFieldProps = Omit<
  InputHTMLAttributes<HTMLInputElement>,
  "id" | "name"
> & {
  id: string;
  name: string;
  label: string;
  error?: string;
  hint?: string;
  trailingAction?: ReactNode;
};

export function TextField({
  id,
  name,
  label,
  error,
  hint,
  trailingAction,
  className,
  ...inputProps
}: TextFieldProps) {
  const hintId = hint ? `${id}-hint` : null;
  const errorId = error ? `${id}-error` : null;
  const describedBy = [hintId, errorId].filter(Boolean).join(" ") || undefined;

  const inputClassName = [
    "w-full rounded-md border border-outline-variant bg-surface px-4 py-2 text-sm text-on-surface placeholder:text-on-surface-variant focus:border-primary focus:outline-none disabled:opacity-60",
    trailingAction ? "pr-11" : null,
    className,
  ]
    .filter(Boolean)
    .join(" ");

  return (
    <div className="flex flex-col gap-1">
      <label
        htmlFor={id}
        className="text-xs font-medium text-on-surface-variant"
      >
        {label}
      </label>
      <div className={trailingAction ? "relative flex items-center" : undefined}>
        <input
          {...inputProps}
          id={id}
          name={name}
          aria-invalid={error ? true : undefined}
          aria-describedby={describedBy}
          className={inputClassName}
        />
        {trailingAction}
      </div>
      {hint ? (
        <p id={hintId ?? undefined} className="text-xs text-on-surface-variant">
          {hint}
        </p>
      ) : null}
      {error ? (
        <p id={errorId ?? undefined} className="text-xs text-error">
          {error}
        </p>
      ) : null}
    </div>
  );
}
