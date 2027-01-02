import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

import { describe, expect, it } from "vitest";

import {
  brandLogoMarkOffset,
  brandLogoViewBox,
  brandMarkPaths,
  brandMarkViewBox,
  brandWordmarkPath,
} from "@/shared/presentation/components/brand-artwork";

const svgAssetPaths = [
  "../../../../../public/brand/spendy-logo.svg",
  "../../../../../public/brand/spendy-mark.svg",
  "../../../../../src/app/icon.svg",
] as const;

function readAsset(relativePath: string): string {
  return readFileSync(
    fileURLToPath(new URL(relativePath, import.meta.url)),
    "utf8",
  );
}

function findIds(svg: string): Set<string> {
  return new Set(
    [...svg.matchAll(/\bid="([^"]+)"/g)].map((match) => match[1]),
  );
}

function findLocalReferences(svg: string): string[] {
  return [...svg.matchAll(/url\(#([^)]+)\)/g)].map((match) => match[1]);
}

describe("brand artwork", () => {
  it("provides the isotipo paths and view boxes", () => {
    expect(brandMarkPaths).toHaveLength(2);
    for (const path of brandMarkPaths) {
      expect(path.startsWith("M")).toBe(true);
      expect(path.length).toBeGreaterThan(0);
    }

    expect(brandMarkViewBox.split(/\s+/).map(Number)).toEqual([0, 0, 315, 315]);
    expect(brandLogoViewBox.split(/\s+/).map(Number)).toEqual([
      259, 117, 1210, 340,
    ]);
    expect(brandLogoMarkOffset).toEqual({ x: 203, y: 113 });
    expect(brandWordmarkPath.startsWith("M")).toBe(true);
    expect(brandWordmarkPath.length).toBeGreaterThan(0);
  });

  it.each(svgAssetPaths)(
    "keeps %s self-contained with no unresolved local references",
    (relativePath) => {
      const svg = readAsset(relativePath);
      expect(svg).toContain("<svg");
      const ids = findIds(svg);

      for (const reference of findLocalReferences(svg)) {
        expect(ids.has(reference)).toBe(true);
      }
    },
  );
});
