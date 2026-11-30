import { redirect } from "next/navigation";
import { getTranslations } from "next-intl/server";
import { getAdminUser } from "@/utils/supabase/supabase-admin";
import AdminDashboard from "@/components/adminDashbord";

export const dynamic = "force-dynamic";

export async function generateMetadata() {
  const [t, translate] = await Promise.all([
    getTranslations("admin"),
    getTranslations(),
  ]);
  return {
    title: `${t("title")} — ${translate("logo")}`,
    robots: {
      index: false,
      follow: false,
    },
  };
}

export default async function AdminPage() {
  const user = await getAdminUser();

  if (!user) {
    redirect("/admin/login");
  }

  return <AdminDashboard email={user.email} />;
}
