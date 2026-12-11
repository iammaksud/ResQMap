import { useEffect, useState } from "react";

// True while the CSS media query matches, and updates when the screen changes.
// Example: const isPhone = useMediaQuery("(max-width: 47.99rem)");
function useMediaQuery(query) {
  const getMatch = () =>
    typeof window !== "undefined" && window.matchMedia ? window.matchMedia(query).matches : false;

  const [matches, setMatches] = useState(getMatch);

  useEffect(() => {
    if (typeof window === "undefined" || !window.matchMedia) return undefined;
    const list = window.matchMedia(query);
    const onChange = () => setMatches(list.matches);
    onChange();
    list.addEventListener("change", onChange);
    return () => list.removeEventListener("change", onChange);
  }, [query]);

  return matches;
}

export default useMediaQuery;