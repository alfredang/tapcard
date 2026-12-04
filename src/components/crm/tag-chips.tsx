"use client";

import { cn } from "@/lib/utils";

/// A category pill: filled when selected. Mirrors the iOS app's TagChip.
export function TagChip({
  title,
  count,
  selected,
  icon: Icon,
  onClick,
}: {
  title: string;
  count?: number;
  selected: boolean;
  icon?: React.ComponentType<{ className?: string }>;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={selected}
      className={cn(
        "inline-flex shrink-0 items-center gap-1 rounded-full px-3 py-1.5 text-sm font-medium transition",
        selected ? "bg-primary text-primary-foreground" : "bg-primary/10 text-primary hover:bg-primary/15",
      )}
    >
      {Icon && <Icon className="h-3.5 w-3.5" />}
      {title}
      {count !== undefined && <span className="text-xs opacity-70">{count}</span>}
    </button>
  );
}
