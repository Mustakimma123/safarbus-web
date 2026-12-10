import {
  RecentSearch,
  SavedPassenger,
  UserPreferences,
  UserProfile,
} from "@/types/safarbus";

const STORAGE_KEY = "safarbus_local_data_v2";

export interface LocalAppState {
  userProfile: UserProfile;
  preferences: UserPreferences;
  savedPassengers: SavedPassenger[];
  recentSearches: RecentSearch[];
  origin: string;
  destination: string;
  journeyDate: string;
  passengersCount: number;
}

export const DEFAULT_USER_PROFILE: UserProfile = {
  fullName: "",
  phone: "",
  phoneVerified: false,
  role: "Passenger",
  email: "",
  avatarInitials: "SB",
};

export const DEFAULT_PREFERENCES: UserPreferences = {
  language: "en",
  smsUpdates: true,
  emailUpdates: true,
  seatPreference: "any",
};

export function getDefaultJourneyDate(): string {
  const dt = new Date();
  dt.setDate(dt.getDate() + 1);
  const yyyy = dt.getFullYear();
  const mm = String(dt.getMonth() + 1).padStart(2, "0");
  const dd = String(dt.getDate()).padStart(2, "0");
  return `${yyyy}-${mm}-${dd}`;
}

export function getInitialLocalState(): LocalAppState {
  return {
    userProfile: DEFAULT_USER_PROFILE,
    preferences: DEFAULT_PREFERENCES,
    savedPassengers: [],
    recentSearches: [],
    origin: "",
    destination: "",
    journeyDate: "",
    passengersCount: 1,
  };
}

export function loadLocalState(): LocalAppState | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<LocalAppState>;
    const defaults = getInitialLocalState();
    return {
      userProfile: {
        ...defaults.userProfile,
        ...(parsed.userProfile || {}),
        // Never allow stale unverified flag without backend auth
        phoneVerified: false,
      },
      preferences: {
        ...defaults.preferences,
        ...(parsed.preferences || {}),
      },
      savedPassengers: Array.isArray(parsed.savedPassengers)
        ? parsed.savedPassengers
        : [],
      recentSearches: Array.isArray(parsed.recentSearches)
        ? parsed.recentSearches
        : [],
      origin: typeof parsed.origin === "string" ? parsed.origin : "",
      destination:
        typeof parsed.destination === "string" ? parsed.destination : "",
      journeyDate:
        typeof parsed.journeyDate === "string" && parsed.journeyDate
          ? parsed.journeyDate
          : defaults.journeyDate,
      passengersCount:
        typeof parsed.passengersCount === "number" && parsed.passengersCount >= 1
          ? Math.min(6, parsed.passengersCount)
          : 1,
    };
  } catch {
    return null;
  }
}

export function saveLocalState(state: LocalAppState): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage quota or private browsing errors
  }
}

export function clearLocalState(): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.removeItem(STORAGE_KEY);
  } catch {
    // Ignore storage errors
  }
}
