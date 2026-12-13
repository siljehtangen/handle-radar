"use client";

import { useState } from "react";
import { BasketIcon } from "@/components/ui/icons";
import { cn } from "@/lib/cn";

/**
 * Product photo with a placeholder for missing or broken images. Photos come
 * from many store CDNs, so a plain <img> is used instead of next/image (which
 * would need every host allow-listed).
 */
export function ProductImage({
  src,
  alt,
  className,
  priority = false,
}: {
  src: string | null;
  alt: string;
  className?: string;
  priority?: boolean;
}) {
  const [failedSrc, setFailedSrc] = useState<string | null>(null);
  const showImage = src && failedSrc !== src;

  return (
    <div className={cn("flex items-center justify-center overflow-hidden bg-white", className)}>
      {showImage ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={src}
          alt={alt}
          loading={priority ? "eager" : "lazy"}
          fetchPriority={priority ? "high" : "auto"}
          decoding="async"
          onError={() => setFailedSrc(src)}
          className="size-full object-contain mix-blend-multiply"
        />
      ) : (
        <BasketIcon className="size-1/3 text-neutral-300" />
      )}
    </div>
  );
}
