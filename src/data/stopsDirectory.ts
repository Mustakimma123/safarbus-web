import { HubStop } from "@/types/safarbus";

/**
 * Geographic directory of Assam boarding hubs and highway stops used by the route picker.
 * Schedule availability, operator listings, and fares are fetched via safarBackend.ts once Supabase is connected.
 */
export const ROUTE_STOPS: HubStop[] = [
  {
    id: "mankachar",
    name: "Mankachar",
    region: "Fekamari, South Salmara-Mankachar",
    type: "Hub",
    popular: true,
  },
  {
    id: "hatsingimari",
    name: "Hatsingimari",
    region: "Fekamari, South Salmara-Mankachar",
    type: "Hub",
    popular: true,
  },
  {
    id: "baghapara",
    name: "Baghapara",
    region: "Mankachar, South Salmara-Mankachar",
    type: "Hub",
    popular: true,
  },
  {
    id: "kalapani",
    name: "Kalapani",
    region: "Mankachar, South Salmara-Mankachar",
    type: "Hub",
    popular: true,
  },
  {
    id: "goalpara",
    name: "Goalpara",
    region: "Goalpara",
    type: "Hub",
    popular: true,
  },
  {
    id: "agia",
    name: "Agia",
    region: "Balijana, Goalpara",
    type: "Hub",
    popular: true,
  },
  {
    id: "paikan",
    name: "Paikan",
    region: "Krishnai, Goalpara",
    type: "Hub",
    popular: true,
  },
  {
    id: "guwahati",
    name: "Guwahati",
    region: "ISBT Betkuchi, Kamrup Metro",
    type: "Hub",
    popular: true,
  },
  {
    id: "krishnai",
    name: "Krishnai",
    region: "Krishnai, Goalpara",
    type: "Stop",
    popular: false,
  },
  {
    id: "dudhnoi",
    name: "Dudhnoi",
    region: "Dudhnoi, Goalpara",
    type: "Stop",
    popular: false,
  },
  {
    id: "boko",
    name: "Boko",
    region: "Boko, Kamrup",
    type: "Stop",
    popular: false,
  },
  {
    id: "chaygaon",
    name: "Chaygaon",
    region: "Chaygaon, Kamrup",
    type: "Stop",
    popular: false,
  },
];
