import { useState } from "react";
import { View } from "react-native";

import { Button } from "@/components/button";
import { Text } from "@/components/text";
import { useProducts, useRefine } from "@/data/queries/catalog";
import type { DepartmentMatch } from "@/domain/types";
import { ChipRow } from "@/features/catalog/chip-row";
import { NoResults } from "@/features/catalog/no-results";
import { ProductGrid } from "@/features/catalog/product-grid";
import { useOpenRoute } from "@/hooks/use-open-route";
import { pluralize } from "@/lib/format";
import { useTheme } from "@/theme/use-theme";

const NO_RESULTS_BODY = "Check the spelling, try a more general term, or browse a department.";

const noResultsTitle = (query: string) => `Nothing matched “${query}”.`;

const refineLabel = (department: Pick<DepartmentMatch, "name">) => `Refine within ${department.name}`;

function dominantDepartment(matches: readonly DepartmentMatch[]): DepartmentMatch | undefined {
  const total = matches.reduce((sum, match) => sum + match.count, 0);
  const top = matches.reduce<DepartmentMatch | undefined>(
    (best, match) => (best === undefined || match.count > best.count ? match : best),
    undefined
  );
  return top !== undefined && top.count * 2 > total && top.count < total ? top : undefined;
}

type SearchResultsProps = { query: string; bottomInset: number };

export function SearchResults({ query, bottomInset }: SearchResultsProps) {
  const theme = useTheme();
  const openRoute = useOpenRoute();
  const [department, setDepartment] = useState<string>();
  const refine = useRefine(query);
  const listing = useProducts({ q: query, path: department === undefined ? undefined : [department] });
  const dominant = dominantDepartment(refine.data ?? []);
  const total = listing.data?.total;

  const header = (
    <View style={{ paddingBottom: theme.space[4] }}>
      {dominant ? (
        <ChipRow
          chips={[
            {
              key: dominant.slug,
              label: refineLabel(dominant),
              selected: department === dominant.slug,
              onPress: () => setDepartment(department === dominant.slug ? undefined : dominant.slug),
            },
          ]}
        />
      ) : null}
      {total === undefined ? null : (
        <Text
          variant="label"
          color="muted"
          style={{ paddingHorizontal: theme.size.screenX, paddingTop: theme.space[3], lineHeight: 18 }}
        >
          {pluralize(total, "result")}
        </Text>
      )}
    </View>
  );

  return (
    <ProductGrid
      listing={listing}
      header={header}
      bottomInset={bottomInset}
      testID="search-results"
      empty={
        <NoResults
          title={noResultsTitle(query)}
          body={NO_RESULTS_BODY}
          actions={<Button label="Browse departments" variant="secondary" onPress={() => openRoute("/browse")} />}
        />
      }
    />
  );
}
