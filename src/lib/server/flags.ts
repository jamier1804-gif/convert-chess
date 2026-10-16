import { env } from '$env/dynamic/private';
import { DEFAULT_FLAGS, parseFlag, type SiteFlags } from '$lib/flags';

export function levelsEnabled(): boolean {
  return parseFlag(env.LEVELS_ENABLED, DEFAULT_FLAGS.levels);
}

export function reportEnabled(): boolean {
  return parseFlag(env.REPORT_ENABLED, DEFAULT_FLAGS.report);
}

export function siteFlags(): SiteFlags {
  return { levels: levelsEnabled(), report: reportEnabled() };
}
