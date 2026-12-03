import Check from "lucide-react-native/icons/check";
import { useRef, useState, type ReactNode } from "react";
import { Pressable, ScrollView, View, type TextInputInstance } from "react-native";

import { BottomSheet } from "@/components/bottom-sheet";
import { Button } from "@/components/button";
import { Icon } from "@/components/icon";
import { Text } from "@/components/text";
import { TextField } from "@/components/text-field";
import { emptyFilters, type CatalogFilters } from "@/domain/catalog-query";
import { fmtCount, pluralize } from "@/lib/format";
import { useTheme } from "@/theme/use-theme";

export type TypeOption = { value: string; label: string; count: number };

type RatingOption = { value: number | undefined; label: string };

const RATING_OPTIONS: readonly RatingOption[] = [
  { value: 4, label: "4 stars & up" },
  { value: 3, label: "3 stars & up" },
  { value: undefined, label: "Any rating" },
];

type Draft = { types: string[]; min: string; max: string; rating?: number; deals: boolean };

const priceText = (value: number | undefined) => (value === undefined ? "" : String(value));

const toDraft = (filters: CatalogFilters): Draft => ({
  types: [...filters.types],
  min: priceText(filters.min),
  max: priceText(filters.max),
  rating: filters.rating,
  deals: filters.deals,
});

function parsePrice(text: string) {
  const cleaned = text.replace(/[$,\s]/g, "");
  const value = Number(cleaned);
  return cleaned !== "" && Number.isFinite(value) && value > 0 ? value : undefined;
}

function filtersFromDraft(draft: Draft): CatalogFilters {
  const low = parsePrice(draft.min);
  const high = parsePrice(draft.max);
  const swap = low !== undefined && high !== undefined && low > high;
  return {
    types: draft.types,
    min: swap ? high : low,
    max: swap ? low : high,
    rating: draft.rating,
    deals: draft.deals,
  };
}

type FilterSheetProps = {
  visible: boolean;
  filters: CatalogFilters;
  types: readonly TypeOption[];
  showDeals: boolean;
  onApply: (filters: CatalogFilters) => void;
  onClose: () => void;
};

export function FilterSheet({ visible, filters, types, showDeals, onApply, onClose }: FilterSheetProps) {
  const theme = useTheme();
  const [draft, setDraft] = useState(() => toDraft(filters));
  const maxRef = useRef<TextInputInstance>(null);

  const update = (patch: Partial<Draft>) => setDraft((current) => ({ ...current, ...patch }));

  const toggleType = (value: string) =>
    update({
      types: draft.types.includes(value) ? draft.types.filter((type) => type !== value) : [...draft.types, value],
    });

  const apply = () => {
    onClose();
    onApply(filtersFromDraft(draft));
  };

  return (
    <BottomSheet visible={visible} title="Filters" onClose={onClose} testID="filter-sheet">
      <ScrollView
        keyboardShouldPersistTaps="handled"
        style={{ flexGrow: 0, flexShrink: 1 }}
        contentContainerStyle={{ paddingHorizontal: theme.size.sheetX, paddingBottom: theme.space[4] }}
      >
        {types.length > 0 ? (
          <FilterSection title="Type">
            {types.map((type) => (
              <OptionRow
                key={type.value}
                kind="checkbox"
                label={type.label}
                detail={fmtCount(type.count)}
                accessibilityLabel={`${type.label}, ${pluralize(type.count, "product")}`}
                selected={draft.types.includes(type.value)}
                onPress={() => toggleType(type.value)}
              />
            ))}
          </FilterSection>
        ) : null}
        <FilterSection title="Price">
          <View style={{ flexDirection: "row", gap: theme.space[3] }}>
            <TextField
              label="Min price"
              placeholder="$ Min"
              value={draft.min}
              onChangeText={(min) => update({ min })}
              keyboardType="decimal-pad"
              returnKeyType="next"
              submitBehavior="submit"
              onSubmitEditing={() => maxRef.current?.focus()}
              style={{ flex: 1 }}
            />
            <TextField
              ref={maxRef}
              label="Max price"
              placeholder="$ Max"
              value={draft.max}
              onChangeText={(max) => update({ max })}
              keyboardType="decimal-pad"
              returnKeyType="done"
              onSubmitEditing={apply}
              style={{ flex: 1 }}
            />
          </View>
        </FilterSection>
        <FilterSection title="Rating">
          {RATING_OPTIONS.map((option) => (
            <OptionRow
              key={option.label}
              kind="radio"
              label={option.label}
              selected={draft.rating === option.value}
              onPress={() => update({ rating: option.value })}
            />
          ))}
        </FilterSection>
        {showDeals ? (
          <FilterSection title="Deals">
            <OptionRow
              kind="checkbox"
              label="Deals only"
              selected={draft.deals}
              onPress={() => update({ deals: !draft.deals })}
            />
          </FilterSection>
        ) : null}
      </ScrollView>
      <View
        style={{
          flexDirection: "row",
          gap: theme.space[3],
          paddingHorizontal: theme.size.sheetX,
          paddingTop: theme.space[3],
          borderTopWidth: 1,
          borderTopColor: theme.c.line2,
        }}
      >
        <Button
          label="Clear all"
          variant="secondary"
          onPress={() => setDraft(toDraft(emptyFilters()))}
          style={{ flex: 1 }}
        />
        <Button label="Apply" onPress={apply} style={{ flex: 1 }} />
      </View>
    </BottomSheet>
  );
}

function FilterSection({ title, children }: { title: string; children: ReactNode }) {
  const theme = useTheme();
  return (
    <View
      style={{
        gap: theme.space[1],
        paddingTop: theme.space[4],
        paddingBottom: theme.space[2],
        borderTopWidth: 1,
        borderTopColor: theme.c.line1,
      }}
    >
      <Text variant="overline" color="subtle" accessibilityRole="header" style={{ marginBottom: theme.space[1] }}>
        {title}
      </Text>
      {children}
    </View>
  );
}

type OptionRowProps = {
  kind: "checkbox" | "radio";
  label: string;
  detail?: string;
  selected: boolean;
  onPress: () => void;
  accessibilityLabel?: string;
};

function OptionRow({ kind, label, detail, selected, onPress, accessibilityLabel }: OptionRowProps) {
  const theme = useTheme();
  const { c } = theme;
  const radio = kind === "radio";

  return (
    <Pressable
      accessibilityRole={kind}
      accessibilityLabel={accessibilityLabel ?? label}
      accessibilityState={{ checked: selected }}
      onPress={onPress}
      style={({ pressed }) => ({
        minHeight: theme.size.hitTarget,
        flexDirection: "row",
        alignItems: "center",
        gap: theme.space[3],
        opacity: pressed ? 0.7 : 1,
      })}
    >
      <View
        style={{
          width: 20,
          height: 20,
          borderRadius: radio ? 10 : theme.radius.input,
          borderWidth: 1.5,
          borderColor: selected ? c.ink : c.line4,
          backgroundColor: selected && !radio ? c.ink : c.card,
          alignItems: "center",
          justifyContent: "center",
        }}
      >
        {selected && !radio ? <Icon icon={Check} size={14} color="onInk" /> : null}
        {selected && radio ? <View style={{ width: 10, height: 10, borderRadius: 5, backgroundColor: c.ink }} /> : null}
      </View>
      <Text style={{ flex: 1, lineHeight: 20 }}>{label}</Text>
      {detail ? (
        <Text variant="label" color="subtle">
          {detail}
        </Text>
      ) : null}
    </Pressable>
  );
}
