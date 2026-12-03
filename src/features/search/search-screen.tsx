import { useLocalSearchParams, useRouter } from "expo-router";
import { useEffect, useState } from "react";
import { Keyboard, Platform, Pressable, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { Screen } from "@/components/screen";
import { SearchField } from "@/components/search-field";
import { Text } from "@/components/text";
import type { Product } from "@/domain/types";
import { useDebouncedValue } from "@/hooks/use-debounced-value";
import { useOpenRoute } from "@/hooks/use-open-route";
import { firstParam } from "@/lib/params";
import { useRecent } from "@/store/recent";
import { useTheme } from "@/theme/use-theme";

import { SearchLanding } from "./search-landing";
import { SearchResults } from "./search-results";
import { SearchSuggestions } from "./search-suggestions";

const SUGGESTION_DELAY_MS = 200;

const HEADER_HEIGHT = 56;

export function SearchScreen() {
  const theme = useTheme();
  const router = useRouter();
  const openRoute = useOpenRoute();
  const insets = useSafeAreaInsets();
  const params = useLocalSearchParams<{ q?: string }>();
  const initialQuery = (firstParam(params.q) ?? "").trim();
  const [text, setText] = useState(initialQuery);
  const [resultsFor, setResultsFor] = useState(initialQuery);
  const addSearch = useRecent((state) => state.addSearch);
  const term = text.trim();
  const query = useDebouncedValue(term, SUGGESTION_DELAY_MS);
  const bottomInset = Platform.OS === "android" ? insets.bottom : 0;

  useEffect(() => {
    if (initialQuery) addSearch(initialQuery);
  }, [initialQuery, addSearch]);

  const showResults = (raw: string) => {
    const next = raw.trim();
    if (!next) return;
    addSearch(next);
    setText(next);
    setResultsFor(next);
    Keyboard.dismiss();
  };

  const openProduct = (product: Product) => router.push({ pathname: "/products/[id]", params: { id: product.id } });

  const openCategory = (slugs: readonly string[]) => openRoute(`/browse/${slugs.join("/")}`);

  return (
    <Screen testID="screen-C1">
      <View
        style={{
          minHeight: HEADER_HEIGHT,
          flexDirection: "row",
          alignItems: "center",
          gap: theme.space[1],
          paddingLeft: theme.size.screenX,
          paddingRight: theme.space[2],
          borderBottomWidth: 1,
          borderBottomColor: theme.c.line1,
        }}
      >
        <SearchField
          mode="input"
          value={text}
          onChangeText={setText}
          onSubmitEditing={() => showResults(text)}
          autoFocus={!initialQuery}
          style={{ flex: 1 }}
        />
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Cancel"
          onPress={() => router.back()}
          style={({ pressed }) => ({
            minHeight: theme.size.hitTarget,
            justifyContent: "center",
            paddingHorizontal: theme.space[2.5],
            opacity: pressed ? 0.6 : 1,
          })}
        >
          <Text font="medium" style={{ fontSize: 15, lineHeight: 20 }}>
            Cancel
          </Text>
        </Pressable>
      </View>
      {term === "" ? (
        <SearchLanding onSearch={showResults} onOpenProduct={openProduct} bottomInset={bottomInset} />
      ) : term === resultsFor ? (
        <SearchResults key={resultsFor} query={resultsFor} bottomInset={bottomInset} />
      ) : (
        <SearchSuggestions
          query={query}
          term={term}
          onSeeAll={() => showResults(term)}
          onOpenCategory={openCategory}
          onOpenProduct={openProduct}
          bottomInset={bottomInset}
        />
      )}
    </Screen>
  );
}
