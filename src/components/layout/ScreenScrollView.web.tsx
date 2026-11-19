import { useEffect, useImperativeHandle, useRef } from 'react';
import { ActivityIndicator, ScrollView, StyleSheet, View } from 'react-native';

import { COMMON_MESSAGES } from '@/constants/messages';
import { useScreenPull } from '@/context/ScreenRefreshContext';
import { colors, shadows } from '@/theme';

import type { ScreenScrollViewProps } from './ScreenScrollView';

export type { ScreenScrollViewProps } from './ScreenScrollView';

/** How far the finger or mouse must travel (after resistance) to refresh on release. */
const THRESHOLD = 64;
/** The furthest the chip follows the pull. */
const MAX_PULL = 104;
/** Pull distance is halved, so the gesture feels weighted like the native one. */
const RESISTANCE = 0.5;
/** Movement before a press turns into a pull, so taps and clicks stay taps and clicks. */
const SLOP = 8;
const CHIP_SIZE = 40;

/** Drags that start on these belong to them, not to the page. */
const OWN_GESTURE = 'input, textarea, select, [contenteditable="true"], .gm-style';

/**
 * Web build of the screen scroller: the same refresh as the native one
 * (`ScreenScrollView.tsx`), with the pull gesture drawn here because
 * react-native-web's `RefreshControl` renders nothing.
 *
 * A pull starts only with the page at its top, by touch or by mouse drag. The
 * chip is moved through its DOM style, so following the pointer never
 * re-renders the page.
 */
