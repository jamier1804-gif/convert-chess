export const DEFAULT_PROFILE_NAME = 'Chess Player';
export const MAX_PROFILE_NAME_LENGTH = 24;

export type ProfileNameResult =
  | { ok: true; value: string }
  | { ok: false; error: string };

// Keep this focused on terms that are unambiguously unsuitable for a public
// chess profile. Context-heavy words create needless false positives and are
// better handled by reports/admin review than a blunt automated list.
const BLOCKED_TERMS = [
  'bitch', 'chink', 'cunt', 'dick', 'fag', 'faggot', 'fuck', 'hitler',
  'kike', 'nazi', 'nigga', 'nigger', 'penis', 'pussy', 'rape', 'rapist',
  'retard', 'shit', 'slut', 'spic', 'tranny', 'wetback', 'whore',
] as const;

const LEET_SUBSTITUTIONS: Record<string, string> = {
  '0': 'o', '1': 'i', '3': 'e', '4': 'a', '5': 's', '7': 't',
  '@': 'a', '$': 's', '!': 'i', '|': 'i',
};

function skeleton(value: string): string {
  return value
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[013457@$!|]/g, (char) => LEET_SUBSTITUTIONS[char] ?? char)
    .replace(/(.)\1+/g, '$1')
    .replace(/[^a-z]/g, '');
}

const BLOCKED_SKELETONS = new Set(BLOCKED_TERMS.map(skeleton));
const BLOCKED_WITH_SUFFIX = new RegExp(
  `^(?:${[...BLOCKED_SKELETONS].join('|')})(?:s|er|ers|ing|ed|head|face|you|off|boy|girl|lover)?$`,
);

function containsBlockedTerm(value: string): boolean {
  const words = value
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .split(/[^\p{L}\p{N}@$!|]+/u)
    .filter(Boolean);

  // Check each word, then the joined form to catch separators inserted
  // between every character. Exact/suffix matches avoid substring false
  // positives in otherwise innocent names.
  return [...words, words.join('')].some((word) => {
    const candidate = skeleton(word);
    return BLOCKED_SKELETONS.has(candidate) || BLOCKED_WITH_SUFFIX.test(candidate);
  });
}

export function validateProfileName(input: unknown): ProfileNameResult {
  if (typeof input !== 'string') return { ok: false, error: 'Enter a display name.' };

  const value = input.normalize('NFKC').replace(/\s+/g, ' ').trim();
  if (!value) return { ok: false, error: 'Enter a display name.' };
  if ([...value].length > MAX_PROFILE_NAME_LENGTH) {
    return { ok: false, error: `Use ${MAX_PROFILE_NAME_LENGTH} characters or fewer.` };
  }
  if (/[\u0000-\u001f\u007f]/.test(value)) {
    return { ok: false, error: 'That display name contains unsupported characters.' };
  }
  if (containsBlockedTerm(value)) {
    return { ok: false, error: 'Choose a different display name.' };
  }

  return { ok: true, value };
}

// Public reads also pass through the policy so a legacy row created before
// enforcement never leaks onto profiles or leaderboards.
export function safePublicProfileName(input: unknown): string {
  const result = validateProfileName(input);
  return result.ok ? result.value : DEFAULT_PROFILE_NAME;
}
