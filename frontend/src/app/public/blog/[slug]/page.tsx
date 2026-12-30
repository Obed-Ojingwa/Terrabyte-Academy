"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import api from "@/lib/api";
import PublicFooter from "@/components/ui/PublicFooter";
import PublicHeader from "@/components/ui/PublicHeader";
import BlogArticleContent from "@/components/blog/BlogArticleContent";
import BlogImageGallery from "@/components/blog/BlogImageGallery";

export default function BlogPostPage() {
  const params = useParams();
  const slugValue = params?.slug;
  const slug = Array.isArray(slugValue) ? slugValue[0] : slugValue;
  const { data: post, isLoading, isError } = useQuery({
    queryKey: ["public-blog-post", slug],
    queryFn: async () => (await api.get(`/blog/${encodeURIComponent(slug ?? "")}`)).data,
    enabled: Boolean(slug),
  });

  return (
    <div className="page-light flex min-h-screen flex-col pt-24 text-slate-950">
      <PublicHeader />
      <main className="mx-auto w-full max-w-3xl flex-1 px-6 pb-20">
        <Link href="/public/blog" className="text-sm font-semibold text-brand-600 hover:underline">← Back to blog</Link>
        {isLoading ? (
          <div className="mt-8 h-72 animate-pulse rounded-3xl bg-slate-200" />
        ) : isError || !post ? (
          <div className="mt-8 rounded-3xl border border-slate-200 bg-white p-8">
            <h1 className="text-2xl font-bold">Article unavailable</h1>
            <p className="mt-2 text-slate-600">This article may have been unpublished or removed.</p>
          </div>
        ) : (
          <article className="mt-8">
            {post.cover_url && <img src={post.cover_url} alt={`${post.title} cover`} className="mb-8 max-h-[28rem] w-full rounded-3xl object-cover shadow-lg shadow-blue-950/10" />}
            <p className="text-sm font-semibold uppercase tracking-widest text-brand-600">{post.category || "Terrabyte Academy"}</p>
            <h1 className="mt-3 text-4xl font-black tracking-tight">{post.title}</h1>
            {(post.published_at || post.created_at) && (
              <p className="mt-3 text-sm text-slate-500">
                {new Date(post.published_at || post.created_at).toLocaleDateString("en-NG", {
                  month: "long",
                  day: "numeric",
                  year: "numeric",
                })}
              </p>
            )}
            {post.excerpt && <p className="mt-5 text-lg text-slate-600">{post.excerpt}</p>}
            <BlogImageGallery images={post.content_images ?? []} />
            <div className="mt-8">
              <BlogArticleContent content={post.content} />
            </div>
          </article>
        )}
      </main>
      <PublicFooter />
    </div>
  );
}
