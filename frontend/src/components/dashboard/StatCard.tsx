import { ReactNode } from "react";
import { cn } from "@/lib/utils";

interface Props { label: string; value: number | string; icon: ReactNode; color?: "blue"|"green"|"yellow"|"purple"|"red"; change?: number; }

const colorMap = { blue: "bg-blue-500/10 text-blue-600", green: "bg-emerald-500/10 text-emerald-600", yellow: "bg-amber-500/10 text-amber-600", purple: "bg-violet-500/10 text-violet-600", red: "bg-rose-500/10 text-rose-600" };

export default function StatCard({ label, value, icon, color = "blue", change }: Props) {
  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-[0_2px_8px_rgba(15,23,42,0.035)] transition-shadow hover:shadow-[0_8px_24px_rgba(15,23,42,0.07)]">
      <div className="flex items-center gap-3">
        <div className={cn("flex h-9 w-9 shrink-0 items-center justify-center rounded-xl", colorMap[color])}>{icon}</div>
        <p className="min-w-0 flex-1 truncate text-sm font-semibold text-slate-700">{label}</p>
        {change !== undefined && <span className={cn("rounded-full px-2 py-1 text-[10px] font-semibold", change >= 0 ? "bg-emerald-50 text-emerald-700" : "bg-rose-50 text-rose-700")}>{change >= 0 ? "+" : ""}{change}%</span>}
      </div>
      <p className="mt-3 text-3xl font-bold tracking-tight text-slate-950">{value}</p>
    </div>
  );
}
