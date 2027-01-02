import type { SVGProps } from "react";
import { twMerge } from "tailwind-merge";

import {
  brandLogoMarkOffset,
  brandLogoViewBox,
  brandMarkPaths,
  brandWordmarkPath,
} from "./brand-artwork";

export type BrandLogoProps = Omit<
  SVGProps<SVGSVGElement>,
  "children" | "role" | "aria-label"
> & {
  label: string;
};

export function BrandLogo({ label, className, ...props }: BrandLogoProps) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox={brandLogoViewBox}
      role="img"
      aria-label={label}
      {...props}
      className={twMerge("h-10 w-auto text-on-surface", className)}
    >
      <g
        fill="currentColor"
        className="text-brand"
        transform={`translate(${brandLogoMarkOffset.x} ${brandLogoMarkOffset.y})`}
      >
        <path d={brandMarkPaths[0]} />
        <path d={brandMarkPaths[1]} />
      </g>
      <path fill="currentColor" d={brandWordmarkPath} />
    </svg>
  );
}
