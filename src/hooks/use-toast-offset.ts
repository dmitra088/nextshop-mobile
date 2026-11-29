import { useFocusEffect } from "expo-router";
import { useCallback } from "react";

import { useToast } from "@/store/toast";

export function useToastOffset(offset: number) {
  const setOffset = useToast((state) => state.setOffset);
  useFocusEffect(
    useCallback(() => {
      setOffset(offset);
      return () => setOffset(0);
    }, [offset, setOffset])
  );
}
