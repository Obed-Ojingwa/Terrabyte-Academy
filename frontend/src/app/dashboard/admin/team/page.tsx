"use client";

import { ChangeEvent, FormEvent, useEffect, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import axios from "axios";
import { ImagePlus, Pencil, Plus, Save, Trash2, Users, X } from "lucide-react";
import { toast } from "react-hot-toast";
import api from "@/lib/api";
import type { TeamMember } from "@/types/team";

type TeamProfileForm = {
  name: string;
  role: string;
  department: string;
  details: string;
  position: string;
  is_active: boolean;
};

const emptyForm = (): TeamProfileForm => ({
  name: "",
  role: "",
  department: "",
  details: "",
  position: "0",
  is_active: true,
});

const inputClass =
  "mt-1.5 w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-900 outline-none transition focus:border-brand-500 focus:ring-4 focus:ring-brand-500/10";

export default function AdminTeamPage() {
  const queryClient = useQueryClient();
  const [form, setForm] = useState<TeamProfileForm>(emptyForm);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [photo, setPhoto] = useState<File | null>(null);
  const [removePhoto, setRemovePhoto] = useState(false);
  const [photoPreview, setPhotoPreview] = useState<string | null>(null);

  const {
    data: team = [],
    isLoading,
    isError,
  } = useQuery<TeamMember[]>({
    queryKey: ["admin-team"],
    queryFn: async () => (await api.get("/team/manage")).data,
  });
  const selectedMember = team.find((member) => member.id === editingId);

  useEffect(() => {
    if (!photo) {
      setPhotoPreview(null);
      return;
    }

    const preview = URL.createObjectURL(photo);
    setPhotoPreview(preview);
    return () => URL.revokeObjectURL(preview);
  }, [photo]);

  const saveProfile = useMutation({
    mutationFn: async ({
      memberId,
      profile,
      profilePhoto,
      clearPhoto,
    }: {
      memberId: string | null;
      profile: TeamProfileForm;
      profilePhoto: File | null;
      clearPhoto: boolean;
    }) => {
      const payload = {
        name: profile.name.trim(),
        role: profile.role.trim(),
        department: profile.department.trim(),
        details: profile.details.trim(),
        position: Number(profile.position),
        is_active: profile.is_active,
        ...(clearPhoto && memberId ? { image_url: null } : {}),
      };
      const response = memberId
        ? await api.put(`/team/${memberId}`, payload)
        : await api.post("/team/", payload);
      let member: TeamMember = response.data;
      let photoError: string | null = null;

      if (profilePhoto) {
        const data = new FormData();
        data.append("file", profilePhoto);
        try {
          const photoResponse = await api.post(`/team/${member.id}/photo`, data, {
            headers: { "Content-Type": "multipart/form-data" },
          });
          member = photoResponse.data;
        } catch (error) {
          photoError = axios.isAxiosError(error) && typeof error.response?.data?.detail === "string"
            ? error.response.data.detail
            : "The profile was saved, but its photo could not be uploaded.";
        }
      }

      return { member, photoError };
    },
    onSuccess: ({ member, photoError }, variables) => {
      queryClient.invalidateQueries({ queryKey: ["admin-team"] });
      queryClient.invalidateQueries({ queryKey: ["public-team"] });
      if (photoError) {
        setEditingId(member.id);
        setForm({
          name: member.name,
          role: member.role,
          department: member.department,
          details: member.details,
          position: String(member.position),
          is_active: member.is_active,
        });
        setRemovePhoto(false);
        toast.error(photoError);
        return;
      }

      toast.success(variables.memberId ? "Team profile updated" : "Team profile created");
      resetForm();
    },
    onError: (error) => toast.error(
      axios.isAxiosError(error) && typeof error.response?.data?.detail === "string"
        ? error.response.data.detail
        : "Unable to save team profile",
    ),
  });

  const deleteProfile = useMutation({
    mutationFn: async (memberId: string) => api.delete(`/team/${memberId}`),
    onSuccess: (_response, memberId) => {
      queryClient.invalidateQueries({ queryKey: ["admin-team"] });
      queryClient.invalidateQueries({ queryKey: ["public-team"] });
      if (editingId === memberId) resetForm();
      toast.success("Team profile deleted");
    },
    onError: () => toast.error("Unable to delete team profile"),
  });

  function resetForm() {
    setEditingId(null);
    setForm(emptyForm());
    setPhoto(null);
    setRemovePhoto(false);
  }

  function editProfile(member: TeamMember) {
    setEditingId(member.id);
    setForm({
      name: member.name,
      role: member.role,
      department: member.department,
      details: member.details,
      position: String(member.position),
      is_active: member.is_active,
    });
    setPhoto(null);
    setRemovePhoto(false);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function selectPhoto(event: ChangeEvent<HTMLInputElement>) {
    const file = event.currentTarget.files?.[0] ?? null;
    event.currentTarget.value = "";
    if (!file) return;
    if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) {
      toast.error("Choose a JPEG, PNG, or WebP image");
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      toast.error("Profile photos must be 5 MB or smaller");
      return;
    }
    setPhoto(file);
    setRemovePhoto(false);
  }

  function submitForm(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    saveProfile.mutate({
      memberId: editingId,
      profile: form,
      profilePhoto: photo,
      clearPhoto: removePhoto,
    });
  }

  return (
    <div className="min-h-full page-light p-5 text-slate-950 sm:p-7">
      <header className="mb-7 flex flex-col gap-4 rounded-3xl bg-gradient-to-br from-[#0b1730] via-[#123968] to-[#1a6ebf] p-6 text-white shadow-xl shadow-blue-950/10 sm:flex-row sm:items-center sm:justify-between sm:p-8">
        <div>
          <div className="mb-3 inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-3 py-1 text-xs font-semibold text-blue-100">
            <Users size={14} aria-hidden="true" />
            Public About page
          </div>
          <h1 className="text-2xl font-black tracking-tight sm:text-3xl">Meet the Team</h1>
          <p className="mt-2 max-w-xl text-sm leading-6 text-blue-100/75">
            Create and maintain the profiles visitors see, including role, department, bio, and portrait.
          </p>
        </div>
        <div className="rounded-2xl border border-white/15 bg-white/10 px-5 py-4 backdrop-blur">
          <p className="text-2xl font-black">{team.length}</p>
          <p className="text-xs text-blue-100/75">Team profiles</p>
        </div>
      </header>

      <div className="grid items-start gap-6 xl:grid-cols-[minmax(320px,0.82fr)_minmax(0,1.18fr)]">
        <section className="overflow-hidden rounded-3xl border border-slate-200/80 bg-white shadow-sm">
          <div className="border-b border-slate-100 px-5 py-4 sm:px-6">
            <div className="flex items-center justify-between gap-3">
              <div>
                <h2 className="font-bold text-slate-950">Profile editor</h2>
                <p className="mt-1 text-xs text-slate-500">{editingId ? "Update this team profile" : "Add a new team profile"}</p>
              </div>
              {editingId && (
                <button type="button" onClick={resetForm} className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-semibold text-slate-500 hover:bg-slate-100 hover:text-slate-900">
                  <X size={14} /> Cancel
                </button>
              )}
            </div>
          </div>

          <form onSubmit={submitForm} className="p-5 sm:p-6">
            <fieldset disabled={saveProfile.isPending} className="space-y-4 disabled:opacity-70">
            <div className="flex flex-col items-center gap-4 rounded-2xl border border-dashed border-slate-300 bg-slate-50/80 p-4 sm:flex-row">
              <div className="relative grid h-28 w-28 shrink-0 place-items-center overflow-hidden rounded-2xl bg-gradient-to-br from-blue-100 to-indigo-100 ring-4 ring-white shadow-md">
                {(photoPreview || (!removePhoto && selectedMember?.image_url)) ? (
                  <img
                    src={photoPreview ?? selectedMember?.image_url ?? ""}
                    alt="Team profile preview"
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <ImagePlus size={30} className="text-brand-600" aria-hidden="true" />
                )}
              </div>
              <div className="min-w-0 text-center sm:text-left">
                <p className="text-sm font-bold text-slate-900">Profile photograph</p>
                <p className="mt-1 text-xs leading-5 text-slate-500">JPEG, PNG or WebP. Maximum 5 MB. A clear portrait works best.</p>
                <div className="mt-3 flex flex-wrap justify-center gap-2 sm:justify-start">
                  <label className="cursor-pointer rounded-xl bg-slate-900 px-3 py-2 text-xs font-semibold text-white transition hover:bg-slate-700">
                    Choose image
                    <input type="file" accept="image/jpeg,image/png,image/webp" onChange={selectPhoto} className="sr-only" />
                  </label>
                  {(photo || selectedMember?.image_url) && (
                    <button
                      type="button"
                      onClick={() => { setPhoto(null); setRemovePhoto(true); }}
                      className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-100"
                    >
                      Remove photo
                    </button>
                  )}
                </div>
                {photo && <p className="mt-2 max-w-full truncate text-xs text-slate-500">{photo.name}</p>}
              </div>
            </div>

            <label className="block text-sm font-semibold text-slate-700">
              Full name
              <input required maxLength={150} value={form.name} onChange={(event) => setForm({ ...form, name: event.target.value })} placeholder="Staff member name" className={inputClass} />
            </label>
            <div className="grid gap-4 sm:grid-cols-2">
              <label className="block text-sm font-semibold text-slate-700">
                Role / title
                <input required maxLength={150} value={form.role} onChange={(event) => setForm({ ...form, role: event.target.value })} placeholder="e.g. Head of Curriculum" className={inputClass} />
              </label>
              <label className="block text-sm font-semibold text-slate-700">
                Department
                <input required maxLength={100} value={form.department} onChange={(event) => setForm({ ...form, department: event.target.value })} placeholder="e.g. Curriculum" className={inputClass} />
              </label>
            </div>
            <label className="block text-sm font-semibold text-slate-700">
              Profile details
              <textarea required maxLength={5000} rows={5} value={form.details} onChange={(event) => setForm({ ...form, details: event.target.value })} placeholder="A short introduction, experience, or what they contribute to the academy..." className={`${inputClass} resize-y`} />
              <span className="mt-1 block text-right text-[11px] font-normal text-slate-400">{form.details.length}/5000</span>
            </label>
            <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
              <label className="block max-w-[180px] text-sm font-semibold text-slate-700">
                Display order
                <input type="number" min={0} max={10000} value={form.position} onChange={(event) => setForm({ ...form, position: event.target.value })} className={inputClass} />
              </label>
              <label className="inline-flex cursor-pointer items-center gap-2.5 text-sm font-medium text-slate-700">
                <input type="checkbox" checked={form.is_active} onChange={(event) => setForm({ ...form, is_active: event.target.checked })} className="h-4 w-4 rounded border-slate-300 text-brand-600 focus:ring-brand-500" />
                Show on public page
              </label>
            </div>
            <button disabled={saveProfile.isPending} className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-brand-600 px-4 py-3 text-sm font-bold text-white shadow-lg shadow-brand-600/20 transition hover:bg-brand-700 disabled:cursor-not-allowed disabled:opacity-60">
              {editingId ? <Save size={16} /> : <Plus size={16} />}
              {saveProfile.isPending ? "Saving profile..." : editingId ? "Save profile changes" : "Create team profile"}
            </button>
            </fieldset>
          </form>
        </section>

        <section className="rounded-3xl border border-slate-200/80 bg-white p-5 shadow-sm sm:p-6">
          <div className="mb-5 flex items-center justify-between gap-3">
            <div>
              <h2 className="font-bold text-slate-950">Team profiles</h2>
              <p className="mt-1 text-xs text-slate-500">Profiles are sorted by display order; inactive profiles stay hidden publicly.</p>
            </div>
            <button type="button" onClick={resetForm} className="inline-flex shrink-0 items-center gap-2 rounded-xl border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-700 transition hover:border-brand-300 hover:bg-brand-50">
              <Plus size={15} /> Add new
            </button>
          </div>

          {isLoading ? (
            <div className="space-y-3" aria-label="Loading team profiles">
              {Array.from({ length: 3 }).map((_, index) => <div key={index} className="h-24 animate-pulse rounded-2xl bg-slate-100" />)}
            </div>
          ) : isError ? (
            <p role="alert" className="rounded-2xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700">Unable to load profiles. Refresh the page and try again.</p>
          ) : team.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-slate-300 px-5 py-12 text-center">
              <Users size={28} className="mx-auto text-slate-300" />
              <p className="mt-3 text-sm font-semibold text-slate-800">No team profiles yet</p>
              <p className="mt-1 text-xs text-slate-500">Create the first profile using the editor.</p>
            </div>
          ) : (
            <div className="grid gap-3 md:grid-cols-2">
              {team.map((member) => (
                <article key={member.id} className={`group overflow-hidden rounded-2xl border transition ${editingId === member.id ? "border-brand-300 bg-brand-50/40 ring-2 ring-brand-500/10" : "border-slate-200 bg-white hover:border-slate-300 hover:shadow-md"}`}>
                  <div className="flex gap-3 p-3.5">
                    <div className="h-20 w-20 shrink-0 overflow-hidden rounded-xl bg-gradient-to-br from-blue-100 to-indigo-100">
                      {member.image_url ? (
                        <img src={member.image_url} alt="" loading="lazy" decoding="async" className="h-full w-full object-cover" />
                      ) : (
                        <div className="grid h-full place-items-center text-xl font-black text-brand-600">
                          {member.name.split(/\s+/).slice(0, 2).map((part) => part[0]).join("").toUpperCase()}
                        </div>
                      )}
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <h3 className="truncate text-sm font-bold text-slate-950">{member.name}</h3>
                          <p className="mt-0.5 truncate text-xs font-semibold text-brand-600">{member.role}</p>
                        </div>
                        <span className={`shrink-0 rounded-full px-2 py-1 text-[10px] font-bold ${member.is_active ? "bg-emerald-50 text-emerald-700" : "bg-slate-100 text-slate-500"}`}>
                          {member.is_active ? "Public" : "Hidden"}
                        </span>
                      </div>
                      <p className="mt-1 text-[11px] font-semibold uppercase tracking-wide text-slate-400">{member.department}</p>
                      <p className="mt-1 line-clamp-2 text-xs leading-4 text-slate-500">{member.details || "No profile details added."}</p>
                    </div>
                  </div>
                  <div className="flex items-center justify-between border-t border-slate-100 px-3.5 py-2.5">
                    <span className="text-[11px] text-slate-400">Order {member.position}</span>
                    <div className="flex gap-1.5">
                      <button type="button" onClick={() => editProfile(member)} className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-semibold text-slate-600 transition hover:border-brand-200 hover:bg-brand-50 hover:text-brand-700">
                        <Pencil size={13} /> Edit
                      </button>
                      <button
                        type="button"
                        disabled={deleteProfile.isPending}
                        onClick={() => {
                          if (window.confirm(`Delete ${member.name}'s team profile?`)) deleteProfile.mutate(member.id);
                        }}
                        aria-label={`Delete ${member.name}'s profile`}
                        className="grid size-8 place-items-center rounded-lg border border-slate-200 text-slate-400 transition hover:border-rose-200 hover:bg-rose-50 hover:text-rose-600 disabled:opacity-50"
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                  </div>
                </article>
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
