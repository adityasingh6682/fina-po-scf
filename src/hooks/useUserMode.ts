import { useEffect, useState } from "react";

const KEY = "fina:isNewUser";
const EVENT = "fina:user-mode-change";

let current = true;
let hydrated = false;

function read(): boolean {
  if (typeof window === "undefined") return true;
  const raw = window.localStorage.getItem(KEY);
  return raw === null ? true : raw === "true";
}

/** Shared "New User / Existing User" mode, persisted across screens and reloads. */
export function useUserMode(): [boolean, (v: boolean) => void] {
  const [isNewUser, setIsNewUser] = useState<boolean>(true);

  useEffect(() => {
    if (!hydrated) {
      current = read();
      hydrated = true;
    }
    setIsNewUser(current);

    const sync = () => setIsNewUser(current);
    const onStorage = (e: StorageEvent) => {
      if (e.key === KEY) {
        current = read();
        sync();
      }
    };
    window.addEventListener(EVENT, sync);
    window.addEventListener("storage", onStorage);
    return () => {
      window.removeEventListener(EVENT, sync);
      window.removeEventListener("storage", onStorage);
    };
  }, []);

  const set = (v: boolean) => {
    current = v;
    hydrated = true;
    if (typeof window !== "undefined") {
      window.localStorage.setItem(KEY, String(v));
      window.dispatchEvent(new Event(EVENT));
    }
    setIsNewUser(v);
  };

  return [isNewUser, set];
}
