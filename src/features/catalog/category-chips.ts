import { childNodes, type TaxonomyChild } from "@/domain/taxonomy";
import type { Department } from "@/domain/types";

type CategoryChipMove = "none" | "open" | "select";

export type CategoryChip = { label: string; slugs: string[]; selected: boolean; move: CategoryChipMove };

const ALL_CHIP_LABEL = "All";

const hasChildren = (departments: readonly Department[], node: TaxonomyChild) =>
  childNodes(departments, node.slugs).length > 0;

export function categoryChips(departments: readonly Department[], slugs: readonly string[]): CategoryChip[] {
  const chipFor = (node: TaxonomyChild, selected: boolean): CategoryChip => ({
    label: node.name,
    slugs: node.slugs,
    selected,
    move: selected ? "none" : hasChildren(departments, node) ? "open" : "select",
  });
  const children = childNodes(departments, slugs);
  if (children.length > 0) {
    return [
      { label: ALL_CHIP_LABEL, slugs: [...slugs], selected: true, move: "none" },
      ...children.map((node) => chipFor(node, false)),
    ];
  }
  if (slugs.length < 2) return [];
  const parent = slugs.slice(0, -1);
  const current = slugs[slugs.length - 1];
  return [
    { label: ALL_CHIP_LABEL, slugs: parent, selected: false, move: "select" },
    ...childNodes(departments, parent).map((node) => chipFor(node, node.slug === current)),
  ];
}
