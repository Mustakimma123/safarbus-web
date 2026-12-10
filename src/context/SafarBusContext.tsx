"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { AnimatePresence, motion } from "framer-motion";
import { SAFAR_EASE } from "@/components/motion/MotionPrimitives";
import { getTranslations, Translations } from "@/i18n/translations";
import {
  clearLocalState,
  getDefaultJourneyDate,
  getInitialLocalState,
  loadLocalState,
  LocalAppState,
  saveLocalState,
} from "@/services/localStorageService";
import { safarBackend } from "@/services/safarBackend";
import {
  BookingRecord,
  LanguageCode,
  RecentSearch,
  SavedPassenger,
  UserPreferences,
  UserProfile,
} from "@/types/safarbus";
import { getInitials } from "@/lib/utils";

export interface ToastMessage {
  id: string;
  message: string;
  tone: "success" | "info" | "error";
}

interface SafarBusContextValue {
  hydrated: boolean;
  language: LanguageCode;
  setLanguage: (lang: LanguageCode) => void;
  preferences: UserPreferences;
  updatePreferences: (patch: Partial<UserPreferences>) => void;
  origin: string;
  setOrigin: (city: string) => void;
  destination: string;
  setDestination: (city: string) => void;
  journeyDate: string;
  setJourneyDate: (date: string) => void;
  passengersCount: number;
  setPassengersCount: (count: number) => void;
  recentSearches: RecentSearch[];
  addRecentSearch: (
    from: string,
    to: string,
    date: string,
    passengers: number
  ) => void;
  clearRecentSearches: () => void;
  userProfile: UserProfile;
  updateProfile: (patch: Partial<UserProfile>) => void;
  resetLocalData: () => void;
  savedPassengers: SavedPassenger[];
  addSavedPassenger: (pax: Omit<SavedPassenger, "id">) => void;
  updateSavedPassenger: (id: string, patch: Omit<SavedPassenger, "id">) => void;
  deleteSavedPassenger: (id: string) => void;
  bookings: BookingRecord[];
  showToast: (message: string, tone?: ToastMessage["tone"]) => void;
}

const SafarBusContext = createContext<SafarBusContextValue | null>(null);

