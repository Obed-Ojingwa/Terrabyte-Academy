"use client";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import BrandLogo from "@/components/ui/BrandLogo";
import Link from "next/link";
import { useRegister } from "@/hooks/useAuth";
import GoogleAuthButton from "@/components/auth/GoogleAuthButton";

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
const inputCls = "w-full bg-white border border-slate-200 focus:border-brand-500 text-slate-950 placeholder:text-slate-400 rounded-xl px-4 py-3 text-sm outline-none transition-all focus:ring-1 focus:ring-brand-500/40";

export default function RegisterPage() {
  const { mutate: reg, isPending } = useRegister();
  const { register, handleSubmit, formState: { errors } } = useForm<FormData>({ resolver: zodResolver(schema) });
  return (
    <div className="min-h-screen page-light flex items-center justify-center px-6 py-16 text-slate-950">
      <div className="absolute inset-0 opacity-[0.03]" style={{ backgroundImage: "linear-gradient(#378add 1px,transparent 1px),linear-gradient(90deg,#378add 1px,transparent 1px)", backgroundSize: "60px 60px" }} />
      <div className="relative w-full max-w-lg">
        <div className="text-center mb-8">
          <BrandLogo className="mb-8" />
          <h1 className="text-3xl font-black text-black tracking-tight">Create your account</h1>
          <p className="text-black/60 text-sm mt-2">Join 2,400+ students already learning</p>
        </div>
        <div className="page-surface rounded-3xl p-8">
          <GoogleAuthButton />
          <div className="relative my-6"><div className="absolute inset-0 flex items-center"><div className="w-full border-t border-slate-200" /></div><div className="relative flex justify-center"><span className="bg-white px-3 text-xs font-semibold uppercase tracking-widest text-slate-400">or create account with email</span></div></div>
          <form onSubmit={handleSubmit((d) => reg(d))} className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div><label className="block text-xs font-semibold text-black/60 uppercase tracking-widest mb-2">First Name</label><input {...register("first_name")} placeholder="Adaeze" className={inputCls} />{errors.first_name && <p className="text-red-600 text-xs mt-1">⚠ {errors.first_name.message}</p>}</div>
              <div><label className="block text-xs font-semibold text-black/60 uppercase tracking-widest mb-2">Last Name</label><input {...register("last_name")} placeholder="Okonkwo" className={inputCls} />{errors.last_name && <p className="text-red-600 text-xs mt-1">⚠ {errors.last_name.message}</p>}</div>
            </div>
            <div><label className="block text-xs font-semibold text-black/60 uppercase tracking-widest mb-2">Email</label><input {...register("email")} type="email" placeholder="you@example.com" className={inputCls} />{errors.email && <p className="text-red-600 text-xs mt-1">⚠ {errors.email.message}</p>}</div>
            <div className="grid grid-cols-2 gap-4">
              <div><label className="block text-xs font-semibold text-black/60 uppercase tracking-widest mb-2">Phone number</label><input {...register("phone")} type="tel" autoComplete="tel" placeholder="+234 800 000 0000" className={inputCls} />{errors.phone && <p className="text-red-600 text-xs mt-1">⚠ {errors.phone.message}</p>}</div>
              <div><label className="block text-xs font-semibold text-black/60 uppercase tracking-widest mb-2">Country</label><input {...register("country")} autoComplete="country-name" placeholder="Nigeria" className={inputCls} />{errors.country && <p className="text-red-600 text-xs mt-1">⚠ {errors.country.message}</p>}</div>
            </div>
            <div><label className="block text-xs font-semibold text-black/60 uppercase tracking-widest mb-2">City / State / Region</label><input {...register("location")} autoComplete="address-level2" placeholder="Lagos, Lagos State" className={inputCls} />{errors.location && <p className="text-red-600 text-xs mt-1">⚠ {errors.location.message}</p>}</div>
            <div><label className="block text-xs font-semibold text-black/60 uppercase tracking-widest mb-2">Password</label><input {...register("password")} type="password" placeholder="Min. 8 characters" className={inputCls} />{errors.password && <p className="text-red-600 text-xs mt-1">⚠ {errors.password.message}</p>}</div>
            <div><label className="block text-xs font-semibold text-black/60 uppercase tracking-widest mb-2">Confirm Password</label><input {...register("confirm_password")} type="password" placeholder="Repeat password" className={inputCls} />{errors.confirm_password && <p className="text-red-600 text-xs mt-1">⚠ {errors.confirm_password.message}</p>}</div>
            <button type="submit" disabled={isPending} className="w-full bg-brand-500 hover:bg-brand-600 disabled:opacity-50 text-black font-bold py-3.5 rounded-xl transition-all flex items-center justify-center mt-2 shadow-lg shadow-brand-900/40">
              {isPending ? <span className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" /> : "Create Account"}
            </button>
          </form>
          <p className="text-center text-xs text-black/80 mt-6">By registering you agree to our <Link href="#" className="text-brand-600 hover:underline">Terms of Service</Link></p>
        </div>
        <p className="text-center text-sm text-black/80 mt-8">Already have an account? <Link href="/auth/login" className="text-brand-600 font-semibold hover:text-brand-700 transition-colors">Sign in</Link></p>
      </div>
    </div>
  );
}
