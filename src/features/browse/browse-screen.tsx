import { useLocalSearchParams, useRouter, useScrollToTop } from "expo-router";
import { useRef } from "react";
import { View, type ScrollViewInstance } from "react-native";

import { ErrorState } from "@/components/error-state";
import { LargeTitle } from "@/components/large-title";
import { LoadingState } from "@/components/loading-state";
import { Screen } from "@/components/screen";
import { SearchField } from "@/components/search-field";
import { useDepartments } from "@/data/queries/catalog";
import { findDepartment } from "@/domain/taxonomy";
import { firstParam } from "@/lib/params";
import { useTheme } from "@/theme/use-theme";

import { DepartmentPane } from "./department-pane";
import { DepartmentRail } from "./department-rail";

type BrowseParams = { dept?: string | string[] };

export function BrowseScreen() {
  const theme = useTheme();
  const router = useRouter();
  const params = useLocalSearchParams<BrowseParams>();
  const departments = useDepartments();
  const railRef = useRef<ScrollViewInstance>(null);
  const paneRef = useRef<ScrollViewInstance>(null);
  useScrollToTop(railRef);
  useScrollToTop(paneRef);

  const list = departments.data ?? [];
  const selected = findDepartment(list, firstParam(params.dept)) ?? list[0];

  const select = (slug: string) => {
    router.setParams({ dept: slug });
    paneRef.current?.scrollTo({ y: 0, animated: false });
  };

  const openCategory = (slugs: string[]) => router.push({ pathname: "/browse/[...slug]", params: { slug: slugs } });

  const body = selected ? (
    <View style={{ flex: 1, flexDirection: "row" }}>
      <DepartmentRail departments={list} selected={selected.slug} onSelect={select} scrollRef={railRef} />
      <DepartmentPane department={selected} onOpen={openCategory} scrollRef={paneRef} />
    </View>
  ) : departments.isError || departments.data !== undefined ? (
    <ErrorState
      message={departments.error?.message}
      retrying={departments.isRefetching}
      onRetry={() => departments.refetch()}
    />
  ) : (
    <LoadingState />
  );

  return (
    <Screen testID="screen-B2">
      <LargeTitle title="Browse" />
      <View
        style={{ paddingTop: theme.space[1], paddingHorizontal: theme.size.screenX, paddingBottom: theme.space[3] }}
      >
        <SearchField mode="pressable" onPress={() => router.push("/search")} />
      </View>
      <View style={{ flex: 1, borderTopWidth: 1, borderTopColor: theme.c.line1 }}>{body}</View>
    </Screen>
  );
}
