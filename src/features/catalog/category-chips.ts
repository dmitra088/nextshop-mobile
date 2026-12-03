import { childNodes } from "@/domain/taxonomy";
import type { Department } from "@/domain/types";

type CategoryChipMove = "none" | "down" | "up" | "across";

export type CategoryChip = { label: string; slugs: string[]; selected: boolean; move: CategoryChipMove };

const ALL_CHIP_LABEL = "All";

export function categoryChips(departments: readonly Department[], slugs: readonly string[]): CategoryChip[] {
  const children = childNodes(departments, slugs);
  if (children.length > 0) {
    return [
      { label: ALL_CHIP_LABEL, slugs: [...slugs], selected: true, move: "none" },
      ...children.map((node): CategoryChip => ({ label: node.name, slugs: node.slugs, selected: false, move: "down" })),
    ];
  }
  if (slugs.length < 2) return [];
  const parent = slugs.slice(0, -1);
  const current = slugs[slugs.length - 1];
  return [
    { label: ALL_CHIP_LABEL, slugs: parent, selected: false, move: "up" },
    ...childNodes(departments, parent).map((node): CategoryChip => ({
      label: node.name,
      slugs: node.slugs,
      selected: node.slug === current,
      move: node.slug === current ? "none" : "across",
    })),
  ];
}
