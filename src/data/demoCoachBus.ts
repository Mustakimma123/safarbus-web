import { Bus3DAssetConfig, Seat3DPlacementConfig } from "@/types/bus3d";
import { BusSeat, BusService, SeatStatus } from "@/types/safarbus";

/**
 * TEMPORARY DEMONSTRATION BUS MODULE
 * ---------------------------------------------------------------------------
 * Isolated demo vehicle & 3D asset configuration for milestone verification.
 * To remove once Supabase + Super Admin 3D asset uploads go live:
 *   1. Delete this file (or disconnect it from `safarBackend.ts` and `bus3dRegistry.ts`).
 *   2. The 3D viewer and booking pipeline remain 100% intact for real Supabase buses.
 */
export const DEMO_COACH_BUS_ID = "demo-safar-volvo-ghy-bgp";

const DEMO_ROUTE_FROM = "Guwahati";
const DEMO_ROUTE_TO = "Baghapara";

const DEMO_BOOKED_LABELS = new Set(["1C", "1D", "3A", "3B", "6C", "8D"]);
const DEMO_RESERVED_LABELS = new Set(["2A", "2B", "5C", "5D"]);
const DEMO_UNAVAILABLE_LABELS = new Set(["9C", "9D", "10D"]);

const COL_LETTERS = ["A", "B", "C", "D"] as const;
const COL_X_POSITIONS = [-0.94, -0.49, 0.49, 0.94] as const;

function buildDemoSeats(): {
  seats: BusSeat[];
  placements: Seat3DPlacementConfig[];
} {
  const seats: BusSeat[] = [];
  const placements: Seat3DPlacementConfig[] = [];

  for (let row = 0; row < 10; row++) {
    const zPos = Number((-3.55 + row * 0.9).toFixed(3));
    for (let col = 0; col < 4; col++) {
      const label = `${row + 1}${COL_LETTERS[col]}`;
      const isWindow = col === 0 || col === 3;

      let status: SeatStatus = "available";
      if (DEMO_BOOKED_LABELS.has(label)) status = "booked";
      else if (DEMO_RESERVED_LABELS.has(label)) status = "reserved";
      else if (DEMO_UNAVAILABLE_LABELS.has(label)) status = "unavailable";

      // Realistic tiered mock pricing (window/front comfort seats slightly higher, all < ₹1,200)
      const baseTier = row < 3 ? 950 : 890;
      const price = isWindow ? baseTier + 40 : baseTier;

      seats.push({
        id: `demo-seat-${label}`,
        label,
        row,
        col,
        deck: "lower",
        kind: "seater",
        price,
        status,
      });

      placements.push({
        seatId: `demo-seat-${label}`,
        label,
        deck: "lower",
        kind: "seater",
        row,
        col,
        position: [COL_X_POSITIONS[col], 1.16, zPos],
        rotationY: 0,
        meshName: `seat_${label}`,
        aisleSide: col <= 1 ? "left" : "right",
        positionType: isWindow ? "window" : "aisle",
      });
    }
  }

  return { seats, placements };
}

const { seats: DEMO_SEATS, placements: DEMO_SEAT_PLACEMENTS } =
  buildDemoSeats();

const DEMO_AVAILABLE_COUNT = DEMO_SEATS.filter(
  (s) => s.status === "available"
).length;

