import { useState } from "react";

export function useFocusRequest<Field extends string>() {
  const [request, setRequest] = useState<{ field: Field; id: number }>();
  const focusRequest = (field: Field) => (request?.field === field ? request.id : undefined);
  const requestFocus = (field: Field) => setRequest((current) => ({ field, id: (current?.id ?? 0) + 1 }));
  return [focusRequest, requestFocus] as const;
}
