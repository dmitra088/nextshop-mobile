import { useSegments } from "expo-router";
import { useState } from "react";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { Toast } from "@/components/toast";
import { useOpenRoute } from "@/hooks/use-open-route";
import { useToast, type ToastMessage } from "@/store/toast";
import { useTheme } from "@/theme/use-theme";

export function ToastHost() {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const onTabs = useSegments()[0] === "(tabs)";
  const openRoute = useOpenRoute();
  const current = useToast((state) => state.current);
  const offset = useToast((state) => state.offset);
  const hide = useToast((state) => state.hide);
  const [shown, setShown] = useState<ToastMessage | undefined>(current);

  if (current !== undefined && current !== shown) setShown(current);

  const href = shown?.href;
  const onAction = href
    ? () => {
        hide();
        openRoute(href);
      }
    : undefined;

  return (
    <Toast
      visible={current !== undefined}
      text={shown?.text ?? ""}
      actionLabel={shown?.actionLabel}
      onAction={onAction}
      bottom={insets.bottom + (onTabs ? theme.size.tabBar : 0) + offset + theme.space[3]}
      testID="toast"
    />
  );
}
