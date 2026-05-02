/**
 * Shopee Product Parser
 * Converts raw Shopee API response into structured product objects
 */

// Price: Shopee stores as integer * 100,000
const pp = (p) => p ? parseInt(p) / 100000 : 0;
// Commission: "12,5%" → 12.5
const pc = (s) => s ? parseFloat(String(s).replace(',', '.').replace('%', '')) : 0;

function parseOffer(raw, index, keyword = '') {
  const o = raw;
  const d = o.batch_item_for_item_card_full || {};
  const ir = d.item_rating || {};

  return {
    keyword,
    rank: index + 1,
    itemId: o.item_id,
    shopId: d.shopid,
    name: d.name || '',
    brand: d.brand || '',
    image: d.image ? `https://down-vn.img.susercontent.com/file/${d.image}_tn` : null,
    categoryId: d.catid,
    shopName: d.shop_name || '',
    shopRating: d.shop_rating || 0,
    shopLocation: d.shop_location || '',
    isOfficial: d.is_official_shop || false,
    isVerified: d.shopee_verified || false,
    price: pp(d.price || d.price_min),
    priceOriginal: pp(d.price_before_discount),
    discount: d.raw_discount || 0,
    sold: d.sold || 0,
    soldText: d.sold_text || '0',
    historicalSold: d.historical_sold || 0,
    historicalSoldText: d.historical_sold_text || '0',
    stock: d.stock || 0,
    sellerHH: o.seller_commission_rate || '',
    sellerPct: pc(o.seller_commission_rate),
    defaultHH: o.default_commission_rate || '',
    maxHH: o.max_commission_rate || '',
    campaignHH: o.invited_campaign_offer_card?.shop_commission_rate || '',
    ratingStar: ir.rating_star || 0,
    ratingTotal: ir.rating_count?.[0] || 0,
    ratingImage: ir.rcount_with_image || 0,
    ratingText: ir.rcount_with_context || 0,
    hasVideo: (d.video_info_list?.length || 0) > 0,
    isFlashSale: d.is_on_flash_sale || false,
    freeShipping: d.show_free_shipping || false,
    cod: d.can_use_cod || false,
    isFreeSample: o.is_free_sample || false,
    voucher: d.voucher_info?.label || '',
    bundle: d.bundle_deal_info?.bundle_deal_label || '',
    addon: d.add_on_deal_info?.add_on_deal_label || '',
    variants: d.tier_variations?.filter(t => t.name)?.map(t => `${t.name}(${t.options?.length})`).join(', ') || '',
    liked: d.liked_count || 0,
    comments: d.cmt_count || 0,
    ageInDays: d.ctime ? Math.floor((Date.now() / 1000 - d.ctime) / 86400) : null,
    productLink: o.product_link || '',
    affLink: o.long_link || '',
    estRevenue: (d.sold || 0) * pp(d.price || d.price_min),
    estCommission: (d.sold || 0) * pp(d.price || d.price_min) * pc(o.seller_commission_rate) / 100,
  };
}

/**
 * Parse array of raw offers
 */
function parseOffers(rawList, keyword = '') {
  return rawList.map((item, i) => parseOffer(item, i, keyword));
}

/**
 * Export to CSV with BOM for Excel UTF-8
 */
