"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowLeft, ArrowRight, Clock3 } from "lucide-react";
import { useQuery } from "@tanstack/react-query";
import api from "@/lib/api";
import PublicHeader from "@/components/ui/PublicHeader";
import PublicFooter from "@/components/ui/PublicFooter";

type BlogPost = {
  id: string;
  title: string;
  slug: string;
  excerpt?: string | null;
  content?: string | null;
  cover_url?: string | null;
  content_images?: string[];
  category?: string | null;
  published_at?: string | null;
  created_at: string;
};

const POSTS_PER_PAGE = 8;

function getPostDate(post: BlogPost): string {
  const dateValue = post.published_at ?? post.created_at;
  const date = new Date(dateValue);
  return Number.isNaN(date.getTime())
    ? "Recently published"
    : date.toLocaleDateString("en-NG", { month: "short", day: "numeric" });
}

function getReadingTime(post: BlogPost): number {
  const words = (post.content ?? post.excerpt ?? "")
    .replace(/[#*{}]/g, " ")
    .trim()
    .split(/\s+/)
    .filter(Boolean).length;
  return Math.max(1, Math.ceil(words / 200));
}

function PostImage({
  post,
  className,
}: {
  post: BlogPost;
  className: string;
}) {
  const imageUrl = post.cover_url || post.content_images?.[0];

  if (!imageUrl) {
    return (
      <div
        className={`${className} grid place-items-center bg-gradient-to-br from-[#dce9fb] via-[#eaf1fc] to-[#f4f7fc]`}
        aria-label="Terrabyte Academy article"
      >
        <span className="text-xs font-bold uppercase tracking-[0.2em] text-blue-700/70">
          Terrabyte Academy
        </span>
      </div>
    );
  }

  return (
    <img
      src={imageUrl}
      alt={`${post.title} cover`}
      className={`${className} object-cover`}
      loading="lazy"
    />
  );
}

function CategoryTag({ category }: { category?: string | null }) {
  return (
    <span className="inline-flex max-w-full rounded-full bg-blue-50 px-2.5 py-1 text-[10px] font-semibold text-blue-800">
      {category?.trim() || "Insights"}
    </span>
  );
}

function ReadingMeta({ post, light = false }: { post: BlogPost; light?: boolean }) {
  const textColor = light ? "text-white/75" : "text-slate-500";

  return (
    <span className={`inline-flex items-center gap-1.5 text-[11px] ${textColor}`}>
      <span>{getPostDate(post)}</span>
      <span aria-hidden="true">·</span>
      <Clock3 size={12} aria-hidden="true" />
      <span>{getReadingTime(post)} min read</span>
    </span>
  );
}

function BlogPostCard({ post }: { post: BlogPost }) {
  return (
    <Link
      href={`/public/blog/${post.slug}`}
      className="group flex h-full flex-col overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm transition duration-200 hover:-translate-y-1 hover:shadow-lg hover:shadow-slate-900/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
    >
      <PostImage
        post={post}
        className="h-36 w-full transition duration-300 group-hover:scale-[1.02]"
      />
      <div className="flex flex-1 flex-col p-4">
        <CategoryTag category={post.category} />
        <h3 className="mt-2 line-clamp-2 text-sm font-bold leading-5 text-slate-900 group-hover:text-blue-700">
          {post.title}
        </h3>
        <p className="mt-2 line-clamp-3 flex-1 text-xs leading-5 text-slate-600">
          {post.excerpt || "Explore ideas, updates, and practical insights from Terrabyte Academy."}
        </p>
        <div className="mt-3">
          <ReadingMeta post={post} />
        </div>
      </div>
    </Link>
  );
}

export default function PublicBlogPage() {
  const [page, setPage] = useState(1);
  const {
    data: posts = [],
    isLoading,
    isError,
    refetch,
    isFetching,
  } = useQuery<BlogPost[]>({
    queryKey: ["public-blog"],
    queryFn: async () => (await api.get("/blog")).data,
  });

  const pageCount = Math.ceil(posts.length / POSTS_PER_PAGE);
  const pagePosts = posts.slice((page - 1) * POSTS_PER_PAGE, page * POSTS_PER_PAGE);
  const featuredPost = pagePosts[0];
  const latestPosts = pagePosts.slice(1, 5);
  const morePosts = pagePosts.slice(5);

  return (
    <div className="flex min-h-screen flex-col bg-[#f7f8fa] pt-16 font-sans text-slate-950">
      <PublicHeader />
      <main className="mx-auto w-full max-w-6xl flex-1 px-5 pb-12 pt-8 sm:px-8 sm:pt-12">
        {isLoading ? (
          <div className="animate-pulse space-y-10" aria-label="Loading blog posts">
            <div className="grid gap-6 lg:grid-cols-[1.8fr_.8fr]">
              <div className="h-[340px] rounded-xl bg-slate-200" />
              <div className="space-y-4">
                <div className="h-7 w-36 rounded bg-slate-200" />
                {Array.from({ length: 4 }).map((_, index) => (
                  <div key={index} className="h-16 rounded-lg bg-slate-200" />
                ))}
              </div>
            </div>
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {Array.from({ length: 3 }).map((_, index) => (
                <div key={index} className="h-64 rounded-xl bg-slate-200" />
              ))}
            </div>
          </div>
        ) : isError ? (
          <section className="rounded-2xl border border-red-100 bg-white px-6 py-14 text-center shadow-sm">
            <h1 className="text-xl font-bold text-slate-900">We couldn&apos;t load the blog</h1>
            <p className="mt-2 text-sm text-slate-600">
              Please check your connection and try again.
            </p>
            <button
              type="button"
              onClick={() => refetch()}
              disabled={isFetching}
              className="mt-5 rounded-lg bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-blue-700 disabled:opacity-60"
            >
              {isFetching ? "Trying again..." : "Try again"}
            </button>
          </section>
        ) : posts.length === 0 ? (
          <section className="rounded-2xl border border-slate-200 bg-white px-6 py-16 text-center shadow-sm">
            <p className="text-xs font-bold uppercase tracking-[0.2em] text-blue-700">
              Terrabyte Academy · Journal
            </p>
            <h1 className="mt-3 text-2xl font-bold tracking-tight text-slate-900">
              Insights, updates, and learning stories
            </h1>
            <p className="mt-3 text-sm text-slate-600">
              No articles have been published yet. Please check back soon.
            </p>
          </section>
        ) : (
          <>
            <section
              aria-label="Featured and latest posts"
              className="grid gap-6 lg:grid-cols-[1.8fr_.8fr]"
            >
              {featuredPost && (
                <Link
                  href={`/public/blog/${featuredPost.slug}`}
                  className="group relative flex min-h-[330px] overflow-hidden rounded-xl bg-slate-200 shadow-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 sm:min-h-[370px]"
                >
                  <PostImage
                    post={featuredPost}
                    className="absolute inset-0 h-full w-full transition duration-500 group-hover:scale-[1.02]"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/30 to-transparent" />
                  <div className="relative mt-auto w-full p-5 text-white sm:p-7">
                    <CategoryTag category={featuredPost.category} />
                    <h1 className="mt-3 max-w-2xl text-xl font-bold leading-tight sm:text-2xl">
                      {featuredPost.title}
                    </h1>
                    {featuredPost.excerpt && (
                      <p className="mt-2 line-clamp-2 max-w-2xl text-xs leading-5 text-white/85 sm:text-sm">
                        {featuredPost.excerpt}
                      </p>
                    )}
                    <div className="mt-3">
                      <ReadingMeta post={featuredPost} light />
                    </div>
                  </div>
                </Link>
              )}

              {latestPosts.length > 0 && (
                <aside aria-labelledby="latest-posts-heading">
                  <h2
                    id="latest-posts-heading"
                    className="mb-3 text-lg font-bold tracking-tight text-slate-900"
                  >
                    Latest posts
                  </h2>
                  <div className="space-y-3">
                    {latestPosts.map((post) => (
                      <Link
                        key={post.id}
                        href={`/public/blog/${post.slug}`}
                        className="group flex gap-3 rounded-lg p-1 transition hover:bg-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
                      >
                        <PostImage
                          post={post}
                          className="h-[68px] w-[76px] shrink-0 rounded-lg bg-slate-100 transition group-hover:brightness-95"
                        />
                        <span className="min-w-0 py-0.5">
                          <span className="line-clamp-2 block text-xs font-semibold leading-4 text-slate-900 group-hover:text-blue-700">
                            {post.title}
                          </span>
                          <span className="mt-1.5 block">
                            <ReadingMeta post={post} />
                          </span>
                        </span>
                      </Link>
                    ))}
                  </div>
                </aside>
              )}
            </section>

            {morePosts.length > 0 && (
              <section aria-labelledby="more-posts-heading" className="mt-10 sm:mt-12">
                <div className="mb-4 flex items-center justify-between gap-4">
                  <div>
                    <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-blue-700">
                      Terrabyte Academy
                    </p>
                    <h2
                      id="more-posts-heading"
                      className="mt-1 text-lg font-bold tracking-tight text-slate-900"
                    >
                      More stories &amp; insights
                    </h2>
                  </div>
                </div>
                <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                  {morePosts.map((post) => (
                    <BlogPostCard key={post.id} post={post} />
                  ))}
                </div>
              </section>
            )}

            {pageCount > 1 && (
              <nav
                aria-label="Blog pages"
                className="mt-8 flex items-center justify-center gap-1.5"
              >
                <button
                  type="button"
                  onClick={() => setPage((current) => Math.max(1, current - 1))}
                  disabled={page === 1}
                  aria-label="Previous page"
                  className="grid h-9 w-9 place-items-center rounded-lg text-slate-600 transition hover:bg-white hover:text-blue-700 disabled:cursor-not-allowed disabled:opacity-40"
                >
                  <ArrowLeft size={16} aria-hidden="true" />
                </button>
                {Array.from({ length: pageCount }, (_, index) => index + 1).map((pageNumber) => (
                  <button
                    key={pageNumber}
                    type="button"
                    onClick={() => setPage(pageNumber)}
                    aria-label={`Page ${pageNumber}`}
                    aria-current={pageNumber === page ? "page" : undefined}
                    className={`grid h-9 min-w-9 place-items-center rounded-lg px-2 text-xs font-semibold transition ${
                      pageNumber === page
                        ? "bg-blue-600 text-white shadow-sm"
                        : "text-slate-700 hover:bg-white hover:text-blue-700"
                    }`}
                  >
                    {pageNumber}
                  </button>
                ))}
                <button
                  type="button"
                  onClick={() => setPage((current) => Math.min(pageCount, current + 1))}
                  disabled={page === pageCount}
                  aria-label="Next page"
                  className="grid h-9 w-9 place-items-center rounded-lg text-slate-600 transition hover:bg-white hover:text-blue-700 disabled:cursor-not-allowed disabled:opacity-40"
                >
                  <ArrowRight size={16} aria-hidden="true" />
                </button>
              </nav>
            )}
          </>
        )}
      </main>
      <PublicFooter />
    </div>
  );
}
