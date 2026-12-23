"use client";

import { Drawer } from "@base-ui/react/drawer";
import { Menu, X } from "lucide-react";
import { useState, type MouseEvent, type ReactNode } from "react";

import { Button } from "@/components/ui/button";

type SectionsDrawerProps = {
  /** Shown at the top of the drawer, e.g. "Trips" or the trip's name. */
  title: string;
  children: ReactNode;
};

/**
 * Phones and tablets: a menu button that opens the area's sections in a
 * drawer from the right. Closes on ×, outside tap, swipe right, or choosing a section.
 */
export function SectionsDrawer({ title, children }: SectionsDrawerProps) {
  const [open, setOpen] = useState(false);

  const closeOnLink = (event: MouseEvent) => {
    if ((event.target as HTMLElement).closest("a")) setOpen(false);
  };

  return (
    <Drawer.Root open={open} onOpenChange={setOpen} swipeDirection="right">
      <Drawer.Trigger
        render={
          <Button
            variant="outline"
            size="icon-lg"
            className="size-11 lg:hidden"
          />
        }
        aria-label={`${title} sections`}
      >
        <Menu aria-hidden className="size-5" />
      </Drawer.Trigger>
      <Drawer.Portal>
        <Drawer.Backdrop className="fixed inset-0 z-50 bg-black opacity-[calc(0.3*(1-var(--drawer-swipe-progress,0)))] transition-opacity duration-300 data-ending-style:opacity-0 data-starting-style:opacity-0 data-swiping:duration-0" />
        <Drawer.Viewport className="fixed inset-0 z-50 flex justify-end">
          <Drawer.Popup className="bg-background h-full w-[min(20rem,85vw)] [transform:translateX(var(--drawer-swipe-movement-x,0))] overflow-y-auto overscroll-contain border-l px-3 pt-[max(1rem,env(safe-area-inset-top))] pb-[max(1rem,env(safe-area-inset-bottom))] shadow-xl transition-transform duration-300 ease-out outline-none data-ending-style:[transform:translateX(100%)] data-starting-style:[transform:translateX(100%)] data-swiping:duration-0 data-swiping:select-none">
            <Drawer.Content className="grid gap-2">
              <div className="flex items-center gap-2 pl-3">
                <Drawer.Title className="min-w-0 flex-1 truncate text-base font-semibold">
                  {title}
                </Drawer.Title>
                <Drawer.Close
                  render={
                    <Button
                      variant="ghost"
                      size="icon-lg"
                      className="size-11"
                    />
                  }
                  aria-label="Close sections"
                >
                  <X aria-hidden className="size-5" />
                </Drawer.Close>
              </div>
              <div onClickCapture={closeOnLink}>{children}</div>
            </Drawer.Content>
          </Drawer.Popup>
        </Drawer.Viewport>
      </Drawer.Portal>
    </Drawer.Root>
  );
}
