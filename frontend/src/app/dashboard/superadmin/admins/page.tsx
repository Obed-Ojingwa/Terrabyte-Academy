"use client";
import { FormEvent, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ShieldCheck, Users, UserPlus, UserRoundCog } from "lucide-react";
import api from "@/lib/api";
import { toast } from "react-hot-toast";

type ManagedRole = "student" | "tutor" | "admin";

type ManagedUser = {
  id: string;
  email: string;
  first_name: string;
  last_name: string;
  is_active: boolean;
  role?: { name: string };
};

export default function SuperAdminAdminsPage() {
  const queryClient = useQueryClient();
  const [newUser, setNewUser] = useState({
    first_name: "",
    last_name: "",
    email: "",
    password: "",
    role_name: "admin" as "admin" | "tutor",
  });
  const { data: stats, isLoading } = useQuery({
    queryKey: ["superadmin-stats"],
    queryFn: async () => (await api.get("/analytics/admin")).data,
  });
  const { data: usersData, isLoading: usersLoading } = useQuery({
    queryKey: ["superadmin-users"],
    queryFn: async () => (await api.get("/users")).data,
  });
  const manageableUsers: ManagedUser[] = (usersData?.items ?? []).filter((user: ManagedUser) =>
    ["student", "tutor", "admin"].includes(user.role?.name ?? "student")
  );

  const createUserMutation = useMutation({
    mutationFn: async (payload: typeof newUser) => api.post("/users", payload),
    onSuccess: () => {
      toast.success("Team account created");
      setNewUser({ first_name: "", last_name: "", email: "", password: "", role_name: "admin" });
      queryClient.invalidateQueries({ queryKey: ["superadmin-users"] });
      queryClient.invalidateQueries({ queryKey: ["superadmin-stats"] });
    },
    onError: () => toast.error("Unable to create team account"),
  });

  const assignRoleMutation = useMutation({
    mutationFn: async ({ userId, roleName }: { userId: string; roleName: ManagedRole }) =>
      api.patch(`/users/${userId}`, { role_name: roleName }),
    onSuccess: () => {
      toast.success("User role updated");
      queryClient.invalidateQueries({ queryKey: ["superadmin-users"] });
      queryClient.invalidateQueries({ queryKey: ["superadmin-stats"] });
    },
    onError: () => toast.error("Unable to update user role"),
  });

  const submitNewUser = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    createUserMutation.mutate(newUser);
  };

  const adminHighlights = [
    { label: "Active Admins", value: stats?.admin_users ?? 0, icon: ShieldCheck },
    { label: "Pending Invitations", value: 0, icon: UserPlus },
    { label: "Total Team Members", value: (stats?.admin_users ?? 0) + (stats?.total_students ?? 0), icon: Users },
  ];

  return (
    <div className="min-h-full page-light p-6 text-slate-950">
      <h1 className="mb-1 text-2xl font-black text-slate-950">Admin Management</h1>
      <p className="mb-8 text-sm text-slate-600">Manage platform admins and access control.</p>

      <div className="grid gap-4 md:grid-cols-3">
        {adminHighlights.map(({ label, value, icon: Icon }) => (
          <div key={label} className="page-surface rounded-2xl p-5">
            <div className="mb-3 flex h-10 w-10 items-center justify-center rounded-xl bg-brand-500/15 text-brand-600">
              <Icon size={18} />
            </div>
            <p className="text-2xl font-black text-slate-950">{isLoading ? "—" : value}</p>
            <p className="text-xs text-slate-500">{label}</p>
          </div>
        ))}
      </div>

      <div className="mt-6 page-surface rounded-3xl p-5">
        <div className="mb-4 flex items-center gap-2">
          <UserPlus size={18} className="text-brand-600" />
          <h2 className="text-lg font-semibold text-slate-950">Appoint an admin or tutor</h2>
        </div>
        <p className="mb-4 text-sm text-slate-600">Create a new team account with an initial password, or change the role of an existing account below.</p>
        <form onSubmit={submitNewUser} className="grid gap-3 md:grid-cols-2">
          <input
            required
            maxLength={100}
            value={newUser.first_name}
            onChange={(event) => setNewUser({ ...newUser, first_name: event.target.value })}
            className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-950"
            placeholder="First name"
          />
          <input
            required
            maxLength={100}
            value={newUser.last_name}
            onChange={(event) => setNewUser({ ...newUser, last_name: event.target.value })}
            className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-950"
            placeholder="Last name"
          />
          <input
            required
            type="email"
            value={newUser.email}
            onChange={(event) => setNewUser({ ...newUser, email: event.target.value })}
            className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-950"
            placeholder="Email"
          />
          <input
            required
            type="password"
            minLength={8}
            value={newUser.password}
            onChange={(event) => setNewUser({ ...newUser, password: event.target.value })}
            className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-950"
            placeholder="Initial password (at least 8 characters)"
          />
          <div className="flex flex-col gap-3 sm:flex-row md:col-span-2">
            <select
              value={newUser.role_name}
              onChange={(event) => setNewUser({ ...newUser, role_name: event.target.value as "admin" | "tutor" })}
              className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-950"
            >
              <option value="admin">Admin</option>
              <option value="tutor">Tutor</option>
            </select>
            <button
              type="submit"
              disabled={createUserMutation.isPending}
              className="rounded-xl bg-brand-600 px-4 py-2 text-sm font-semibold text-white disabled:opacity-60"
            >
              {createUserMutation.isPending ? "Creating..." : "Create account"}
            </button>
          </div>
        </form>
        <p className="mt-3 text-xs text-slate-500">Share the initial password securely with the new account holder. No invitation email is sent.</p>
      </div>

      <div className="mt-6 page-surface rounded-3xl p-5">
        <div className="mb-4 flex items-center gap-2">
          <UserRoundCog size={18} className="text-brand-600" />
          <h2 className="text-lg font-semibold text-slate-950">Assign roles to existing accounts</h2>
        </div>
        {usersLoading ? <p className="text-sm text-slate-500">Loading accounts...</p> : (
          <div className="space-y-3">
            {manageableUsers.map((user) => (
                <div key={user.id} className="flex flex-col gap-3 rounded-2xl border border-slate-200 bg-slate-50 p-3 sm:flex-row sm:items-center sm:justify-between">
                  <div>
                    <p className="font-semibold text-slate-950">{user.first_name} {user.last_name}</p>
                    <p className="mt-1 text-xs text-slate-500">{user.email} · {user.is_active ? "Active" : "Inactive"}</p>
                  </div>
                  <select
                    value={user.role?.name ?? "student"}
                    onChange={(event) => assignRoleMutation.mutate({ userId: user.id, roleName: event.target.value as ManagedRole })}
                    disabled={assignRoleMutation.isPending}
                    aria-label={`Role for ${user.email}`}
                    className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-950 disabled:opacity-60"
                  >
                    <option value="student">Student</option>
                    <option value="tutor">Tutor</option>
                    <option value="admin">Admin</option>
                  </select>
                </div>
            ))}
            {!manageableUsers.length && <p className="text-sm text-slate-500">No accounts available for role assignment.</p>}
          </div>
        )}
      </div>

      <div className="mt-6 page-surface rounded-3xl p-5">
        <h2 className="mb-4 text-lg font-semibold text-slate-950">Recent platform users</h2>
        <div className="space-y-3 text-sm text-slate-700">
          {(stats?.recent_users ?? []).slice(0, 5).map((user: any) => (
            <div key={user.email} className="flex items-center justify-between rounded-2xl border border-slate-200 bg-slate-50 px-3 py-3">
              <div>
                <p className="font-semibold text-slate-950">{user.name || user.email}</p>
                <p className="text-xs text-slate-500">{user.email}</p>
              </div>
              <span className="font-semibold text-brand-600">{user.created_at ? new Date(user.created_at).toLocaleDateString() : "New"}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
