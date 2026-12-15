import { useEffect, useEffectEvent, useState, useSyncExternalStore } from "react";

const preference = "(prefers-reduced-motion: reduce)";

function subscribe(callback) {
  const query = window.matchMedia(preference);
  query.addEventListener("change", callback);
  return () => query.removeEventListener("change", callback);
}

export default function useSlideshow(active, delay, advance) {
  const reduced = useSyncExternalStore(subscribe, () => window.matchMedia(preference).matches, () => false);
  const [paused, setPaused] = useState(false);
  const [focused, setFocused] = useState(false);
  const next = useEffectEvent(advance);

  useEffect(() => {
    if (paused || focused) return;
    let timer;
    function schedule() {
      clearTimeout(timer);
      if (!document.hidden) timer = setTimeout(() => next(), delay);
    }
    schedule();
    document.addEventListener("visibilitychange", schedule);
    return () => {
      clearTimeout(timer);
      document.removeEventListener("visibilitychange", schedule);
    };
  }, [active, delay, paused, focused]);

  return {
    paused, reduced, toggle: () => setPaused(value => !value),
    focusHandlers: {
      onFocus: event => setFocused(event.target.matches(":focus-visible")),
      onBlur: () => setFocused(false),
    },
  };
}
