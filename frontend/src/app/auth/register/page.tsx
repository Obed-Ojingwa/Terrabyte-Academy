"use client";

import Image from "next/image";
import Link from "next/link";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { z } from "zod";
import GoogleAuthButton from "@/components/auth/GoogleAuthButton";
import { useRegister } from "@/hooks/useAuth";
import academyLogo from "@/app/public/terrabyte_academy_logo.png";

const schema = z.object({
  first_name: z.string().trim().min(1, "Required").max(100),
  last_name: z.string().trim().min(1, "Required").max(100),
  email: z.string().trim().email("Valid email required"),
  phone: z.string().trim().min(1, "Phone number is required").max(20),
  location: z.string().trim().min(1, "Location is required").max(150),
  country: z.string().trim().min(1, "Country is required").max(100),
  password: z.string().min(8, "At least 8 characters"),
  confirm_password: z.string(),
}).refine((data) => data.password === data.confirm_password, {
  message: "Passwords don't match",
  path: ["confirm_password"],
});

type FormData = z.infer<typeof schema>;

const inputClassName =
  "h-9 w-full rounded-lg border border-slate-200 bg-white px-3 text-xs text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-blue-500 focus:ring-2 focus:ring-blue-100";

export default function RegisterPage() {
  const { mutate: registerAccount, isPending } = useRegister();
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<FormData>({ resolver: zodResolver(schema) });

  return (
    <main className="relative flex min-h-screen items-center justify-center overflow-hidden bg-[#f8faff] px-4 py-8 font-sans text-slate-950 sm:py-10">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 opacity-30"
        style={{
          backgroundImage:
            "linear-gradient(rgba(55,138,221,0.12) 1px,transparent 1px),linear-gradient(90deg,rgba(55,138,221,0.12) 1px,transparent 1px)",
          backgroundSize: "68px 68px",
        }}
      />

      <div className="relative z-10 w-full max-w-[392px]">
        <header className="mb-6 text-center">
          <Link href="/" aria-label="Terrabyte Academy home" className="inline-flex">
            <Image
              src={academyLogo}
              alt="Terrabyte Academy"
              width={220}
              height={64}
              priority
              className="mx-auto h-7 w-auto object-contain"
            />
          </Link>
          <h1 className="mt-5 text-2xl font-semibold tracking-tight text-slate-900">
            Create your account
          </h1>
          <p className="mt-1 font-serif text-xs text-slate-500">
            Join 2,400+ students already learning
          </p>
        </header>

        <section className="rounded-2xl border border-slate-200/90 bg-white p-5 shadow-[0_18px_48px_rgba(15,23,42,0.08)] sm:p-6">
          <GoogleAuthButton compact />

          <div className="relative my-4">
            <div className="absolute inset-0 flex items-center" aria-hidden="true">
              <div className="w-full border-t border-slate-200" />
            </div>
            <div className="relative flex justify-center">
              <span className="bg-white px-3 text-[10px] font-semibold uppercase tracking-[0.16em] text-slate-400">
                Or create account with email
              </span>
            </div>
          </div>

          <form
            onSubmit={handleSubmit((data) => registerAccount(data))}
            className="space-y-2.5"
          >
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="first_name"
                  className="mb-1 block text-[10px] font-semibold uppercase tracking-[0.14em] text-slate-600"
                >
                  First name
                </label>
                <input
                  {...register("first_name")}
                  id="first_name"
                  autoComplete="given-name"
                  placeholder="Adaeze"
                  className={inputClassName}
                />
                {errors.first_name && (
                  <p className="mt-1 text-xs text-red-600" role="alert">
                    {errors.first_name.message}
                  </p>
                )}
              </div>
              <div>
                <label
                  htmlFor="last_name"
                  className="mb-1 block text-[10px] font-semibold uppercase tracking-[0.14em] text-slate-600"
                >
                  Last name
                </label>
                <input
                  {...register("last_name")}
                  id="last_name"
                  autoComplete="family-name"
                  placeholder="Okonkwo"
                  className={inputClassName}
                />
                {errors.last_name && (
                  <p className="mt-1 text-xs text-red-600" role="alert">
                    {errors.last_name.message}
                  </p>
                )}
              </div>
            </div>

            <div>
              <label
                htmlFor="email"
                className="mb-1 block text-[10px] font-semibold uppercase tracking-[0.14em] text-slate-600"
              >
                Email
              </label>
              <input
                {...register("email")}
                id="email"
                type="email"
                autoComplete="email"
                placeholder="you@example.com"
                className={inputClassName}
              />
              {errors.email && (
                <p className="mt-1 text-xs text-red-600" role="alert">
                  {errors.email.message}
                </p>
              )}
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="phone"
                  className="mb-1 block text-[10px] font-semibold uppercase tracking-[0.14em] text-slate-600"
                >
                  Phone number
                </label>
                <input
                  {...register("phone")}
                  id="phone"
                  type="tel"
                  autoComplete="tel"
                  placeholder="+234 800 000 0000"
                  className={inputClassName}
                />
                {errors.phone && (
                  <p className="mt-1 text-xs text-red-600" role="alert">
                    {errors.phone.message}
                  </p>
                )}
              </div>
              <div>
                <label
                  htmlFor="country"
                  className="mb-1 block text-[10px] font-semibold uppercase tracking-[0.14em] text-slate-600"
                >
                  Country
                </label>
                <input
                  {...register("country")}
                  id="country"
                  autoComplete="country-name"
                  placeholder="Nigeria"
                  className={inputClassName}
                />
                {errors.country && (
                  <p className="mt-1 text-xs text-red-600" role="alert">
                    {errors.country.message}
                  </p>
                )}
              </div>
            </div>

            <div>
              <label
                htmlFor="location"
                className="mb-1 block text-[10px] font-semibold uppercase tracking-[0.14em] text-slate-600"
              >
                City / State / Region
              </label>
              <input
                {...register("location")}
                id="location"
                autoComplete="address-level2"
                placeholder="Lagos, Lagos State"
                className={inputClassName}
              />
              {errors.location && (
                <p className="mt-1 text-xs text-red-600" role="alert">
                  {errors.location.message}
                </p>
              )}
            </div>

            <div>
              <label
                htmlFor="password"
                className="mb-1 block text-[10px] font-semibold uppercase tracking-[0.14em] text-slate-600"
              >
                Password
              </label>
              <input
                {...register("password")}
                id="password"
                type="password"
                autoComplete="new-password"
                placeholder="Min. 8 characters"
                className={inputClassName}
              />
              {errors.password && (
                <p className="mt-1 text-xs text-red-600" role="alert">
                  {errors.password.message}
                </p>
              )}
            </div>

            <div>
              <label
                htmlFor="confirm_password"
                className="mb-1 block text-[10px] font-semibold uppercase tracking-[0.14em] text-slate-600"
              >
                Confirm password
              </label>
              <input
                {...register("confirm_password")}
                id="confirm_password"
                type="password"
                autoComplete="new-password"
                placeholder="Repeat password"
                className={inputClassName}
              />
              {errors.confirm_password && (
                <p className="mt-1 text-xs text-red-600" role="alert">
                  {errors.confirm_password.message}
                </p>
              )}
            </div>

            <button
              type="submit"
              disabled={isPending}
              className="mt-1 flex h-10 w-full items-center justify-center rounded-lg bg-[#2f5fe8] text-sm font-semibold text-white shadow-[0_7px_14px_rgba(47,95,232,0.2)] transition hover:bg-[#244fd0] disabled:cursor-wait disabled:opacity-60"
            >
              {isPending ? (
                <span className="h-5 w-5 animate-spin rounded-full border-2 border-white/40 border-t-white" />
              ) : (
                "Create Account"
              )}
            </button>
          </form>

          <p className="mt-5 text-center text-[10px] text-slate-500">
            By registering you agree to our{" "}
            <Link href="#" className="font-medium text-blue-700 hover:underline">
              Terms of Service
            </Link>
          </p>
        </section>

        <p className="mt-6 text-center text-xs text-slate-600">
          Already have an account?{" "}
          <Link
            href="/auth/login"
            className="font-semibold text-blue-700 transition hover:text-blue-800"
          >
            Sign in
          </Link>
        </p>
      </div>
    </main>
  );
}
