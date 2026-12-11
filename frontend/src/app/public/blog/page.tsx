"use client";

import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import api from "@/lib/api";
import PublicHeader from "@/components/ui/PublicHeader";

export default function PublicBlogPage() {
  const { data: posts = [] } = useQuery({ queryKey: ["public-blog"], queryFn: async () => (await api.get("/blog")).data });

  return (
    <div className="page-light min-h-screen pt-20 px-6 py-24 text-slate-950">
      <PublicHeader />
      <div className="mx-auto max-w-6xl">
        <p className="text-sm font-semibold uppercase tracking-[0.2em] text-brand-600">Terrabyte Academy · Journal</p>
        <h1 className="mt-3 text-4xl font-black tracking-tight">Insights, updates, and learning stories</h1>
        <p className="mt-3 max-w-2xl text-slate-600">Read the latest articles and practical perspectives from our academy team.</p>
        <div className="mt-10 grid gap-6 md:grid-cols-2">
          {posts.map((post: any) => (
            <Link key={post.id} href={`/public/blog/${post.slug}`} className="group overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-sm transition hover:-translate-y-1 hover:shadow-xl hover:shadow-blue-950/10">
              {post.cover_url || post.content_images?.[0] ? (
                <img src={post.cover_url || post.content_images[0]} alt={`${post.title} cover`} className="h-56 w-full object-cover transition duration-500 group-hover:scale-[1.02]" />
              ) : (
                <div className="grid h-56 place-items-center bg-gradient-to-br from-[#071733] via-[#10356c] to-brand-500"><span className="text-lg font-black uppercase tracking-[0.25em] text-white/80">Academy Journal</span></div>
              )}
              <div className="p-6">
                <div className="text-xs font-bold uppercase tracking-[0.16em] text-brand-600">{post.category ?? "Insights"}</div>
                <h2 className="mt-2 text-xl font-bold text-slate-950">{post.title}</h2>
                <p className="mt-3 line-clamp-3 text-sm leading-6 text-slate-600">{post.excerpt ?? "Read more about this update."}</p>
                {!!post.content_images?.length && <p className="mt-3 text-xs font-medium text-slate-500">{post.content_images.length} article {post.content_images.length === 1 ? "image" : "images"}</p>}
                <span className="mt-5 inline-block text-sm font-semibold text-brand-600">Read article →</span>
              </div>
            </Link>
          ))}
          {!posts.length && <p className="text-slate-500 md:col-span-2">No articles have been published yet. Please check back soon.</p>}
        </div>
      </div>
    </div>
  );
}
