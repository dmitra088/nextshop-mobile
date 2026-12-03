import type { ReactNode } from "react";
import { KeyboardAwareScrollView } from "react-native-keyboard-controller";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { Screen } from "@/components/screen";
import { SheetHeader } from "@/components/sheet-header";
import { useTheme } from "@/theme/use-theme";

type AuthSheetHeader = { left: "close" | "back"; accessibilityLabel: string; onPress: () => void };

type AuthSheetProps = {
  testID: string;
  header: AuthSheetHeader;
  gap: number;
  children: ReactNode;
};

export function AuthSheet({ testID, header, gap, children }: AuthSheetProps) {
  const theme = useTheme();
  const insets = useSafeAreaInsets();

  return (
    <Screen testID={testID}>
      <SheetHeader left={header.left} accessibilityLabel={header.accessibilityLabel} onPress={header.onPress} />
      <KeyboardAwareScrollView
        bottomOffset={theme.size.control + theme.space[6]}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={{
          gap,
          paddingTop: theme.space[2],
          paddingHorizontal: theme.size.sheetX,
          paddingBottom: theme.space[6] + insets.bottom,
        }}
      >
        {children}
      </KeyboardAwareScrollView>
    </Screen>
  );
}
