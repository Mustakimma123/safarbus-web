"use client";

import React, {
  Component,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import Image from "next/image";
import { AnimatePresence, motion } from "framer-motion";
import {
  AlertTriangle,
  Armchair,
  ArrowDown,
  ArrowRight,
  ArrowUp,
  Box,
  Check,
  ChevronRight,
  Compass,
  DoorOpen,
  Eye,
  Grid2x2,
  HelpCircle,
  Loader2,
  Maximize2,
  Minimize2,
  RotateCcw,
  Sparkles,
  X,
  ZoomIn,
  ZoomOut,
} from "lucide-react";
import {
  SAFAR_EASE,
  SAFAR_SPRING,
  useSharedMotionEnv,
} from "@/components/motion/MotionPrimitives";
import { SafarButton } from "@/components/motion/SafarButton";
import { SeatLayoutGrid } from "@/components/SeatLayoutGrid";
import { useTranslation } from "@/context/SafarBusContext";
import { localizeStopName } from "@/i18n/translations";
import { formatRupees } from "@/lib/utils";
import {
  Bus3DAssetConfig,
  Bus3DCameraPreset,
  Bus3DViewMode,
  Seat3DPlacementConfig,
} from "@/types/bus3d";
import { BusSeat, BusService } from "@/types/safarbus";
import { Bus3DScene } from "@/components/bus3d/Bus3DScene";
import { CameraRigHandle } from "@/components/bus3d/CameraRig";
import {
  isWebGLAvailable,
  normalizeSeatVisualState,
  NormalizedSeatVisualState,
} from "@/components/bus3d/webglUtils";

export interface Bus3DViewerModalProps {
  bus: BusService;
  asset: Bus3DAssetConfig;
  initialMode?: Bus3DViewMode;
  selectedLabels: string[];
  onToggleSeat: (seat: BusSeat) => void;
  onProceed?: () => void;
  onClose: () => void;
}

class SceneErrorBoundary extends Component<
  { children: React.ReactNode; onError: () => void },
  { hasError: boolean }
> {
  constructor(props: { children: React.ReactNode; onError: () => void }) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError(): { hasError: boolean } {
    return { hasError: true };
  }

  componentDidCatch() {
    this.props.onError();
  }

  render() {
    if (this.state.hasError) return null;
    return this.props.children;
  }
}

export function Bus3DViewerModal({
  bus,
  asset,
  initialMode = "exterior",
  selectedLabels,
  onToggleSeat,
  onProceed,
  onClose,
}: Bus3DViewerModalProps) {
  const { language, t } = useTranslation();
  const { reducedMotion, hasFineHover } = useSharedMotionEnv();

  const containerRef = useRef<HTMLDivElement>(null);
  const cameraRigRef = useRef<CameraRigHandle | null>(null);

  const [viewMode, setViewMode] = useState<Bus3DViewMode>(initialMode);
  const [activePreset, setActivePreset] = useState<Bus3DCameraPreset>(
    initialMode === "exterior" ? "exterior_default" : "interior_entry"
  );
  const [focusedSeatLabel, setFocusedSeatLabel] = useState<string | null>(null);
  const [hoveredSeatLabel, setHoveredSeatLabel] = useState<string | null>(null);
  const [canvasReady, setCanvasReady] = useState(false);
  const [webglUnsupported, setWebglUnsupported] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [showMiniMap, setShowMiniMap] = useState(false);
  const [showHint, setShowHint] = useState(true);

  // Check WebGL capability post-mount
  useEffect(() => {
    const id = setTimeout(() => {
      if (!isWebGLAvailable()) {
        setWebglUnsupported(true);
      }
    }, 0);
    return () => clearTimeout(id);
  }, []);

  // Lock body scroll while viewer is open & support Escape close
  useEffect(() => {
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        if (document.fullscreenElement) {
          document.exitFullscreen().catch(() => {});
        } else {
          onClose();
        }
      }
    };
    const onFullscreenChange = () => {
      setIsFullscreen(Boolean(document.fullscreenElement));
    };

    window.addEventListener("keydown", onKey);
    document.addEventListener("fullscreenchange", onFullscreenChange);

    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", onKey);
      document.removeEventListener("fullscreenchange", onFullscreenChange);
    };
  }, [onClose]);

  const placementByLabel = useMemo(() => {
    const map = new Map<string, Seat3DPlacementConfig>();
    asset.seatModelConfiguration.placements.forEach((p) => map.set(p.label, p));
    return map;
  }, [asset]);

  const seatByLabel = useMemo(() => {
    const map = new Map<string, BusSeat>();
    bus.seats.forEach((s) => map.set(s.label, s));
    return map;
  }, [bus.seats]);

  // Trigger initial camera preset if launched directly into Interior or Seat mode
  const initialTriggeredRef = useRef(false);
  const handleCanvasReady = useCallback(() => {
    setCanvasReady(true);
    if (!initialTriggeredRef.current) {
      initialTriggeredRef.current = true;
      if (initialMode === "interior") {
        setTimeout(() => {
          cameraRigRef.current?.enterBus();
        }, 60);
      } else if (initialMode === "seat") {
        const targetLabel =
          selectedLabels[0] ||
          bus.seats.find((s) => s.status === "available")?.label ||
          bus.seats[0]?.label;
        const placement = targetLabel ? placementByLabel.get(targetLabel) : null;
        if (targetLabel && placement) {
          setFocusedSeatLabel(targetLabel);
          setTimeout(() => {
            cameraRigRef.current?.focusSeat(placement);
          }, 60);
        }
      }
    }
  }, [initialMode, selectedLabels, bus.seats, placementByLabel]);

  const handleModeSwitch = useCallback(
    (nextMode: Bus3DViewMode) => {
      if (nextMode === "exterior") {
        setViewMode("exterior");
        setFocusedSeatLabel(null);
        setActivePreset("exterior_default");
        cameraRigRef.current?.exitToExterior();
      } else if (nextMode === "interior") {
        const fromExterior = viewMode === "exterior";
        setViewMode("interior");
        setFocusedSeatLabel(null);
        setActivePreset(fromExterior ? "interior_entry" : "interior_middle");
        if (fromExterior) {
          cameraRigRef.current?.enterBus();
        } else {
          cameraRigRef.current?.applyPreset("interior_middle");
        }
      } else {
        // 3D Seat View
        const targetLabel =
          focusedSeatLabel ||
          selectedLabels[0] ||
          bus.seats.find((s) => s.status === "available")?.label ||
          bus.seats[0]?.label;
        const placement = targetLabel ? placementByLabel.get(targetLabel) : null;
        setViewMode("seat");
        if (targetLabel && placement) {
          setFocusedSeatLabel(targetLabel);
          cameraRigRef.current?.focusSeat(placement);
        }
      }
    },
    [viewMode, focusedSeatLabel, selectedLabels, bus.seats, placementByLabel]
  );

  const handlePresetClick = useCallback((preset: Bus3DCameraPreset) => {
    setActivePreset(preset);
    if (preset.startsWith("exterior_")) {
      setViewMode("exterior");
      setFocusedSeatLabel(null);
      cameraRigRef.current?.applyPreset(preset);
    } else {
      setViewMode("interior");
      setFocusedSeatLabel(null);
      cameraRigRef.current?.applyPreset(preset);
    }
  }, []);

  const handleResetCamera = useCallback(() => {
    if (viewMode === "exterior") {
      setActivePreset("exterior_default");
      cameraRigRef.current?.applyPreset("exterior_default");
    } else {
      setViewMode("interior");
      setFocusedSeatLabel(null);
      setActivePreset("interior_entry");
      cameraRigRef.current?.applyPreset("interior_entry");
    }
  }, [viewMode]);

  const handleSeat3DClick = useCallback(
    (seat: BusSeat, placement: Seat3DPlacementConfig) => {
      setViewMode("seat");
      setFocusedSeatLabel(seat.label);
      cameraRigRef.current?.focusSeat(placement);
      if (seat.status === "available") {
        onToggleSeat(seat);
      }
    },
    [onToggleSeat]
  );

  const handleMiniMapSeatToggle = useCallback(
    (seat: BusSeat) => {
      onToggleSeat(seat);
      const placement = placementByLabel.get(seat.label);
      if (placement) {
        setViewMode("seat");
        setFocusedSeatLabel(seat.label);
        cameraRigRef.current?.focusSeat(placement);
      }
    },
    [onToggleSeat, placementByLabel]
  );

  const handleToggleFullscreen = useCallback(() => {
    const el = containerRef.current;
    if (!el) return;
    if (!document.fullscreenElement) {
      el.requestFullscreen?.().catch(() => {});
    } else {
      document.exitFullscreen?.().catch(() => {});
    }
  }, []);

  const focusedSeat = focusedSeatLabel
    ? seatByLabel.get(focusedSeatLabel) || null
    : null;
  const focusedPlacement = focusedSeatLabel
    ? placementByLabel.get(focusedSeatLabel) || null
    : null;
  const focusedVisualState: NormalizedSeatVisualState | null = focusedSeat
    ? normalizeSeatVisualState(
        focusedSeat.status,
        selectedLabels.includes(focusedSeat.label)
      )
    : null;

  const selectedTotal = useMemo(() => {
    return bus.seats
      .filter((s) => selectedLabels.includes(s.label))
      .reduce((acc, s) => acc + s.price, 0);
  }, [bus.seats, selectedLabels]);

  const statusBadgeStyle: Record<NormalizedSeatVisualState, string> = {
    available: "bg-emerald-500/20 text-emerald-300 border-emerald-400/40",
    selected: "bg-orange-500/25 text-orange-200 border-orange-400/50",
    booked: "bg-slate-500/25 text-slate-300 border-slate-400/40",
    reserved: "bg-pink-500/25 text-pink-200 border-pink-400/40",
    unavailable: "bg-amber-500/25 text-amber-200 border-amber-400/40",
  };

  const hintText =
    viewMode === "seat"
      ? t.bus3d.hints.seatInspect
      : viewMode === "interior"
      ? hasFineHover
        ? t.bus3d.hints.interiorDesktop
        : t.bus3d.hints.interiorTouch
      : hasFineHover
      ? t.bus3d.hints.exteriorDesktop
      : t.bus3d.hints.exteriorTouch;

  return (
    <motion.div
      ref={containerRef}
      role="dialog"
      aria-modal="true"
      aria-label={t.bus3d.viewerTitle}
      initial={reducedMotion ? { opacity: 1 } : { opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={reducedMotion ? { opacity: 0 } : { opacity: 0 }}
      transition={{ duration: 0.22, ease: SAFAR_EASE }}
      className="fixed inset-0 z-50 h-dvh w-screen bg-[#10071D] text-white flex flex-col overflow-hidden select-none"
    >
      {/* TOP BAR */}
      <header className="relative z-20 px-3 sm:px-5 py-2.5 bg-[#12081F]/90 backdrop-blur-md border-b border-white/10 flex items-center justify-between gap-2 shrink-0">
        <div className="flex items-center gap-2.5 min-w-0">
          <span className="w-8 h-8 sm:w-9 sm:h-9 rounded-xl bg-gradient-to-br from-[#F26419] to-[#7E22CE] flex items-center justify-center shadow-md shrink-0">
            <Box className="w-4 h-4 text-white" />
          </span>
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <h2 className="text-xs sm:text-sm font-extrabold truncate">
                {bus.busName || bus.operatorName}
              </h2>
              {bus.isDemo && (
                <span
                  title={t.bus3d.demoTag}
                  className="hidden xl:inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-amber-400/15 border border-amber-400/35 text-amber-300 text-[10px] font-extrabold uppercase tracking-wider shrink-0"
                >
                  <Sparkles className="w-2.5 h-2.5" />
                  3D DEMO
                </span>
              )}
            </div>
            <p className="text-[11px] text-white/70 truncate">
              {localizeStopName(bus.from, language)} →{" "}
              {localizeStopName(bus.to, language)} • {t.bus3d.mockNoticeShort}
            </p>
          </div>
        </div>

        {/* Mode Switcher (Desktop/Tablet Center) */}
        <div className="hidden lg:flex items-center gap-1 p-1 rounded-full bg-white/10 border border-white/10">
          {(["exterior", "interior", "seat"] as Bus3DViewMode[]).map((mode) => {
            const active = viewMode === mode;
            return (
              <button
                key={mode}
                type="button"
                onClick={() => handleModeSwitch(mode)}
                className={`safar-focus-dark relative px-3.5 py-1.5 rounded-full text-xs font-bold transition-colors cursor-pointer ${
                  active ? "text-[#181326]" : "text-white/80 hover:text-white"
                }`}
              >
                {active && (
                  <motion.span
                    layoutId="viewer3d-mode-pill"
                    transition={SAFAR_SPRING}
                    className="absolute inset-0 rounded-full bg-white shadow-sm"
                  />
                )}
                <span className="relative z-10 flex items-center gap-1.5">
                  {mode === "exterior" ? (
                    <Compass className="w-3.5 h-3.5 text-[#EA580C]" />
                  ) : mode === "interior" ? (
                    <DoorOpen className="w-3.5 h-3.5 text-[#EA580C]" />
                  ) : (
                    <Armchair className="w-3.5 h-3.5 text-[#EA580C]" />
                  )}
                  {t.bus3d.modes[mode]}
                </span>
              </button>
            );
          })}
        </div>

        {/* Right Utility Actions */}
        <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
          <button
            type="button"
            onClick={() => setShowMiniMap((v) => !v)}
            aria-label={
              showMiniMap
                ? t.bus3d.actions.hideMiniMap
                : t.bus3d.actions.miniMap
            }
            title={
              showMiniMap
                ? t.bus3d.actions.hideMiniMap
                : t.bus3d.actions.miniMap
            }
            className={`safar-focus-dark px-2.5 sm:px-3 py-1.5 rounded-full border text-[11px] sm:text-xs font-bold flex items-center gap-1.5 transition cursor-pointer ${
              showMiniMap
                ? "bg-orange-500 text-white border-orange-400"
                : "bg-white/10 hover:bg-white/20 text-white border-white/15"
            }`}
          >
            <Grid2x2 className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">
              {showMiniMap
                ? t.bus3d.actions.hideMiniMap
                : t.bus3d.actions.miniMap}
            </span>
          </button>

          <button
            type="button"
            onClick={() => setShowHint((v) => !v)}
            aria-label={t.bus3d.actions.controlsHelp}
            title={t.bus3d.actions.controlsHelp}
            className={`safar-focus-dark w-8 h-8 rounded-full border flex items-center justify-center transition cursor-pointer ${
              showHint
                ? "bg-white/20 border-white/30 text-amber-300"
                : "bg-white/10 hover:bg-white/20 border-white/15 text-white/80"
            }`}
          >
            <HelpCircle className="w-4 h-4" />
          </button>

          <button
            type="button"
            onClick={handleToggleFullscreen}
            aria-label={
              isFullscreen
                ? t.bus3d.actions.exitFullscreen
                : t.bus3d.actions.fullscreen
            }
            title={
              isFullscreen
                ? t.bus3d.actions.exitFullscreen
                : t.bus3d.actions.fullscreen
            }
            className="safar-focus-dark hidden sm:flex w-8 h-8 rounded-full bg-white/10 hover:bg-white/20 border border-white/15 text-white items-center justify-center transition cursor-pointer"
          >
            {isFullscreen ? (
              <Minimize2 className="w-4 h-4" />
            ) : (
              <Maximize2 className="w-4 h-4" />
            )}
          </button>

          <SafarButton
            intent="secondary"
            surface="dark"
            enableRipple={false}
            onClick={onClose}
            ariaLabel={t.bus3d.actions.exit3d}
            title={t.bus3d.actions.exit3d}
            className="px-3 py-1.5 rounded-full bg-white/15 hover:bg-white/25 border border-white/20 text-white text-xs font-extrabold inline-flex items-center gap-1.5 cursor-pointer"
          >
            <X className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">{t.bus3d.actions.exit3d}</span>
          </SafarButton>
        </div>
      </header>

      {/* MOBILE / TABLET MODE SWITCHER BAR */}
      <div className="lg:hidden relative z-20 px-3 py-2 bg-[#160B26]/90 border-b border-white/10 flex items-center justify-center gap-1.5 shrink-0">
        {(["exterior", "interior", "seat"] as Bus3DViewMode[]).map((mode) => {
          const active = viewMode === mode;
          return (
            <button
              key={mode}
              type="button"
              onClick={() => handleModeSwitch(mode)}
              className={`safar-focus-dark flex-1 py-1.5 px-2 rounded-full text-[11px] font-bold flex items-center justify-center gap-1 transition cursor-pointer ${
                active
                  ? "bg-white text-[#181326] shadow-sm"
                  : "bg-white/10 text-white/80 hover:bg-white/15"
              }`}
            >
              {mode === "exterior" ? (
                <Compass className="w-3 h-3 text-[#EA580C]" />
              ) : mode === "interior" ? (
                <DoorOpen className="w-3 h-3 text-[#EA580C]" />
              ) : (
                <Armchair className="w-3 h-3 text-[#EA580C]" />
              )}
              <span className="truncate">{t.bus3d.modes[mode]}</span>
            </button>
          );
        })}
      </div>

      {/* MAIN 3D VIEWPORT AREA */}
      <div className="relative flex-1 min-h-0 overflow-hidden">
        {webglUnsupported ? (
          <div className="h-full w-full flex items-center justify-center p-5 bg-[#140A24]">
            <div className="max-w-lg w-full bg-white text-[#181326] rounded-3xl p-6 sm:p-8 text-center space-y-4 shadow-2xl">
              <div className="w-12 h-12 rounded-2xl bg-amber-50 border border-amber-200 text-amber-600 flex items-center justify-center mx-auto">
                <AlertTriangle className="w-6 h-6" />
              </div>
              <h3 className="text-lg font-extrabold">
                {t.bus3d.webglUnsupportedTitle}
              </h3>
              <p className="text-xs sm:text-sm text-gray-600 leading-relaxed">
                {t.bus3d.webglUnsupportedDesc}
              </p>

              <div className="grid grid-cols-3 gap-2 pt-1">
                {bus.photos.slice(0, 3).map((src, i) => (
                  <div
                    key={`fallback-photo-${i}`}
                    className="relative h-20 rounded-xl overflow-hidden border border-gray-200"
                  >
                    <Image
                      src={src}
                      alt={t.busDetails.photoAlt(bus.operatorName, i + 1)}
                      fill
                      sizes="160px"
                      className="object-cover"
                    />
                  </div>
                ))}
              </div>

              <SafarButton
                intent="primary"
                onClick={onClose}
                className="w-full py-3 rounded-2xl bg-safar-cta text-white text-xs sm:text-sm font-extrabold shadow-lg cursor-pointer"
              >
                {t.bus3d.backTo2dBtn}
              </SafarButton>
            </div>
          </div>
        ) : (
          <SceneErrorBoundary onError={() => setWebglUnsupported(true)}>
            <Bus3DScene
              asset={asset}
              seats={bus.seats}
              selectedLabels={selectedLabels}
              hoveredSeatLabel={hoveredSeatLabel}
              focusedSeatLabel={focusedSeatLabel}
              viewMode={viewMode}
              doorOpen={viewMode !== "exterior"}
              reducedMotion={reducedMotion}
              cameraRigRef={cameraRigRef}
              onSeatClick={handleSeat3DClick}
              onSeatHover={setHoveredSeatLabel}
              onCanvasReady={handleCanvasReady}
              onWebGLError={() => setWebglUnsupported(true)}
            />
          </SceneErrorBoundary>
        )}

        {/* Loading Overlay while WebGL Scene Initializes */}
        <AnimatePresence>
          {!canvasReady && !webglUnsupported && (
            <motion.div
              initial={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.3 }}
              className="absolute inset-0 z-20 bg-[#12081F] flex flex-col items-center justify-center p-6 text-center"
            >
              <div className="w-14 h-14 rounded-2xl bg-orange-500/15 border border-orange-400/30 flex items-center justify-center mb-3">
                <Loader2 className="w-7 h-7 text-amber-400 animate-spin" />
              </div>
              <p className="text-sm font-extrabold text-white">
                {t.bus3d.loadingModel}
              </p>
              <p className="text-xs text-white/65 mt-1">{t.bus3d.loadingSub}</p>
            </motion.div>
          )}
        </AnimatePresence>

        {/* FLOATING TOP CONTROLS STRIP (CAMERA PRESETS + ZOOM) */}
        {!webglUnsupported && (
          <div className="absolute top-3 inset-x-3 z-10 flex items-center justify-between gap-2 pointer-events-none">
            <div className="pointer-events-auto flex items-center gap-1.5 overflow-x-auto no-scrollbar min-w-0 flex-1 py-0.5">
              {viewMode === "exterior" ? (
                <>
                  <SafarButton
                    intent="primary"
                    onClick={() => handleModeSwitch("interior")}
                    className="px-3.5 py-2 rounded-full bg-safar-cta text-white text-xs font-extrabold inline-flex items-center gap-1.5 shadow-lg shrink-0 cursor-pointer"
                  >
                    <DoorOpen className="w-3.5 h-3.5" />
                    <span>{t.bus3d.actions.enterBus}</span>
                  </SafarButton>

                  {(
                    [
                      { id: "exterior_front", label: t.bus3d.actions.frontView },
                      { id: "exterior_left", label: t.bus3d.actions.leftView },
                      { id: "exterior_right", label: t.bus3d.actions.rightView },
                      { id: "exterior_rear", label: t.bus3d.actions.rearView },
                      { id: "exterior_roof", label: t.bus3d.actions.roofView },
                    ] as { id: Bus3DCameraPreset; label: string }[]
                  ).map((p) => (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() => handlePresetClick(p.id)}
                      className={`safar-focus-dark px-3 py-1.5 rounded-full text-[11px] font-bold border backdrop-blur-md shrink-0 transition cursor-pointer ${
                        activePreset === p.id
                          ? "bg-white text-[#181326] border-white"
                          : "bg-[#12081F]/75 hover:bg-[#1E1032]/90 text-white/90 border-white/15"
                      }`}
                    >
                      {p.label}
                    </button>
                  ))}
                </>
              ) : (
                <>
                  <button
                    type="button"
                    onClick={() => handleModeSwitch("exterior")}
                    className="safar-focus-dark px-3.5 py-1.5 rounded-full bg-white text-[#181326] text-xs font-extrabold inline-flex items-center gap-1.5 shadow-md shrink-0 hover:bg-orange-50 transition cursor-pointer"
                  >
                    <Compass className="w-3.5 h-3.5 text-[#EA580C]" />
                    <span>{t.bus3d.actions.returnExterior}</span>
                  </button>

                  {viewMode === "seat" && (
                    <button
                      type="button"
                      onClick={() => handleModeSwitch("interior")}
                      className="safar-focus-dark px-3 py-1.5 rounded-full bg-orange-500 hover:bg-orange-600 text-white text-[11px] font-extrabold inline-flex items-center gap-1 shrink-0 transition cursor-pointer"
                    >
                      <Eye className="w-3.5 h-3.5" />
                      <span>{t.bus3d.actions.cabinOverview}</span>
                    </button>
                  )}

                  {(
                    [
                      { id: "interior_front", label: t.bus3d.actions.cabinFront },
                      { id: "interior_middle", label: t.bus3d.actions.cabinMiddle },
                      { id: "interior_rear", label: t.bus3d.actions.cabinRear },
                    ] as { id: Bus3DCameraPreset; label: string }[]
                  ).map((p) => (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() => handlePresetClick(p.id)}
                      className={`safar-focus-dark px-3 py-1.5 rounded-full text-[11px] font-bold border backdrop-blur-md shrink-0 transition cursor-pointer ${
                        activePreset === p.id && viewMode === "interior"
                          ? "bg-amber-400 text-[#181326] border-amber-300"
                          : "bg-[#12081F]/75 hover:bg-[#1E1032]/90 text-white/90 border-white/15"
                      }`}
                    >
                      {p.label}
                    </button>
                  ))}
                </>
              )}
            </div>

            {/* Right Camera Utility Pills (Walk + Zoom + Reset) */}
            <div className="pointer-events-auto hidden md:flex items-center gap-1.5 shrink-0">
              {viewMode !== "exterior" && (
                <>
                  <button
                    type="button"
                    onClick={() => cameraRigRef.current?.walkCabin("forward")}
                    title={t.bus3d.actions.walkForward}
                    className="safar-focus-dark px-2.5 py-1.5 rounded-full bg-[#12081F]/80 hover:bg-[#1E1032] border border-white/15 text-xs font-bold inline-flex items-center gap-1 backdrop-blur-md cursor-pointer"
                  >
                    <ArrowUp className="w-3.5 h-3.5 text-amber-300" />
                    <span>{t.bus3d.actions.walkForward}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => cameraRigRef.current?.walkCabin("backward")}
                    title={t.bus3d.actions.walkBackward}
                    className="safar-focus-dark px-2.5 py-1.5 rounded-full bg-[#12081F]/80 hover:bg-[#1E1032] border border-white/15 text-xs font-bold inline-flex items-center gap-1 backdrop-blur-md cursor-pointer"
                  >
                    <ArrowDown className="w-3.5 h-3.5 text-amber-300" />
                    <span>{t.bus3d.actions.walkBackward}</span>
                  </button>
                </>
              )}

              <button
                type="button"
                onClick={() => cameraRigRef.current?.zoomBy("in")}
                aria-label={t.bus3d.actions.zoomIn}
                title={t.bus3d.actions.zoomIn}
                className="safar-focus-dark w-8 h-8 rounded-full bg-[#12081F]/80 hover:bg-[#1E1032] border border-white/15 flex items-center justify-center backdrop-blur-md cursor-pointer"
              >
                <ZoomIn className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => cameraRigRef.current?.zoomBy("out")}
                aria-label={t.bus3d.actions.zoomOut}
                title={t.bus3d.actions.zoomOut}
                className="safar-focus-dark w-8 h-8 rounded-full bg-[#12081F]/80 hover:bg-[#1E1032] border border-white/15 flex items-center justify-center backdrop-blur-md cursor-pointer"
              >
                <ZoomOut className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={handleResetCamera}
                aria-label={t.bus3d.actions.resetCamera}
                title={t.bus3d.actions.resetCamera}
                className="safar-focus-dark px-2.5 py-1.5 rounded-full bg-[#12081F]/80 hover:bg-[#1E1032] border border-white/15 text-xs font-bold inline-flex items-center gap-1 backdrop-blur-md cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span className="hidden xl:inline">{t.bus3d.actions.resetCamera}</span>
              </button>
            </div>
          </div>
        )}

        {/* MOBILE FLOATING WALK / ZOOM CONTROLS */}
        {!webglUnsupported && (
          <div className="md:hidden absolute left-3 bottom-3 z-10 flex flex-col gap-1.5 pointer-events-auto">
            {viewMode !== "exterior" && (
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => cameraRigRef.current?.walkCabin("forward")}
                  aria-label={t.bus3d.actions.walkForward}
                  className="safar-focus-dark w-9 h-9 rounded-full bg-[#12081F]/85 border border-white/20 flex items-center justify-center text-amber-300 shadow-md cursor-pointer"
                >
                  <ArrowUp className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => cameraRigRef.current?.walkCabin("backward")}
                  aria-label={t.bus3d.actions.walkBackward}
                  className="safar-focus-dark w-9 h-9 rounded-full bg-[#12081F]/85 border border-white/20 flex items-center justify-center text-amber-300 shadow-md cursor-pointer"
                >
                  <ArrowDown className="w-4 h-4" />
                </button>
              </div>
            )}
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => cameraRigRef.current?.zoomBy("in")}
                aria-label={t.bus3d.actions.zoomIn}
                className="safar-focus-dark w-9 h-9 rounded-full bg-[#12081F]/85 border border-white/20 flex items-center justify-center text-white shadow-md cursor-pointer"
              >
                <ZoomIn className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => cameraRigRef.current?.zoomBy("out")}
                aria-label={t.bus3d.actions.zoomOut}
                className="safar-focus-dark w-9 h-9 rounded-full bg-[#12081F]/85 border border-white/20 flex items-center justify-center text-white shadow-md cursor-pointer"
              >
                <ZoomOut className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={handleResetCamera}
                aria-label={t.bus3d.actions.resetCamera}
                className="safar-focus-dark w-9 h-9 rounded-full bg-[#12081F]/85 border border-white/20 flex items-center justify-center text-white shadow-md cursor-pointer"
              >
                <RotateCcw className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}

        {/* INTERACTION HINT PILL */}
        <AnimatePresence>
          {showHint && !webglUnsupported && !focusedSeat && (
            <motion.div
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 6 }}
              transition={{ duration: 0.2 }}
              className="hidden sm:flex absolute bottom-3 left-1/2 -translate-x-1/2 z-10 items-center gap-2 px-3.5 py-1.5 rounded-full bg-[#12081F]/80 backdrop-blur-md border border-white/15 text-[11px] font-semibold text-white/85 shadow-lg pointer-events-auto"
            >
              <span>{hintText}</span>
              <button
                type="button"
                onClick={() => setShowHint(false)}
                aria-label={t.bus3d.actions.closePanel}
                className="text-white/50 hover:text-white cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </motion.div>
          )}
        </AnimatePresence>

        {/* FLOATING SEAT INSPECTION CARD */}
        <AnimatePresence>
          {focusedSeat && focusedVisualState && !webglUnsupported && (
            <motion.aside
              initial={{ opacity: 0, y: 16, scale: 0.96 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 12, scale: 0.96 }}
              transition={SAFAR_SPRING}
              className="absolute right-3 bottom-3 sm:right-4 sm:bottom-4 left-3 sm:left-auto sm:w-80 z-20 rounded-2xl bg-[#180E2B]/95 backdrop-blur-xl border border-white/15 p-4 shadow-2xl space-y-3"
            >
              <div className="flex items-start justify-between gap-3">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="px-2.5 py-0.5 rounded-lg bg-orange-500/20 border border-orange-400/40 text-amber-300 text-xs font-extrabold">
                      {t.bus3d.seatPanel.seatLabel(focusedSeat.label)}
                    </span>
                    <span
                      className={`px-2 py-0.5 rounded-full border text-[10px] font-extrabold uppercase ${statusBadgeStyle[focusedVisualState]}`}
                    >
                      {t.bus3d.seatPanel.statuses[focusedVisualState]}
                    </span>
                  </div>
                  <p className="text-xs font-bold text-white/85 mt-1.5">
                    {focusedPlacement?.positionType === "window"
                      ? t.bus3d.seatPanel.windowType
                      : t.bus3d.seatPanel.aisleType}{" "}
                    • {t.bus3d.seatPanel.deckType}
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    setFocusedSeatLabel(null);
                    setViewMode("interior");
                  }}
                  aria-label={t.bus3d.actions.closePanel}
                  className="w-7 h-7 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center text-white/75 cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>

              <div className="rounded-xl bg-white/5 border border-white/10 px-3 py-2 flex items-center justify-between text-xs">
                <span className="text-white/65">
                  {t.bus3d.seatPanel.mockFareLabel}
                </span>
                <span className="text-base font-extrabold text-white">
                  {formatRupees(focusedSeat.price)}
                </span>
              </div>

              {focusedSeat.status === "available" ? (
                <div className="space-y-1.5">
                  {selectedLabels.length >= 6 &&
                    !selectedLabels.includes(focusedSeat.label) && (
                      <p className="text-[11px] font-semibold text-amber-300">
                        {t.bus3d.seatPanel.maxSeatsReached}
                      </p>
                    )}
                  <div className="flex items-center gap-2">
                    <SafarButton
                      intent={
                        selectedLabels.includes(focusedSeat.label)
                          ? "secondary"
                          : "primary"
                      }
                      disabled={
                        selectedLabels.length >= 6 &&
                        !selectedLabels.includes(focusedSeat.label)
                      }
                      onClick={() => onToggleSeat(focusedSeat)}
                      className={`flex-1 py-2.5 px-3 rounded-xl text-xs font-extrabold inline-flex items-center justify-center gap-1.5 cursor-pointer ${
                        selectedLabels.includes(focusedSeat.label)
                          ? "bg-white text-[#181326] hover:bg-orange-50"
                          : "bg-safar-cta text-white shadow-md"
                      }`}
                    >
                      {selectedLabels.includes(focusedSeat.label) ? (
                        <>
                          <X className="w-3.5 h-3.5" />
                          <span>{t.bus3d.actions.deselectSeat}</span>
                        </>
                      ) : (
                        <>
                          <Check className="w-3.5 h-3.5" />
                          <span>{t.bus3d.actions.selectSeat}</span>
                        </>
                      )}
                    </SafarButton>
                  </div>
                </div>
              ) : (
                <p className="text-[11px] text-amber-200/90 font-medium">
                  {t.bus3d.seatPanel.cannotSelectNote}
                </p>
              )}

              <p className="text-[10px] text-white/55 flex items-center gap-1.5">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
                {t.bus3d.seatPanel.syncedNote}
              </p>
            </motion.aside>
          )}
        </AnimatePresence>

        {/* SYNCHRONIZED 2D MINI-MAP DRAWER INSIDE 3D VIEWER */}
        <AnimatePresence>
          {showMiniMap && !webglUnsupported && (
            <motion.aside
              initial={{ opacity: 0, x: -16 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -16 }}
              transition={{ duration: 0.2, ease: SAFAR_EASE }}
              className="absolute left-3 top-14 bottom-3 w-[332px] sm:w-[368px] max-w-[calc(100vw-1.5rem)] z-30 bg-white text-[#181326] rounded-2xl shadow-2xl border border-[#EAE6E1] flex flex-col overflow-hidden"
            >
              <div className="px-3.5 py-2.5 border-b border-gray-100 flex items-center justify-between shrink-0">
                <span className="text-xs font-extrabold flex items-center gap-1.5">
                  <Grid2x2 className="w-3.5 h-3.5 text-[#EA580C]" />
                  {t.bus3d.actions.miniMap}
                </span>
                <button
                  type="button"
                  onClick={() => setShowMiniMap(false)}
                  aria-label={t.bus3d.actions.closePanel}
                  className="w-6 h-6 rounded-full bg-gray-100 hover:bg-gray-200 flex items-center justify-center text-gray-600 cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
              <div className="overflow-y-auto overflow-x-hidden p-2.5 flex-1">
                <SeatLayoutGrid
                  seats={bus.seats}
                  selectedLabels={selectedLabels}
                  hasDoubleDeck={bus.hasDoubleDeck}
                  layoutLabel={bus.layoutLabel}
                  onToggleSeat={handleMiniMapSeatToggle}
                />
              </div>
            </motion.aside>
          )}
        </AnimatePresence>
      </div>

      {/* BOTTOM LEGEND & SELECTED SEATS SUMMARY BAR */}
      <footer className="relative z-20 px-3 sm:px-5 py-2.5 bg-[#12081F]/95 backdrop-blur-md border-t border-white/10 flex flex-wrap items-center justify-between gap-2.5 shrink-0">
        {/* Accessible 5-state Seat Color Legend */}
        <div className="hidden md:flex items-center gap-3 text-[11px] font-semibold text-white/80">
          <span className="inline-flex items-center gap-1.5">
            <span className="w-3 h-3 rounded bg-[#ECE6DC] border border-white/50" />
            {t.bus3d.seatPanel.statuses.available}
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-3 h-3 rounded bg-[#43183A] border-2 border-[#F97316]" />
            {t.bus3d.seatPanel.statuses.selected}
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-3 h-3 rounded bg-[#8D8883]" />
            {t.bus3d.seatPanel.statuses.booked}
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-3 h-3 rounded bg-[#F472B6]" />
            {t.bus3d.seatPanel.statuses.reserved}
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-3 h-3 rounded bg-[#D97706]" />
            {t.bus3d.seatPanel.statuses.unavailable}
          </span>
        </div>

        {/* Selected Seats Chips + Continue Booking CTA */}
        <div className="flex flex-1 md:flex-initial items-center justify-between md:justify-end gap-3 min-w-0">
          <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar min-w-0">
            {selectedLabels.length === 0 ? (
              <span className="text-xs text-white/70 truncate">
                {t.bus3d.selectedBar.noSeats}
              </span>
            ) : (
              <>
                {selectedLabels.map((lbl) => (
                  <button
                    key={lbl}
                    type="button"
                    onClick={() => {
                      const p = placementByLabel.get(lbl);
                      if (p) {
                        setViewMode("seat");
                        setFocusedSeatLabel(lbl);
                        cameraRigRef.current?.focusSeat(p);
                      }
                    }}
                    className="px-2 py-0.5 rounded-md bg-orange-500 text-white text-xs font-extrabold shrink-0 hover:bg-orange-400 transition cursor-pointer"
                  >
                    {lbl}
                  </button>
                ))}
                <span className="text-xs sm:text-sm font-extrabold text-amber-300 ml-1 shrink-0">
                  {formatRupees(selectedTotal)}
                </span>
              </>
            )}
          </div>

          <SafarButton
            intent="primary"
            disabled={selectedLabels.length === 0}
            onClick={() => {
              if (onProceed) {
                onProceed();
              } else {
                onClose();
              }
            }}
            className={`px-4 py-2 rounded-xl text-xs font-extrabold inline-flex items-center gap-1.5 shrink-0 ${
              selectedLabels.length > 0
                ? "bg-safar-cta text-white shadow-lg cursor-pointer"
                : "bg-white/10 text-white/40 cursor-not-allowed"
            }`}
          >
            <span>{t.bus3d.actions.continueBooking}</span>
            {selectedLabels.length > 0 ? (
              <ArrowRight className="w-3.5 h-3.5" />
            ) : (
              <ChevronRight className="w-3.5 h-3.5" />
            )}
          </SafarButton>
        </div>
      </footer>
    </motion.div>
  );
}
