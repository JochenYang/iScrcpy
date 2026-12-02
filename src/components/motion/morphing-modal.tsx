"use client";
// beui.dev/components/motion/morphing-modal

import {
  AnimatePresence,
  animate,
  type AnimationPlaybackControlsWithThen,
  motion,
  useMotionValue,
  useReducedMotion,
  type Variants,
} from "motion/react";
import {
  type ReactNode,
  useCallback,
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState,
  type RefObject,
} from "react";
import { EASE_OUT, SPRING_MORPH, SPRING_PANEL } from "@/lib/ease";
import { focusablesIn } from "@/lib/focusable";
import { useFocusTrap } from "@/lib/hooks/use-focus-trap";
import { useMessages } from "@/lib/i18n";
import { PresenceGate } from "@/lib/presence-gate";
import { useScrollLock } from "@/lib/scroll-lock";
import { cn } from "@/lib/utils";

/** English defaults. Override per instance with `labels`, or app-wide with `LocaleProvider`. */
export const morphingModalMessages = {
  close: "Close modal",
};

export type MorphingModalMessages = typeof morphingModalMessages;

// Project patch: a panel with a `sourceRef` grows out of that control and folds back
// into it on the product's shared-surface spring, so opening and closing travel the
// same path with a little give at the end.
const MORPH = SPRING_MORPH;
// The surface is on screen within the first frames of the morph; on the way back it
// leaves only at the end so the fold stays visible.
const SURFACE_IN = { duration: 0.15, ease: EASE_OUT } as const;
const SURFACE_OUT = { duration: 0.12, delay: 0.3, ease: EASE_OUT } as const;

export interface MorphingModalProps {
  /** Which view is currently shown. `null` closes the modal. */
  viewId: string | null;
  /** Called on Escape or a backdrop press. Set `viewId` to null to close. */
  onClose: () => void;
  children: ReactNode;
  /** "bottom" anchors to the viewport bottom (mobile-like). "center" centers vertically. */
  placement?: "bottom" | "center";
  /**
   * Accessible name for the dialog. Without it, the dialog is named by the
   * first heading in the current view.
   */
  ariaLabel?: string;
  /** Classes merged onto the shell that sizes the dialog (`max-w-*`). */
  className?: string;
  /** Override any built-in string. */
  labels?: Partial<MorphingModalMessages>;
  /**
   * The control the panel grows out of and folds back into; its rect is read when the
   * panel opens and again when it closes. Without it the panel rises in place.
   */
  sourceRef?: RefObject<HTMLElement | null>;
}