function exportCSV(products, filename) {
  const HEADERS = [
    'keyword', 'stt', 'itemId', 'name', 'brand',
    'shop', 'shopRating', 'shopLocation', 'isOfficial', 'isVerified',
    'price', 'priceOriginal', 'discount',
    'sold', 'soldText', 'historicalSold', 'historicalSoldText', 'stock',
    'sellerHH', 'defaultHH', 'maxHH', 'campaignHH',
    'rating', 'totalReview', 'reviewImage', 'reviewText',
    'hasVideo', 'flashSale', 'freeShip', 'cod', 'voucher',
    'variants', 'liked', 'comments', 'category',
    'productLink', 'affLink',
  ];

  const esc = (v) => {
    const s = String(v ?? '');
    return s.includes(',') || s.includes('"') || s.includes('\n')
      ? `"${s.replace(/"/g, '""')}"`
      : s;
  };

  const rows = [HEADERS.join(',')];
  for (const p of products) {
    rows.push([
      esc(p.keyword), p.rank, p.itemId, esc(p.name), esc(p.brand),
      esc(p.shopName), p.shopRating, esc(p.shopLocation), p.isOfficial, p.isVerified,
      p.price, p.priceOriginal, p.discount,
      p.sold, esc(p.soldText), p.historicalSold, esc(p.historicalSoldText), p.stock,
      esc(p.sellerHH), esc(p.defaultHH), esc(p.maxHH), esc(p.campaignHH),
      p.ratingStar, p.ratingTotal, p.ratingImage, p.ratingText,
      p.hasVideo, p.isFlashSale, p.freeShipping, p.cod, esc(p.voucher),
      esc(p.variants), p.liked, p.comments, p.categoryId,
      esc(p.productLink), esc(p.affLink),
    ].join(','));
  }

  const bom = '\uFEFF';
  const blob = new Blob([bom + rows.join('\n')], { type: 'text/csv;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename || `vunven_partner_${Date.now()}.csv`;
  a.click();
  URL.revokeObjectURL(url);
}

/**
 * Compute analytics from parsed products
 */
function computeAnalytics(products) {
  if (!products.length) return null;

  const avg = (arr) => arr.length ? arr.reduce((a, b) => a + b, 0) / arr.length : 0;
  const prices = products.map(p => p.price).filter(p => p > 0);
  const ratings = products.map(p => p.ratingStar).filter(r => r > 0);
  const commissions = products.map(p => p.sellerPct).filter(c => c > 0);

  // Commission distribution
  const commBuckets = { '0-5%': 0, '5-10%': 0, '10-15%': 0, '15-20%': 0, '20%+': 0 };
  products.forEach(p => {
    const c = p.sellerPct;
    if (c <= 5) commBuckets['0-5%']++;
    else if (c <= 10) commBuckets['5-10%']++;
    else if (c <= 15) commBuckets['10-15%']++;
    else if (c <= 20) commBuckets['15-20%']++;
    else commBuckets['20%+']++;
  });

  // Price distribution
  const priceBuckets = {};
  products.forEach(p => {
    let label;
    if (p.price < 50000) label = '< 50k';
    else if (p.price < 100000) label = '50k-100k';
    else if (p.price < 200000) label = '100k-200k';
    else if (p.price < 500000) label = '200k-500k';
    else if (p.price < 1000000) label = '500k-1M';
    else label = '> 1M';
    priceBuckets[label] = (priceBuckets[label] || 0) + 1;
  });

  // Top shops by product count
  const shopCount = {};
  products.forEach(p => {
    if (p.shopName) shopCount[p.shopName] = (shopCount[p.shopName] || 0) + 1;
  });
  const topShops = Object.entries(shopCount)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 10)
    .map(([name, count]) => ({ name, count }));

  // Top by sold
  const topSold = [...products].sort((a, b) => b.sold - a.sold).slice(0, 10);
  // Top by commission
  const topComm = [...products].sort((a, b) => b.sellerPct - a.sellerPct).slice(0, 10);
  // Top by estimated revenue
  const topRevenue = [...products].sort((a, b) => b.estRevenue - a.estRevenue).slice(0, 10);

  // Location distribution
  const locCount = {};
  products.forEach(p => {
    const loc = p.shopLocation || 'N/A';
    locCount[loc] = (locCount[loc] || 0) + 1;
  });
  const topLocations = Object.entries(locCount)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 10)
    .map(([name, count]) => ({ name, count }));

  // Feature counts
  const features = {
    official: products.filter(p => p.isOfficial).length,
    flashSale: products.filter(p => p.isFlashSale).length,
    hasVideo: products.filter(p => p.hasVideo).length,
    freeShip: products.filter(p => p.freeShipping).length,
    voucher: products.filter(p => p.voucher).length,
  };

  return {
    total: products.length,
    avgPrice: Math.round(avg(prices)),
    avgRating: parseFloat(avg(ratings).toFixed(2)),
    avgCommission: parseFloat(avg(commissions).toFixed(2)),
    totalSold: products.reduce((s, p) => s + p.sold, 0),
    commBuckets,
    priceBuckets,
    topShops,
    topSold,
    topComm,
    topRevenue,
    topLocations,
    features,
  };
}

// Expose globally for content script
window.__TVP_PARSER__ = { parseOffer, parseOffers, exportCSV, computeAnalytics };
