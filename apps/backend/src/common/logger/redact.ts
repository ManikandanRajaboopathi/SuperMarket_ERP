/**
 * Secret redaction helpers (C6).
 *
 * Used by the JSON logger and the global exception filter so that no environment
 * value, database URL, credential, authorization header or cookie can reach stdout
 * or an HTTP response.
 */

const SECRET_KEY_PATTERN =
  /password|passwd|pwd|secret|token|authorization|auth|api[-_]?key|apikey|connection[-_]?string|database[-_]?url|dburl|jwt|private[-_]?key|cookie|session|credential/i;

const REDACTED = '[redacted]';

const CREDENTIAL_BEARINGS: Array<[RegExp, string]> = [
  // scheme://user:password@host  ->  scheme://[redacted]@
  [
    /(postgres(?:ql)?|mysql|mongodb(?:\+srv)?|redis|amqp|rediss|mongodb+srv):\/\/[^\s@/]+:[^\s@/]*@/gi,
    '$1://' + REDACTED + '@',
  ],
  // Bearer / Basic tokens
  [/\b(Bearer|Basic)\s+[A-Za-z0-9._~+/=-]+/gi, '$1 ' + REDACTED],
  // API keys carried in query strings (e.g. ?key=...)
  [
    /([?&](?:key|api[-_]?key|apikey|access[-_]?token|token|password|secret|client[-_]?secret)=)[^&\s]+/gi,
    '$1' + REDACTED,
  ],
  // Google/Gemini style header-free key pairs inside URLs
  [/(x-goog-api-key["']?\s*[:=]\s*["']?)[^"',\s]+/gi, '$1' + REDACTED],
];

/** Scrub credential-shaped substrings out of free-form text. */
export function redactText(input: string): string {
  let output = input;
  for (const [pattern, replacement] of CREDENTIAL_BEARINGS) {
    output = output.replace(pattern, replacement);
  }
  return output;
}

function isSecretKey(key: string): boolean {
  return SECRET_KEY_PATTERN.test(key);
}

/**
 * Deep-copy a value, replacing secret-looking keys and credential-shaped strings.
 * Bounded depth, cycle safe, never throws.
 */
export function redactValue(value: unknown, depth = 0, seen = new WeakSet<object>()): unknown {
  if (value === null || value === undefined) {
    return value;
  }
  if (depth > 8) {
    return '[truncated]';
  }
  if (typeof value === 'string') {
    return redactText(value);
  }
  if (typeof value === 'number' || typeof value === 'boolean' || typeof value === 'bigint') {
    return value;
  }
  if (typeof value === 'function') {
    return '[function]';
  }
  if (typeof value === 'symbol') {
    return value.toString();
  }
  if (value instanceof Error) {
    return redactError(value);
  }
  if (value instanceof Date) {
    return value.toISOString();
  }
  if (typeof value === 'object') {
    const object = value as object;
    if (seen.has(object)) {
      return '[circular]';
    }
    seen.add(object);
    if (Array.isArray(value)) {
      return value.map((item) => redactValue(item, depth + 1, seen));
    }
    if (Buffer.isBuffer(value)) {
      return `[buffer ${value.length}b]`;
    }
    const output: Record<string, unknown> = {};
    for (const [key, item] of Object.entries(value as Record<string, unknown>)) {
      output[key] = isSecretKey(key) ? REDACTED : redactValue(item, depth + 1, seen);
    }
    return output;
  }
  return String(value);
}

export interface SanitisedError {
  readonly name: string;
  readonly message: string;
}

/**
 * Reduce an error to a safe, printable shape. Stack frames are dropped entirely:
 * a stack can carry connection material, and no caller needs one to act on a
 * sanitised log line.
 */
export function redactError(error: unknown): SanitisedError {
  if (error instanceof Error) {
    return { name: error.name, message: redactText(error.message) };
  }
  return { name: 'UnknownError', message: redactText(String(error)) };
}
