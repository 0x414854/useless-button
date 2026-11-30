import { redirect } from "next/navigation";
import { getTranslations } from "next-intl/server";
import { getAdminUser } from "@/utils/supabase/supabase-admin";
import SkinBuilder from "./skin-builder";

export const dynamic = "force-dynamic";

export async function generateMetadata() {
  const [t, translate] = await Promise.all([
    getTranslations("builder"),
    getTranslations(),
  ]);
  return {
    title: `${t("title")} — ${translate("logo")}`,
    robots: { index: false, follow: false },
  };
}

export default async function AdminSkinsPage() {
  const user = await getAdminUser();
  if (!user) redirect("/admin/login");

  return <SkinBuilder email={user.email} />;
}
