import { describe, expect, it } from "vitest";

import { buttonClassName } from "@/shared/presentation/components/button-variants";

function classes(className: string): string[] {
  return className.split(/\s+/).filter(Boolean);
}

describe("buttonClassName", () => {
  it("includes the shared base styles and default primary styling", () => {
    const result = classes(buttonClassName());

    expect(result).toContain("inline-flex");
    expect(result).toContain("items-center");
    expect(result).toContain("justify-center");
    expect(result).toContain("rounded-md");
    expect(result).toContain("font-semibold");
    expect(result).toContain("focus-visible:ring-2");
    expect(result).toContain("focus-visible:ring-primary");
    expect(result).toContain("disabled:cursor-not-allowed");
    expect(result).toContain("disabled:opacity-60");
    expect(result).toContain("bg-primary");
    expect(result).toContain("text-on-primary");
    expect(result).toContain("hover:bg-on-primary-container");
    expect(result).not.toContain("w-full");
  });

  it("applies secondary preset styles", () => {
    const result = classes(buttonClassName({ variant: "secondary" }));

    expect(result).toContain("border");
    expect(result).toContain("border-outline-variant");
    expect(result).toContain("bg-surface-container");
    expect(result).toContain("text-on-surface");
    expect(result).toContain("hover:border-primary/50");
    expect(result).not.toContain("bg-primary");
  });

  it("applies active preset styles for selected states", () => {
    const result = classes(buttonClassName({ variant: "active" }));

    expect(result).toContain("bg-primary-container/50");
    expect(result).toContain("text-primary");
    expect(result).toContain("border-primary/25");
    expect(result).not.toContain("bg-primary");
  });

  it("applies small and medium sizes", () => {
    const small = classes(buttonClassName({ size: "sm" }));
    const medium = classes(buttonClassName({ size: "md" }));

    expect(small).toContain("px-4");
    expect(small).toContain("py-2");
    expect(small).not.toContain("px-6");
    expect(medium).toContain("px-6");
    expect(medium).toContain("py-2.5");
    expect(medium).not.toContain("px-4");
  });

  it("adds full-width styling only when requested", () => {
    expect(classes(buttonClassName({ fullWidth: true }))).toContain("w-full");
    expect(classes(buttonClassName({ fullWidth: false }))).not.toContain(
      "w-full",
    );
  });

  it("preserves non-conflicting caller extensions", () => {
    const result = classes(buttonClassName({ className: "mt-4 shadow-lg" }));

    expect(result).toContain("mt-4");
    expect(result).toContain("shadow-lg");
    expect(result).toContain("bg-primary");
    expect(result).toContain("rounded-md");
  });

  it("lets caller classes replace conflicting background, border, and hover utilities", () => {
    const backgroundOverrides = classes(
      buttonClassName({
        variant: "primary",
        className: "bg-error hover:bg-error/80 px-8",
      }),
    );
    const borderOverrides = classes(
      buttonClassName({
        variant: "secondary",
        className: "border-error hover:border-error",
      }),
    );

    expect(backgroundOverrides).toContain("bg-error");
    expect(backgroundOverrides).toContain("hover:bg-error/80");
    expect(backgroundOverrides).toContain("px-8");
    expect(backgroundOverrides).not.toContain("bg-primary");
    expect(backgroundOverrides).not.toContain("hover:bg-on-primary-container");
    expect(backgroundOverrides).not.toContain("px-6");

    expect(borderOverrides).toContain("border-error");
    expect(borderOverrides).toContain("hover:border-error");
    expect(borderOverrides).not.toContain("border-outline-variant");
    expect(borderOverrides).not.toContain("hover:border-primary/50");
  });
});
