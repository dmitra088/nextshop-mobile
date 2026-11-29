import Contrast from "lucide-react-native/icons/contrast";
import { useState } from "react";
import type { StyleProp, ViewStyle } from "react-native";

import { ListRow } from "@/components/list-row";
import { OptionSheet } from "@/components/option-sheet";
import type { Appearance } from "@/domain/types";
import { useSettings } from "@/store/settings";

export const APPEARANCE_OPTIONS = [
  { value: "system", label: "System" },
  { value: "light", label: "Light" },
  { value: "dark", label: "Dark" },
] as const satisfies readonly { value: Appearance; label: string }[];

export const appearanceLabel = (appearance: Appearance) =>
  APPEARANCE_OPTIONS.find((option) => option.value === appearance)?.label ?? APPEARANCE_OPTIONS[0].label;

type AppearanceRowProps = { style?: StyleProp<ViewStyle>; testID?: string };

export function AppearanceRow({ style, testID }: AppearanceRowProps) {
  const appearance = useSettings((state) => state.appearance);
  const setAppearance = useSettings((state) => state.setAppearance);
  const [choosing, setChoosing] = useState(false);

  return (
    <>
      <ListRow
        icon={Contrast}
        title="Appearance"
        value={appearanceLabel(appearance)}
        onPress={() => setChoosing(true)}
        accessibilityHint="Choose System, Light or Dark"
        style={style}
        testID={testID}
      />
      <OptionSheet
        visible={choosing}
        title="Appearance"
        options={APPEARANCE_OPTIONS}
        value={appearance}
        onSelect={setAppearance}
        onClose={() => setChoosing(false)}
      />
    </>
  );
}
