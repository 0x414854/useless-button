"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { useLocale, useTranslations } from "next-intl";
import styles from "@/app/admin/page.module.css";

const PERIODS = [
  { value: "24h" },
  { value: "7d" },
  { value: "1m" },
  { value: "1y" },
  { value: "total" },
];

function formatNumber(value, locale) {
  return new Intl.NumberFormat(locale).format(value ?? 0);
}

function formatMoney(value, locale) {
  return new Intl.NumberFormat(locale, {
    style: "currency",
    currency: "EUR",
  }).format((value ?? 0) / 100);
}

function formatPercent(value, locale) {
  if (value == null) return "—";

  return `${value > 0 ? "+" : ""}${new Intl.NumberFormat(locale, {
    maximumFractionDigits: 1,
  }).format(value)}%`;
}

function formatBucket(bucket, period, locale) {
  if (!bucket) return "";

  if (period === "24h") return bucket.slice(11, 16);

  const date = new Date(
    period === "1y" || period === "total"
      ? `${bucket.slice(0, 7)}-01T00:00:00`
      : `${bucket.slice(0, 10)}T00:00:00`,
  );

  if (Number.isNaN(date.getTime())) return bucket;

  return new Intl.DateTimeFormat(locale, {
    month: period === "1y" || period === "total" ? "short" : "2-digit",
    day: period === "1y" || period === "total" ? undefined : "2-digit",
    year: period === "1y" || period === "total" ? "numeric" : undefined,
  }).format(date);
}

function StatCard({ label, value, change, detail, icon, accent = "blue" }) {
  const positive = Number(change) >= 0;

  return (
    <article className={`${styles.statCard} ${styles[accent] || ""}`}>
      <div className={styles.statTop}>
        <span className={styles.statLabel}>{label}</span>
        <span className={styles.statIcon}>{icon}</span>
      </div>

      <strong className={styles.statValue}>{value}</strong>

      <div className={styles.statBottom}>
        {change != null ? (
          <span className={positive ? styles.positive : styles.negative}>
            {positive ? "↗" : "↘"} {formatPercent(change, "fr-FR")}
          </span>
        ) : (
          <span className={styles.statNeutral}>—</span>
        )}

        <span className={styles.statDetail}>{detail}</span>
      </div>
    </article>
  );
}

function StatsChart({ series, period, locale, t }) {
  const width = 900;
  const height = 310;
  const left = 60;
  const right = 20;
  const top = 20;
  const bottom = 45;

  if (!series?.length) {
    return <div className={styles.emptyChart}>{t("emptyChart")}</div>;
  }

  const maxClicks = Math.max(...series.map((item) => item.clicks || 0), 1);

  const max = Math.ceil(maxClicks / 10) * 10 || 10;
  const chartHeight = height - top - bottom;
  const chartWidth = width - left - right;
  const slotWidth = chartWidth / series.length;
  const barWidth = Math.max(2, Math.min(28, slotWidth * 0.65));

  const labelIndexes = [
    ...new Set([0, Math.floor((series.length - 1) / 2), series.length - 1]),
  ];

  return (
    <div className={styles.chartContainer}>
      <svg
        viewBox={`0 0 ${width} ${height}`}
        className={styles.chart}
        role="img"
        aria-label={t("chartAria")}
      >
        {[0, 1, 2, 3, 4].map((i) => {
          const value = (max / 4) * (4 - i);
          const y = top + (i / 4) * chartHeight;

          return (
            <g key={i}>
              <line
                x1={left}
                y1={y}
                x2={width - right}
                y2={y}
                stroke="#edf0f5"
              />

              <text
                x={left - 10}
                y={y + 4}
                fill="#9299aa"
                fontSize="11"
                textAnchor="end"
              >
                {formatNumber(value, locale)}
              </text>
            </g>
          );
        })}

        {series.map((item, index) => {
          const x = left + index * slotWidth + slotWidth / 2;
          const barHeight = ((item.clicks || 0) / max) * chartHeight;
          const y = top + chartHeight - barHeight;

          return (
            <rect
              key={item.bucket || index}
              x={x - barWidth / 2}
              y={y}
              width={barWidth}
              height={Math.max(barHeight, 0)}
              rx="4"
              fill="#6366f1"
              opacity="0.88"
            >
              <title>
                {t("chartPoint", {
                  date: formatBucket(item.bucket, period, locale),
                  count: formatNumber(item.clicks, locale),
                })}
              </title>
            </rect>
          );
        })}

        {labelIndexes.map((index) => {
          const item = series[index];
          const x = left + index * slotWidth + slotWidth / 2;

          return (
            <text
              key={index}
              x={x}
              y={height - 10}
              fill="#9299aa"
              fontSize="11"
              textAnchor="middle"
            >
              {formatBucket(item.bucket, period, locale)}
            </text>
          );
        })}
      </svg>
    </div>
  );
}

