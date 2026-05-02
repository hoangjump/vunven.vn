import * as crypto from 'crypto';

/**
 * Base62 character set for URL-safe short codes
 * Contains: a-z, A-Z, 0-9 (62 characters total)
 */
const BASE62_CHARS =
  'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';

/**
 * Default length for generated short codes
 */
const DEFAULT_SHORT_CODE_LENGTH = 7;

/**
 * Generate a random Base62 short code
 *
 * @param length - Length of the short code (default: 7)
 * @returns Random Base62 encoded string
 *
 * @example
 * generateShortCode() // Returns something like "aB3xY7z"
 * generateShortCode(10) // Returns 10-character code
 */
export function generateShortCode(
  length: number = DEFAULT_SHORT_CODE_LENGTH,
): string {
  const randomBytes = crypto.randomBytes(length);
  let shortCode = '';

  for (let i = 0; i < length; i++) {
    // Use modulo to map random byte (0-255) to Base62 index (0-61)
    const index = randomBytes[i] % BASE62_CHARS.length;
    shortCode += BASE62_CHARS[index];
  }

  return shortCode;
}

/**
 * Encode a number to Base62 string
 * Useful for converting database IDs to short codes
 *
 * @param num - Number to encode
 * @returns Base62 encoded string
 *
 * @example
 * encodeBase62(12345) // Returns "dnh"
 */
export function encodeBase62(num: number): string {
  if (num === 0) return BASE62_CHARS[0];

  let encoded = '';
  let n = num;

  while (n > 0) {
    encoded = BASE62_CHARS[n % 62] + encoded;
    n = Math.floor(n / 62);
  }

  return encoded;
}

/**
 * Decode a Base62 string back to number
 *
 * @param str - Base62 encoded string
 * @returns Decoded number
 *
 * @example
 * decodeBase62("dnh") // Returns 12345
 */
export function decodeBase62(str: string): number {
  let decoded = 0;

  for (let i = 0; i < str.length; i++) {
    const char = str[i];
    const index = BASE62_CHARS.indexOf(char);

    if (index === -1) {
      throw new Error(`Invalid Base62 character: ${char}`);
    }

    decoded = decoded * 62 + index;
  }

  return decoded;
}

/**
 * Validate if a string is a valid Base62 encoded string
 *
 * @param str - String to validate
 * @returns true if valid Base62, false otherwise
 *
 * @example
 * isValidBase62("aB3xY7z") // Returns true
 * isValidBase62("hello-world") // Returns false (contains hyphen)
 */
export function isValidBase62(str: string): boolean {
  if (!str || str.length === 0) return false;

  for (const char of str) {
    if (!BASE62_CHARS.includes(char)) {
      return false;
    }
  }

  return true;
}

/**
 * Generate a unique short code with collision check callback
 *
 * @param checkExists - Async function to check if code already exists
 * @param maxAttempts - Maximum attempts before throwing error
 * @returns Unique short code
 *
 * @example
 * const code = await generateUniqueShortCode(
 *   async (code) => await repository.existsByShortCode(code)
 * );
 */
export async function generateUniqueShortCode(
  checkExists: (code: string) => Promise<boolean>,
  maxAttempts: number = 10,
): Promise<string> {
  for (let attempt = 0; attempt < maxAttempts; attempt++) {
    const code = generateShortCode();
    const exists = await checkExists(code);

    if (!exists) {
      return code;
    }
  }

  throw new Error(
    `Failed to generate unique short code after ${maxAttempts} attempts`,
  );
}
