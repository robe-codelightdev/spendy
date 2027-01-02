import type { SVGProps } from "react";
import { twMerge } from "tailwind-merge";

import { brandMarkPaths, brandMarkViewBox } from "./brand-artwork";

export type BrandMarkProps = Omit<SVGProps<SVGSVGElement>, "children">;

export function BrandMark({ className, ...props }: BrandMarkProps) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox={brandMarkViewBox}
      fill="currentColor"
      aria-hidden="true"
      {...props}
      className={twMerge("h-8 w-auto text-brand", className)}
    >
      <path d={brandMarkPaths[0]} />
      <path d={brandMarkPaths[1]} />
    </svg>
  );
}
