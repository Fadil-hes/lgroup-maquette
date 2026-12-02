import { useEffect, useState } from "react";

export type Route = { path: string; parts: string[]; query: URLSearchParams; search: string };

export function parseHash(): Route {
  const raw = window.location.hash.replace(/^#/, "") || "/";
  const [p, search = ""] = raw.split("?");
  const path = p || "/";
  return { path, parts: path.split("/").filter(Boolean).map(decodeURIComponent), query: new URLSearchParams(search), search };
}

export function useRoute(): Route {
  const [route, setRoute] = useState(parseHash);
  useEffect(() => {
    const onChange = () => setRoute(parseHash());
    window.addEventListener("hashchange", onChange);
    return () => window.removeEventListener("hashchange", onChange);
  }, []);
  return route;
}

export function navigate(to: string, replace = false) {
  if (replace) {
    window.history.replaceState(null, "", `#${to}`);
    window.dispatchEvent(new HashChangeEvent("hashchange"));
  } else {
    window.location.hash = to;
  }
}
