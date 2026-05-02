/**
 * Cloudflare Worker for Image CDN
 * 
 * This worker serves images from R2 with:
 * - Automatic format negotiation (WebP/AVIF based on Accept header)
 * - Cache optimization
 * - On-the-fly resizing (optional)
 * 
 * Deploy to Cloudflare Workers and bind to R2 bucket
 * 
 * Setup:
 * 1. Create a Worker in Cloudflare Dashboard
 * 2. Bind R2 bucket as "BUCKET" 
 * 3. Set custom domain (cdn.vunven.vn)
 * 4. Deploy this code
 */

export interface Env {
  BUCKET: R2Bucket;
}

// Cache settings
const CACHE_TTL = 31536000; // 1 year
const STALE_TTL = 86400; // 1 day stale-while-revalidate

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url);
    let path = url.pathname.slice(1); // Remove leading /

    // Skip empty path
    if (!path) {
      return new Response('VunVen CDN', { status: 200 });
    }

    // Handle health check
    if (path === 'health') {
      return new Response('OK', { status: 200 });
    }

    // Parse Accept header for format negotiation
    const accept = request.headers.get('Accept') || '';
    const supportsAvif = accept.includes('image/avif');
    const supportsWebp = accept.includes('image/webp');

    // Try to get the best format available
    let object: R2ObjectBody | null = null;
    let contentType = 'image/jpeg';
    let tried: string[] = [];

    // If requesting a specific format, use it
    const ext = path.split('.').pop()?.toLowerCase();

    // Non-image files (games, fonts, etc.) — serve directly, no format negotiation
    const imageExts = ['jpg', 'jpeg', 'png', 'gif', 'webp', 'avif'];
    const isImage = ext && imageExts.includes(ext);

    if (ext && !isImage) {
      // Direct serve for non-image files (HTML, JS, CSS, WASM, audio, etc.)
      object = await env.BUCKET.get(path);
      if (object) {
        contentType = object.httpMetadata?.contentType || getContentType(ext);
      }
    } else if (ext && isImage) {
      // Direct request for specific format
      object = await env.BUCKET.get(path);
      
      if (object) {
        contentType = getContentType(ext);
      }
    } else {
      // Try format negotiation
      const basePath = path.replace(/\.[^/.]+$/, '');

      // 1. Try AVIF if supported
      if (supportsAvif) {
        const avifPath = `${basePath}.avif`;
        object = await env.BUCKET.get(avifPath);
        if (object) {
          contentType = 'image/avif';
          tried.push(avifPath);
        }
      }

      // 2. Try WebP if supported and AVIF not found
      if (!object && supportsWebp) {
        const webpPath = `${basePath}.webp`;
        object = await env.BUCKET.get(webpPath);
        if (object) {
          contentType = 'image/webp';
          tried.push(webpPath);
        }
      }

      // 3. Try original path
      if (!object) {
        object = await env.BUCKET.get(path);
        if (object) {
          contentType = object.httpMetadata?.contentType || getContentType(ext || 'jpg');
        }
        tried.push(path);
      }

      // 4. Try common extensions
      if (!object) {
        for (const tryExt of ['webp', 'jpg', 'jpeg', 'png']) {
          const tryPath = `${basePath}.${tryExt}`;
          object = await env.BUCKET.get(tryPath);
          if (object) {
            contentType = getContentType(tryExt);
            break;
          }
          tried.push(tryPath);
        }
      }
    }

    // 404 if not found
    if (!object) {
      return new Response(`Image not found. Tried: ${tried.join(', ')}`, {
        status: 404,
        headers: {
          'Content-Type': 'text/plain',
        },
      });
    }

    // Build response headers
    const headers = new Headers();
    headers.set('Content-Type', contentType);
    headers.set('Cache-Control', `public, max-age=${CACHE_TTL}, stale-while-revalidate=${STALE_TTL}`);
    headers.set('Vary', 'Accept'); // Important for format negotiation
    headers.set('X-Content-Type-Options', 'nosniff');
    
    // CORS for game files (loaded in iframe from events.vunven.vn)
    if (path.startsWith('games/')) {
      headers.set('Access-Control-Allow-Origin', '*');
      headers.set('Access-Control-Allow-Methods', 'GET, HEAD, OPTIONS');
    }
    
    // Add ETag for caching
    if (object.etag) {
      headers.set('ETag', object.etag);
    }

    // Check If-None-Match for 304 response
    const ifNoneMatch = request.headers.get('If-None-Match');
    if (ifNoneMatch && object.etag && ifNoneMatch === object.etag) {
      return new Response(null, { status: 304, headers });
    }

    // Return the image
    return new Response(object.body, {
      status: 200,
      headers,
    });
  },
};

function getContentType(ext: string): string {
  const types: Record<string, string> = {
    // Images
    jpg: 'image/jpeg',
    jpeg: 'image/jpeg',
    png: 'image/png',
    gif: 'image/gif',
    webp: 'image/webp',
    avif: 'image/avif',
    svg: 'image/svg+xml',
    ico: 'image/x-icon',
    // Game files (HTML5 games)
    html: 'text/html; charset=utf-8',
    htm: 'text/html; charset=utf-8',
    js: 'application/javascript; charset=utf-8',
    mjs: 'application/javascript; charset=utf-8',
    css: 'text/css; charset=utf-8',
    json: 'application/json; charset=utf-8',
    wasm: 'application/wasm',
    // Audio/Video (game assets)
    mp3: 'audio/mpeg',
    ogg: 'audio/ogg',
    wav: 'audio/wav',
    mp4: 'video/mp4',
    webm: 'video/webm',
    // Fonts
    woff: 'font/woff',
    woff2: 'font/woff2',
    ttf: 'font/ttf',
    // Other
    xml: 'application/xml',
    txt: 'text/plain',
    zip: 'application/zip',
  };
  return types[ext] || 'application/octet-stream';
}
