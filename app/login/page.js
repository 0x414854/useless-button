"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import styles from "./login.module.css";

export default function LoginPage() {
  const router = useRouter();
  const t = useTranslations("auth");
  const translate = useTranslations();
  const [mode, setMode] = useState("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");

  useEffect(() => {
    if (window.location.hash === "#signup") setMode("signup");
    fetch("/api/account/session", { cache: "no-store" })
      .then((response) => response.json())
      .then((data) => {
        if (data.user) router.replace("/account");
      });
  }, [router]);

  async function submit(event) {
    event.preventDefault();
    setLoading(true);
    setMessage("");

    try {
      const response = await fetch("/api/account/auth", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: mode, email, password }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(t("loginError"));

      if (data.needsEmailConfirmation) {
        setMessage(t("confirmEmail"));
        return;
      }

      const browserId = window.localStorage.getItem("useless-browser-id");
      if (browserId) {
        await fetch("/api/account/claim", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ browserId }),
        });
      }

      router.replace("/account");
      router.refresh();
    } catch (error) {
      setMessage(error.message || t("genericError"));
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className={styles.page}>
      <a className={styles.back} href="/">← {t("back")}</a>
      <section className={styles.card}>
        <p className={styles.eyebrow}>{translate("logo")}</p>
        <h1>{mode === "login" ? t("loginTitle") : t("signupTitle")}</h1>

        <div className={styles.tabs} role="tablist" aria-label={t("account")}>
          <button type="button" role="tab" aria-selected={mode === "login"} className={mode === "login" ? styles.active : ""} onClick={() => { setMode("login"); setMessage(""); }}>{t("login")}</button>
          <button type="button" role="tab" aria-selected={mode === "signup"} className={mode === "signup" ? styles.active : ""} onClick={() => { setMode("signup"); setMessage(""); }}>{t("signup")}</button>
        </div>

        <form className={styles.form} onSubmit={submit}>
          <label htmlFor="email">{t("email")}</label>
          <input id="email" type="email" autoComplete="email" value={email} onChange={(event) => setEmail(event.target.value)} required />
          <label htmlFor="password">{t("password")}</label>
          <input id="password" type="password" autoComplete={mode === "login" ? "current-password" : "new-password"} minLength={6} value={password} onChange={(event) => setPassword(event.target.value)} required />
          <button className={styles.primary} type="submit" disabled={loading}>{loading ? t("waiting") : mode === "login" ? t("login") : t("submitSignup")}</button>
        </form>

        {message && <p className={styles.message} role="status">{message}</p>}
      </section>
    </main>
  );
}
