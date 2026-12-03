import { useEffect, useState, type RefObject } from "react";
import type { TextInputInstance } from "react-native";

type InputRef = RefObject<TextInputInstance | null>;

export function useFocusRequest() {
  const [request, setRequest] = useState<{ input: InputRef }>();

  useEffect(() => {
    request?.input.current?.focus();
  }, [request]);

  return (input: InputRef) => setRequest({ input });
}
