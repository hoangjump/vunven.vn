const url = 'https://shopee.vn/-i.37251700.580590480';

fetch(url, {
  headers: {
    'User-Agent': 'Mozilla/5.0 (compatible; Googlebot/2.1; +http://www.google.com/bot.html)',
  },
  redirect: 'follow',
})
  .then((r) => r.text())
  .then((html) => {
    // Try multiple og:image patterns
    const m1 = html.match(/og:image[^>]*content="([^"]+)"/);
    const m2 = html.match(/property="og:image"[^>]*content="([^"]+)"/);
    const m3 = html.match(/content="([^"]*susercontent[^"]*)"/);
    const m4 = html.match(/susercontent\.com\/file\/([\w-]+)/);

    console.log('Pattern 1 (og:image...content):', m1 ? m1[1] : 'NONE');
    console.log('Pattern 2 (property=og:image):', m2 ? m2[1] : 'NONE');
    console.log('Pattern 3 (susercontent content):', m3 ? m3[1] : 'NONE');
    console.log('Pattern 4 (susercontent hash):', m4 ? m4[1] : 'NONE');
    console.log('HTML length:', html.length);
    console.log('Has susercontent:', html.includes('susercontent'));

    // Show first 2000 chars
    console.log('\n--- HTML START ---');
    console.log(html.substring(0, 2000));
  })
  .catch((e) => console.log('Error:', e.message));
