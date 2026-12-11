"use client";

import React, { useMemo, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Check } from "lucide-react";
import { SAFAR_EASE, SAFAR_SPRING } from "@/components/motion/MotionPrimitives";
import { useTranslation } from "@/context/SafarBusContext";
import { BusSeat, DeckType } from "@/types/safarbus";
import { formatRupees } from "@/lib/utils";

interface SeatLayoutGridProps {
  seats: BusSeat[];
  selectedLabels: string[];
  hasDoubleDeck: boolean;
  layoutLabel: string;
  onToggleSeat: (seat: BusSeat) => void;
}

export function SeatLayoutGrid({
  seats,
  selectedLabels,
  hasDoubleDeck,
  layoutLabel,
  onToggleSeat,
}: SeatLayoutGridProps) {
  const { t } = useTranslation();
  const [activeDeck, setActiveDeck] = useState<DeckType>("lower");

  const deckSeats = useMemo(
    () => seats.filter((s) => s.deck === activeDeck),
    [seats, activeDeck]
  );

  const rows = useMemo(() => {
    const maxRow = deckSeats.reduce((m, s) => Math.max(m, s.row), 0);
    const grouped: (BusSeat | null)[][] = [];
    for (let r = 0; r <= maxRow; r++) {
      const rowSeats = [0, 1, 2, 3].map(
        (col) => deckSeats.find((s) => s.row === r && s.col === col) || null
      );
      grouped.push(rowSeats);
    }
    return grouped;
  }, [deckSeats]);

  const deckTitle = hasDoubleDeck
    ? activeDeck === "lower"
      ? t.busDetails.lowerDeckTitle
      : t.busDetails.upperDeckTitle
    : t.busDetails.singleDeckTitle;

  const deckSub =
    activeDeck === "upper" ? t.busDetails.upperDeckSub : layoutLabel;

  return (
    <div className="bg-[#FAF7F2] border border-[#EAE4DC] rounded-3xl p-4 sm:p-6 shadow-xs">
      {/* Double Deck Switcher */}
      {hasDoubleDeck && (
        <div
          role="tablist"
          aria-label={t.busDetails.deckSelectionAria}
          className="mb-4 p-1 bg-white rounded-2xl border border-[#EAE4DC] grid grid-cols-2 gap-1"
        >
          {(["lower", "upper"] as DeckType[]).map((deck) => {
            const active = activeDeck === deck;
            return (
              <button
                key={deck}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setActiveDeck(deck)}
                className={`safar-focus relative py-2 rounded-xl text-xs font-bold transition-colors cursor-pointer ${
                  active ? "text-white" : "text-gray-600 hover:bg-gray-50"
                }`}
              >
                {active && (
                  <motion.span
                    layoutId="deck-switch-pill"
                    transition={SAFAR_SPRING}
                    className="absolute inset-0 rounded-xl bg-[#1B102E] shadow-sm"
                  />
                )}
                <span className="relative z-10">
                  {deck === "lower"
                    ? t.busDetails.lowerDeckTab
                    : t.busDetails.upperDeckTab}
                </span>
              </button>
            );
          })}
        </div>
      )}

      {/* Deck Header + Steering Wheel */}
      <div className="flex items-center justify-between pb-3.5 border-b border-dashed border-[#DFD8CE]">
        <div>
          <h2 className="text-base font-extrabold text-[#181326]">
            {deckTitle}
          </h2>
          <p className="text-xs text-gray-500">{deckSub}</p>
        </div>

        <div
          className="w-10 h-10 rounded-full bg-white border border-[#E2DCD3] flex items-center justify-center text-gray-500 shadow-xs"
          title={t.busDetails.driverSideTitle}
        >
          <svg
            viewBox="0 0 24 24"
            className="w-5 h-5"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.8"
          >
            <circle cx="12" cy="12" r="9" />
            <circle cx="12" cy="12" r="2.2" />
            <path d="M12 3v6.8M4.5 15.5l5.6-2.5M19.5 15.5l-5.6-2.5" />
          </svg>
        </div>
      </div>

      {/* Seat Rows Grid */}
      <AnimatePresence mode="wait">
        <motion.div
          key={activeDeck}
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -8 }}
          transition={{ duration: 0.2, ease: SAFAR_EASE }}
          className="mt-5 space-y-3.5 max-w-md mx-auto"
        >
          {rows.map((rowSeats, rIdx) => (
            <div
              key={`row-${activeDeck}-${rIdx}`}
              className="grid grid-cols-[1fr_1fr_36px_1fr_1fr] sm:grid-cols-[1fr_1fr_48px_1fr_1fr] items-center gap-2"
            >
              <div className="flex justify-center">
                {rowSeats[0] && (
                  <SeatButton
                    seat={rowSeats[0]}
                    selected={selectedLabels.includes(rowSeats[0].label)}
                    onToggle={onToggleSeat}
                  />
                )}
              </div>
              <div className="flex justify-center">
                {rowSeats[1] && (
                  <SeatButton
                    seat={rowSeats[1]}
                    selected={selectedLabels.includes(rowSeats[1].label)}
                    onToggle={onToggleSeat}
                  />
                )}
              </div>
              <div aria-hidden="true" />
              <div className="flex justify-center">
                {rowSeats[2] && (
                  <SeatButton
                    seat={rowSeats[2]}
                    selected={selectedLabels.includes(rowSeats[2].label)}
                    onToggle={onToggleSeat}
                  />
                )}
              </div>
              <div className="flex justify-center">
                {rowSeats[3] && (
                  <SeatButton
                    seat={rowSeats[3]}
                    selected={selectedLabels.includes(rowSeats[3].label)}
                    onToggle={onToggleSeat}
                  />
                )}
              </div>
            </div>
          ))}
        </motion.div>
      </AnimatePresence>
    </div>
  );
}

