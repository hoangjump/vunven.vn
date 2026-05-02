// Test with the actual product URL
const url = 'https://shopee.vn/-PHI%C3%8AN-B%E1%BA%A2N-N%C3%82NG-TONE-Kem-ch%E1%BB%91ng-n%E1%BA%AFng-n%C3%A2ng-tone-cho-da-d%E1%BA%A7u-La-Roche-Posay-Anthelios-XL-SPF50-PA-50ml-i.37251700.580590480';

fetch(url, {
  headers: {
    'User-Agent': 'Mozilla/5.0 (compatible; Googlebot/2.1; +http://www.google.com/bot.html)',
  },
  redirect: 'follow',
})
  .then((r) => r.text())
  .then((html) => {
    const m1 = html.match(/og:image[^>]*content="([^"]+)"/);
    const m2 = html.match(/content="([^"]*susercontent[^"]*)"/);
    console.log('og:image:', m1 ? m1[1] : 'NONE');
    console.log('susercontent:', m2 ? m2[1] : 'NONE');
    console.log('HTML length:', html.length);
    console.log('Title:', html.match(/<title>([^<]+)/)?.[1] || 'NO TITLE');
  })
  .catch((e) => console.log('Error:', e.message));
