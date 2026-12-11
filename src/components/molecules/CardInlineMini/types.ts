import type { ImageProps } from "@components/atoms/Image/types";
import type { AnnouncementStatusProps } from "@utils/announcementCategory";

import type { CardHeadingLevel } from "@components/molecules/CardEditorialNews/types";

export type CardInlineMiniProps = {
  id?: string;
  heading?: CardHeadingLevel;
  title: string;
  description?: string;
  image?: ImageProps;
  imageFit?: "cover" | "contain";
  linkTo: string;
  category?: string | string[];
  badge?: string;
  dateTime?: string;
  deadline?: string;
  status?: AnnouncementStatusProps;
  ariaLabelCardCategory?: string;
  isExternal?: boolean;
};
