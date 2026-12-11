import type { CardEditorialNewsProps } from "@components/molecules/CardEditorialNews/types";
import type { SectionBackground } from "@utils/background";

export type ListCollectionHeadingLevel = "h2" | "h3";

export type ListCollectionProps = {
  background?: SectionBackground;
  headingLevel?: ListCollectionHeadingLevel;
  title: string;
  items: CardEditorialNewsProps[];
  paragraph?: string;
  showInline?: boolean;
  labelButton?: string;
  linkTo?: string;
  openInNewTab?: boolean;
  showCategoryFilter?: boolean;
  visibleCount?: number;
};
