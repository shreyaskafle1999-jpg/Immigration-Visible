"use client";

import { useState } from "react";
import { signup } from "@/app/auth/actions";
import Spinner from "@/components/spinner";

type Errors = Partial<
  Record<
    "attorney_name" | "firm_name" | "city" | "state" | "email" | "password",
    string
  >
>;

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export default function SignupForm() {
  const [errors, setErrors] = useState<Errors>({});
  const [submitting, setSubmitting] = useState(false);

  function validate(fd: FormData): Errors {
    const next: Errors = {};
    const get = (k: string) => String(fd.get(k) ?? "").trim();

    if (!get("attorney_name")) next.attorney_name = "Attorney name is required.";
    if (!get("firm_name")) next.firm_name = "Firm name is required.";
    if (!get("city")) next.city = "City is required.";
    const state = get("state");
    if (!state) next.state = "State is required.";
    else if (state.length !== 2) next.state = "Use the 2-letter state code.";

    const email = get("email");
    if (!email) next.email = "Email is required.";
    else if (!EMAIL_RE.test(email)) next.email = "Enter a valid email address.";

    const password = String(fd.get("password") ?? "");
    if (!password) next.password = "Password is required.";
    else if (password.length < 8)
      next.password = "Password must be at least 8 characters.";

    return next;
  }

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    const errs = validate(fd);
    setErrors(errs);
    if (Object.keys(errs).length > 0) return;

    setSubmitting(true);
    try {
      await signup(fd);
    } catch {
      // Server action redirects on completion; if it throws, surface to user.
      setSubmitting(false);
    }
  }

  return (
    <form onSubmit={onSubmit} noValidate className="mt-8 space-y-5">
      <Field
        id="attorney_name"
        name="attorney_name"
        type="text"
        label="Attorney name"
        error={errors.attorney_name}
      />
      <Field
        id="firm_name"
        name="firm_name"
        type="text"
        label="Firm name"
        error={errors.firm_name}
      />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="sm:col-span-2">
          <Field
            id="city"
            name="city"
            type="text"
            label="City"
            error={errors.city}
          />
        </div>
        <div>
          <Field
            id="state"
            name="state"
            type="text"
            label="State"
            placeholder="CA"
            maxLength={2}
            uppercase
            error={errors.state}
          />
        </div>
      </div>

      <Field
        id="email"
        name="email"
        type="email"
        autoComplete="email"
        label="Email"
        error={errors.email}
      />
      <Field
        id="password"
        name="password"
        type="password"
        autoComplete="new-password"
        label="Password"
        helper="Minimum 8 characters."
        error={errors.password}
      />

      <button
        type="submit"
        disabled={submitting}
        className="flex w-full items-center justify-center gap-2 rounded-md bg-amber px-4 py-2.5 font-semibold text-navy hover:bg-amber/90 disabled:cursor-not-allowed disabled:opacity-60"
      >
        {submitting && <Spinner size="sm" />}
        {submitting ? "Creating account..." : "Create account"}
      </button>
    </form>
  );
}

function Field({
  id,
  name,
  type,
  label,
  error,
  helper,
  placeholder,
  maxLength,
  autoComplete,
  uppercase,
}: {
  id: string;
  name: string;
  type: string;
  label: string;
  error?: string;
  helper?: string;
  placeholder?: string;
  maxLength?: number;
  autoComplete?: string;
  uppercase?: boolean;
}) {
  const invalid = Boolean(error);
  return (
    <div>
      <label
        htmlFor={id}
        className="block text-sm font-medium text-slate-700"
      >
        {label}
      </label>
      <input
        id={id}
        name={name}
        type={type}
        placeholder={placeholder}
        maxLength={maxLength}
        autoComplete={autoComplete}
        aria-invalid={invalid}
        aria-describedby={invalid ? `${id}-error` : undefined}
        className={`mt-1 block w-full rounded-md border px-3 py-2 shadow-sm focus:outline-none focus:ring-1 ${
          uppercase ? "uppercase" : ""
        } ${
          invalid
            ? "border-red-300 focus:border-red-500 focus:ring-red-500"
            : "border-slate-300 focus:border-navy focus:ring-navy"
        }`}
      />
      {invalid ? (
        <p id={`${id}-error`} className="mt-1 text-xs text-red-600">
          {error}
        </p>
      ) : helper ? (
        <p className="mt-1 text-xs text-slate-500">{helper}</p>
      ) : null}
    </div>
  );
}
