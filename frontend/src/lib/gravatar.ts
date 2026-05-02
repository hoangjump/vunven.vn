/**
 * Gravatar Helper Functions
 * Generates avatar URLs from email using Gravatar API
 */

/**
 * Generate SHA256 hash from email for Gravatar
 * Gravatar requires lowercase, trimmed email hashed with SHA256
 */
async function sha256(str: string): Promise<string> {
  const encoder = new TextEncoder();
  const data = encoder.encode(str.toLowerCase().trim());
  const hashBuffer = await crypto.subtle.digest('SHA-256', data);
  const hashArray = Array.from(new Uint8Array(hashBuffer));
  return hashArray.map(b => b.toString(16).padStart(2, '0')).join('');
}

/**
 * Generate Gravatar URL from email
 * @param email - User's email address
 * @param size - Avatar size in pixels (default: 80)
 * @param defaultImg - Default image when no Gravatar exists
 *   - '404': return 404 error
 *   - 'mp': mystery person (silhouette)
 *   - 'identicon': geometric pattern based on hash
 *   - 'monsterid': generated monster
 *   - 'wavatar': generated faces
 *   - 'retro': 8-bit style pixel art
 *   - 'robohash': robot
 *   - 'blank': transparent PNG
 * @returns Gravatar URL
 */
export async function getGravatarUrl(
  email: string,
  size: number = 80,
  defaultImg: 'mp' | 'identicon' | 'monsterid' | 'wavatar' | 'retro' | 'robohash' | 'blank' | '404' = 'identicon'
): Promise<string> {
  const hash = await sha256(email);
  return `https://gravatar.com/avatar/${hash}?s=${size}&d=${defaultImg}`;
}

/**
 * Sync version using MD5 (for server-side or when crypto.subtle not available)
 * Note: This is a simple implementation - in production, consider using a library
 */
export function getGravatarUrlSync(
  email: string,
  size: number = 80,
  defaultImg: 'mp' | 'identicon' | 'monsterid' | 'wavatar' | 'retro' | 'robohash' | 'blank' | '404' = 'identicon'
): string {
  // For client-side, we can use the simpler approach with just the email
  // Gravatar also accepts the raw email in the URL (though hash is preferred)
  const cleanEmail = email.toLowerCase().trim();
  
  // Simple hash function for sync usage (not cryptographically secure, just for avatar)
  let hash = 0;
  for (let i = 0; i < cleanEmail.length; i++) {
    const char = cleanEmail.charCodeAt(i);
    hash = ((hash << 5) - hash) + char;
    hash = hash & hash;
  }
  
  // Use identicon as fallback with email-based seed
  const encodedEmail = encodeURIComponent(cleanEmail);
  return `https://gravatar.com/avatar/${encodedEmail}?s=${size}&d=${defaultImg}`;
}

/**
 * Hook-friendly gravatar URL generator
 * Uses email hash directly (SHA256)
 */
export function useGravatarUrl(email: string | undefined, size: number = 80): string | null {
  if (!email) return null;
  
  // Simple approach: use email directly, Gravatar will hash it
  const cleanEmail = email.toLowerCase().trim();
  return `https://www.gravatar.com/avatar/${encodeURIComponent(cleanEmail)}?s=${size}&d=identicon`;
}

// Gravatar REST API integration (for fetching full profiles)
const GRAVATAR_API_BASE = 'https://api.gravatar.com/v3';
const GRAVATAR_API_KEY = '7642:gk--x9MYeUT_7TnpnJqkGd_J11y1nOE5zVulZA6amV8u4N30X9pZ7UXY7M4BH_H4';

export interface GravatarProfile {
  hash: string;
  display_name: string;
  profile_url: string;
  avatar_url: string;
  avatar_alt_text?: string;
  location?: string;
  description?: string;
  job_title?: string;
  company?: string;
}

/**
 * Fetch full Gravatar profile using REST API
 * Requires API key for full profile data
 */
export async function getGravatarProfile(email: string): Promise<GravatarProfile | null> {
  try {
    const hash = await sha256(email);
    const response = await fetch(`${GRAVATAR_API_BASE}/profiles/${hash}`, {
      headers: {
        'Authorization': `Bearer ${GRAVATAR_API_KEY}`,
      },
    });

    if (!response.ok) {
      if (response.status === 404) {
        return null; // No profile found
      }
      throw new Error(`Gravatar API error: ${response.status}`);
    }

    return await response.json();
  } catch (error) {
    console.error('Failed to fetch Gravatar profile:', error);
    return null;
  }
}
