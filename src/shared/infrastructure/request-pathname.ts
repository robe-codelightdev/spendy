export const REQUEST_PATHNAME_HEADER = "x-pathname";

type RequestPathnameSource = {
  pathname: string;
  search: string;
};

export function buildRequestPathname(source: RequestPathnameSource): string {
  return `${source.pathname}${source.search}`;
}