export function MorphingModal({
  viewId,
  onClose,
  children,
  placement = "bottom",
  ariaLabel,
  className,
  labels,
  sourceRef,
}: MorphingModalProps) {
  const t = useMessages("morphingModal", morphingModalMessages, labels);
  const open = viewId !== null;
  const reduce = useReducedMotion();
  const panelRef = useRef<HTMLDivElement>(null);
  // Shell transform for the source morph. Origin is the top-left corner so the live
  // rect reads back as a layout box.
  const shellRef = useRef<HTMLDivElement>(null);
  const x = useMotionValue(0);
  const y = useMotionValue(0);
  const scale = useMotionValue(1);
  // Read per render: the trigger stays mounted under the modal, and the exit variant
  // is taken from the last render in which the panel was still present.
  const morph = open && !reduce && Boolean(sourceRef?.current);
  // The panel's layout projection measures viewport boxes. While the shell carries a
  // transform (the opening morph, the folding exit) a re-measure would read the scaled
  // box and snap the panel, so layout animation is off for exactly those windows. A
  // caller that mounts with the panel already open starts inside the window too.
  const [morphing, setMorphing] = useState(morph);
  const [wasOpen, setWasOpen] = useState(open);
  if (wasOpen !== open) {
    setWasOpen(open);
    if (!reduce && sourceRef?.current) setMorphing(true);
  }
  const openRef = useRef(open);
  openRef.current = open;
  const uid = useId();
  const [headingId, setHeadingId] = useState<string>();

  // Focus moves into the panel on open, Tab stays inside it, Escape closes,
  // and focus returns to the opener on close.
  useFocusTrap(open, panelRef, { onEscape: onClose });

  // The current view, not the one still fading out under it.
  const currentView = () =>
    Array.from(
      panelRef.current?.querySelectorAll<HTMLElement>("[data-view]") ?? [],
    ).find((element) => element.dataset.view === viewId);

  // Name the dialog by the current view's first heading unless a label is set.
  useLayoutEffect(() => {
    if (!viewId || ariaLabel) return;
    const heading = currentView()?.querySelector<HTMLElement>(
      "h1, h2, h3, h4, h5, h6",
    );
    if (heading && !heading.id) heading.id = `${uid}-${viewId}-title`;
    setHeadingId(heading?.id);
  });

  // The focused control leaves with the old view, so a view change hands focus
  // to the first control of the new one.
  const shownView = useRef(viewId);
  useEffect(() => {
    const previous = shownView.current;
    shownView.current = viewId;
    if (!viewId || !previous || previous === viewId) return;
    const panel = panelRef.current;
    const active = document.activeElement;
    if (!panel || (active && active !== document.body && !panel.contains(active)))
      return;
    const view = currentView();
    (focusablesIn(view ?? null)[0] ?? panel).focus({ preventScroll: true });
  });
  const enterY = reduce ? 0 : placement === "bottom" ? 40 : 20;
  const enterScale = reduce ? 1 : 0.97;
  // With a source the shell carries the travel; the panel itself only has to come on
  // screen and, on the way back, leave at the end.
  const panelInitial = morph ? { opacity: 0 } : { opacity: 0, y: enterY, scale: enterScale };
  const panelAnimate = morph
    ? { opacity: 1, transition: SURFACE_IN }
    : { opacity: 1, y: 0, scale: 1 };
  const panelExit = morph
    ? { opacity: 0, transition: SURFACE_OUT }
    : {
        opacity: 0,
        y: enterY,
        scale: reduce ? 1 : 0.98,
        transition: { duration: 0.18, ease: EASE_OUT },
      };

  /** The transform that tucks the shell into `source`, measured from its live frame. */
  const poseFrom = useCallback(
    (source: DOMRect) => {
      const shell = shellRef.current;
      if (!shell) return { x: 0, y: 0, scale: 1 };
      // `translate(x, y) scale(s)` from the top-left corner maps a box edge to
      // x + s * edge, so the width divides by the scale but the edge only loses the
      // translation.
      const rect = shell.getBoundingClientRect();
      const s0 = scale.get();
      const box = {
        left: rect.left - x.get(),
        top: rect.top - y.get(),
        width: rect.width / s0,
        height: rect.height / s0,
      };
      const s = Math.min(source.width / box.width, source.height / box.height);
      // Centre the scaled shell on the control's centre.
      return {
        x: source.left + source.width / 2 - (box.width * s) / 2 - box.left,
        y: source.top + source.height / 2 - (box.height * s) / 2 - box.top,
        scale: s,
      };
    },
    [scale, x, y],
  );

  // Open: the shell starts tucked into the source and travels to its place. Writing the
  // transform here beats the first paint; a motion value set here only reaches the DOM
  // next frame. Motion then animates from the same values.
  useLayoutEffect(() => {
    if (!morph) return;
    const source = sourceRef?.current?.getBoundingClientRect();
    if (!source) return;
    const from = poseFrom(source);
    x.set(from.x);
    y.set(from.y);
    scale.set(from.scale);
    const shell = shellRef.current;
    if (shell) shell.style.transform = `translate(${from.x}px, ${from.y}px) scale(${from.scale})`;
    const animations: AnimationPlaybackControlsWithThen[] = [
      animate(x, 0, MORPH),
      animate(y, 0, MORPH),
      animate(scale, 1, MORPH),
    ];
    // Stopping the entrance on close lets the exit variant take over from the live
    // frame; the stopped controls still resolve, so only a finished entrance (still
    // open) may end the window — the exit keeps its own until `onExitComplete`.
    void Promise.all(animations).then(() => {
      if (openRef.current) setMorphing(false);
    });
    return () => animations.forEach((controls) => controls.stop());
  }, [morph, poseFrom, sourceRef, scale, x, y]);

  // Close: fold back into the control from wherever the shell currently is.
  const shellVariants: Variants = {
    exit: () => {
      const source = sourceRef?.current?.getBoundingClientRect();
      if (!source) return {};
      const to = poseFrom(source);
      return { x: to.x, y: to.y, scale: to.scale, transition: MORPH };
    },
  };

  useScrollLock(open);

  // Mounted only while open, and while open the chrome is two fixed siblings
  // rather than one wrapper: the backdrop spans the viewport edges but carries
  // the scrim colour, and the layer positioning the panel sits inset off every
  // edge (`inset-4`, with the bottom placement's `pb-4` on top of it). Both hang
  // off `PresenceGate`, so interaction releases in the same commit that starts
  // the exit rather than when it ends - `open` is already false for those
  // frames.
  return (
    <AnimatePresence
      initial={false}
      onExitComplete={() => setMorphing(false)}
    >
      {open ? (
        <PresenceGate key="backdrop">
          {({ gate }) => (
            <motion.button
              type="button"
              aria-label={t("close")}
              // Outside the panel, so the focus trap never lands on it; it is
              // a pointer target, and Escape closes from the keyboard.
              tabIndex={-1}
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              // The scrim clears faster than it settles, like the panel.
              exit={{ opacity: 0, transition: { duration: 0.15, ease: EASE_OUT } }}
              transition={{ duration: 0.2, ease: EASE_OUT }}
              {...gate}
              onClick={onClose}
              className="pointer-events-auto fixed inset-0 z-[80] bg-background/5 [backdrop-filter:blur(10px)_saturate(140%)] [-webkit-backdrop-filter:blur(10px)_saturate(140%)]"
            />
          )}
        </PresenceGate>
      ) : null}

      {open ? (
        <PresenceGate key="panel-layer">
          {({ isPresent, gate }) => (
            // The layer itself never takes pointer events, so it carries
            // `inert` alone rather than the gate's pointer-events value.
            <div
              inert={!isPresent}
              className={cn(
                "pointer-events-none fixed inset-4 z-[80] flex justify-center",
                placement === "bottom" ? "items-end pb-4" : "items-center",
              )}
            >
              <motion.div
                ref={shellRef}
                variants={shellVariants}
                exit={morph ? "exit" : undefined}
                style={{ x, y, scale, transformOrigin: "0 0" }}
                className={cn("w-full max-w-sm", className)}
              >
              <motion.div
                ref={panelRef}
                role="dialog"
                aria-modal="true"
                aria-label={ariaLabel}
                aria-labelledby={ariaLabel ? undefined : headingId}
                tabIndex={-1}
                layout={!morphing}
                initial={panelInitial}
                animate={panelAnimate}
                exit={panelExit}
                transition={SPRING_PANEL}
                {...gate}
                className="pointer-events-auto relative w-full overflow-hidden rounded-2xl border border-border bg-background shadow-2xl outline-none will-change-transform"
              >
                <motion.div layout={morphing ? false : "position"} className="p-5">
                  <AnimatePresence mode="popLayout" initial={false}>
                    {/* The motion element is the direct child so popLayout can
                        take its ref and lift the outgoing view out of flow;
                        otherwise both views stack for the exit and the panel
                        briefly grows to their combined height. */}
                    <motion.div
                      key={viewId}
                      data-view={viewId}
                      // With a source the view is on screen for the whole travel: it
                      // rides inside the growing panel and only leaves with it at the end.
                      initial={
                        morph
                          ? false
                          : reduce
                            ? { opacity: 0 }
                            : { opacity: 0, y: 8, filter: "blur(4px)" }
                      }
                      animate={
                        reduce
                          ? {
                              opacity: 1,
                              transition: {
                                duration: 0.18,
                                ease: EASE_OUT,
                              },
                            }
                          : {
                              opacity: 1,
                              y: 0,
                              filter: "blur(0px)",
                              transition: {
                                duration: 0.24,
                                ease: EASE_OUT,
                              },
                            }
                      }
                      exit={
                        morph
                          ? { opacity: 0, transition: SURFACE_OUT }
                          : reduce
                            ? {
                                opacity: 0,
                                transition: {
                                  duration: 0.14,
                                  ease: EASE_OUT,
                                },
                              }
                            : {
                                opacity: 0,
                                y: -8,
                                filter: "blur(4px)",
                                transition: {
                                  duration: 0.16,
                                  ease: EASE_OUT,
                                },
                              }
                      }
                    >
                      <PresenceGate>
                        {({ isPresent: viewPresent }) => (
                          // The outgoing view stays for its exit; inert keeps
                          // the trap and assistive technology on the incoming one.
                          <div inert={!viewPresent}>{children}</div>
                        )}
                      </PresenceGate>
                    </motion.div>
                  </AnimatePresence>
                </motion.div>
              </motion.div>
              </motion.div>
            </div>
          )}
        </PresenceGate>
      ) : null}
    </AnimatePresence>
  );
}
