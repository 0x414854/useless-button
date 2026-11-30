import LoginForm from "@/components/loginForm";
import { getTranslations } from "next-intl/server";
import styles from "./login.module.css";

export async function generateMetadata() {
  const [t, translate] = await Promise.all([
    getTranslations("adminLogin"),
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

export default async function AdminLoginPage() {
  const t = await getTranslations("adminLogin");
  const translate = await getTranslations();

  return (
    <main className={styles.container}>
      <div className={styles.card}>
        <div className={styles.logo}>LB</div>

        <p className={styles.eyebrow}>{translate("logo")}</p>

        <h1>{t("title")}</h1>

        <p className={styles.description}>
          {t("description")}
        </p>

        <LoginForm />

        <a href="/" className={styles.backLink}>
          {t("back")}
        </a>
      </div>
    </main>
  );
}