export function getDemoCoachBus(date: string): BusService {
  return {
    id: DEMO_COACH_BUS_ID,
    operatorName: "SafarBus Premium Demo",
    busName: "Premium Luxury Volvo Coach",
    isDemo: true,
    asset3dId: DEMO_COACH_BUS_ID,
    registrationNumber: "AS-01-SB-2026",
    coachType: "AC Sleeper / Seater (Demo Coach)",
    isAC: true,
    isNight: false,
    hasDoubleDeck: false,
    layoutLabel: "2+2 Luxury Single Deck • 40 Seats (Demo)",
    from: DEMO_ROUTE_FROM,
    to: DEMO_ROUTE_TO,
    departureTime: "07:30 AM",
    arrivalTime: "12:15 PM",
    duration: "4h 45m",
    durationMinutes: 285,
    nextDayOffset: 0,
    basePrice: 890,
    convenienceFeePerSeat: 35,
    totalSeats: 40,
    seatsLeft: DEMO_AVAILABLE_COUNT,
    availableDates: date ? [date] : [],
    amenities: ["AC", "WiFi", "Charging", "Water Bottle", "GPS Tracking"],
    photos: [
      "/images/coach-exterior.jpg",
      "/images/promo-coach-blue.jpg",
      "/images/coach-interior.svg",
    ],
    boardingPointNote:
      "ISBT Betkuchi, Platform 4 • Guwahati (Demo Boarding Point)",
    droppingPointNote:
      "Baghapara Main Stand, NH-17 • South Salmara-Mankachar (Demo)",
    ratingAverage: 4.9,
    reviewCount: 2,
    reviews: [
      {
        id: "demo-rev-1",
        author: "Arnab Kalita (Demo Preview)",
        rating: 5,
        date: "Preview Sample",
        comment:
          "Interactive 3D coach preview lets you inspect window clearance, legroom, and aisle seats before booking.",
      },
      {
        id: "demo-rev-2",
        author: "Rumi Begum (Demo Preview)",
        rating: 5,
        date: "Preview Sample",
        comment:
          "Clean 2+2 cabin layout with clear seat numbers and spacious overhead racks.",
      },
    ],
    cancellationPolicy: [
      {
        window: "More than 24 hours before departure (Demo)",
        refundText: "100% Mock Refund",
        tone: "green",
      },
      {
        window: "6 to 24 hours before departure (Demo)",
        refundText: "50% Mock Refund",
        tone: "orange",
      },
      {
        window: "Less than 6 hours before departure (Demo)",
        refundText: "Non-refundable",
        tone: "red",
      },
    ],
    seats: DEMO_SEATS,
  };
}

export const DEMO_COACH_3D_ASSET: Bus3DAssetConfig = {
  busId: DEMO_COACH_BUS_ID,
  busName: "Premium Luxury Volvo Coach",
  isTemporaryDemo: true,
  sourceMode: "procedural_demo",
  exteriorModelUrl: null,
  interiorModelUrl: null,
  combinedModelUrl: null,
  previewImageUrl: "/images/coach-exterior.jpg",
  galleryImages: [
    {
      id: "demo-ext-1",
      category: "exterior_photo",
      url: "/images/coach-exterior.jpg",
      caption: "Coach exterior reference preview",
    },
    {
      id: "demo-ext-2",
      category: "exterior_photo",
      url: "/images/promo-coach-blue.jpg",
      caption: "Highway luxury coach livery reference",
    },
    {
      id: "demo-int-1",
      category: "interior_photo",
      url: "/images/coach-interior.svg",
      caption: "2+2 passenger cabin layout preview",
    },
  ],
  demonstrationVideoUrl: null,
  seatConfiguration: DEMO_SEATS,
  seatModelConfiguration: {
    layoutType: "2+2_single_deck_40",
    totalSeats: 40,
    seatMeshPrefix: "seat_",
    defaultSeatScale: [1, 1, 1],
    cabinBounds: {
      min: [-0.4, 1.18, -4.8],
      max: [0.4, 1.82, 4.45],
    },
    placements: DEMO_SEAT_PLACEMENTS,
  },
  modelFormat: "procedural_demo",
  modelStatus: "temporary_demo",
  notes:
    "Temporary procedural 3D luxury coach geometry for demonstration. Replace with Super Admin uploaded .glb/.gltf models via Supabase Storage.",
};

const GUWAHATI_ALIASES = new Set(["guwahati", "গুৱাহাটী"]);
const BAGHAPARA_ALIASES = new Set(["baghapara", "বাঘাপাৰা"]);

export function isDemoRouteMatch(from: string, to: string): boolean {
  const normFrom = from.trim().toLowerCase();
  const normTo = to.trim().toLowerCase();
  return GUWAHATI_ALIASES.has(normFrom) && BAGHAPARA_ALIASES.has(normTo);
}

export function findDemoBusesForSearch(
  from: string,
  to: string,
  date: string
): BusService[] {
  if (!isDemoRouteMatch(from, to)) return [];
  return [getDemoCoachBus(date)];
}
