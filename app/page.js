"use client";

import { useEffect, useRef, useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import styles from "./page.module.css";
import SkinRenderer, {
  SKIN_CLICK_FEEDBACK_MS,
} from "@/components/SkinRenderer";

const SKIN_RARITY_ORDER = {
  commun: 0,
  rare: 1,
  epique: 2,
  legendaire: 3,
};

const LEADERBOARD_TABS = ["accounts", "daily", "countries"];
const MESSAGE_HISTORY_LIMIT = 15;
const STORY_INTRO_LENGTH = 24;
const PREVIOUS_STORY_INTRO_LENGTH = 20;
const CLICK_SOUNDS = ["/audio/cash.mp3"];

function isSeasonalSkin(skin) {
  const config = skin.config || {};
  if (
    skin.isSeasonal === true ||
    skin.seasonal === true ||
    config.isSeasonal === true ||
    config.seasonal === true
  ) {
    return true;
  }

  const seasonalMetadata = [
    skin.season,
    skin.edition,
    skin.category,
    config.season,
    config.edition,
    config.category,
    ...(Array.isArray(skin.tags) ? skin.tags : []),
    ...(Array.isArray(config.tags) ? config.tags : []),
  ]
    .filter(Boolean)
    .join(" ")
    .toLowerCase();

  return /season|saison|halloween|christmas|no[eë]l|winter|summer|spring|autumn|fall|easter|valentine|paques|p[aâ]ques/.test(
    `${seasonalMetadata} ${skin.name || ""}`.toLowerCase(),
  );
}

function sortShopSkins(skins, isAdmin, locale) {
  return [...skins].sort((a, b) => {
    const getGroup = (skin) => {
      if (isAdmin) return 0;
      if (skin.kind === "free") return skin.unlocked ? 0 : 1;
      return skin.owned ? 0 : 2;
    };

    const groupDifference = getGroup(a) - getGroup(b);
    if (groupDifference) return groupDifference;

    if (getGroup(a) === 0) {
      const rarityDifference =
        (SKIN_RARITY_ORDER[a.config?.rarity] ?? 0) -
        (SKIN_RARITY_ORDER[b.config?.rarity] ?? 0);
      if (rarityDifference) return rarityDifference;
    } else if (getGroup(a) === 1) {
      const clickDifference =
        Number(a.requiredClicks || 0) - Number(b.requiredClicks || 0);
      if (clickDifference) return clickDifference;
    } else {
      const priceDifference =
        Number(a.priceCents || 0) - Number(b.priceCents || 0);
      if (priceDifference) return priceDifference;
    }

    return String(a.name || "").localeCompare(String(b.name || ""), locale);
  });
}

const EMPTY_VIEWER = {
  account: null,
  daily: null,
  countryCode: null,
};

function getCountryName(code, language, unknownCountry) {
  if (!code) return unknownCountry;

  try {
    return (
      new Intl.DisplayNames([language], { type: "region" }).of(code) || code
    );
  } catch {
    return code;
  }
}

function loadMessageState(browserId, isNewBrowser = false) {
  const storageKey = `useless-message-state:${browserId}`;
  const defaultState = {
    storyIndex: isNewBrowser ? 0 : STORY_INTRO_LENGTH,
    recentMessages: [],
  };

  try {
    const saved = window.localStorage.getItem(storageKey);
    if (saved) {
      const state = JSON.parse(saved);
      if (
        Number.isSafeInteger(state.storyIndex) &&
        state.storyIndex >= 0 &&
        Array.isArray(state.recentMessages)
      ) {
        return {
          storyIndex:
            state.storyIndex >= PREVIOUS_STORY_INTRO_LENGTH
              ? STORY_INTRO_LENGTH
              : Math.min(state.storyIndex, STORY_INTRO_LENGTH),
          recentMessages: state.recentMessages
            .filter(
              (message) =>
                typeof message?.id === "string" &&
                typeof message?.text === "string",
            )
            .slice(-MESSAGE_HISTORY_LIMIT),
        };
      }
    }

    window.localStorage.setItem(storageKey, JSON.stringify(defaultState));
  } catch {}

  return defaultState;
}

function saveMessageState(browserId, state) {
  try {
    window.localStorage.setItem(
      `useless-message-state:${browserId}`,
      JSON.stringify(state),
    );
  } catch {}
}

function addMessageToHistory(recentMessages, id, text) {
  const normalizedText = text.trim().normalize("NFC").toLocaleLowerCase();
  return [...recentMessages, { id, text: normalizedText }].slice(
    -MESSAGE_HISTORY_LIMIT,
  );
}

function wasRecentlyShown(recentMessages, id, text) {
  const normalizedText = text.trim().normalize("NFC").toLocaleLowerCase();
  return recentMessages.some(
    (message) => message.id === id || message.text === normalizedText,
  );
}

function getBrowserIdentity() {
  const storageKey = "useless-browser-id";

  try {
    const saved = window.localStorage.getItem(storageKey);
    if (
      saved &&
      /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(
        saved,
      )
    ) {
      return { id: saved, isNew: false };
    }
  } catch {}

  if (!window.crypto?.randomUUID) {
    throw new Error("Impossible de créer un identifiant anonyme.");
  }

  const id = window.crypto.randomUUID();

  try {
    window.localStorage.setItem(storageKey, id);
  } catch {}

  return { id, isNew: true };
}

function getRandomMessage(messages, clicks, recentMessages) {
  if (!messages) {
    return { text: null, type: "normal" };
  }

  const availableRare = (messages.rare || [])
    .map((message, index) => ({
      id: `rare:${message.clicks}:${index}`,
      text: message.text,
      clicks: message.clicks,
    }))
    .filter(
      (message) =>
        clicks >= message.clicks &&
        message.text?.trim() &&
        !wasRecentlyShown(recentMessages, message.id, message.text),
    );

  if (availableRare.length > 0 && Math.random() < 0.03) {
    const randomIndex = Math.floor(Math.random() * availableRare.length);

    return {
      ...availableRare[randomIndex],
      type: "rare",
    };
  }

  const available = [
    ...(messages.initial || []).map((text, index) => ({
      id: `initial:${index}`,
      text,
    })),
    ...(messages.unlocks || [])
      .filter((unlock) => clicks >= unlock.clicks)
      .map((unlock) => ({
        id: `unlock:${unlock.clicks}`,
        text: unlock.text,
      })),
  ].filter(
    (message) =>
      message.text?.trim() &&
      !wasRecentlyShown(recentMessages, message.id, message.text),
  );

  if (!available.length) return { text: null, type: "normal" };
  const randomIndex = Math.floor(Math.random() * available.length);

  return {
    ...available[randomIndex],
    type: "normal",
  };
}

export default function Home({ accountMode = false }) {
  const [clicks, setClicks] = useState(0);
  const clicksRef = useRef(0);
  const [skinClickFeedback, setSkinClickFeedback] = useState(false);
  const skinClickFeedbackTimeoutRef = useRef(null);

  const [browserId, setBrowserId] = useState(null);
  const [ready, setReady] = useState(false);
  const [copied, setCopied] = useState(false);
  const [globalClicks, setGlobalClicks] = useState(null);
  const [globalError, setGlobalError] = useState(false);
  const [introDone, setIntroDone] = useState(false);
  const [accountSession, setAccountSession] = useState(null);
  const [accountProfile, setAccountProfile] = useState(null);
  const [accountSkins, setAccountSkins] = useState(null);
  const [shopFilter, setShopFilter] = useState("all");
  const [accountIsAdmin, setAccountIsAdmin] = useState(false);
  const [accountTab, setAccountTab] = useState("overview");
  const [accountUsername, setAccountUsername] = useState("");
  const [accountMessage, setAccountMessage] = useState("");
  const [accountEmail, setAccountEmail] = useState("");
  const [accountPassword, setAccountPassword] = useState("");
  const [accountStats, setAccountStats] = useState({
    total: 0,
    today: 0,
    yesterday: 0,
    todayChange: null,
    week: 0,
    previousWeek: 0,
    weekChange: null,
  });
  const [accountAnalyticsPeriod, setAccountAnalyticsPeriod] = useState("today");
  const [accountAnalytics, setAccountAnalytics] = useState(null);
  const [accountAnalyticsLoading, setAccountAnalyticsLoading] = useState(false);
  const [accountAnalyticsError, setAccountAnalyticsError] = useState("");
  const accountAnalyticsRequestRef = useRef(0);
  const [unlockedSkinQueue, setUnlockedSkinQueue] = useState([]);
  const shownUnlockSkinIdsRef = useRef(new Set());
  const accountSkinClicksRef = useRef(0);
  const pendingClickRequestsRef = useRef(0);
  const messageStateRef = useRef({
    storyIndex: STORY_INTRO_LENGTH,
    recentMessages: [],
  });
  const activeClickAudiosRef = useRef(new Set());

  useEffect(
    () => () => {
      activeClickAudiosRef.current.forEach((audio) => {
        audio.pause();
        audio.currentTime = 0;
      });
      activeClickAudiosRef.current.clear();
    },
    [],
  );

  const [popups, setPopups] = useState([]);
  const [leaderboards, setLeaderboards] = useState({
    accounts: [],
    daily: [],
    countries: [],
  });

  const [leaderboardLoading, setLeaderboardLoading] = useState(true);
  const [leaderboardError, setLeaderboardError] = useState(false);
  const [viewer, setViewer] = useState(EMPTY_VIEWER);
  const [leaderboardTab, setLeaderboardTab] = useState("accounts");
  const unlockedMilestonesRef = useRef(new Set());

  const language = useLocale();
  const t = useTranslations();
  const leaderboardText = t.raw("leaderboard");

  useEffect(() => {
    if (!unlockedSkinQueue.length) return undefined;

    function handleUnlockModalKeyDown(event) {
      if (event.key === "Escape") {
        setUnlockedSkinQueue((current) => current.slice(1));
      }
    }

    window.addEventListener("keydown", handleUnlockModalKeyDown);
    return () =>
      window.removeEventListener("keydown", handleUnlockModalKeyDown);
  }, [unlockedSkinQueue.length]);

  function applyLeaderboardData(data) {
    setLeaderboards({
      accounts: Array.isArray(data.topAccounts) ? data.topAccounts : [],
      daily: Array.isArray(data.daily) ? data.daily : [],
      countries: Array.isArray(data.countries) ? data.countries : [],
    });

    setViewer({
      account: data.viewer?.account || null,
      daily: data.viewer?.daily || null,
      countryCode: data.viewer?.countryCode || null,
    });
    setLeaderboardError(false);
  }

  function updateAccountLeaderboardClicks(clickTotal) {
    const accountRank = Number(viewer.account?.rank);
    setViewer((current) =>
      current.account
        ? {
            ...current,
            account: {
              ...current.account,
              clicks: Math.max(Number(current.account.clicks || 0), clickTotal),
            },
          }
        : current,
    );
    if (!Number.isSafeInteger(accountRank) || accountRank <= 0) return;

    setLeaderboards((current) => ({
      ...current,
      accounts: current.accounts.map((entry) =>
        Number(entry.rank) === accountRank
          ? {
              ...entry,
              clicks: Math.max(Number(entry.clicks || 0), clickTotal),
            }
          : entry,
      ),
    }));
  }

  async function loadAccountAnalytics(period = accountAnalyticsPeriod) {
    const requestId = ++accountAnalyticsRequestRef.current;
    setAccountAnalyticsLoading(true);
    setAccountAnalyticsError("");

    try {
      const timezone =
        Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC";
      const params = new URLSearchParams({ period, timezone });
      const response = await fetch(`/api/account/analytics?${params}`, {
        cache: "no-store",
      });
      const data = await response.json();

      if (!response.ok) {
        throw new Error(t("account.loadStatsError"));
      }

      if (requestId === accountAnalyticsRequestRef.current) {
        setAccountAnalytics(data.analytics);
      }
    } catch (error) {
      if (requestId === accountAnalyticsRequestRef.current) {
        setAccountAnalyticsError(error.message);
      }
    } finally {
      if (requestId === accountAnalyticsRequestRef.current) {
        setAccountAnalyticsLoading(false);
      }
    }
  }

  async function loadAccountData() {
    let loadedSkins = null;
    const timezone = Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC";
    const response = await fetch(
      `/api/account/session?${new URLSearchParams({ timezone })}`,
      { cache: "no-store" },
    );
    let data = await response.json();
    setAccountSession(data.user);
    setAccountProfile(data.profile);
    setAccountUsername(data.profile?.username || "");
    setAccountIsAdmin(Boolean(data.isAdmin));

    if (data.user && browserId) {
      const claimResponse = await fetch("/api/account/claim", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ browserId, timezone }),
      });
      const claimData = await claimResponse.json();

      if (!claimResponse.ok) {
        throw new Error(claimData.error || t("account.claimError"));
      }

      const accountTotal = Number(claimData.accountTotal);
      if (Number.isSafeInteger(accountTotal) && accountTotal >= 0) {
        data = {
          ...data,
          profile: {
            ...data.profile,
            accountClicks: accountTotal,
          },
          stats: {
            ...(claimData.stats || data.stats || {}),
            total: accountTotal,
          },
        };
        setAccountProfile(data.profile);
      }

      setAccountStats(
        data.stats || {
          total: data.profile?.accountClicks ?? 0,
          today: 0,
          yesterday: 0,
          todayChange: null,
          week: 0,
          previousWeek: 0,
          weekChange: null,
        },
      );

      if (accountMode) await loadAccountAnalytics();

      const skinsResponse = await fetch("/api/account/skins", {
        cache: "no-store",
      });
      if (skinsResponse.ok) {
        loadedSkins = await skinsResponse.json();
        accountSkinClicksRef.current = Number(loadedSkins.userClicks || 0);
        setAccountSkins(loadedSkins);
      }
    } else {
      setAccountStats(
        data.stats || {
          total: data.profile?.accountClicks ?? 0,
          today: 0,
          yesterday: 0,
          todayChange: null,
          week: 0,
          previousWeek: 0,
          weekChange: null,
        },
      );
      setAccountSkins(null);
    }

    return loadedSkins;
  }

  useEffect(() => {
    if (!browserId) return;
    loadAccountData();

    if (!accountMode) return;

    const updateTab = () => {
      const hash = window.location.hash.replace("#", "");
      if (["button", "overview", "shop", "settings"].includes(hash)) {
        setAccountTab(hash);
      }
    };
    updateTab();
    window.addEventListener("hashchange", updateTab);
    return () => window.removeEventListener("hashchange", updateTab);
  }, [accountMode, browserId]);

  // Crée un message flottant à un emplacement aléatoire.
  function addPopup(text, type = "normal") {
    if (!text || typeof window === "undefined") return;

    const id = window.crypto.randomUUID();

    setPopups((current) => {
      const popupWidth = Math.min(250, window.innerWidth - 32);
      const popupHeight = 90;
      const margin = 16;

      const maxX = Math.max(margin, window.innerWidth - popupWidth - margin);
      const maxY = Math.max(margin, window.innerHeight - popupHeight - margin);

      let x = margin;
      let y = margin;
      let foundPosition = false;

      for (let attempt = 0; attempt < 40; attempt++) {
        const candidateX = margin + Math.random() * (maxX - margin);
        const candidateY = margin + Math.random() * (maxY - margin);

        const centerX = window.innerWidth / 2;
        const centerY = window.innerHeight / 2;

        const nearButton =
          Math.abs(candidateX + popupWidth / 2 - centerX) < 155 &&
          Math.abs(candidateY + popupHeight / 2 - centerY) < 155;

        const overlaps = current.some((popup) => {
          const distance = Math.hypot(
            popup.x - candidateX,
            popup.y - candidateY,
          );

          return distance < 125;
        });

        if (!nearButton && !overlaps) {
          x = candidateX;
          y = candidateY;
          foundPosition = true;
          break;
        }
      }

      if (!foundPosition) {
        x = margin + Math.random() * (maxX - margin);
        y = margin + Math.random() * (maxY - margin);
      }

      return [...current, { id, text, type, x, y }];
    });
  }

  function removePopup(id) {
    setPopups((current) => current.filter((popup) => popup.id !== id));
  }

  // Initialisation du navigateur.
  useEffect(() => {
    try {
      const saved = Number(window.localStorage.getItem("useless-clicks") || 0);

      const initialClicks =
        Number.isSafeInteger(saved) && saved >= 0 ? saved : 0;

      const messages = t.raw("messages");

      (messages?.unlocks || []).forEach((unlock) => {
        if (initialClicks >= unlock.clicks) {
          unlockedMilestonesRef.current.add(unlock.clicks);
        }
      });

      clicksRef.current = initialClicks;
      setClicks(initialClicks);
      const browserIdentity = getBrowserIdentity();
      messageStateRef.current = loadMessageState(
        browserIdentity.id,
        browserIdentity.isNew,
      );
      setBrowserId(browserIdentity.id);
    } catch (error) {
      console.error("Initialisation du navigateur impossible:", error);
      setGlobalError(true);
    } finally {
      setReady(true);
    }
  }, [t]);

  // Animation d'introduction.
  useEffect(() => {
    const reduceMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;

    if (reduceMotion) {
      setIntroDone(true);
      return;
    }

    const timeout = window.setTimeout(() => setIntroDone(true), 2800);

    return () => {
      window.clearTimeout(timeout);
      window.clearTimeout(skinClickFeedbackTimeoutRef.current);
    };
  }, []);

  // Compteur global.
  useEffect(() => {
    let active = true;

    async function loadGlobalClicks() {
      try {
        const query = browserId ? `?${new URLSearchParams({ browserId })}` : "";
        const response = await fetch(`/api/clicks${query}`, {
          cache: "no-store",
        });

        const data = await response.json();

        if (!response.ok) {
          throw new Error(t("readError"));
        }

        if (active) {
          setGlobalClicks((current) =>
            pendingClickRequestsRef.current > 0
              ? Math.max(current || 0, data.total)
              : data.total,
          );
          if (
            browserId &&
            pendingClickRequestsRef.current === 0 &&
            Number.isSafeInteger(data.browserTotal) &&
            data.browserTotal >= 0
          ) {
            clicksRef.current = data.browserTotal;
            setClicks(data.browserTotal);
            try {
              window.localStorage.setItem(
                "useless-clicks",
                String(data.browserTotal),
              );
            } catch {}
          }
          setGlobalError(false);
        }
      } catch {
        if (active) setGlobalError(true);
      }
    }

    loadGlobalClicks();

    const interval = window.setInterval(loadGlobalClicks, 10000);

    return () => {
      active = false;
      window.clearInterval(interval);
    };
  }, [browserId, t]);

  // Classements.
  useEffect(() => {
    if (!browserId) return;

    let active = true;

    async function loadLeaderboards() {
      try {
        const response = await fetch(
          `/api/leaderboards?browserId=${encodeURIComponent(browserId)}`,
          { cache: "no-store" },
        );

        const data = await response.json();

        if (!response.ok) {
          throw new Error(data.error || t("leaderboard.error"));
        }

        if (active) applyLeaderboardData(data);
      } catch (error) {
        console.error("Chargement des classements impossible:", error);

        if (active) setLeaderboardError(true);
      } finally {
        if (active) setLeaderboardLoading(false);
      }
    }

    loadLeaderboards();

    const interval = window.setInterval(loadLeaderboards, 15000);

    return () => {
      active = false;
      window.clearInterval(interval);
    };
  }, [accountSession?.id, browserId]);

  // Clic : mise à jour locale immédiate, persistance serveur en arrière-plan.

  async function handleClick() {
    if (!browserId) return;

    if (CLICK_SOUNDS.length > 0) {
      const sound =
        CLICK_SOUNDS[Math.floor(Math.random() * CLICK_SOUNDS.length)];
      const audio = new Audio(sound);
      audio.preload = "auto";

      const releaseAudio = () => activeClickAudiosRef.current.delete(audio);
      audio.addEventListener("ended", releaseAudio, { once: true });
      audio.addEventListener("error", releaseAudio, { once: true });
      activeClickAudiosRef.current.add(audio);

      audio.play().catch((error) => {
        releaseAudio();
        console.error(`Lecture du son de clic impossible (${sound}):`, error);
      });
    }

    const previousSkinClickTotal = accountSession
      ? Math.max(
          0,
          Number(accountSkinClicksRef.current) || 0,
          Number(accountSkins?.userClicks) || 0,
          Number(accountProfile?.accountClicks) || 0,
          Number(accountStats.total) || 0,
        )
      : 0;
    setSkinClickFeedback(true);
    window.clearTimeout(skinClickFeedbackTimeoutRef.current);
    skinClickFeedbackTimeoutRef.current = window.setTimeout(
      () => setSkinClickFeedback(false),
      SKIN_CLICK_FEEDBACK_MS,
    );
    const optimisticClicks = clicksRef.current + 1;
    clicksRef.current = optimisticClicks;
    setClicks(optimisticClicks);
    setGlobalClicks((current) => (current === null ? 1 : current + 1));

    let optimisticUnlockIds = [];
    let optimisticSkinClick = false;
    const optimisticAccountClick = Boolean(accountSession);
    if (optimisticAccountClick) {
      setAccountProfile((current) =>
        current
          ? {
              ...current,
              accountClicks: Number(current.accountClicks || 0) + 1,
            }
          : current,
      );
      setAccountStats((current) => ({
        ...current,
        total: Number(current.total || 0) + 1,
        today: Number(current.today || 0) + 1,
        week: Number(current.week || 0) + 1,
      }));
    }

    if (accountMode && accountSession) {
      setAccountAnalytics((current) => {
        if (!current || !Array.isArray(current.buckets)) return current;

        const now = Date.now();
        let currentBucket = -1;
        current.buckets.forEach((bucket, index) => {
          if (new Date(bucket.start).getTime() <= now) currentBucket = index;
        });

        if (currentBucket < 0) return current;
        return {
          ...current,
          total: Number(current.total || 0) + 1,
          buckets: current.buckets.map((bucket, index) =>
            index === currentBucket
              ? { ...bucket, clicks: Number(bucket.clicks || 0) + 1 }
              : bucket,
          ),
        };
      });
    }

    if (accountSession && !accountIsAdmin && accountSkins?.skins) {
      optimisticSkinClick = true;
      const nextAccountClicks = previousSkinClickTotal + 1;
      accountSkinClicksRef.current = nextAccountClicks;
      setAccountSkins((current) =>
        current
          ? {
              ...current,
              userClicks: nextAccountClicks,
              skins: current.skins.map((skin) => ({
                ...skin,
                unlocked:
                  skin.kind !== "free" ||
                  Number(skin.requiredClicks || 0) <= nextAccountClicks,
              })),
            }
          : current,
      );

      const newlyUnlocked = accountSkins.skins.filter((skin) => {
        const requiredClicks = Number(skin.requiredClicks || 0);
        return (
          skin.kind === "free" &&
          requiredClicks > previousSkinClickTotal &&
          requiredClicks <= nextAccountClicks &&
          !shownUnlockSkinIdsRef.current.has(skin.id)
        );
      });

      if (newlyUnlocked.length) {
        optimisticUnlockIds = newlyUnlocked.map((skin) => skin.id);
        optimisticUnlockIds.forEach((skinId) =>
          shownUnlockSkinIdsRef.current.add(skinId),
        );
        setUnlockedSkinQueue((current) => [...current, ...newlyUnlocked]);
      }
    }

    try {
      window.localStorage.setItem("useless-clicks", String(optimisticClicks));
    } catch {}

    const messages = t.raw("messages");
    const storyIndex = messageStateRef.current.storyIndex;
    const storyText =
      storyIndex < STORY_INTRO_LENGTH
        ? messages.story?.[storyIndex]?.trim()
        : "";
    let nextMessageState = messageStateRef.current;

    if (storyText) {
      const storyId = `story:${storyIndex}`;
      const alreadyShown = wasRecentlyShown(
        nextMessageState.recentMessages,
        storyId,
        storyText,
      );
      if (!alreadyShown) addPopup(storyText);
      nextMessageState = {
        ...nextMessageState,
        storyIndex: storyIndex + 1,
        recentMessages: alreadyShown
          ? nextMessageState.recentMessages
          : addMessageToHistory(
              nextMessageState.recentMessages,
              storyId,
              storyText,
            ),
      };
    }

    const newlyUnlocked = (messages.unlocks || []).filter(
      (unlock) =>
        optimisticClicks >= unlock.clicks &&
        !unlockedMilestonesRef.current.has(unlock.clicks),
    );

    if (newlyUnlocked.length > 0) {
      newlyUnlocked.forEach((unlock) => {
        unlockedMilestonesRef.current.add(unlock.clicks);
      });
      const randomIndex = Math.floor(Math.random() * newlyUnlocked.length);
      const unlockedMessage = newlyUnlocked[randomIndex];
      const unlockId = `unlock:${unlockedMessage.clicks}`;
      if (
        unlockedMessage.text &&
        !wasRecentlyShown(
          nextMessageState.recentMessages,
          unlockId,
          unlockedMessage.text,
        )
      ) {
        addPopup(unlockedMessage.text, "unlock");
        nextMessageState = {
          ...nextMessageState,
          recentMessages: addMessageToHistory(
            nextMessageState.recentMessages,
            unlockId,
            unlockedMessage.text,
          ),
        };
      }
    } else if (!storyText) {
      const result = getRandomMessage(
        messages,
        optimisticClicks,
        nextMessageState.recentMessages,
      );
      if (result.text) {
        addPopup(result.text, result.type);
        nextMessageState = {
          ...nextMessageState,
          recentMessages: addMessageToHistory(
            nextMessageState.recentMessages,
            result.id,
            result.text,
          ),
        };
      }
    }

    messageStateRef.current = nextMessageState;
    saveMessageState(browserId, nextMessageState);

    pendingClickRequestsRef.current += 1;
    try {
      const response = await fetch("/api/clicks", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        cache: "no-store",
        keepalive: true,
        body: JSON.stringify({ browserId }),
      });

      const data = await response.json();
      if (!response.ok) {
        if (response.status !== 429) setGlobalError(true);
        optimisticUnlockIds.forEach((skinId) =>
          shownUnlockSkinIdsRef.current.delete(skinId),
        );
        if (optimisticUnlockIds.length) {
          setUnlockedSkinQueue((current) =>
            current.filter((skin) => !optimisticUnlockIds.includes(skin.id)),
          );
        }
        if (optimisticSkinClick) {
          accountSkinClicksRef.current = Math.max(
            previousSkinClickTotal,
            accountSkinClicksRef.current - 1,
          );
          const currentAccountClicks = accountSkinClicksRef.current;
          setAccountSkins((current) =>
            current
              ? {
                  ...current,
                  userClicks: currentAccountClicks,
                  skins: current.skins.map((skin) => ({
                    ...skin,
                    unlocked:
                      skin.kind !== "free" ||
                      Number(skin.requiredClicks || 0) <= currentAccountClicks,
                  })),
                }
              : current,
          );
        }
        if (optimisticAccountClick) {
          setAccountProfile((current) =>
            current
              ? {
                  ...current,
                  accountClicks: Math.max(
                    0,
                    Number(current.accountClicks || 0) - 1,
                  ),
                }
              : current,
          );
          setAccountStats((current) => ({
            ...current,
            total: Math.max(0, Number(current.total || 0) - 1),
            today: Math.max(0, Number(current.today || 0) - 1),
            week: Math.max(0, Number(current.week || 0) - 1),
          }));
        }
        return;
      }

      const confirmedClicks = Number(data.browserTotal);
      if (
        Number.isSafeInteger(confirmedClicks) &&
        (confirmedClicks >= clicksRef.current ||
          pendingClickRequestsRef.current === 1)
      ) {
        clicksRef.current = confirmedClicks;
        setClicks(confirmedClicks);
        window.localStorage.setItem("useless-clicks", String(confirmedClicks));
      }

      setGlobalClicks((current) =>
        current === null ? data.total : Math.max(current, data.total),
      );

      if (accountSession && Number.isSafeInteger(Number(data.accountTotal))) {
        const confirmedAccountClicks = Number(data.accountTotal);
        updateAccountLeaderboardClicks(confirmedAccountClicks);
        accountSkinClicksRef.current = Math.max(
          accountSkinClicksRef.current,
          confirmedAccountClicks,
        );
        setAccountSkins((current) =>
          current
            ? {
                ...current,
                userClicks: Math.max(
                  Number(current.userClicks || 0),
                  confirmedAccountClicks,
                ),
              }
            : current,
        );
        setAccountProfile((current) =>
          current
            ? {
                ...current,
                accountClicks: Math.max(
                  Number(current.accountClicks || 0),
                  confirmedAccountClicks,
                ),
              }
            : current,
        );
        setAccountStats((current) => ({
          ...current,
          total: Math.max(Number(current.total || 0), confirmedAccountClicks),
        }));
      }

      setGlobalError(false);
    } catch (error) {
      optimisticUnlockIds.forEach((skinId) =>
        shownUnlockSkinIdsRef.current.delete(skinId),
      );
      if (optimisticUnlockIds.length) {
        setUnlockedSkinQueue((current) =>
          current.filter((skin) => !optimisticUnlockIds.includes(skin.id)),
        );
      }
      if (optimisticSkinClick) {
        accountSkinClicksRef.current = Math.max(
          previousSkinClickTotal,
          accountSkinClicksRef.current - 1,
        );
        const currentAccountClicks = accountSkinClicksRef.current;
        setAccountSkins((current) =>
          current
            ? {
                ...current,
                userClicks: currentAccountClicks,
                skins: current.skins.map((skin) => ({
                  ...skin,
                  unlocked:
                    skin.kind !== "free" ||
                    Number(skin.requiredClicks || 0) <= currentAccountClicks,
                })),
              }
            : current,
        );
      }
      if (optimisticAccountClick) {
        setAccountProfile((current) =>
          current
            ? {
                ...current,
                accountClicks: Math.max(
                  0,
                  Number(current.accountClicks || 0) - 1,
                ),
              }
            : current,
        );
        setAccountStats((current) => ({
          ...current,
          total: Math.max(0, Number(current.total || 0) - 1),
          today: Math.max(0, Number(current.today || 0) - 1),
          week: Math.max(0, Number(current.week || 0) - 1),
        }));
      }
      console.error("Enregistrement différé du clic impossible:", error);
      // Le compteur reste immédiat; le clic sera recompensé à la prochaine synchronisation.
    } finally {
      pendingClickRequestsRef.current = Math.max(
        0,
        pendingClickRequestsRef.current - 1,
      );
    }
  }
  // Partage.
  async function handleShare() {
    const text = t("shareText", {
      clicks,
      url: window.location.origin,
    });

    try {
      if (navigator.share) {
        await navigator.share({
          title: t("shareTitle"),
          text,
          url: window.location.href,
        });
      } else {
        await navigator.clipboard.writeText(`${text} ${window.location.href}`);

        setCopied(true);

        window.setTimeout(() => setCopied(false), 2000);
      }
    } catch (error) {
      if (error.name !== "AbortError") {
        addPopup(t("shareFailed"));
      }
    }
  }

  const currentRows =
    leaderboardTab === "accounts"
      ? leaderboards.accounts
      : leaderboardTab === "daily"
        ? leaderboards.daily
        : leaderboards.countries;
  const isCountryLeaderboard = leaderboardTab === "countries";
  const viewerEntry =
    leaderboardTab === "accounts"
      ? viewer.account
      : leaderboardTab === "daily"
        ? viewer.daily
        : null;

  const viewerRank = viewerEntry?.rank ? Number(viewerEntry.rank) : null;

  const showViewerSeparately =
    !isCountryLeaderboard && viewerRank !== null && viewerRank > 10;

  const currentAccountAnalytics =
    accountAnalytics?.period === accountAnalyticsPeriod
      ? accountAnalytics
      : null;
  const analyticsBuckets = currentAccountAnalytics?.buckets || [];
  const analyticsTotal = Number(currentAccountAnalytics?.total || 0);
  const analyticsSeconds = Math.max(
    1,
    Number(currentAccountAnalytics?.elapsedSeconds || 1),
  );
  const averageRates = {
    day: (analyticsTotal * 86400) / analyticsSeconds,
    hour: (analyticsTotal * 3600) / analyticsSeconds,
    minute: (analyticsTotal * 60) / analyticsSeconds,
    second: analyticsTotal / analyticsSeconds,
  };
  const chartMax = Math.max(
    1,
    ...analyticsBuckets.map((bucket) => Number(bucket.clicks || 0)),
  );

  function formatAnalyticsRate(value) {
    return new Intl.NumberFormat(language, {
      maximumSignificantDigits: 3,
    }).format(value);
  }

  function formatAnalyticsBucket(bucket, index) {
    const date = new Date(bucket.start);
    if (accountAnalyticsPeriod === "today") {
      return index % 4 === 0 || index === analyticsBuckets.length - 1
        ? date.toLocaleTimeString(language, { hour: "2-digit" })
        : "";
    }

    return accountAnalyticsPeriod === "30d" && index % 5 !== 0
      ? ""
      : date.toLocaleDateString(language, {
          day: "numeric",
          month: "short",
        });
  }

  function isCurrentViewer(entry, rank) {
    if (leaderboardTab === "accounts") {
      return Number(viewer.account?.rank) === rank;
    }

    if (leaderboardTab === "daily") {
      return Number(viewer.daily?.rank) === rank;
    }

    return (
      Boolean(viewer.countryCode) && viewer.countryCode === entry.countryCode
    );
  }

  async function submitAccountAuth(event, action) {
    event.preventDefault();
    setAccountMessage("");
    const response = await fetch("/api/account/auth", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action,
        email: accountEmail,
        password: accountPassword,
      }),
    });
    const data = await response.json();
    if (!response.ok) {
      setAccountMessage(t("auth.loginError"));
      return;
    }
    if (data.needsEmailConfirmation) {
      setAccountMessage(t("auth.confirmEmail"));
      return;
    }
    await loadAccountData();
    setAccountPassword("");
    setAccountMessage(t("account.loginSuccess"));
  }

  async function saveAccountUsername(event) {
    event.preventDefault();
    setAccountMessage("");
    const response = await fetch("/api/account/profile", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ username: accountUsername }),
    });
    const data = await response.json();
    if (!response.ok) {
      setAccountMessage(t("account.usernameSaveError"));
      return;
    }
    await loadAccountData();
    setAccountMessage(t("account.usernameSaved"));
  }

  async function buyAccountSkin(skinId) {
    setAccountMessage("");
    const response = await fetch("/api/skins/checkout", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ skinId }),
    });
    const data = await response.json();
    if (!response.ok) {
      setAccountMessage(t("account.skinBuyError"));
      return;
    }
    window.location.assign(data.url);
  }

  async function selectAccountSkin(skinId) {
    setAccountMessage("");
    const response = await fetch("/api/account/skins", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ skinId }),
    });
    const data = await response.json();
    if (!response.ok) {
      setAccountMessage(t("account.selectSkinError"));
      return false;
    }
    await loadAccountData();
    setAccountMessage(t("account.selectedSkin"));
    return true;
  }

  async function equipUnlockedSkin(skin) {
    const selected = await selectAccountSkin(skin.id);
    if (selected) {
      setUnlockedSkinQueue((current) => current.slice(1));
    }
  }

  function dismissUnlockedSkin() {
    setUnlockedSkinQueue((current) => current.slice(1));
  }

  async function logoutAccount() {
    await fetch("/api/account/auth", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "logout" }),
    });
    window.location.assign("/");
  }

  const selectedAccountSkin = accountSkins?.skins?.find(
    (skin) => skin.id === accountSkins?.selectedSkinId,
  );
  const selectedSkinConfig = selectedAccountSkin?.config;
  const isAdminShop = accountIsAdmin || accountSkins?.isAdmin;
  const sortedShopSkins = sortShopSkins(
    accountSkins?.skins || [],
    isAdminShop,
    language,
  );
  const filteredShopSkins = sortedShopSkins.filter((skin) => {
    const isFree = skin.kind === "free";
    const isPaid = !isFree;
    const isUnlocked = isFree ? Boolean(skin.unlocked) : Boolean(skin.owned);
    const isLocked = !isUnlocked;
    const isSeasonal = isSeasonalSkin(skin);

    switch (shopFilter) {
      case "unlocked":
        return isUnlocked;
      case "locked":
        return isLocked;
      case "free":
        return isFree;
      case "paid":
        return isPaid;
      case "seasonal":
        return isSeasonal;
      case "other":
        return !isSeasonal;
      default:
        return true;
    }
  });

  return (
    <>
      <main
        className={`${styles.page} ${styles.pageEntering}`}
        aria-busy={!introDone}
      >
        <header className={styles.header}>
          <a className={styles.logo} href="/">
            {t("logo")}
            <span>.</span>
          </a>

          <div className={styles.headerLinks}>
            {accountMode ? (
              <>
                <a
                  className={`${styles.accountLink} ${accountTab === "button" ? styles.activeAccountLink : ""}`}
                  href="#button"
                >
                  {t("account.button")}
                </a>
                <a
                  className={`${styles.accountLink} ${accountTab === "overview" ? styles.activeAccountLink : ""}`}
                  href="#overview"
                >
                  {t("account.overview")}
                </a>
                <a
                  className={`${styles.accountLink} ${accountTab === "shop" ? styles.activeAccountLink : ""}`}
                  href="#shop"
                >
                  {t("account.shop")}
                </a>
                <a
                  className={`${styles.accountLink} ${accountTab === "settings" ? styles.activeAccountLink : ""}`}
                  href="#settings"
                >
                  {t("account.settings")}
                </a>
                {accountIsAdmin && (
                  <a className={styles.accountLink} href="/admin">
                    {t("account.admin")}
                  </a>
                )}
                <button
                  className={styles.accountLogout}
                  type="button"
                  onClick={logoutAccount}
                >
                  {t("account.logout")}
                </button>
              </>
            ) : (
              <>
                <a className={styles.accountLink} href="/login">
                  {t("account.login")}
                </a>
                <span className={styles.version}>{t("version")}</span>
              </>
            )}
          </div>
        </header>

        {accountMode && accountTab !== "button" && (
          <section
            className={styles.accountPanel}
            aria-label={t("account.navigation")}
          >
            {accountTab === "overview" &&
              (accountSession ? (
                <div className={styles.accountOverview}>
                  <div className={styles.accountStatCards}>
                    <article className={styles.accountStatCard}>
                      <p className={styles.accountEyebrow}>
                        {t("account.totalClicks")}
                      </p>
                      <strong>
                        {(
                          accountStats?.total ??
                          accountProfile?.accountClicks ??
                          0
                        ).toLocaleString(language)}
                      </strong>
                      <small>{t("account.recordedClicks")}</small>
                    </article>
                    <article className={styles.accountStatCard}>
                      <p className={styles.accountEyebrow}>
                        {t("account.lastSevenDays")}
                      </p>
                      <strong>
                        {(accountStats?.week ?? 0).toLocaleString(language)}
                      </strong>
                      {accountStats?.weekChange != null && (
                        <small
                          className={
                            (accountStats.weekChange || 0) >= 0
                              ? styles.trendUp
                              : styles.trendDown
                          }
                        >
                          {(accountStats.weekChange || 0) >= 0 ? "↗" : "↘"}{" "}
                          {Math.abs(accountStats.weekChange || 0)}%{" "}
                          {t("account.previousSevenDays")}
                        </small>
                      )}
                    </article>
                    <article className={styles.accountStatCard}>
                      <p className={styles.accountEyebrow}>
                        {t("account.today")}
                      </p>
                      <strong>
                        {(accountStats?.today ?? 0).toLocaleString(language)}
                      </strong>
                      {accountStats?.todayChange != null && (
                        <small
                          className={
                            (accountStats.todayChange || 0) >= 0
                              ? styles.trendUp
                              : styles.trendDown
                          }
                        >
                          {(accountStats.todayChange || 0) >= 0 ? "↗" : "↘"}{" "}
                          {Math.abs(accountStats.todayChange || 0)}%{" "}
                          {t("account.vsYesterday")}
                        </small>
                      )}
                    </article>
                  </div>
                  <div className={styles.accountIdentity}>
                    <div>
                      <p className={styles.accountEyebrow}>
                        {t("account.myAccount")}
                      </p>
                      <strong>{accountSession.email}</strong>
                    </div>
                    <div>
                      <p className={styles.accountEyebrow}>
                        {t("account.ranking")}
                      </p>
                      <strong>
                        {accountProfile?.username || t("account.noUsername")}
                      </strong>
                    </div>
                    <a className={styles.accountAction} href="#shop">
                      {t("account.openShop")}
                    </a>
                  </div>
                  <section className={styles.clickAnalytics}>
                    <div className={styles.analyticsHeader}>
                      <div>
                        <p className={styles.accountEyebrow}>
                          {t("account.activity")}
                        </p>
                        <h2>{t("account.myClicks")}</h2>
                        <p>
                          {analyticsTotal.toLocaleString(language)} clics sur{" "}
                          {accountAnalyticsPeriod === "today"
                            ? t("account.periodToday")
                            : accountAnalyticsPeriod === "7d"
                              ? t("account.periodSevenDays")
                              : t("account.periodThirtyDays")}
                        </p>
                      </div>
                      <div
                        className={styles.analyticsPeriods}
                        role="group"
                        aria-label={t("account.chartPeriod")}
                      >
                        {[
                          ["today", t("account.todayShort")],
                          ["7d", t("account.sevenDaysShort")],
                          ["30d", t("account.thirtyDaysShort")],
                        ].map(([period, label]) => (
                          <button
                            key={period}
                            type="button"
                            className={
                              accountAnalyticsPeriod === period
                                ? styles.activeAnalyticsPeriod
                                : ""
                            }
                            aria-pressed={accountAnalyticsPeriod === period}
                            onClick={() => {
                              setAccountAnalyticsPeriod(period);
                              loadAccountAnalytics(period);
                            }}
                          >
                            {label}
                          </button>
                        ))}
                      </div>
                    </div>

                    {accountAnalyticsError ? (
                      <p className={styles.analyticsError} role="alert">
                        {accountAnalyticsError}
                      </p>
                    ) : accountAnalyticsLoading && !currentAccountAnalytics ? (
                      <p className={styles.analyticsEmpty}>
                        {t("account.loadingStats")}
                      </p>
                    ) : (
                      <>
                        <div className={styles.analyticsChartWrap}>
                          <svg
                            className={styles.analyticsChart}
                            viewBox="0 0 760 220"
                            role="img"
                            aria-label={t("account.chartLabel")}
                          >
                            {[35, 95, 155].map((y) => (
                              <line
                                key={y}
                                x1="38"
                                x2="746"
                                y1={y}
                                y2={y}
                                className={styles.chartGridLine}
                              />
                            ))}
                            {analyticsBuckets.map((bucket, index) => {
                              const slotWidth =
                                700 / Math.max(analyticsBuckets.length, 1);
                              const barWidth = Math.max(4, slotWidth * 0.62);
                              const barHeight = Math.max(
                                Number(bucket.clicks) > 0 ? 3 : 0,
                                (Number(bucket.clicks || 0) / chartMax) * 132,
                              );
                              const x =
                                42 +
                                index * slotWidth +
                                (slotWidth - barWidth) / 2;
                              const y = 166 - barHeight;
                              const label = new Date(
                                bucket.start,
                              ).toLocaleString(language);

                              return (
                                <g key={bucket.start}>
                                  <rect
                                    x={x}
                                    y={y}
                                    width={barWidth}
                                    height={barHeight}
                                    rx="4"
                                    className={styles.chartBar}
                                  >
                                    <title>
                                      {label} : {Number(bucket.clicks || 0)}{" "}
                                      clics
                                    </title>
                                  </rect>
                                  {formatAnalyticsBucket(bucket, index) && (
                                    <text
                                      x={x + barWidth / 2}
                                      y="195"
                                      textAnchor="middle"
                                      className={styles.chartLabel}
                                    >
                                      {formatAnalyticsBucket(bucket, index)}
                                    </text>
                                  )}
                                </g>
                              );
                            })}
                          </svg>
                          {accountAnalyticsLoading && (
                            <span className={styles.analyticsUpdating}>
                              {t("account.updating")}
                            </span>
                          )}
                        </div>
                        {analyticsTotal === 0 &&
                          Number(accountStats?.total || 0) > 0 && (
                            <p className={styles.analyticsNote}>
                              {t("account.noHistory")}
                            </p>
                          )}

                        <div className={styles.averageGrid}>
                          {[
                            [t("account.perDay"), averageRates.day],
                            [t("account.perHour"), averageRates.hour],
                            [t("account.perMinute"), averageRates.minute],
                            [t("account.perSecond"), averageRates.second],
                          ].map(([label, rate]) => (
                            <article key={label} className={styles.averageCard}>
                              <span>{label}</span>
                              <strong>{formatAnalyticsRate(rate)}</strong>
                              <small>{t("account.averageClicks")}</small>
                            </article>
                          ))}
                        </div>
                      </>
                    )}
                  </section>
                </div>
              ) : (
                <div>
                  <p className={styles.accountEyebrow}>
                    {t("account.myAccount")}
                  </p>
                  <p>{t("account.canClickWithoutAccount")}</p>
                  <form
                    onSubmit={(event) => submitAccountAuth(event, "login")}
                    className={styles.accountAuthForm}
                  >
                    <input
                      type="email"
                      aria-label={t("account.email")}
                      placeholder={t("account.email")}
                      value={accountEmail}
                      onChange={(event) => setAccountEmail(event.target.value)}
                      required
                    />
                    <input
                      type="password"
                      aria-label={t("account.password")}
                      placeholder={t("account.password")}
                      value={accountPassword}
                      onChange={(event) =>
                        setAccountPassword(event.target.value)
                      }
                      minLength={6}
                      required
                    />
                    <div>
                      <button type="submit">{t("account.login")}</button>
                      <button
                        type="button"
                        onClick={(event) => submitAccountAuth(event, "signup")}
                      >
                        {t("account.createAccount")}
                      </button>
                    </div>
                  </form>
                </div>
              ))}

            {accountTab === "shop" && (
              <div>
                <p className={styles.accountEyebrow}>
                  {t("account.shopHeading")}
                </p>
                {!accountSession ? (
                  <p>{t("account.loginToChooseSkins")}</p>
                ) : (
                  <>
                    <div
                      className={styles.shopFilters}
                      role="group"
                      aria-label="Filtres de la boutique"
                    >
                      {[
                        { id: "all", label: "Tous" },
                        { id: "unlocked", label: "Débloqués" },
                        { id: "locked", label: "Verrouillés" },
                        { id: "free", label: "Gratuits" },
                        { id: "paid", label: "Payants" },
                        { id: "seasonal", label: "Saisonniers" },
                        { id: "other", label: "Autres" },
                      ].map((filter) => (
                        <button
                          key={filter.id}
                          type="button"
                          className={`${styles.shopFilter} ${
                            shopFilter === filter.id
                              ? styles.shopFilterActive
                              : ""
                          }`}
                          onClick={() => setShopFilter(filter.id)}
                          aria-pressed={shopFilter === filter.id}
                        >
                          {filter.label}
                        </button>
                      ))}
                    </div>

                    <div className={styles.skinGrid}>
                      {filteredShopSkins.length === 0 ? (
                        <p className={styles.shopEmpty}>
                          Aucun bouton ne correspond à ce filtre.
                        </p>
                      ) : (
                        filteredShopSkins.map((skin) => {
                          const requiredClicks = Number(
                            skin.requiredClicks || 0,
                          );
                          const userClicks = Number(
                            accountSkins?.userClicks || 0,
                          );
                          const locked =
                            skin.kind === "free" &&
                            !isAdminShop &&
                            !skin.unlocked;
                          const selected =
                            accountSkins?.selectedSkinId === skin.id;
                          const remainingClicks = Math.max(
                            0,
                            requiredClicks - userClicks,
                          );
                          const progress =
                            requiredClicks > 0
                              ? Math.min(
                                  100,
                                  (userClicks / requiredClicks) * 100,
                                )
                              : 100;
                          const formattedClicks = (value) =>
                            new Intl.NumberFormat(language).format(value);
                          const formattedPrice = new Intl.NumberFormat(
                            language,
                            {
                              style: "currency",
                              currency: "EUR",
                            },
                          ).format(Number(skin.priceCents || 0) / 100);

                          return (
                            <button
                              key={skin.id}
                              type="button"
                              className={`${styles.skinCard} ${
                                selected ? styles.selectedSkin : ""
                              }`}
                              disabled={!ready || (locked && !isAdminShop)}
                              onClick={() =>
                                isAdminShop ||
                                skin.owned ||
                                skin.kind === "free"
                                  ? selectAccountSkin(skin.id)
                                  : buyAccountSkin(skin.id)
                              }
                              style={{
                                position: "relative",
                                overflow: "hidden",
                                padding: "12px",
                                minHeight: "185px",
                                border: selected
                                  ? "2px solid var(--accent)"
                                  : locked
                                    ? "1px solid #e5e5e5"
                                    : "1px solid var(--line)",
                                borderRadius: "16px",
                                background: locked ? "#fafafa" : "#ffffff",
                                opacity: locked ? 0.95 : 1,
                                boxShadow: selected
                                  ? "0 0 0 3px color-mix(in srgb, var(--accent) 12%, transparent)"
                                  : "0 2px 8px rgba(0,0,0,0.03)",
                                transition:
                                  "transform 180ms ease, box-shadow 180ms ease, border 180ms ease",
                                cursor: locked ? "not-allowed" : "pointer",
                              }}
                            >
                              <div
                                style={{
                                  position: "absolute",
                                  top: "8px",
                                  left: "8px",
                                  zIndex: 2,
                                  display: "inline-flex",
                                  alignItems: "center",
                                  gap: "4px",
                                  padding: "4px 7px",
                                  borderRadius: "6px",
                                  background: selected
                                    ? "var(--accent)"
                                    : locked
                                      ? "#eeeeee"
                                      : "#f1f1f1",
                                  color: selected
                                    ? "#ffffff"
                                    : locked
                                      ? "#777777"
                                      : "#555555",
                                  fontSize: "9px",
                                  fontWeight: 800,
                                  letterSpacing: "0.5px",
                                }}
                              >
                                {selected
                                  ? `✓ ${t("account.shopEquipped")}`
                                  : locked
                                    ? `🔒 ${t("account.shopLocked")}`
                                    : skin.kind === "free"
                                      ? t("account.shopFree")
                                      : skin.owned
                                        ? `✓ ${t("account.shopOwned")}`
                                        : t("account.shopPremium")}
                              </div>

                              <div
                                style={{
                                  display: "grid",
                                  placeItems: "center",
                                  height: "85px",
                                  marginTop: "8px",
                                  marginBottom: "8px",
                                  borderRadius: "10px",
                                  // background: locked ? "#f3f3f3" : "#f8f8f8",
                                }}
                              >
                                <div
                                  style={{
                                    filter: locked ? "grayscale(0.35)" : "none",
                                    opacity: locked ? 0.8 : 1,
                                    transition: "all 180ms ease",
                                  }}
                                >
                                  <SkinRenderer
                                    className={styles.skinMiniPreview}
                                    config={skin.config}
                                    scale={0.3}
                                    primaryText={t("account.click")}
                                    secondaryText=""
                                  />
                                </div>
                              </div>

                              <strong
                                style={{
                                  display: "block",
                                  width: "100%",
                                  overflow: "hidden",
                                  textOverflow: "ellipsis",
                                  whiteSpace: "nowrap",
                                  fontSize: "13px",
                                  fontWeight: 800,
                                  color: "#252525",
                                  marginBottom: "7px",
                                }}
                                title={skin.name}
                              >
                                {skin.name}
                              </strong>

                              {locked ? (
                                <div
                                  style={{
                                    width: "100%",
                                    display: "grid",
                                    gap: "5px",
                                  }}
                                >
                                  <div
                                    style={{
                                      display: "flex",
                                      justifyContent: "space-between",
                                      alignItems: "center",
                                      gap: "4px",
                                      fontSize: "10px",
                                      fontWeight: 700,
                                    }}
                                  >
                                    <span style={{ color: "#777" }}>
                                      {remainingClicks === 0
                                        ? t("account.shopUnlocked")
                                        : t("account.shopClicksRemaining", {
                                            count:
                                              formattedClicks(remainingClicks),
                                          })}
                                    </span>

                                    <span style={{ color: "var(--accent)" }}>
                                      {Math.floor(progress)}%
                                    </span>
                                  </div>

                                  <div
                                    style={{
                                      width: "100%",
                                      height: "6px",
                                      overflow: "hidden",
                                      borderRadius: "99px",
                                      background: "#e8e8e8",
                                    }}
                                  >
                                    <div
                                      style={{
                                        width: `${progress}%`,
                                        height: "100%",
                                        borderRadius: "99px",
                                        background:
                                          "linear-gradient(90deg, var(--accent), var(--accent-dark))",
                                        transition: "width 350ms ease",
                                      }}
                                    />
                                  </div>

                                  <div
                                    style={{
                                      fontSize: "10px",
                                      color: "#999",
                                      textAlign: "center",
                                    }}
                                  >
                                    {t("account.shopClicksProgress", {
                                      current: formattedClicks(userClicks),
                                      required: formattedClicks(requiredClicks),
                                    })}
                                  </div>
                                </div>
                              ) : (
                                <div
                                  style={{
                                    width: "100%",
                                    display: "flex",
                                    justifyContent: "center",
                                    alignItems: "center",
                                    minHeight: "25px",
                                  }}
                                >
                                  <span
                                    style={{
                                      padding: "5px 10px",
                                      borderRadius: "8px",
                                      background: selected
                                        ? "color-mix(in srgb, var(--accent) 12%, white)"
                                        : "#f3f3f3",
                                      color: selected
                                        ? "var(--accent-dark)"
                                        : "#444",
                                      fontSize: "11px",
                                      fontWeight: 800,
                                    }}
                                  >
                                    {selected
                                      ? t("account.shopEquipped")
                                      : skin.owned || skin.kind === "free"
                                        ? t("account.shopEquip")
                                        : formattedPrice}
                                  </span>
                                </div>
                              )}
                            </button>
                          );
                        })
                      )}
                    </div>
                  </>
                )}
              </div>
            )}

            {accountTab === "settings" && accountSession && (
              <div
                className={`${styles.accountGrid} ${styles.accountSettings}`}
              >
                <div>
                  <p className={styles.accountEyebrow}>
                    {t("account.myAccount")}
                  </p>
                  <strong>{accountSession.email}</strong>
                </div>
                <form
                  onSubmit={saveAccountUsername}
                  className={styles.accountForm}
                >
                  <label htmlFor="accountUsername">
                    {t("account.username")}
                  </label>
                  <input
                    id="accountUsername"
                    value={accountUsername}
                    onChange={(event) =>
                      setAccountUsername(event.target.value.toLowerCase())
                    }
                    minLength={3}
                    maxLength={24}
                    pattern="[a-z0-9_-]+"
                    required
                  />
                  <button type="submit">{t("account.save")}</button>
                </form>
                <button
                  className={styles.accountLogout}
                  onClick={logoutAccount}
                >
                  {t("account.logout")}
                </button>
              </div>
            )}

            {accountMessage && (
              <p className={styles.accountMessage} role="status">
                {accountMessage}
              </p>
            )}
          </section>
        )}

        {(!accountMode || accountTab === "button") && (
          <section className={styles.hero}>
            <div className={styles.intro}>
              <p className={styles.eyebrow}>{t("eyebrow")}</p>

              <h1>
                {t("titleLine1")}
                <br />
                {t("titleLine2")}
                <span>.</span>
              </h1>

              <p className={styles.subtitle}>{t("subtitle")}</p>
            </div>

            <div className={styles.buttonArea}>
              {/* <span className={styles.buttonHint}>{t("buttonHint")}</span> */}

              <SkinRenderer
                as="button"
                className={styles.button}
                config={selectedSkinConfig}
                primaryText={t("click")}
                secondaryText={t("forNothing")}
                isClicked={skinClickFeedback}
                type="button"
                onClick={handleClick}
                disabled={!ready || !browserId}
                aria-label={t("buttonAriaLabel")}
              />

              <span className={styles.buttonFootnote}>
                {t("buttonFootnote")}
              </span>
            </div>

            <section className={styles.stats} aria-label={t("statsLabel")}>
              <article className={`${styles.statCard} ${styles.globalStat}`}>
                <div className={styles.statTop}>
                  <span className={styles.statDot} />
                  <span className={styles.statLabel}>{t("world")}</span>
                </div>

                <p className={styles.statNumber}>
                  {globalClicks === null
                    ? "—"
                    : globalClicks.toLocaleString(language)}
                </p>

                <p className={styles.statCaption}>{t("worldCaption")}</p>

                <span className={styles.statTag}>{t("everyone")}</span>
              </article>

              <article className={`${styles.statCard} ${styles.personalStat}`}>
                <div className={styles.statTop}>
                  <span className={styles.personalIcon}>↗</span>
                  <span className={styles.statLabel}>{t("personal")}</span>
                </div>

                <p className={styles.statNumber}>
                  {(accountSession
                    ? Math.max(
                        Number(accountStats.total || 0),
                        Number(accountProfile?.accountClicks || 0),
                      )
                    : clicks
                  ).toLocaleString(language)}
                </p>

                <p className={styles.statCaption}>{t("personalCaption")}</p>

                <span className={styles.statTag}>
                  {accountSession ? t("thisAccount") : t("thisBrowser")}
                </span>
              </article>
            </section>

            <section
              className={styles.leaderboards}
              aria-labelledby="leaderboard-title"
            >
              <div className={styles.leaderboardHeading}>
                <p className={styles.eyebrow}>{leaderboardText.rank}</p>
                <h2 id="leaderboard-title">{leaderboardText.title}</h2>
                <p>{leaderboardText.subtitle}</p>
              </div>

              <div
                className={styles.leaderboardTabs}
                role="tablist"
                aria-label={leaderboardText.title}
              >
                {LEADERBOARD_TABS.map((tab) => (
                  <button
                    key={tab}
                    type="button"
                    role="tab"
                    id={`tab-${tab}`}
                    aria-selected={leaderboardTab === tab}
                    aria-controls="leaderboard-panel"
                    className={`${styles.leaderboardTab} ${
                      leaderboardTab === tab ? styles.activeTab : ""
                    }`}
                    onClick={() => setLeaderboardTab(tab)}
                  >
                    {leaderboardText[tab]}
                  </button>
                ))}
              </div>

              <div
                className={styles.leaderboardPanel}
                id="leaderboard-panel"
                role="tabpanel"
                aria-labelledby={`tab-${leaderboardTab}`}
              >
                {leaderboardLoading ? (
                  <p className={styles.leaderboardNotice}>
                    {leaderboardText.loading}
                  </p>
                ) : leaderboardError ? (
                  <p className={styles.leaderboardNotice} role="status">
                    {leaderboardText.error}
                  </p>
                ) : currentRows.length === 0 ? (
                  <p className={styles.leaderboardNotice}>
                    {leaderboardText.noData}
                  </p>
                ) : (
                  <ol className={styles.leaderboardList}>
                    {currentRows.map((entry, index) => {
                      const rank = Number(entry.rank) || index + 1;
                      const label = isCountryLeaderboard
                        ? getCountryName(
                            entry.countryCode,
                            language,
                            t("unknownCountry"),
                          )
                        : leaderboardTab === "accounts"
                          ? entry.label || `${leaderboardText.visitor} #${rank}`
                          : entry.label ||
                            `${leaderboardText.visitor} #${
                              entry.visitorNumber || rank
                            }`;

                      const count = Number(entry.clicks) || 0;
                      const isViewer = isCurrentViewer(entry, rank);

                      return (
                        <li
                          key={
                            isCountryLeaderboard
                              ? entry.countryCode
                              : `${leaderboardTab}-${rank}`
                          }
                          className={`${styles.leaderboardRow} ${
                            rank <= 3 ? styles.topThree : ""
                          } ${isViewer ? styles.currentViewerRow : ""}`}
                        >
                          <span className={styles.leaderboardRank}>
                            {String(rank).padStart(2, "0")}
                          </span>

                          <span className={styles.leaderboardName}>
                            {isCountryLeaderboard ? (
                              <span className={styles.leaderboardCountryInfo}>
                                <span
                                  className={styles.leaderboardCountryTitle}
                                >
                                  <span className={styles.countryCode}>
                                    {entry.countryCode}
                                  </span>
                                  {label}
                                  {isViewer && (
                                    <small className={styles.youLabel}>
                                      {t("youLabel")}
                                    </small>
                                  )}
                                </span>
                                <small className={styles.countryVisitorCount}>
                                  {t("leaderboard.countryVisitors", {
                                    count: Number(entry.visitorCount) || 0,
                                  })}
                                </small>
                              </span>
                            ) : (
                              <>
                                {label}
                                {isViewer && (
                                  <small className={styles.youLabel}>
                                    {t("youLabel")}
                                  </small>
                                )}
                              </>
                            )}
                          </span>

                          <span className={styles.leaderboardScore}>
                            {count.toLocaleString(language)}
                            <small>{leaderboardText.clicks}</small>
                          </span>
                        </li>
                      );
                    })}
                  </ol>
                )}

                {!leaderboardLoading &&
                  !leaderboardError &&
                  showViewerSeparately && (
                    <div className={styles.viewerSection}>
                      <p className={styles.viewerSectionLabel}>
                        {leaderboardText.yourRank}
                      </p>

                      <div
                        className={`${styles.leaderboardRow} ${styles.currentViewerRow}`}
                      >
                        <span className={styles.leaderboardRank}>
                          {viewerRank.toLocaleString(language)}
                        </span>

                        <span className={styles.leaderboardName}>
                          {leaderboardText.you}
                        </span>

                        <span className={styles.leaderboardScore}>
                          {Number(viewerEntry.clicks || 0).toLocaleString(
                            language,
                          )}
                          <small>{leaderboardText.clicks}</small>
                        </span>
                      </div>
                    </div>
                  )}

                {/* {((leaderboardTab === "accounts" && !viewer.account) ||
                  (leaderboardTab === "daily" && !viewer.daily)) &&
                  !leaderboardLoading &&
                  !leaderboardError && (
                    <p className={styles.viewerNotRanked}>
                      {leaderboardText.notRanked}
                    </p>
                  )} */}

                <p className={styles.leaderboardFootnote}>
                  {leaderboardText.refresh}
                </p>
              </div>
            </section>

            {globalError && (
              <p className={styles.error} role="status">
                {t("connectionError")}
              </p>
            )}

            <button
              className={styles.shareButton}
              onClick={handleShare}
              disabled={!ready}
            >
              {copied ? t("copied") : t("share")}
              <span aria-hidden="true"></span>
            </button>
          </section>
        )}

        {(!accountMode || accountTab === "button") && (
          <footer className={styles.footer}>
            <span>{t("footerBrand")}</span>
            <span>{t("footerText")}</span>
          </footer>
        )}
      </main>

      {/* Couche indépendante des pop-ups : elle ne bloque jamais les clics. */}
      <div className={styles.popupContainer} aria-live="polite">
        {popups.map((popup) => (
          <div
            key={popup.id}
            className={`${styles.floatingPopup} ${
              popup.type === "unlock"
                ? styles.unlockPopup
                : popup.type === "rare"
                  ? styles.rarePopup
                  : ""
            }`}
            style={{
              left: `${popup.x}px`,
              top: `${popup.y}px`,
            }}
            onAnimationEnd={() => removePopup(popup.id)}
          >
            {popup.text}
          </div>
        ))}
      </div>

      {unlockedSkinQueue[0] && (
        <div
          className={styles.unlockModalOverlay}
          role="presentation"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) dismissUnlockedSkin();
          }}
        >
          <div className={styles.unlockConfetti} aria-hidden="true">
            {Array.from({ length: 36 }, (_, index) => (
              <i
                className={styles.confettiPiece}
                key={index}
                style={{
                  "--confetti-x": `${((index * 47) % 320) - 160}px`,
                  "--confetti-drift": `${((index * 71) % 240) - 120}px`,
                  "--confetti-delay": `${(index % 9) * -0.13}s`,
                  "--confetti-duration": `${2.8 + (index % 7) * 0.22}s`,
                  "--confetti-rotate": `${(index * 137) % 720}deg`,
                  "--confetti-color": [
                    "#f05a3a",
                    "#ffbf47",
                    "#5bbf83",
                    "#6b8cff",
                    "#c56bdb",
                  ][index % 5],
                }}
              />
            ))}
          </div>
          <section
            className={styles.unlockModal}
            role="dialog"
            aria-modal="true"
            aria-labelledby="unlocked-skin-title"
          >
            <button
              className={styles.unlockModalClose}
              type="button"
              onClick={dismissUnlockedSkin}
              aria-label={t("account.closeUnlockModal")}
            >
              ×
            </button>
            <p className={styles.accountEyebrow}>{t("account.skinUnlocked")}</p>
            <h2 id="unlocked-skin-title">{unlockedSkinQueue[0].name}</h2>
            <p>{t("account.skinUnlockDescription")}</p>
            <SkinRenderer
              className={`${styles.skinMiniPreview} ${styles.unlockSkinPreview}`}
              config={unlockedSkinQueue[0].config}
              scale={0.4}
              primaryText={t("account.click")}
              secondaryText=""
            />
            <button
              className={styles.unlockModalAction}
              type="button"
              onClick={() => equipUnlockedSkin(unlockedSkinQueue[0])}
            >
              {t("account.equipUnlockedSkin")}
            </button>
          </section>
        </div>
      )}

      {!introDone && (
        <div className={styles.introScreen} aria-hidden="true">
          <div className={styles.introGlow} />

          <p className={styles.introKicker}>{t("buttonHint")}</p>

          <div className={styles.introTitle}>
            {t("logo")}
            <span>.</span>
          </div>

          <div className={styles.introButton}>
            <span>{t("click")}</span>
            <small>{t("forNothing")}</small>
          </div>

          <p className={styles.introFooter}>{t("forNothing")}</p>
        </div>
      )}
    </>
  );
}
