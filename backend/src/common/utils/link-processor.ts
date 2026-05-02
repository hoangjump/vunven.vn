/**
 * Link Processor Utility
 *
 * Xử lý link trong nội dung social feed & chat:
 * - Link Shopee (*.shopee.*) → chuyển thành affiliate link VunVen
 * - Link khác → xóa, không cho phép
 *
 * Sử dụng phương pháp an_redir của Shopee (không cần API/cookies):
 * https://s.shopee.vn/an_redir?origin_link={encoded}&affiliate_id={id}&sub_id={sub1}-{sub2}
 */

const SHOPEE_AFFILIATE_ID = '17363110033';
const SHOPEE_SUBID1 = 'vunven';
const SHOPEE_SUBID2 = 'FB000';

/**
 * Regex to match URLs in text content
 * Matches http:// and https:// URLs
 */
const URL_REGEX = /https?:\/\/[^\s<>"'{}|\\^`\[\])(,]+/gi;

/**
 * Check if a URL belongs to Shopee
 */
function isShopeeUrl(url: string): boolean {
  try {
    const urlObj = new URL(url);
    return urlObj.hostname.includes('shopee');
  } catch {
    return false;
  }
}

/**
 * Check if a Shopee URL is already an affiliate link (has an_redir + affiliate_id)
 */
function isAlreadyAffiliateLink(url: string): boolean {
  return url.includes('an_redir') && url.includes('affiliate_id');
}

/**
 * Clean a Shopee URL by removing tracking parameters
 */
function cleanShopeeUrl(url: string): string {
  try {
    const urlObj = new URL(url);
    const paramsToRemove = [
      'mmp_pid',
      'uls_trackid',
      'utm_campaign',
      'utm_content',
      'utm_medium',
      'utm_source',
      'utm_term',
      'af_siteid',
      'af_sub_siteid',
      'af_click_lookback',
      'af_viewthrough_lookback',
      'c',
      'pid',
      'is_from_login',
      'af_reengagement_window',
      'is_retargeting',
      'deep_link_value',
      'af_web_dp',
      'sp_atk',
      'xptdk',
      'smtt',
      'publish_id',
      'source',
      'extraParams',
      'ref',
    ];
    paramsToRemove.forEach((param) => urlObj.searchParams.delete(param));
    return urlObj.toString();
  } catch {
    return url;
  }
}

/**
 * Convert a Shopee URL to a VunVen affiliate link using an_redir method
 *
 * Example:
 *   Input:  https://s.shopee.vn/8KkHPZyDxI
 *   Output: https://s.shopee.vn/an_redir?origin_link=https%3A%2F%2Fs.shopee.vn%2F8KkHPZyDxI&affiliate_id=17363110033&sub_id=vunven-FB000
 */
function convertToShopeeAffiliateLink(originalUrl: string): string {
  const cleanedUrl = cleanShopeeUrl(originalUrl);
  const encodedUrl = encodeURIComponent(cleanedUrl);
  return `https://s.shopee.vn/an_redir?origin_link=${encodedUrl}&affiliate_id=${SHOPEE_AFFILIATE_ID}&sub_id=${SHOPEE_SUBID1}-${SHOPEE_SUBID2}`;
}

/**
 * Process content links:
 * - Shopee links → convert to VunVen affiliate link
 * - Other links → strip (replace with placeholder)
 *
 * @param content - Raw text content from user
 * @returns Processed content with links handled
 */
export function processContentLinks(content: string): string {
  if (!content) return content;

  return content.replace(URL_REGEX, (url: string) => {
    if (isShopeeUrl(url)) {
      // Already an affiliate link → keep as-is
      if (isAlreadyAffiliateLink(url)) {
        return url;
      }
      // Convert to VunVen affiliate link
      return convertToShopeeAffiliateLink(url);
    }
    // Non-Shopee links → strip
    return '[link không được phép]';
  });
}

/**
 * Check if content contains any non-Shopee links
 * Useful for validation/warning before processing
 */
export function hasNonShopeeLinks(content: string): boolean {
  if (!content) return false;

  const urls = content.match(URL_REGEX);
  if (!urls) return false;

  return urls.some((url) => !isShopeeUrl(url));
}

/**
 * Extract all URLs from content
 */
export function extractUrls(content: string): string[] {
  if (!content) return [];
  return content.match(URL_REGEX) || [];
}
