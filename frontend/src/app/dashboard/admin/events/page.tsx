import { redirect } from "next/navigation";

export default function AdminEventsPage() {
  redirect("/dashboard/admin/content?tab=events");
}
