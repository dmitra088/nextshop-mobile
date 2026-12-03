import { useState } from "react";
import type { LayoutChangeEvent } from "react-native";
import { KeyboardStickyView } from "react-native-keyboard-controller";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { Banner } from "@/components/banner";
import { Button } from "@/components/button";
import { useTheme } from "@/theme/use-theme";

type CheckoutBottomBarProps = {
  label: string;
  onPress: () => void;
  loading?: boolean;
  loadingLabel?: string;
  error?: string;
  onLayout?: (event: LayoutChangeEvent) => void;
};

export function CheckoutBottomBar({
  label,
  onPress,
  loading = false,
  loadingLabel,
  error,
  onLayout,
}: CheckoutBottomBarProps) {
  const theme = useTheme();
  const insets = useSafeAreaInsets();

  return (
    <KeyboardStickyView
      offset={{ opened: insets.bottom }}
      onLayout={onLayout}
      style={{
        gap: theme.space[2.5],
        paddingTop: theme.space[3],
        paddingHorizontal: theme.size.screenX,
        paddingBottom: theme.space[3] + insets.bottom,
        borderTopWidth: 1,
        borderTopColor: theme.c.line2,
        backgroundColor: theme.c.card,
      }}
    >
      {error ? <Banner tone="error">{error}</Banner> : null}
      <Button label={label} onPress={onPress} loading={loading} loadingLabel={loadingLabel} />
    </KeyboardStickyView>
  );
}

export function useBottomBarOffset() {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const [height, setHeight] = useState(theme.size.control + theme.space[3] * 2 + 1 + insets.bottom);

  return {
    bottomOffset: height - insets.bottom + theme.space[4],
    onBarLayout: (event: LayoutChangeEvent) => setHeight(event.nativeEvent.layout.height),
  };
}
