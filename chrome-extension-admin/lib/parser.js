/**
 * Parse raw Shopee offer into structured format
 * Price: Shopee returns price × 100,000 → divide to get VNĐ
 */
const SHOPEE_MONEY_DIVISOR = 100000;

function parseCommission(value) {
  if (!value) return 0;
  return parseFloat(String(value).replace(',', '.').replace('%', '')) || 0;
}

function parseOffer(raw) {
  const detail = typeof raw.detail === 'string' ? JSON.parse(raw.detail) : (raw.detail || {});
  const campaign = raw.invitedCampaignOfferCard || null;
  const protection = raw.sellerCommissionProtectionInfo || null;
  const decreasing = raw.lowerSellerCommissionRateInfo || null;

  // Price parsing
  const priceMin = detail.price_min != null ? Math.round(detail.price_min / SHOPEE_MONEY_DIVISOR) : null;
  const priceMax = detail.price_max != null ? Math.round(detail.price_max / SHOPEE_MONEY_DIVISOR) : null;
  const priceOriginal = detail.price != null ? Math.round(detail.price / SHOPEE_MONEY_DIVISOR) : null;
  const currentPrice = priceMin || priceOriginal || 0;
  const discount = detail.raw_discount || detail.show_discount || 0;

  // Sales
  const soldPeriod = raw.sold || 0;
  const soldHistorical = detail.historical_sold || detail.sold || 0;
  const soldHistoricalText = detail.sold_text || null;

  // Rating
  const itemRating = detail.item_rating || {};
  const ratingCounts = itemRating.rating_count || [];

  // Shop info
  const shopLocation = detail.shop_location || detail.shopee_verified ? 'Verified' : null;

  // Features
  const tierVariations = detail.tier_variations || [];

  return {
    itemId: String(raw.itemId || detail.itemid || ''),
    shopId: String(raw.shopId || detail.shopid || ''),
    name: detail.name || '',
    brand: detail.brand || null,

    shop: {
      name: detail.shop_name || null,
      rating: detail.shop_rating || null,
      location: shopLocation,
      isOfficial: Boolean(detail.shopee_verified || detail.is_official_shop),
      isVerified: Boolean(detail.shopee_verified),
    },

    price: {
      current: currentPrice,
      min: priceMin,
      max: priceMax,
      original: priceOriginal,
      discount: discount,
    },

    sales: {
      period: soldPeriod,
      historical: soldHistorical,
      historicalText: soldHistoricalText,
    },

    commission: {
      seller: raw.sellerCommissionRate || null,
      default: raw.defaultCommissionRate || null,
      max: raw.maxCommissionRate || null,
      campaign: campaign ? {
        rate: campaign.shopCommissionRate || null,
        higher: Boolean(campaign.higherCommission),
      } : null,
      protected: protection ? {
        rate: protection.defaultCommissionRate || null,
        until: protection.protectionEndTime || null,
      } : null,
      decreasing: decreasing ? {
        to: decreasing.defaultCommissionRateDecreaseTo || null,
      } : null,
    },

    rating: {
      star: raw.ratingStar || itemRating.rating_star || null,
      total: ratingCounts.reduce((a, b) => a + b, 0) || 0,
      breakdown: ratingCounts,
      withImage: itemRating.rcount_with_image || 0,
      withText: itemRating.rcount_with_context || 0,
    },

    inventory: {
      stock: detail.stock || 0,
      variants: tierVariations.map(v => ({ name: v.name, options: v.options || [] })),
    },

    features: {
      isFreeSample: Boolean(raw.isFreeSample),
      isFlashSale: Boolean(detail.flash_sale || detail.upcoming_flash_sale),
      hasFreeShipping: Boolean(detail.show_free_shipping),
      hasVideo: Boolean(detail.video_info_list?.length > 0),
      hasCOD: Boolean(detail.cod_flag),
      voucher: detail.voucher_info || null,
      bundleDeal: detail.bundle_deal_info || null,
      addOnDeal: detail.add_on_deal_info || null,
    },

    meta: {
      image: detail.image ? `https://down-vn.img.susercontent.com/file/${detail.image}` : null,
      liked: detail.liked_count || 0,
      comments: detail.cmt_count || 0,
      createdAt: detail.ctime || null,
      ageInDays: detail.ctime ? Math.floor((Date.now() / 1000 - detail.ctime) / 86400) : null,
      category: detail.catid || null,
    },

    links: {
      product: raw.productLink || null,
      affiliate: raw.longLink || null,
    },

    // Keep raw for debugging
    _raw: raw,
  };
}

function parseOffers(rawOffers) {
  return rawOffers.map(parseOffer);
}

window.__parser = { parseOffer, parseOffers, parseCommission };
