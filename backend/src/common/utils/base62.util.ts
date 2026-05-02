/**
 * Base62 utility for generating short codes
 * Characters: a-z, A-Z, 0-9 (62 characters)
 */

const BASE62_CHARS =
  'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';

/**
 * Generate a random Base62 string
 * @param length - Length of the string (default: 7)
 * @returns Random Base62 string
 */
export function generateBase62(length = 7): string {
  let result = '';
  const charactersLength = BASE62_CHARS.length;

  for (let i = 0; i < length; i++) {
    result += BASE62_CHARS.charAt(Math.floor(Math.random() * charactersLength));
  }

  return result;
}

/**
 * Encode a number to Base62
 * @param num - Number to encode
 * @returns Base62 encoded string
 */
export function encodeBase62(num: number): string {
  if (num === 0) return BASE62_CHARS[0];

  let result = '';
  const base = BASE62_CHARS.length;

  while (num > 0) {
    result = BASE62_CHARS[num % base] + result;
    num = Math.floor(num / base);
  }

  return result;
}

/**
 * Decode a Base62 string to number
 * @param str - Base62 string to decode
 * @returns Decoded number
 */
export function decodeBase62(str: string): number {
  let result = 0;
  const base = BASE62_CHARS.length;

  for (let i = 0; i < str.length; i++) {
    result = result * base + BASE62_CHARS.indexOf(str[i]);
  }

  return result;
}

/**
 * Generate a unique short code with timestamp component
 * @param length - Total length of the code
 * @returns Unique short code
 */
export function generateUniqueShortCode(length = 7): string {
  // Use timestamp for uniqueness + random chars
  const timestamp = Date.now();
  const timestampBase62 = encodeBase62(timestamp);

  // Take last 3 chars of timestamp encoding
  const timestampPart = timestampBase62.slice(-3);

  // Generate random part for remaining length
  const randomLength = Math.max(length - 3, 4);
  const randomPart = generateBase62(randomLength);

  return (timestampPart + randomPart).slice(0, length);
}
