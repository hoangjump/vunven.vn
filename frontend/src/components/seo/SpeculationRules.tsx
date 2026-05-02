/**
 * Speculation Rules API — prefetch/prerender navigation targets.
 * Progressive enhancement: unsupported browsers ignore the script tag.
 * @see https://developer.chrome.com/docs/web-platform/speculation-rules
 */
export default function SpeculationRules() {
  const rules = {
    prefetch: [
      {
        urls: ['/dashboard', '/merchants', '/transactions', '/laz', '/blog'],
        eagerness: 'moderate',
      },
      {
        where: {
          and: [
            { href_matches: '/*' },
            { not: { href_matches: '/logout' } },
            { not: { href_matches: '/api/*' } },
            { not: { href_matches: '/s/*' } },
            { not: { href_matches: '/partner-tool/*' } },
          ],
        },
        eagerness: 'moderate',
      },
    ],
    prerender: [
      {
        urls: ['/dashboard', '/merchants'],
        eagerness: 'moderate',
      },
    ],
  };

  return (
    <script
      type="speculationrules"
      dangerouslySetInnerHTML={{ __html: JSON.stringify(rules) }}
    />
  );
}