export default function AdminDashboard({ email }) {
  const router = useRouter();
  const locale = useLocale();
  const t = useTranslations("admin");
  const translate = useTranslations();

  const [period, setPeriod] = useState("7d");
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  // Garde une référence à la requête en cours
  const requestRef = useRef(null);

  // Chargement des statistiques
  const loadStats = useCallback(
    async (silent = false) => {
      // Évite que les rafraîchissements automatiques
      // se chevauchent
      if (silent && requestRef.current) return;

      // Lors d'un chargement manuel ou d'un changement
      // de période, annule la requête précédente
      if (!silent && requestRef.current) {
        requestRef.current.abort();
      }

      const controller = new AbortController();
      requestRef.current = controller;

      if (!silent) {
        setLoading(true);
        setError("");
      }

      try {
        const response = await fetch(`/api/admin/stats?period=${period}`, {
          cache: "no-store",
          signal: controller.signal,
        });

        if (response.status === 401) {
          router.replace("/admin/login");
          return;
        }

        const data = await response.json();

        if (!response.ok) {
          throw new Error(t("loadError"));
        }

        setStats(data);
        setError("");
      } catch (err) {
        if (err.name === "AbortError") return;

        // Une erreur lors du rafraîchissement automatique
        // ne fait pas disparaître les données affichées
        if (!silent) {
          setError(t("statsError"));
        }
      } finally {
        // Seule la requête actuellement active peut
        // modifier l'état du chargement
        if (requestRef.current === controller) {
          requestRef.current = null;

          if (!silent) {
            setLoading(false);
          }
        }
      }
    },
    [period, router, t],
  );

  // Chargement initial + actualisation toutes les 5 secondes
  useEffect(() => {
    loadStats();

    const interval = setInterval(() => {
      loadStats(true);
    }, 5000);

    return () => {
      clearInterval(interval);
      requestRef.current?.abort();
    };
  }, [loadStats]);

  async function handleLogout() {
    try {
      await fetch("/api/admin/logout", {
        method: "POST",
      });
    } finally {
      router.replace("/admin/login");
      router.refresh();
    }
  }

  const totalClicks = stats?.totalClicks ?? 0;
  const uniqueVisitors = stats?.uniqueVisitors ?? 0;
  const periodClicks = stats?.periodClicks ?? 0;

  const clicksPerVisitor =
    stats?.clicksPerVisitor ??
    (uniqueVisitors > 0 ? totalClicks / uniqueVisitors : 0);

  const growth = stats?.growthPercent;
  const dailyClicks = stats?.todayClicks;
  const revenue = stats?.revenueCents;
  const activeVisitors = stats?.activeVisitors;

  return (
    <main className={styles.dashboard}>
      <aside className={styles.sidebar}>
        <div className={styles.brand}>
          <div className={styles.brandIcon}>!</div>
          <div>
            <strong>Le Bouton</strong>
            <span>ADMIN PANEL</span>
          </div>
        </div>

        <nav className={styles.navigation}>
          <span className={styles.navHeading}>ANALYTICS</span>

          <a href="/admin" className={styles.navActive}>
            <span>▦</span> Dashboard
          </a>

          <a href="/admin/skins" className={styles.navItem}>
            <span>◈</span> Skins
          </a>

          <span className={styles.navHeading}>SITE</span>

          <a href="/" target="_blank" className={styles.navItem}>
            <span>↗</span> Voir le site
          </a>
        </nav>

        <div className={styles.sidebarBottom}>
          <div className={styles.adminProfile}>
            <div className={styles.avatar}>
              {email?.charAt(0)?.toUpperCase() || "A"}
            </div>

            <div className={styles.profileInfo}>
              <strong>Administrateur</strong>
              <span>{email}</span>
            </div>
          </div>

          <button onClick={handleLogout} className={styles.sidebarLogout}>
            ↪ Déconnexion
          </button>
        </div>
      </aside>

      <div className={styles.mainContent}>
        <header className={styles.topbar}>
          <div>
            <p className={styles.breadcrumb}>Administration / Dashboard</p>
            <h1>Vue d'ensemble</h1>
            <p className={styles.subtitle}>
              Toutes les données de ton Bouton Inutile.
            </p>
          </div>

          <button
            className={styles.refreshButton}
            onClick={() => loadStats()}
            disabled={loading}
          >
            <span className={loading ? styles.spinning : ""}>↻</span>
            Actualiser
          </button>
        </header>

        <section className={styles.periodToolbar}>
          <span>PERIODE</span>

          <div className={styles.periodSelector}>
            {PERIODS.map((item) => (
              <button
                key={item.value}
                onClick={() => setPeriod(item.value)}
                className={
                  period === item.value
                    ? styles.periodActive
                    : styles.periodButton
                }
              >
                {t(`periods.${item.value}`)}
              </button>
            ))}
          </div>

          <span className={styles.updatedAt}>
            {stats?.timeZone || "Australia/Brisbane"}
          </span>
        </section>

        {error && <div className={styles.error}>{error}</div>}

        <section className={styles.statsGrid}>
          <StatCard
            label="CLICS TOTAL"
            value={formatNumber(totalClicks, locale)}
            change={growth}
            detail="Depuis le lancement"
            icon="↗"
            accent="purple"
          />

          <StatCard
            label="VISITEURS UNIQUES"
            value={formatNumber(uniqueVisitors, locale)}
            change={stats?.visitorGrowth}
            detail="Navigateurs enregistrés"
            icon="◎"
            accent="blue"
          />

          <StatCard
            label="CLICS SUR LA PÉRIODE"
            value={formatNumber(periodClicks, locale)}
            change={growth}
            detail={t(`periods.${period}`)}
            icon="⌁"
            accent="orange"
          />

          <StatCard
            label="CLICS AUJOURD'HUI"
            value={
              dailyClicks == null ? "—" : formatNumber(dailyClicks, locale)
            }
            change={stats?.todayGrowth}
            detail="Depuis minuit"
            icon="◷"
            accent="green"
          />

          <StatCard
            label="CLICS / VISITEUR"
            value={formatNumber(clicksPerVisitor, locale)}
            change={stats?.clicksPerVisitorGrowth}
            detail="Engagement moyen"
            icon="↗"
            accent="pink"
          />

          <StatCard
            label="REVENUS"
            value={revenue == null ? "—" : formatMoney(revenue, locale)}
            change={stats?.revenueGrowth}
            detail="Revenus cumulés"
            icon="€"
            accent="yellow"
          />
        </section>

        <section className={styles.mainGrid}>
          <article className={styles.chartCard}>
            <div className={styles.cardHeader}>
              <div>
                <h2>Activité des clics</h2>
                <p>Évolution de l'activité sur la période sélectionnée</p>
              </div>

              <div className={styles.chartLegend}>
                <span className={styles.legendDot} />
                Clics
              </div>
            </div>

            {loading ? (
              <div className={styles.loading}>Chargement des données…</div>
            ) : (
              <>
                <StatsChart
                  series={stats?.series || []}
                  period={period}
                  locale={locale}
                  t={t}
                />

                <div className={styles.chartSummary}>
                  <div>
                    <span>Total sur la période</span>
                    <strong>{formatNumber(periodClicks, locale)}</strong>
                  </div>

                  <div>
                    <span>Moyenne quotidienne</span>
                    <strong>
                      {formatNumber(stats?.dailyAverage ?? 0, locale)}
                    </strong>
                  </div>

                  <div>
                    <span>Meilleur jour</span>
                    <strong>
                      {stats?.bestDay
                        ? formatBucket(stats.bestDay.bucket, period, locale)
                        : "—"}
                    </strong>
                  </div>
                </div>
              </>
            )}
          </article>

          <article className={styles.insightCard}>
            <div className={styles.cardHeader}>
              <div>
                <h2>En direct</h2>
                <p>Activité actuelle</p>
              </div>

              <span className={styles.liveBadge}>
                <span /> LIVE
              </span>
            </div>

            <div className={styles.liveMetric}>
              <strong>
                {activeVisitors == null
                  ? "—"
                  : formatNumber(activeVisitors, locale)}
              </strong>
              <span>Visiteurs actifs</span>
            </div>

            <div className={styles.liveDivider} />

            <div className={styles.insightRow}>
              <span>Visiteurs aujourd'hui</span>
              <strong>
                {stats?.todayVisitors == null
                  ? "—"
                  : formatNumber(stats.todayVisitors, locale)}
              </strong>
            </div>

            <div className={styles.insightRow}>
              <span>Nouveaux visiteurs</span>
              <strong>
                {stats?.newVisitors == null
                  ? "—"
                  : formatNumber(stats.newVisitors, locale)}
              </strong>
            </div>

            <div className={styles.insightRow}>
              <span>Visiteurs récurrents</span>
              <strong>
                {stats?.returningVisitors == null
                  ? "—"
                  : formatNumber(stats.returningVisitors, locale)}
              </strong>
            </div>

            <div className={styles.insightRow}>
              <span>Taux de retour</span>
              <strong>
                {stats?.retentionRate == null
                  ? "—"
                  : `${stats.retentionRate.toFixed(1)}%`}
              </strong>
            </div>
          </article>
        </section>

        <section className={styles.secondaryGrid}>
          <article className={styles.dataCard}>
            <div className={styles.cardHeader}>
              <div>
                <h2>Acquisition</h2>
                <p>D'où viennent tes visiteurs ?</p>
              </div>
            </div>

            {stats?.sources?.length ? (
              <div className={styles.sourceList}>
                {stats.sources.map((source, index) => (
                  <div className={styles.sourceRow} key={source.name}>
                    <div className={styles.sourceInfo}>
                      <span>{source.name}</span>
                      <strong>{formatNumber(source.visitors, locale)}</strong>
                    </div>

                    <div className={styles.sourceTrack}>
                      <div
                        className={styles.sourceBar}
                        style={{
                          width: `${Math.min(source.percentage || 0, 100)}%`,
                        }}
                      />
                    </div>

                    <span className={styles.sourcePercent}>
                      {source.percentage?.toFixed(1) ?? 0}%
                    </span>
                  </div>
                ))}
              </div>
            ) : (
              <div className={styles.dataPlaceholder}>
                <span>↗</span>
                <p>
                  Les sources de trafic apparaîtront une fois le tracking
                  d'acquisition activé.
                </p>
              </div>
            )}
          </article>

          <article className={styles.dataCard}>
            <div className={styles.cardHeader}>
              <div>
                <h2>Engagement</h2>
                <p>Comportement de tes visiteurs</p>
              </div>
            </div>

            <div className={styles.engagementList}>
              <div className={styles.engagementItem}>
                <span>Pages vues</span>
                <strong>
                  {stats?.pageViews == null
                    ? "—"
                    : formatNumber(stats.pageViews, locale)}
                </strong>
              </div>

              <div className={styles.engagementItem}>
                <span>Durée moyenne de session</span>
                <strong>
                  {stats?.averageSessionSeconds == null
                    ? "—"
                    : `${Math.round(stats.averageSessionSeconds)} sec`}
                </strong>
              </div>

              <div className={styles.engagementItem}>
                <span>Taux de rebond</span>
                <strong>
                  {stats?.bounceRate == null
                    ? "—"
                    : `${stats.bounceRate.toFixed(1)}%`}
                </strong>
              </div>

              <div className={styles.engagementItem}>
                <span>Partages</span>
                <strong>
                  {stats?.shares == null
                    ? "—"
                    : formatNumber(stats.shares, locale)}
                </strong>
              </div>

              <div className={styles.engagementItem}>
                <span>Comptes créés</span>
                <strong>
                  {stats?.accountsCreated == null
                    ? "—"
                    : formatNumber(stats.accountsCreated, locale)}
                </strong>
              </div>
            </div>
          </article>

          <article className={styles.dataCard}>
            <div className={styles.cardHeader}>
              <div>
                <h2>Conversion</h2>
                <p>Performance de ta boutique</p>
              </div>
            </div>

            <div className={styles.conversionMain}>
              <strong>
                {stats?.purchaseConversion == null
                  ? "—"
                  : `${stats.purchaseConversion.toFixed(2)}%`}
              </strong>
              <span>Taux de conversion en achat</span>
            </div>

            <div className={styles.engagementList}>
              <div className={styles.engagementItem}>
                <span>Achats</span>
                <strong>
                  {stats?.purchases == null
                    ? "—"
                    : formatNumber(stats.purchases, locale)}
                </strong>
              </div>

              <div className={styles.engagementItem}>
                <span>Skins vendus</span>
                <strong>
                  {stats?.skinsSold == null
                    ? "—"
                    : formatNumber(stats.skinsSold, locale)}
                </strong>
              </div>

              <div className={styles.engagementItem}>
                <span>Panier moyen</span>
                <strong>
                  {stats?.averageOrderCents == null
                    ? "—"
                    : formatMoney(stats.averageOrderCents, locale)}
                </strong>
              </div>
            </div>
          </article>
        </section>

        <section className={styles.bottomGrid}>
          <article className={styles.dataCard}>
            <div className={styles.cardHeader}>
              <div>
                <h2>Dernière activité</h2>
                <p>Les derniers événements du site</p>
              </div>
            </div>

            {stats?.recentEvents?.length ? (
              <div className={styles.activityList}>
                {stats.recentEvents.map((event) => (
                  <div className={styles.activityRow} key={event.id}>
                    <div className={styles.activityDot} />

                    <div className={styles.activityContent}>
                      <strong>{event.label}</strong>
                      <span>{event.detail || event.country || "—"}</span>
                    </div>

                    <time>
                      {event.createdAt
                        ? new Date(event.createdAt).toLocaleTimeString(locale, {
                            hour: "2-digit",
                            minute: "2-digit",
                          })
                        : "—"}
                    </time>
                  </div>
                ))}
              </div>
            ) : (
              <div className={styles.dataPlaceholder}>
                <span>◷</span>
                <p>
                  Les événements récents seront affichés ici dès que l'API les
                  fournira.
                </p>
              </div>
            )}
          </article>

          <article className={styles.dataCard}>
            <div className={styles.cardHeader}>
              <div>
                <h2>Audience géographique</h2>
                <p>Répartition par pays</p>
              </div>
            </div>

            {stats?.countries?.length ? (
              <div className={styles.countryList}>
                {stats.countries.map((country) => (
                  <div className={styles.countryRow} key={country.code}>
                    <span className={styles.countryName}>{country.name}</span>

                    <div className={styles.countryTrack}>
                      <div
                        className={styles.countryBar}
                        style={{
                          width: `${Math.min(country.percentage || 0, 100)}%`,
                        }}
                      />
                    </div>

                    <strong>{formatNumber(country.visitors, locale)}</strong>
                  </div>
                ))}
              </div>
            ) : (
              <div className={styles.dataPlaceholder}>
                <span>◎</span>
                <p>Les données géographiques seront disponibles ici.</p>
              </div>
            )}
          </article>
        </section>

        <footer className={styles.footer}>
          {translate("logo")} · Admin dashboard · {stats?.timeZone || ""}
        </footer>
      </div>
    </main>
  );
}
