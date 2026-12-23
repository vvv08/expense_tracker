import { Suspense, type ReactNode } from "react";

import { PageHeader } from "./page-header";
import { SectionsDrawer } from "./sections-drawer";

type SectionPageHeadingProps = {
  title: string;
  /** Drawer heading, e.g. "Trips" or a trip's name. */
  drawerTitle: string;
  /** The area's SectionNav (often an async Server Component). */
  sections: ReactNode;
};

/** Page heading with the phone/tablet sections button on the right. */
export function SectionPageHeading({
  title,
  drawerTitle,
  sections,
}: SectionPageHeadingProps) {
  return (
    <div className="flex items-start justify-between gap-3">
      <PageHeader title={title} />
      <SectionsDrawer title={drawerTitle}>
        <Suspense
          fallback={
            <p className="text-muted-foreground px-3 text-sm">Loading…</p>
          }
        >
          {sections}
        </Suspense>
      </SectionsDrawer>
    </div>
  );
}
