import { useEffect, useState } from "react";

/** "pending" until the browser has measured the screen, so the server and first paint agree. */
export function useLayout(): "pending" | "mobile" | "desktop" {
  const [layout, setLayout] = useState<"pending" | "mobile" | "desktop">("pending");
  useEffect(() => {
    const query = window.matchMedia("(max-width: 1023px)");
    const update = () => setLayout(query.matches ? "mobile" : "desktop");
    update();
    query.addEventListener("change", update);
    return () => query.removeEventListener("change", update);
  }, []);
  return layout;
}
