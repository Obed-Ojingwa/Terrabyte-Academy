import { redirect } from "next/navigation";

export default function AdminBlogPage() {
  redirect("/dashboard/admin/content?tab=blog");
}
