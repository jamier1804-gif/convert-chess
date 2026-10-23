/** The homepage "whole path" view a rating-test taker lands on: every tier's lesson cards, anchored to theirs. */
export const PATH_PARAM = 'path';
export function journeyPathHref(tier: number | null): string {
  return tier ? `/?${PATH_PARAM}=1#chapter-${tier}` : `/?${PATH_PARAM}=1`;
}
export function isPathView(search: string): boolean {
  return new URLSearchParams(search).get(PATH_PARAM) === '1';
}
