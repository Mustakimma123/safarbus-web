import {
  DEMO_COACH_BUS_ID,
  findDemoBusesForSearch,
  getDemoCoachBus,
} from "@/data/demoCoachBus";
import {
  BackendOperationResult,
  BookingRecord,
  BusService,
  CouponItem,
  PromoOffer,
} from "@/types/safarbus";

/**
 * SafarBus Backend Integration Adapter
 * ---------------------------------------------------------------------------
 * Currently configured in frontend-only mode (`IS_BACKEND_CONNECTED = false`).
 * When Supabase, payment gateway, and notification providers are connected in
 * a future milestone, implement these functions against your Supabase client
 * without changing any UI components.
 */
export const IS_BACKEND_CONNECTED = false;

const BACKEND_PENDING_MSG =
  "This feature requires live SafarBus backend integration (Supabase).";

export interface BusSearchParams {
  from: string;
  to: string;
  date: string;
  passengers: number;
}

export interface SupportTicketPayload {
  name: string;
  email: string;
  subject: string;
  bookingRef?: string;
  message: string;
}

export const safarBackend = {
  /**
   * TODO (Supabase): Query active trips, operator coaches, fares, and remaining seat counts.
   * Currently returns the isolated temporary 3D demo coach only for Guwahati -> Baghapara.
   */
  searchBuses(params: BusSearchParams): BackendOperationResult<BusService[]> {
    const demoMatches = findDemoBusesForSearch(
      params.from,
      params.to,
      params.date
    );
    if (demoMatches.length > 0) {
      return {
        ok: true,
        status: "success",
        data: demoMatches,
        message:
          "Temporary demonstration coach loaded with mock schedule and seat availability.",
      };
    }

    return {
      ok: false,
      status: "backend_not_connected",
      data: [],
      message:
        "Live bus schedules and seat availability will appear here once Supabase is connected.",
    };
  },

  /**
   * TODO (Supabase): Fetch single trip details, live seat map, photos, amenities, and reviews.
   */
  getBusDetails(
    busId: string,
    from: string,
    to: string,
    date: string
  ): BackendOperationResult<BusService | null> {
    void from;
    void to;
    if (busId === DEMO_COACH_BUS_ID) {
      return {
        ok: true,
        status: "success",
        data: getDemoCoachBus(date),
        message: "Temporary 3D demo coach details loaded with mock availability.",
      };
    }

    return {
      ok: false,
      status: "backend_not_connected",
      data: null,
      message:
        "Live seat layout, coach photos, and seat locking require backend integration.",
    };
  },

  /**
   * TODO (Supabase): Lock selected seats via RPC / edge function before payment.
   */
  lockSeats(
    busId: string,
    date: string,
    seatLabels: string[]
  ): BackendOperationResult<{ lockId: string | null }> {
    void busId;
    void date;
    void seatLabels;
    return {
      ok: false,
      status: "backend_not_connected",
      data: { lockId: null },
      message: BACKEND_PENDING_MSG,
    };
  },

  /**
   * TODO (Supabase + Payment Gateway): Verify payment and issue confirmed E-Ticket.
   */
  createBookingAndPay(): BackendOperationResult<BookingRecord | null> {
    return {
      ok: false,
      status: "backend_not_connected",
      data: null,
      message:
        "Online payment and ticket issuance are disabled until payment gateway and Supabase are connected.",
    };
  },

  /**
   * TODO (Supabase): Fetch authenticated user's upcoming, completed, and cancelled bookings.
   */
  fetchBookings(): BackendOperationResult<BookingRecord[]> {
    return {
      ok: false,
      status: "backend_not_connected",
      data: [],
      message:
        "Your confirmed, completed, and cancelled journeys will sync here once account authentication and Supabase are connected.",
    };
  },

  /**
   * TODO (Supabase): Process ticket cancellation and refund workflow.
   */
  cancelBooking(bookingId: string): BackendOperationResult<null> {
    void bookingId;
    return {
      ok: false,
      status: "backend_not_connected",
      data: null,
      message:
        "Ticket cancellation and refund processing require a live backend connection.",
    };
  },

  /**
   * TODO (Supabase / Email-SMS provider): Deliver E-Ticket copy via email or SMS.
   */
  sendETicket(bookingId: string, recipient: string): BackendOperationResult<null> {
    void bookingId;
    void recipient;
    return {
      ok: false,
      status: "backend_not_connected",
      data: null,
      message:
        "SMS and email ticket delivery will be available once backend notifications are configured.",
    };
  },

  /**
   * TODO (Supabase): Fetch active promo offers for the homepage carousel.
   */
  fetchPromoOffers(): BackendOperationResult<PromoOffer[]> {
    return {
      ok: false,
      status: "backend_not_connected",
      data: [],
      message: "No active promotional campaigns are currently loaded.",
    };
  },

  /**
   * TODO (Supabase): Fetch user coupons and partner QR vouchers.
   */
  fetchCoupons(): BackendOperationResult<CouponItem[]> {
    return {
      ok: false,
      status: "backend_not_connected",
      data: [],
      message:
        "Coupons and partner vouchers will sync here once Supabase is connected.",
    };
  },

  /**
   * TODO (Supabase Auth): Verify user phone number via OTP.
   */
  requestPhoneVerification(phone: string): BackendOperationResult<null> {
    void phone;
    return {
      ok: false,
      status: "backend_not_connected",
      data: null,
      message:
        "OTP phone verification requires Supabase Auth integration.",
    };
  },

  /**
   * TODO (Supabase): Submit support inquiry to customer care table / edge function.
   */
  submitSupportRequest(
    payload: SupportTicketPayload
  ): BackendOperationResult<null> {
    void payload;
    return {
      ok: false,
      status: "backend_not_connected",
      data: null,
      message:
        "Support ticket submission requires backend integration and is currently unavailable.",
    };
  },
};
