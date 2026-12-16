"use client";

import { useState } from "react";
import { FcGoogle } from "react-icons/fc";
import { toast } from "react-hot-toast";
import { getSupabaseBrowserClient, isSupabaseConfigured } from "@/lib/supabase";

export default function GoogleAuthButton({ compact = false }: { compact?: boolean }) {
  const [isStarting, setIsStarting] = useState(false);

  const startGoogleAuth = async () => {
    if (!isSupabaseConfigured) {
      toast.error("Google sign-in is not configured yet. Add the Supabase URL and anon key to the frontend environment.");
      return;
    }

    setIsStarting(true);
    try {
      const supabase = getSupabaseBrowserClient();
      const { error } = await supabase.auth.signInWithOAuth({
        provider: "google",
        options: {
          redirectTo: `${window.location.origin}/auth/callback`,
        },
      });
      if (error) throw error;
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Unable to start Google sign-in");
      setIsStarting(false);
    }
  };

  return (
    <div>
      <button
        type="button"
        onClick={startGoogleAuth}
        disabled={isStarting}
        className={`flex w-full items-center justify-center gap-3 border border-slate-200 bg-white px-4 font-semibold text-slate-800 shadow-sm transition hover:border-slate-300 hover:bg-slate-50 disabled:cursor-wait disabled:opacity-60 ${
          compact ? "rounded-lg py-2.5 text-[13px]" : "rounded-xl py-3.5 text-sm"
        }`}
      >
        <FcGoogle size={20} />
        {isStarting ? "Connecting to Google..." : "Continue with Google"}
      </button>
      {!isSupabaseConfigured && (
        <p className="mt-2 text-center text-xs text-amber-500">
          Add the Supabase frontend environment variables to enable this option.
        </p>
      )}
    </div>
  );
}
