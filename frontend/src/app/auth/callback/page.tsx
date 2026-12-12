"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import axios from "axios";
import { toast } from "react-hot-toast";
import { dashboardPathForRole } from "@/hooks/useAuth";
import api from "@/lib/api";
import { getSupabaseBrowserClient } from "@/lib/supabase";
import { useAuthStore } from "@/store/authStore";
import type { TokenResponse } from "@/types/auth";
import BrandLogo from "@/components/ui/BrandLogo";

export default function GoogleAuthCallbackPage() {
  const router = useRouter();
  const started = useRef(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  useEffect(() => {
    if (started.current) return;
    started.current = true;

    const finishGoogleSignIn = async () => {
      const query = new URLSearchParams(window.location.search);
      const providerError = query.get("error_description") || query.get("error");
      if (providerError) {
        throw new Error(providerError);
      }

      const code = query.get("code");
      if (!code) {
        throw new Error("Google did not return a sign-in code. Please try again.");
      }

      const supabase = getSupabaseBrowserClient();
      const { data, error } = await supabase.auth.exchangeCodeForSession(code);
      if (error) throw error;
      if (!data.session?.access_token) {
        throw new Error("Google sign-in completed without an authenticated session.");
      }

      const { data: appSession } = await api.post<TokenResponse>("/auth/google", {
        access_token: data.session.access_token,
      });

      const { error: clearSessionError } = await supabase.auth.signOut({ scope: "local" });
      if (clearSessionError) {
        console.warn("Temporary Supabase session could not be cleared");
      }

      useAuthStore.getState().login(appSession.user, appSession.access_token, appSession.refresh_token);
      toast.success(`Welcome, ${appSession.user.first_name}!`);
      router.replace(dashboardPathForRole(appSession.user.role.name));
    };

    finishGoogleSignIn().catch(async (error: unknown) => {
      try {
        await getSupabaseBrowserClient().auth.signOut({ scope: "local" });
      } catch {
        console.warn("Temporary Supabase session cleanup failed");
      }

      const detail = axios.isAxiosError(error) && typeof error.response?.data?.detail === "string"
        ? error.response.data.detail
        : error instanceof Error
          ? error.message
          : "Google sign-in failed. Please try again.";
      setErrorMessage(detail);
      toast.error(detail);
    });
  }, [router]);

  return (
    <main className="page-light flex min-h-screen items-center justify-center px-6 py-12 text-slate-950">
      <section className="page-surface w-full max-w-md rounded-3xl p-8 text-center shadow-xl">
        <BrandLogo className="mx-auto mb-8" />
        {errorMessage ? (
          <>
            <h1 className="text-2xl font-black">Google sign-in couldn&apos;t finish</h1>
            <p role="alert" className="mt-3 text-sm leading-6 text-rose-600">{errorMessage}</p>
            <div className="mt-6 flex flex-col gap-3">
              <Link href="/auth/login" className="rounded-xl bg-brand-500 px-4 py-3 text-sm font-bold text-white transition hover:bg-brand-600">
                Return to sign in
              </Link>
              <Link href="/auth/register" className="text-sm font-semibold text-brand-700 hover:underline">
                Create an account
              </Link>
            </div>
          </>
        ) : (
          <>
            <div className="mx-auto mb-5 h-10 w-10 animate-spin rounded-full border-4 border-brand-100 border-t-brand-500" />
            <h1 className="text-2xl font-black">Finishing sign-in</h1>
            <p className="mt-2 text-sm text-slate-500">Verifying your Google account and preparing your student dashboard...</p>
          </>
        )}
      </section>
    </main>
  );
}
