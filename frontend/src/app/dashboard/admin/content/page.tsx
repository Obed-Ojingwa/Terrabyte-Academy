"use client";
import { FormEvent, useEffect, useMemo, useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import axios from "axios";
import api from "@/lib/api";
import { toast } from "react-hot-toast";
import HomepageHeroManager from "@/components/site/HomepageHeroManager";

type BlogFormState = {
  title: string;
  slug: string;
  excerpt: string;
  content: string;
  category: string;
  cover_url: string;
  is_published: boolean;
};

type EventFormState = {
  title: string;
  description: string;
  start_date: string;
  end_date: string;
  type: string;
  location: string;
  link: string;
  is_online: boolean;
};

const emptyPostForm = (): BlogFormState => ({
  title: "",
  slug: "",
  excerpt: "",
  content: "",
  category: "",
  cover_url: "",
  is_published: false,
});

const emptyEventForm = (): EventFormState => ({
  title: "",
  description: "",
  start_date: "",
  end_date: "",
  type: "",
  location: "",
  link: "",
  is_online: true,
});

const toLocalDateTime = (value?: string | null) => {
  if (!value) return "";
  const date = new Date(value);
  return new Date(date.getTime() - date.getTimezoneOffset() * 60_000).toISOString().slice(0, 16);
};

const toIsoDateTime = (value: string) => value ? new Date(value).toISOString() : null;

export default function AdminContentPage() {
  const qc = useQueryClient();
  const [tab, setTab] = useState<"blog" | "events" | "payments" | "certificates" | "appearance">("blog");
  const [postForm, setPostForm] = useState<BlogFormState>(emptyPostForm);
  const [editingPostSlug, setEditingPostSlug] = useState<string | null>(null);
  const [eventForm, setEventForm] = useState<EventFormState>(emptyEventForm);
  const [editingEventId, setEditingEventId] = useState<string | null>(null);

  useEffect(() => {
    const requestedTab = new URLSearchParams(window.location.search).get("tab");
    if (requestedTab === "blog" || requestedTab === "events") setTab(requestedTab);
  }, []);

  const { data: blogPosts = [], isLoading: blogLoading } = useQuery({
    queryKey: ["admin-blog"],
    queryFn: async () => (await api.get("/blog/manage")).data,
  });
  const { data: events = [] } = useQuery({ queryKey: ["admin-events"], queryFn: async () => (await api.get("/events")).data });
  const { data: paymentsData } = useQuery({ queryKey: ["admin-payments"], queryFn: async () => (await api.get("/payments/history")).data });
  const { data: certificates = [] } = useQuery({
    queryKey: ["admin-certificates"],
    queryFn: async () => (await api.get("/certificates/")).data,
    refetchInterval: (query) =>
      query.state.data?.some((certificate: { status: string }) => certificate.status === "generating") ? 3000 : false,
  });

  const savePost = useMutation({
    mutationFn: async () => {
      const payload = {
        title: postForm.title.trim(),
        slug: postForm.slug.trim()
          || postForm.title.trim().toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "")
          || `post-${Date.now()}`,
        excerpt: postForm.excerpt.trim() || null,
        content: postForm.content.trim(),
        category: postForm.category.trim() || null,
        cover_url: postForm.cover_url.trim() || null,
        is_published: postForm.is_published,
      };
      return editingPostSlug ? api.put(`/blog/${editingPostSlug}`, payload) : api.post("/blog", payload);
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["admin-blog"] });
      qc.invalidateQueries({ queryKey: ["public-blog"] });
      toast.success(editingPostSlug ? "Blog post saved" : postForm.is_published ? "Blog post published" : "Draft saved");
      setPostForm(emptyPostForm());
      setEditingPostSlug(null);
    },
    onError: (error) => toast.error(
      axios.isAxiosError(error) && typeof error.response?.data?.detail === "string"
        ? error.response.data.detail
        : "Unable to save blog post",
    ),
  });

  const deletePost = useMutation({
    mutationFn: async (slug: string) => api.delete(`/blog/${slug}`),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["admin-blog"] });
      qc.invalidateQueries({ queryKey: ["public-blog"] });
      toast.success("Blog post removed");
    },
    onError: () => toast.error("Unable to remove blog post"),
  });

  const saveEvent = useMutation({
    mutationFn: async () => {
      const payload = {
        title: eventForm.title.trim(),
        description: eventForm.description.trim() || null,
        start_date: toIsoDateTime(eventForm.start_date),
        end_date: toIsoDateTime(eventForm.end_date),
        type: eventForm.type.trim() || null,
        location: eventForm.location.trim() || null,
        link: eventForm.link.trim() || null,
        is_online: eventForm.is_online,
      };
      return editingEventId ? api.put(`/events/${editingEventId}`, payload) : api.post("/events", payload);
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["admin-events"] });
      qc.invalidateQueries({ queryKey: ["public-events"] });
      toast.success(editingEventId ? "Event updated" : "Event created");
      setEventForm(emptyEventForm());
      setEditingEventId(null);
    },
    onError: (error) => toast.error(
      axios.isAxiosError(error) && typeof error.response?.data?.detail === "string"
        ? error.response.data.detail
        : "Unable to save event",
    ),
  });

  const deleteEvent = useMutation({
    mutationFn: async (eventId: string) => api.delete(`/events/${eventId}`),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["admin-events"] });
      qc.invalidateQueries({ queryKey: ["public-events"] });
      toast.success("Event removed");
    },
    onError: () => toast.error("Unable to remove event"),
  });

  const approveCertificate = useMutation({
    mutationFn: async (certificateId: string) => api.put(`/certificates/${certificateId}/approve`),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["admin-certificates"] });
      toast.success("Certificate generation started");
    },
    onError: () => toast.error("Unable to approve certificate"),
  });

  const payments = useMemo(() => paymentsData?.items ?? [], [paymentsData]);

  const submitPost = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    savePost.mutate();
  };

  const submitEvent = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (eventForm.end_date && new Date(eventForm.end_date) <= new Date(eventForm.start_date)) {
      toast.error("Event end time must be after its start time");
      return;
    }
    saveEvent.mutate();
  };

  return (
    <div className="min-h-full page-light p-6 text-slate-950">
      <div className="mb-6 flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-black tracking-tight">Content & Payments</h1>
          <p className="mt-1 text-sm text-slate-500">Manage blog posts, events, certificates, and payment records.</p>
        </div>
      </div>

      <div className="mb-6 flex flex-wrap gap-2 rounded-xl border border-slate-200/70 bg-slate-50 p-1">
        {(["blog", "events", "payments", "certificates", "appearance"] as const).map((item) => (
          <button key={item} onClick={() => setTab(item)} className={`rounded-lg px-4 py-2 text-sm capitalize ${tab === item ? "bg-brand-500 text-white" : "text-slate-500 hover:text-slate-900"}`}>
            {item}
          </button>
        ))}
      </div>

      {tab === "appearance" && <HomepageHeroManager />}

      {tab === "blog" && (
        <div className="space-y-4 rounded-2xl border border-slate-200/70 bg-white p-6 shadow-sm">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="font-bold">Blog posts</h2>
              <p className="mt-1 text-sm text-slate-500">Write a post, save it as a draft, or publish it to the public blog.</p>
            </div>
          </div>
          <div className="grid gap-4 lg:grid-cols-[0.8fr_1.2fr]">
            <form onSubmit={submitPost} className="space-y-3 rounded-2xl border border-slate-200/70 bg-slate-50 p-4">
              <label className="block text-sm font-medium">Title
                <input required maxLength={255} value={postForm.title} onChange={(e) => setPostForm((prev) => ({ ...prev, title: e.target.value }))} placeholder="Post title" className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-950" />
              </label>
              <label className="block text-sm font-medium">URL slug (optional)
                <input value={postForm.slug} onChange={(e) => setPostForm((prev) => ({ ...prev, slug: e.target.value }))} placeholder="Generated from title if empty" className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-950" />
              </label>
              <label className="block text-sm font-medium">Category
                <input maxLength={100} value={postForm.category} onChange={(e) => setPostForm((prev) => ({ ...prev, category: e.target.value }))} placeholder="News, learning, updates..." className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-950" />
              </label>
              <label className="block text-sm font-medium">Cover image URL (optional)
                <input type="url" value={postForm.cover_url} onChange={(e) => setPostForm((prev) => ({ ...prev, cover_url: e.target.value }))} placeholder="https://..." className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-950" />
              </label>
              <label className="block text-sm font-medium">Excerpt
                <textarea value={postForm.excerpt} onChange={(e) => setPostForm((prev) => ({ ...prev, excerpt: e.target.value }))} rows={3} placeholder="Short summary shown in the blog list" className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-950" />
              </label>
              <label className="block text-sm font-medium">Post content
                <textarea required value={postForm.content} onChange={(e) => setPostForm((prev) => ({ ...prev, content: e.target.value }))} rows={10} placeholder="Write the full post here..." className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-950" />
              </label>
              <label className="flex items-center gap-2 text-sm text-slate-700">
                <input type="checkbox" checked={postForm.is_published} onChange={(e) => setPostForm((prev) => ({ ...prev, is_published: e.target.checked }))} />
                Publish immediately (otherwise save as draft)
              </label>
              <div className="flex flex-wrap gap-2">
                <button disabled={savePost.isPending} className="rounded-xl bg-brand-500 px-4 py-2 text-sm text-white disabled:opacity-60">
                  {savePost.isPending ? "Saving..." : editingPostSlug ? "Save changes" : postForm.is_published ? "Publish post" : "Save draft"}
                </button>
                {editingPostSlug && <button type="button" onClick={() => { setEditingPostSlug(null); setPostForm(emptyPostForm()); }} className="rounded-xl border border-slate-300 px-4 py-2 text-sm text-slate-600">Cancel editing</button>}
              </div>
            </form>
            <div className="space-y-3">
              {blogLoading && <p className="text-sm text-slate-500">Loading posts...</p>}
              {blogPosts.map((post: any) => (
                <div key={post.id} className="rounded-xl border border-slate-200 bg-slate-50 p-4">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <p className="font-semibold">{post.title}</p>
                      <p className="mt-1 text-sm text-slate-500">{post.slug}</p>
                      <span className={`mt-2 inline-flex rounded-full px-2 py-1 text-xs ${post.is_published ? "bg-emerald-100 text-emerald-700" : "bg-amber-100 text-amber-700"}`}>{post.is_published ? "Published" : "Draft"}</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <button type="button" onClick={() => { setEditingPostSlug(post.slug); setPostForm({ title: post.title, slug: post.slug, excerpt: post.excerpt ?? "", content: post.content ?? "", category: post.category ?? "", cover_url: post.cover_url ?? "", is_published: post.is_published }); }} className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs text-brand-600 hover:bg-slate-50">Edit</button>
                      <button type="button" onClick={() => deletePost.mutate(post.slug)} className="rounded-lg border border-rose-500/20 px-3 py-1.5 text-xs text-rose-600 hover:bg-rose-50">Delete</button>
                    </div>
                  </div>
                </div>
              ))}
              {!blogLoading && !blogPosts.length && <p className="rounded-xl border border-dashed border-slate-300 p-6 text-sm text-slate-500">No posts yet. Create your first post here.</p>}
            </div>
          </div>
        </div>
      )}

      {tab === "events" && (
        <div className="space-y-4 rounded-2xl border border-slate-200/70 bg-white p-6 shadow-sm">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="font-bold">Events</h2>
              <p className="mt-1 text-sm text-slate-500">Create and manage events displayed on the public events page.</p>
            </div>
          </div>
          <div className="grid gap-4 lg:grid-cols-[0.8fr_1.2fr]">
            <form onSubmit={submitEvent} className="space-y-3 rounded-2xl border border-slate-200/70 bg-slate-50 p-4">
              <label className="block text-sm font-medium">Title
                <input required maxLength={255} value={eventForm.title} onChange={(e) => setEventForm((prev) => ({ ...prev, title: e.target.value }))} placeholder="Event title" className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-950" />
              </label>
              <label className="block text-sm font-medium">Description
                <textarea value={eventForm.description} onChange={(e) => setEventForm((prev) => ({ ...prev, description: e.target.value }))} rows={4} placeholder="What should attendees know?" className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-950" />
              </label>
              <label className="block text-sm font-medium">Event type
                <input maxLength={50} value={eventForm.type} onChange={(e) => setEventForm((prev) => ({ ...prev, type: e.target.value }))} placeholder="Workshop, webinar, open day..." className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-950" />
              </label>
              <label className="block text-sm font-medium">Starts
                <input required type="datetime-local" value={eventForm.start_date} onChange={(e) => setEventForm((prev) => ({ ...prev, start_date: e.target.value }))} className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-950" />
              </label>
              <label className="block text-sm font-medium">Ends (optional)
                <input type="datetime-local" value={eventForm.end_date} onChange={(e) => setEventForm((prev) => ({ ...prev, end_date: e.target.value }))} className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-950" />
              </label>
              <label className="flex items-center gap-2 text-sm text-slate-700">
                <input type="checkbox" checked={eventForm.is_online} onChange={(e) => setEventForm((prev) => ({ ...prev, is_online: e.target.checked }))} />
                Online event
              </label>
              {!eventForm.is_online && <label className="block text-sm font-medium">Location
                <input value={eventForm.location} onChange={(e) => setEventForm((prev) => ({ ...prev, location: e.target.value }))} placeholder="Venue or address" className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-950" />
              </label>}
              <label className="block text-sm font-medium">{eventForm.is_online ? "Event link" : "Registration link (optional)"}
                <input type="url" value={eventForm.link} onChange={(e) => setEventForm((prev) => ({ ...prev, link: e.target.value }))} placeholder="https://..." className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-950" />
              </label>
              <div className="flex flex-wrap gap-2">
                <button disabled={saveEvent.isPending} className="rounded-xl bg-brand-500 px-4 py-2 text-sm text-white disabled:opacity-60">{saveEvent.isPending ? "Saving..." : editingEventId ? "Save changes" : "Create event"}</button>
                {editingEventId && <button type="button" onClick={() => { setEditingEventId(null); setEventForm(emptyEventForm()); }} className="rounded-xl border border-slate-300 px-4 py-2 text-sm text-slate-600">Cancel editing</button>}
              </div>
            </form>
            <div className="space-y-3">
              {events.map((event: any) => (
                <div key={event.id} className="rounded-xl border border-slate-200 bg-slate-50 p-4">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <p className="font-semibold">{event.title}</p>
                      <p className="mt-1 text-sm text-slate-500">{new Date(event.start_date).toLocaleString("en-NG")}</p>
                      <p className="mt-1 text-xs text-slate-500">{event.is_online ? "Online" : event.location || "In person"}{event.type ? ` · ${event.type}` : ""}</p>
                    </div>
                    <div className="flex items-center gap-2">
                      <button type="button" onClick={() => { setEditingEventId(event.id); setEventForm({ title: event.title, description: event.description ?? "", start_date: toLocalDateTime(event.start_date), end_date: toLocalDateTime(event.end_date), type: event.type ?? "", location: event.location ?? "", link: event.link ?? "", is_online: event.is_online }); }} className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs text-brand-600 hover:bg-slate-50">Edit</button>
                      <button type="button" onClick={() => deleteEvent.mutate(event.id)} className="rounded-lg border border-rose-500/20 px-3 py-1.5 text-xs text-rose-600 hover:bg-rose-50">Delete</button>
                    </div>
                  </div>
                </div>
              ))}
              {!events.length && <p className="rounded-xl border border-dashed border-slate-300 p-6 text-sm text-slate-500">No events yet. Create the first one here.</p>}
            </div>
          </div>
        </div>
      )}

      {tab === "payments" && (
        <div className="space-y-4 rounded-2xl border border-slate-200/70 bg-white p-6 shadow-sm">
          <h2 className="font-bold">Payment Records</h2>
          <div className="space-y-3">
            {payments.map((payment: any) => (
              <div key={payment.id} className="flex items-center justify-between rounded-xl border border-slate-200 bg-slate-50 p-4">
                <div>
                  <p className="font-semibold">{payment.gateway_ref}</p>
                  <p className="text-sm text-slate-500">{payment.status}</p>
                </div>
                <div className="text-right">
                  <p className="font-semibold">₦{Number(payment.amount).toLocaleString()}</p>
                  <p className="text-sm text-slate-500">{new Date(payment.created_at).toLocaleDateString("en-NG")}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {tab === "certificates" && (
        <div className="space-y-4 rounded-2xl border border-slate-200/70 bg-white p-6 shadow-sm">
          <div className="flex items-center justify-between">
            <h2 className="font-bold">Certificate approvals</h2>
            <span className="text-sm text-slate-500">{certificates.filter((item: any) => item.status !== "issued" || !item.pdf_available).length} pending</span>
          </div>
          <div className="space-y-3">
            {certificates.map((certificate: any) => (
              <div key={certificate.id} className="flex items-center justify-between rounded-xl border border-slate-200 bg-slate-50 p-4">
                <div>
                  <p className="font-semibold">{certificate.certificate_number}</p>
                  <p className="mt-1 text-sm text-slate-500">{certificate.student?.certificate_name || `${certificate.student?.first_name ?? ""} ${certificate.student?.last_name ?? ""}`}</p>
                  <p className="text-xs text-slate-400">{certificate.course?.title ?? "Course"}</p>
                </div>
                <div className="flex items-center gap-3">
                  <span className={`rounded-full px-3 py-1 text-xs font-semibold ${certificate.status === "issued" ? "bg-emerald-500/10 text-emerald-500" : certificate.status === "failed" ? "bg-red-500/10 text-red-700" : "bg-amber-500/10 text-amber-600"}`}>
                    {certificate.status}
                  </span>
                  {(certificate.status !== "issued" || !certificate.pdf_available) && (
                    <button onClick={() => approveCertificate.mutate(certificate.id)} disabled={approveCertificate.isPending || certificate.status === "generating"} className="rounded-lg border border-brand-500/20 bg-brand-500/10 px-3 py-1.5 text-xs text-brand-700 hover:bg-brand-500/20 disabled:opacity-60">
                      {certificate.status === "failed" ? "Retry" : certificate.status === "generating" ? "Generating..." : certificate.status === "issued" ? "Rebuild PDF" : "Issue"}
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
