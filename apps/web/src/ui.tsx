import type { ComponentProps, ReactNode } from 'react';
import { Link } from 'wouter';

const buttonBase =
  'inline-flex min-h-14 items-center justify-center gap-2 rounded-xl px-5 text-lg font-semibold transition-colors disabled:cursor-not-allowed disabled:opacity-50';

const buttonStyles = {
  primary: `${buttonBase} bg-wine-800 text-white hover:bg-wine-700 active:bg-wine-900`,
  secondary: `${buttonBase} border-2 border-wine-800 bg-white text-wine-800 hover:bg-wine-100`,
  danger: `${buttonBase} border-2 border-red-700 bg-white text-red-700 hover:bg-red-50`,
};

type Variant = keyof typeof buttonStyles;

export function Button({
  variant = 'primary',
  className = '',
  ...props
}: ComponentProps<'button'> & { variant?: Variant }) {
  return <button type="button" className={`${buttonStyles[variant]} ${className}`} {...props} />;
}

export function ButtonLink({
  href,
  variant = 'primary',
  className = '',
  children,
}: {
  href: string;
  variant?: Variant;
  className?: string;
  children: ReactNode;
}) {
  return (
    <Link href={href} className={`${buttonStyles[variant]} ${className}`}>
      {children}
    </Link>
  );
}

export function PageTitle({ children, back }: { children: ReactNode; back?: string }) {
  return (
    <div className="flex flex-col gap-2">
      {back && (
        <Link href={back} className="self-start text-lg text-wine-800 underline">
          ← Retour
        </Link>
      )}
      <h1 className="text-3xl font-bold text-wine-800">{children}</h1>
    </div>
  );
}

export function ErrorMessage({ children }: { children: ReactNode }) {
  return (
    <p
      role="alert"
      className="rounded-xl border-2 border-red-600 bg-red-50 p-4 text-lg text-red-900"
    >
      {children}
    </p>
  );
}

export function Loading() {
  return <p className="text-lg text-stone-600">Chargement…</p>;
}

const inputClass =
  'min-h-14 w-full rounded-xl border-2 border-stone-300 bg-white px-4 text-lg focus:border-wine-800 focus:outline-none';

export function Field({
  label,
  hint,
  children,
}: {
  label: string;
  hint?: string;
  children: ReactNode;
}) {
  return (
    <label className="flex flex-col gap-1">
      <span className="text-lg font-medium">{label}</span>
      {children}
      {hint && <span className="text-base text-stone-600">{hint}</span>}
    </label>
  );
}

export function TextInput({
  suggestions,
  className = '',
  ...props
}: ComponentProps<'input'> & { suggestions?: string[] }) {
  const listId = suggestions && props.name ? `${props.name}-suggestions` : undefined;
  return (
    <>
      <input className={`${inputClass} ${className}`} list={listId} {...props} />
      {listId && (
        <datalist id={listId}>
          {suggestions?.map((value) => (
            <option key={value} value={value} />
          ))}
        </datalist>
      )}
    </>
  );
}

export function TextArea(props: ComponentProps<'textarea'>) {
  return <textarea rows={3} className={`${inputClass} py-3`} {...props} />;
}

/** Native select with our own chevron, placed away from the border. */
export function Select({ className = '', ...props }: ComponentProps<'select'>) {
  return (
    <span className={`relative block ${className}`}>
      <select className={`${inputClass} appearance-none pr-12`} {...props} />
      <svg
        viewBox="0 0 24 24"
        aria-hidden="true"
        className="pointer-events-none absolute top-1/2 right-4 size-6 -translate-y-1/2 text-wine-800"
        fill="none"
        stroke="currentColor"
        strokeWidth="2.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <path d="M6 9l6 6 6-6" />
      </svg>
    </span>
  );
}

export function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <fieldset className="flex flex-col gap-4 rounded-2xl bg-white p-5 shadow-sm">
      <legend className="float-left mb-1 text-xl font-semibold text-wine-800">{title}</legend>
      {children}
    </fieldset>
  );
}
