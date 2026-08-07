import { useEffect, useState } from "react";
import { AccessibilityInfo } from "react-native";

/** Tracks the system Reduce Motion (iOS) / Remove Animations (Android)
 * setting, so screens can skip decorative Animated.timing/spring runs
 * (snapping straight to the end value instead) for users who've turned
 * it on, while leaving opacity/functional transitions untouched. */
export default function useReducedMotion(): boolean {
  const [reduced, setReduced] = useState(false);

  useEffect(() => {
    let mounted = true;
    AccessibilityInfo.isReduceMotionEnabled().then((value) => {
      if (mounted) setReduced(value);
    });
    const subscription = AccessibilityInfo.addEventListener("reduceMotionChanged", setReduced);
    return () => {
      mounted = false;
      subscription.remove();
    };
  }, []);

  return reduced;
}
