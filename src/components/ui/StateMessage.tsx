import type { ReactNode } from "react";
import { cn } from "@/lib/cn";

/** Centered message for empty, error and not-found states. */
export function StateMessage({
  icon,
  title,
  children,
  action,
  tone = "neutral",
}: {
  icon: ReactNode;
  title: string;
  children?: ReactNode;
  action?: ReactNode;
  tone?: "neutral" | "warning";
}) {
  return (
    <div className="mx-auto flex max-w-md flex-col items-center py-16 text-center" role="status">
      <div
        className={cn(
          "mb-5 flex size-14 items-center justify-center rounded-2xl",
          tone === "warning" ? "bg-warn-soft text-warn" : "bg-surface-muted text-muted",
        )}
      >
        {icon}
      </div>
      <h2 className="text-lg font-semibold">{title}</h2>
      {children && <div className="mt-2 text-muted">{children}</div>}
      {action && <div className="mt-6">{action}</div>}
    </div>
  );
}
