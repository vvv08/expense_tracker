"use client";

import { usePathname, useSearchParams } from "next/navigation";
import { useState, type ReactNode } from "react";

import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

export type UrlTab<Value extends string> = {
  value: Value;
  label: string;
  count: number;
  /** Highlight the count, e.g. for things waiting on the user. */
  highlight?: boolean;
  content: ReactNode;
};

type UrlTabsProps<Value extends string> = {
  tabs: UrlTab<Value>[];
  /** Turns the ?tab= value into a known tab, falling back to a default. */
  parse: (value: unknown) => Value;
  className?: string;
};

/** Tabs whose selection is kept in the URL (?tab=) so it survives reloads and links. */
export function UrlTabs<Value extends string>({
  tabs,
  parse,
  className,
}: UrlTabsProps<Value>) {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [tab, setTab] = useState<Value>(parse(searchParams.get("tab")));

  const onTabChange = (value: unknown) => {
    const next = parse(value);
    setTab(next);
    const params = new URLSearchParams(searchParams);
    params.set("tab", next);
    window.history.replaceState(null, "", `${pathname}?${params.toString()}`);
  };

  return (
    <Tabs value={tab} onValueChange={onTabChange} className={className}>
      <TabsList className="h-auto! w-full">
        {tabs.map(({ value, label, count, highlight }) => (
          <TabsTrigger
            key={value}
            value={value}
            className="min-h-10 flex-wrap gap-1 px-1 text-xs whitespace-normal sm:text-sm"
          >
            {label}
            {count > 0 ? (
              <Badge
                variant={highlight ? "default" : "secondary"}
                className="h-5 min-w-5 px-1.5"
              >
                {count}
              </Badge>
            ) : null}
          </TabsTrigger>
        ))}
      </TabsList>
      {tabs.map(({ value, content }) => (
        <TabsContent
          key={value}
          value={value}
          className="bg-card rounded-xl border px-4"
        >
          {content}
        </TabsContent>
      ))}
    </Tabs>
  );
}