export function SafarBusProvider({ children }: { children: React.ReactNode }) {
  const [hydrated, setHydrated] = useState(false);
  const [state, setState] = useState<LocalAppState>(getInitialLocalState);
  const [bookings] = useState<BookingRecord[]>(() => safarBackend.fetchBookings().data);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);
  const langRef = useRef<LanguageCode>(state.preferences.language);

  // Keep <html lang>, document title, and latest language ref synchronized
  useEffect(() => {
    const lang = state.preferences.language;
    langRef.current = lang;
    if (typeof document === "undefined") return;

    const expectedTitle = getTranslations(lang).meta.title;
    const syncHead = () => {
      document.documentElement.lang = lang === "as" ? "as" : "en";
      if (document.title !== expectedTitle) {
        document.title = expectedTitle;
      }
    };

    syncHead();

    // Re-sync if Next.js streaming metadata updates <title> after reload/navigation
    const headObserver = new MutationObserver(() => {
      syncHead();
    });
    headObserver.observe(document.head, {
      childList: true,
      subtree: true,
      characterData: true,
    });

    return () => headObserver.disconnect();
  }, [state.preferences.language, hydrated]);

  // Safe async hydration from browser localStorage to avoid SSR mismatch
  useEffect(() => {
    const id = setTimeout(() => {
      const stored = loadLocalState();
      if (stored) {
        setState(stored);
      } else {
        setState((prev) => ({
          ...prev,
          journeyDate: prev.journeyDate || getDefaultJourneyDate(),
        }));
      }
      setHydrated(true);
    }, 0);
    return () => clearTimeout(id);
  }, []);

  // Persist local state to localStorage once hydrated
  useEffect(() => {
    if (!hydrated) return;
    saveLocalState(state);
  }, [hydrated, state]);

  const showToast = useCallback(
    (message: string, tone: ToastMessage["tone"] = "success") => {
      const id = `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
      setToasts((prev) => [...prev, { id, message, tone }]);
      setTimeout(() => {
        setToasts((prev) => prev.filter((t) => t.id !== id));
      }, 3400);
    },
    []
  );

  const setLanguage = useCallback((lang: LanguageCode) => {
    setState((prev) => ({
      ...prev,
      preferences: { ...prev.preferences, language: lang },
    }));
  }, []);

  const updatePreferences = useCallback(
    (patch: Partial<UserPreferences>) => {
      const targetLang = patch.language ?? langRef.current;
      setState((prev) => ({
        ...prev,
        preferences: { ...prev.preferences, ...patch },
      }));
      showToast(getTranslations(targetLang).toast.preferencesSaved);
    },
    [showToast]
  );

  const setOrigin = useCallback(
    (origin: string) => setState((prev) => ({ ...prev, origin })),
    []
  );

  const setDestination = useCallback(
    (destination: string) => setState((prev) => ({ ...prev, destination })),
    []
  );

  const setJourneyDate = useCallback(
    (journeyDate: string) => setState((prev) => ({ ...prev, journeyDate })),
    []
  );

  const setPassengersCount = useCallback(
    (passengersCount: number) =>
      setState((prev) => ({ ...prev, passengersCount })),
    []
  );

  const addRecentSearch = useCallback(
    (from: string, to: string, date: string, passengers: number) => {
      setState((prev) => {
        const filtered = prev.recentSearches.filter(
          (item) =>
            !(
              item.from.toLowerCase() === from.toLowerCase() &&
              item.to.toLowerCase() === to.toLowerCase()
            )
        );
        return {
          ...prev,
          recentSearches: [
            {
              id: `rs-${Date.now()}`,
              from,
              to,
              date,
              passengers,
              searchedAt: new Date().toISOString(),
            },
            ...filtered,
          ].slice(0, 5),
        };
      });
    },
    []
  );

  const clearRecentSearches = useCallback(() => {
    setState((prev) => ({ ...prev, recentSearches: [] }));
    showToast(getTranslations(langRef.current).toast.recentCleared, "info");
  }, [showToast]);

  const updateProfile = useCallback(
    (patch: Partial<UserProfile>) => {
      setState((prev) => {
        const merged = {
          ...prev.userProfile,
          ...patch,
          phoneVerified: false, // Phone verification requires backend OTP
        };
        merged.avatarInitials = getInitials(merged.fullName);
        return { ...prev, userProfile: merged };
      });
      showToast(getTranslations(langRef.current).toast.profileUpdated);
    },
    [showToast]
  );

  const resetLocalData = useCallback(() => {
    clearLocalState();
    setState((prev) => ({
      ...getInitialLocalState(),
      preferences: {
        ...getInitialLocalState().preferences,
        language: prev.preferences.language,
      },
      journeyDate: getDefaultJourneyDate(),
    }));
    showToast(getTranslations(langRef.current).toast.localDataReset, "info");
  }, [showToast]);

  const addSavedPassenger = useCallback(
    (pax: Omit<SavedPassenger, "id">) => {
      setState((prev) => ({
        ...prev,
        savedPassengers: [
          ...prev.savedPassengers,
          { ...pax, id: `pax-${Date.now()}` },
        ],
      }));
      showToast(getTranslations(langRef.current).toast.travelerAdded(pax.name));
    },
    [showToast]
  );

  const updateSavedPassenger = useCallback(
    (id: string, patch: Omit<SavedPassenger, "id">) => {
      setState((prev) => ({
        ...prev,
        savedPassengers: prev.savedPassengers.map((p) =>
          p.id === id ? { ...p, ...patch } : p
        ),
      }));
      showToast(getTranslations(langRef.current).toast.travelerUpdated);
    },
    [showToast]
  );

  const deleteSavedPassenger = useCallback(
    (id: string) => {
      setState((prev) => ({
        ...prev,
        savedPassengers: prev.savedPassengers.filter((p) => p.id !== id),
      }));
      showToast(getTranslations(langRef.current).toast.travelerRemoved, "info");
    },
    [showToast]
  );

  const contextValue = useMemo<SafarBusContextValue>(
    () => ({
      hydrated,
      language: state.preferences.language,
      setLanguage,
      preferences: state.preferences,
      updatePreferences,
      origin: state.origin,
      setOrigin,
      destination: state.destination,
      setDestination,
      journeyDate: state.journeyDate,
      setJourneyDate,
      passengersCount: state.passengersCount,
      setPassengersCount,
      recentSearches: state.recentSearches,
      addRecentSearch,
      clearRecentSearches,
      userProfile: state.userProfile,
      updateProfile,
      resetLocalData,
      savedPassengers: state.savedPassengers,
      addSavedPassenger,
      updateSavedPassenger,
      deleteSavedPassenger,
      bookings,
      showToast,
    }),
    [
      hydrated,
      state,
      bookings,
      setLanguage,
      updatePreferences,
      setOrigin,
      setDestination,
      setJourneyDate,
      setPassengersCount,
      addRecentSearch,
      clearRecentSearches,
      updateProfile,
      resetLocalData,
      addSavedPassenger,
      updateSavedPassenger,
      deleteSavedPassenger,
      showToast,
    ]
  );

  return (
    <SafarBusContext.Provider value={contextValue}>
      {children}

      {/* Global Toast Notification Stack */}
      <div
        aria-live="polite"
        className="fixed top-4 right-4 z-[100] flex flex-col gap-2 max-w-sm w-[calc(100%-2rem)] pointer-events-none"
      >
        <AnimatePresence initial={false}>
          {toasts.map((t) => (
            <motion.div
              key={t.id}
              layout
              initial={{ opacity: 0, y: -14, scale: 0.96 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -10, scale: 0.95 }}
              transition={{ duration: 0.22, ease: SAFAR_EASE }}
              className={`pointer-events-auto flex items-center gap-3 px-4 py-3 rounded-2xl shadow-xl border text-sm font-medium backdrop-blur-md ${
                t.tone === "error"
                  ? "bg-red-950/95 text-red-100 border-red-700/60"
                  : t.tone === "info"
                  ? "bg-[#1B112E]/95 text-white border-white/15"
                  : "bg-emerald-950/95 text-emerald-50 border-emerald-600/50"
              }`}
            >
              <span
                className={`w-2.5 h-2.5 rounded-full shrink-0 ${
                  t.tone === "error"
                    ? "bg-red-400"
                    : t.tone === "info"
                    ? "bg-amber-400"
                    : "bg-emerald-400"
                }`}
              />
              <span className="flex-1">{t.message}</span>
            </motion.div>
          ))}
        </AnimatePresence>
      </div>
    </SafarBusContext.Provider>
  );
}

export function useSafarBus() {
  const ctx = useContext(SafarBusContext);
  if (!ctx) {
    throw new Error("useSafarBus must be used within a SafarBusProvider");
  }
  return ctx;
}

export function useTranslation(): { language: LanguageCode; t: Translations } {
  const { language } = useSafarBus();
  const t = useMemo(() => getTranslations(language), [language]);
  return { language, t };
}
