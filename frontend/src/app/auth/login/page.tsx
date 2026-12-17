"use client";

import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { Eye, EyeOff } from "lucide-react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import GoogleAuthButton from "@/components/auth/GoogleAuthButton";
import { useLogin } from "@/hooks/useAuth";
import academyLogo from "@/app/public/terrabyte_academy_logo.png";

const schema = z.object({
  email: z.string().email("Enter a valid email"),
  password: z.string().min(6, "At least 6 characters"),
});

type FormData = z.infer<typeof schema>;

const inputClassName =
  "h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-blue-500 focus:ring-2 focus:ring-blue-100";

const learningStats = [
  { value: "2,400+", label: "Students" },
  { value: "48", label: "Courses" },
  { value: "95%", label: "Completion" },
];

export default function LoginPage() {
  const { mutate: login, isPending } = useLogin();
  const [showPassword, setShowPassword] = useState(false);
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

      <div className="relative z-10 w-full max-w-[420px]">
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
            Welcome back
          </h1>
          <p className="mt-1 font-serif text-xs text-slate-500">
            Sign in to continue your learning journey
          </p>
        </header>

        <section className="rounded-2xl border border-slate-200/90 bg-white p-5 shadow-[0_18px_48px_rgba(15,23,42,0.08)] sm:p-6">
          <GoogleAuthButton compact />

          <div className="relative my-5">
            <div className="absolute inset-0 flex items-center" aria-hidden="true">
              <div className="w-full border-t border-slate-200" />
            </div>
            <div className="relative flex justify-center">
              <span className="bg-white px-3 text-[10px] font-semibold uppercase tracking-[0.16em] text-slate-400">
                Or sign in with email
              </span>
            </div>
          </div>

          <form onSubmit={handleSubmit((data) => login(data))} className="space-y-4">
            <div>
              <label
                htmlFor="email"
                className="mb-1.5 block text-[10px] font-semibold uppercase tracking-[0.14em] text-slate-600"
              >
                Email Address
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

            <div>
              <div className="mb-1.5 flex items-center justify-between gap-3">
                <label
                  htmlFor="password"
                  className="block text-[10px] font-semibold uppercase tracking-[0.14em] text-slate-600"
                >
                  Password
                </label>
                <Link
                  href="/auth/forgot-password"
                  className="text-xs font-medium text-blue-700 hover:text-blue-800 hover:underline"
                >
                  Forgot password?
                </Link>
              </div>
              <div className="relative">
                <input
                  {...register("password")}
                  id="password"
                  type={showPassword ? "text" : "password"}
                  autoComplete="current-password"
                  placeholder="••••••••"
                  className={`${inputClassName} pr-11`}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((visible) => !visible)}
                  aria-label={showPassword ? "Hide password" : "Show password"}
                  aria-pressed={showPassword}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-md p-1.5 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
                >
                  {showPassword ? (
                    <EyeOff size={16} aria-hidden="true" />
                  ) : (
                    <Eye size={16} aria-hidden="true" />
                  )}
                </button>
              </div>
              {errors.password && (
                <p className="mt-1 text-xs text-red-600" role="alert">
                  {errors.password.message}
                </p>
              )}
            </div>

            <button
              type="submit"
              disabled={isPending}
              className="flex h-10 w-full items-center justify-center gap-2 rounded-lg bg-[#2f5fe8] text-sm font-semibold text-white shadow-[0_7px_14px_rgba(47,95,232,0.2)] transition hover:bg-[#244fd0] disabled:cursor-wait disabled:opacity-60"
            >
              {isPending ? (
                <span className="h-5 w-5 animate-spin rounded-full border-2 border-white/40 border-t-white" />
              ) : (
                <>Sign In <span aria-hidden="true">→</span></>
              )}
            </button>
          </form>

          <div className="relative my-5">
            <div className="absolute inset-0 flex items-center" aria-hidden="true">
              <div className="w-full border-t border-slate-200" />
            </div>
            <div className="relative flex justify-center">
              <span className="bg-white px-3 text-[10px] font-medium text-slate-500">
                New to Terrabyte?
              </span>
            </div>
          </div>

          <Link
            href="/auth/register"
            className="flex h-10 w-full items-center justify-center rounded-lg border border-slate-200 bg-white text-sm font-semibold text-slate-700 transition hover:border-blue-200 hover:bg-blue-50 hover:text-blue-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
          >
            Create an Account
          </Link>
        </section>

        <section aria-label="Student story and learning statistics" className="mt-5">
          <div className="rounded-xl border border-blue-100 bg-white/80 px-4 py-3 text-center shadow-sm">
            <p className="font-serif text-xs leading-relaxed text-slate-600">
              &ldquo;The investment I made at Terrabyte paid back tenfold within six months of graduating.&rdquo;
            </p>
            <p className="mt-2 text-xs font-semibold text-slate-800">Emeka Nwosu</p>
            <p className="text-[10px] text-slate-500">Data Engineer, Flutterwave</p>
          </div>
          <div className="mt-3 grid grid-cols-3 gap-2">
            {learningStats.map((stat) => (
              <div
                key={stat.label}
                className="rounded-lg border border-slate-200/90 bg-white/90 px-2 py-2 text-center shadow-sm"
              >
                <p className="text-sm font-bold text-slate-900">{stat.value}</p>
                <p className="mt-0.5 text-[10px] text-slate-500">{stat.label}</p>
              </div>
            ))}
          </div>
        </section>
      </div>
    </main>
  );
}
