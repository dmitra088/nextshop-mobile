import { useSegments } from "expo-router";
import { useEffect, useRef } from "react";

export function useLeaveSignal() {
  const inSheet = useSegments()[0] === "(auth)";
  const leaving = useRef<AbortController>(undefined);

  useEffect(() => {
    if (!inSheet) return undefined;
    const controller = new AbortController();
    leaving.current = controller;
    return () => controller.abort();
  }, [inSheet]);

  return () => leaving.current?.signal;
}
