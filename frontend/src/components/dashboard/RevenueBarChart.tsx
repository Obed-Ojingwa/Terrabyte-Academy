"use client";

import { Bar, BarChart, Cell, ResponsiveContainer, Tooltip, XAxis } from "recharts";

export type RevenuePoint = { month: string; value: number };

/** Loaded on demand (see admin dashboard) so the ~95 kB charting library doesn't delay the page. */
export default function RevenueBarChart({ data }: { data: RevenuePoint[] }) {
  return (
    <ResponsiveContainer width="100%" height={180}>
      <BarChart data={data} barSize={28}>
        <XAxis dataKey="month" tick={{fill:"#475569",fontSize:11}} axisLine={false} tickLine={false}/>
        <Tooltip contentStyle={{background:"#ffffff",border:"0.5px solid rgba(148,163,184,0.3)",borderRadius:8,fontSize:11}} formatter={(v:number)=>[`₦${(v/1000000).toFixed(2)}M`,`Revenue`]} labelStyle={{color:"#475569"}} cursor={{fill:"rgba(15,23,42,0.04)"}}/>
        <Bar dataKey="value" radius={[6,6,0,0]}>{data.map((_,i)=><Cell key={i} fill={i===data.length-1?"#2389ff":`rgba(35,137,255,${0.3+i*0.12})`}/>)}</Bar>
      </BarChart>
    </ResponsiveContainer>
  );
}