export function ScreenScrollView({ refreshable = true, children, ref, style, ...scrollProps }: ScreenScrollViewProps) {
  const { available, pulling, pull } = useScreenPull();
  const canPull = refreshable && available;
  const scrollRef = useRef<ScrollView>(null);
  const chipRef = useRef<View>(null);
  useImperativeHandle(ref, () => scrollRef.current as ScrollView);

  const pullRef = useRef(pull);
  const pullingRef = useRef(pulling);
  useEffect(() => {
    pullRef.current = pull;
    pullingRef.current = pulling;
  });

  // The chip follows the refresh: resting while it runs, gone once it is done.
  useEffect(() => {
    const chip = chipNode(chipRef.current);
    if (!chip) return;
    // While it runs the chip rests where a full pull left it.
    placeChip(chip, pulling ? THRESHOLD : 0, true);
  }, [pulling]);

  useEffect(() => {
    if (!canPull) return undefined;
    const node = scrollNode(scrollRef.current);
    const chip = chipNode(chipRef.current);
    if (!node || !chip) return undefined;

    node.style.overscrollBehaviorY = 'contain';

    let startY: number | null = null;
    let distance = 0;
    let active = false;

    const canStart = (target: EventTarget | null) =>
      !pullingRef.current &&
      node.scrollTop <= 0 &&
      !(target instanceof Element && target.closest(OWN_GESTURE));

    const start = (y: number, target: EventTarget | null) => {
      startY = canStart(target) ? y : null;
      distance = 0;
      active = false;
    };

    /** Returns true while the move is the page's pull. */
    const move = (y: number): boolean => {
      if (startY === null) return false;
      const travel = y - startY;
      if (!active) {
        if (travel < -SLOP || node.scrollTop > 0) {
          startY = null;
          return false;
        }
        if (travel < SLOP) return false;
        active = true;
        window.getSelection()?.removeAllRanges();
        node.style.userSelect = 'none';
      }
      distance = Math.min(MAX_PULL, Math.max(0, (travel - SLOP) * RESISTANCE));
      placeChip(chip, distance, false);
      return true;
    };

    /** Returns true when the gesture was a pull (its click is not a tap). */
    const end = (): boolean => {
      const wasActive = active;
      startY = null;
      active = false;
      node.style.userSelect = '';
      if (!wasActive) return false;
      if (distance >= THRESHOLD) pullRef.current();
      else placeChip(chip, 0, true);
      return true;
    };

    const onTouchStart = (event: TouchEvent) => {
      if (event.touches.length === 1) start(event.touches[0].clientY, event.target);
      else startY = null;
    };
    const onTouchMove = (event: TouchEvent) => {
      // Not passive: a pull holds the page still instead of bouncing it.
      if (move(event.touches[0]?.clientY ?? 0) && event.cancelable) event.preventDefault();
    };
    const onTouchEnd = () => {
      end();
    };

    const onMouseMove = (event: MouseEvent) => {
      if (move(event.clientY)) event.preventDefault();
    };
    const swallowClick = (event: MouseEvent) => {
      event.stopPropagation();
      event.preventDefault();
    };
    const onMouseUp = () => {
      window.removeEventListener('mousemove', onMouseMove);
      window.removeEventListener('mouseup', onMouseUp);
      if (end()) {
        // The release ends a drag, not a press on whatever sits under it.
        window.addEventListener('click', swallowClick, { capture: true, once: true });
        setTimeout(() => window.removeEventListener('click', swallowClick, { capture: true }), 0);
      }
    };
    const onMouseDown = (event: MouseEvent) => {
      if (event.button !== 0) return;
      start(event.clientY, event.target);
      if (startY === null) return;
      window.addEventListener('mousemove', onMouseMove);
      window.addEventListener('mouseup', onMouseUp);
    };

    node.addEventListener('touchstart', onTouchStart, { passive: true });
    node.addEventListener('touchmove', onTouchMove, { passive: false });
    node.addEventListener('touchend', onTouchEnd);
    node.addEventListener('touchcancel', onTouchEnd);
    node.addEventListener('mousedown', onMouseDown);

    return () => {
      node.removeEventListener('touchstart', onTouchStart);
      node.removeEventListener('touchmove', onTouchMove);
      node.removeEventListener('touchend', onTouchEnd);
      node.removeEventListener('touchcancel', onTouchEnd);
      node.removeEventListener('mousedown', onMouseDown);
      window.removeEventListener('mousemove', onMouseMove);
      window.removeEventListener('mouseup', onMouseUp);
    };
  }, [canPull]);

  return (
    <View style={[styles.root, style]}>
      <ScrollView ref={scrollRef} {...scrollProps} style={styles.fill}>
        {children}
      </ScrollView>
      {canPull ? (
        <View pointerEvents="none" style={styles.chipLane}>
          <View
            ref={chipRef}
            style={styles.chip}
            accessibilityRole="progressbar"
            accessibilityLabel={COMMON_MESSAGES.REFRESHING_A11Y}
            aria-hidden={!pulling}
          >
            <ActivityIndicator color={colors.primary[600]} animating />
          </View>
        </View>
      ) : null}
    </View>
  );
}

/** The DOM element behind a react-native-web host view. */
function chipNode(view: View | null): HTMLElement | null {
  return view instanceof HTMLElement ? view : null;
}

function scrollNode(scroll: ScrollView | null): HTMLElement | null {
  const node: unknown = scroll?.getScrollableNode();
  return node instanceof HTMLElement ? node : null;
}

/** Moves the chip `offset` px down from its hidden spot above the page. */
function placeChip(chip: HTMLElement, offset: number, animate: boolean) {
  const progress = Math.min(1, offset / THRESHOLD);
  chip.style.transition = animate ? 'transform 180ms ease-out, opacity 180ms ease-out' : 'none';
  chip.style.transform = `translateY(${offset}px) rotate(${progress * 270}deg)`;
  chip.style.opacity = String(progress);
}

const styles = StyleSheet.create({
  root: { flex: 1, overflow: 'hidden' },
  fill: { flex: 1 },
  chipLane: {
    position: 'absolute',
    top: -CHIP_SIZE,
    left: 0,
    right: 0,
    alignItems: 'center',
  },
  chip: {
    width: CHIP_SIZE,
    height: CHIP_SIZE,
    borderRadius: CHIP_SIZE / 2,
    backgroundColor: colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
    opacity: 0,
    ...shadows.md,
  },
});
