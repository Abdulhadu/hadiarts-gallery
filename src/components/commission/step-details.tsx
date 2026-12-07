"use client";

import type { UseFormReturn } from "react-hook-form";
import { countryName } from "@/lib/countries";
import type { OrderForm } from "./commission-form";
import { FieldError, inputClass, StepHeading } from "./form-ui";

export type Country = { code: string; name: string };

export function StepDetails({ form, countries }: { form: UseFormReturn<OrderForm>; countries: Country[] }) {
  const errors = form.formState.errors;
  const country = form.watch("country");
  const field = (name: "name" | "email" | "whatsapp") => ({
    ...form.register(name),
    "aria-invalid": Boolean(errors[name]),
    "aria-describedby": errors[name] ? `${name}-error` : undefined,
  });
  return (
    <div>
      <StepHeading title="Your details" intro="Hadi uses these only to reply about your painting and to ship it." />
      <div className="mt-6 grid gap-6 sm:grid-cols-2">
        <label className="block font-medium">
          Your name
          <input {...field("name")} autoComplete="name" className={inputClass} />
          <FieldError id="name-error" message={errors.name?.message} />
        </label>
        <label className="block font-medium">
          Email
          <input {...field("email")} type="email" autoComplete="email" inputMode="email" className={inputClass} />
          <FieldError id="email-error" message={errors.email?.message} />
        </label>
        <label className="block font-medium">
          WhatsApp <span className="text-graphite font-normal">(optional)</span>
          <input
            {...field("whatsapp")}
            type="tel"
            autoComplete="tel"
            placeholder="+44 7700 900123"
            className={inputClass}
          />
          <FieldError id="whatsapp-error" message={errors.whatsapp?.message} />
        </label>
        <label className="block font-medium">
          Shipping country
          <select
            {...form.register("country")}
            autoComplete="country"
            aria-invalid={Boolean(errors.country)}
            className={inputClass}
          >
            <option value="">Choose a country</option>
            {countries.map((c) => (
              <option key={c.code} value={c.code}>
                {c.name}
              </option>
            ))}
          </select>
          <FieldError id="country-error" message={errors.country?.message} />
        </label>
      </div>
      <p className="text-graphite mt-6 text-sm">
        {country
          ? `Shipping to ${countryName(country)} by DHL Express is quoted on your invoice.`
          : "Shipping by DHL Express is quoted on your invoice."}
      </p>
    </div>
  );
}