interface SeatButtonProps {
  seat: BusSeat;
  selected: boolean;
  onToggle: (seat: BusSeat) => void;
}

function SeatButton({ seat, selected, onToggle }: SeatButtonProps) {
  const { t } = useTranslation();
  const isUnavailable = seat.status !== "available";
  const isSleeper = seat.kind === "sleeper";

  const caption =
    seat.status === "booked"
      ? t.busDetails.soldCaption
      : seat.status === "female" || seat.status === "reserved"
      ? t.busDetails.reservedCaption
      : seat.status === "locked" || seat.status === "unavailable"
      ? t.busDetails.unavailableCaption
      : formatRupees(seat.price);

  const statusText =
    seat.status === "booked"
      ? t.busDetails.legend.booked
      : seat.status === "female"
      ? t.busDetails.legend.female
      : seat.status === "reserved"
      ? t.busDetails.legend.reserved
      : seat.status === "locked"
      ? t.busDetails.legend.locked
      : seat.status === "unavailable"
      ? t.busDetails.legend.unavailable
      : formatRupees(seat.price);

  const captionColor =
    seat.status === "female" || seat.status === "reserved"
      ? "text-pink-600 font-bold"
      : seat.status === "booked"
      ? "text-gray-400 font-semibold"
      : seat.status === "locked" || seat.status === "unavailable"
      ? "text-amber-600 font-bold"
      : selected
      ? "text-[#181326] font-extrabold"
      : "text-gray-600 font-semibold";

  const isReservedState = seat.status === "female" || seat.status === "reserved";
  const isUnavailState = seat.status === "locked" || seat.status === "unavailable";

  return (
    <motion.button
      type="button"
      disabled={isUnavailable}
      onClick={() => onToggle(seat)}
      whileHover={isUnavailable ? undefined : { scale: 1.05 }}
      whileTap={isUnavailable ? undefined : { scale: 0.93 }}
      transition={SAFAR_SPRING}
      aria-label={t.busDetails.seatAria(seat.label, statusText, selected)}
      className={`group flex flex-col items-center gap-1 rounded-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#EA580C] focus-visible:ring-offset-2 ${
        isUnavailable ? "cursor-not-allowed" : "cursor-pointer"
      }`}
    >
      <motion.div
        animate={selected ? { scale: 1.05 } : { scale: 1 }}
        transition={SAFAR_SPRING}
        className={`relative flex items-center justify-center transition-colors ${
          isSleeper ? "w-14 h-20 rounded-xl" : "w-12 h-11 rounded-xl"
        } ${
          selected
            ? "bg-[#3C1B33] border-2 border-[#F97316] text-white shadow-md"
            : seat.status === "booked"
            ? "bg-[#CFCBC6] border border-[#BEB9B3] text-[#7D7872]"
            : isReservedState
            ? "bg-[#FCE7F3] border-2 border-[#F472B6] text-[#DB2777]"
            : isUnavailState
            ? "bg-[#FEF3C7] border-2 border-[#F59E0B] text-[#B45309]"
            : "bg-white border-[1.5px] border-[#6E675F] text-[#181326] group-hover:border-[#EA580C] group-hover:bg-orange-50/40 shadow-xs"
        }`}
      >
        <span
          className={`absolute -top-1.5 inset-x-2.5 h-1.5 rounded-t-md border ${
            selected
              ? "bg-[#3C1B33] border-[#F97316]"
              : seat.status === "booked"
              ? "bg-[#CFCBC6] border-[#BEB9B3]"
              : isReservedState
              ? "bg-[#FCE7F3] border-[#F472B6]"
              : isUnavailState
              ? "bg-[#FEF3C7] border-[#F59E0B]"
              : "bg-white border-[#6E675F]"
          }`}
        />
        {!isSleeper && (
          <>
            <span
              className={`absolute -left-1.5 top-2.5 bottom-1.5 w-1.5 rounded-l-md border ${
                selected
                  ? "bg-[#3C1B33] border-[#F97316]"
                  : seat.status === "booked"
                  ? "bg-[#CFCBC6] border-[#BEB9B3]"
                  : isReservedState
                  ? "bg-[#FCE7F3] border-[#F472B6]"
                  : isUnavailState
                  ? "bg-[#FEF3C7] border-[#F59E0B]"
                  : "bg-white border-[#6E675F]"
              }`}
            />
            <span
              className={`absolute -right-1.5 top-2.5 bottom-1.5 w-1.5 rounded-r-md border ${
                selected
                  ? "bg-[#3C1B33] border-[#F97316]"
                  : seat.status === "booked"
                  ? "bg-[#CFCBC6] border-[#BEB9B3]"
                  : isReservedState
                  ? "bg-[#FCE7F3] border-[#F472B6]"
                  : isUnavailState
                  ? "bg-[#FEF3C7] border-[#F59E0B]"
                  : "bg-white border-[#6E675F]"
              }`}
            />
          </>
        )}

        <span className="text-[11px] font-extrabold tracking-tight">
          {seat.label}
        </span>

        <AnimatePresence>
          {selected && (
            <motion.span
              initial={{ scale: 0 }}
              animate={{ scale: 1 }}
              exit={{ scale: 0 }}
              transition={SAFAR_SPRING}
              className="absolute -top-2 -right-2 w-4.5 h-4.5 rounded-full bg-[#F97316] text-white flex items-center justify-center shadow-sm border border-white"
            >
              <Check className="w-2.5 h-2.5 stroke-[3]" />
            </motion.span>
          )}
        </AnimatePresence>
      </motion.div>

      <span className={`text-[10px] leading-none ${captionColor}`}>
        {caption}
      </span>
    </motion.button>
  );
}
