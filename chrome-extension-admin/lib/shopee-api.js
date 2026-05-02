/**
 * Shopee Affiliate GraphQL API
 * Runs in MAIN world (page context) — has access to Shopee cookies
 */

const LEADERBOARD_QUERY = `query GetLeaderboardListQuery($categoryId: Long, $channel: LeaderboardChannel, $leaderboardType: LeaderboardType, $page: PaginationArgs, $price: FilterRange, $timeWindowFilter: LeaderboardTimeWindowFilter, $trace: String) {
  getLeaderboardList(categoryId: $categoryId, channel: $channel, leaderboardType: $leaderboardType, page: $page, price: $price, timeWindowFilter: $timeWindowFilter, trace: $trace) {
    offers {
      amsPeriodEndTime
      brandCommissionStatus
      defaultCommissionRate
      detail
      invitedCampaignOfferCard { campaignStatus commissionId freeSample higherCommission periodStartTime shopCommissionRate shopId uiType }
      isFreeSample
      isSellerInvited
      itemId
      longLink
      lowerSellerCommissionRateInfo { commissionId commissionVersion defaultCommissionRateDecreaseTo effectiveStartTime }
      maxCommissionRate
      offerCardType
      productLink
      ratingStar
      sellerCommissionId
      sellerCommissionProtectionInfo { commissionId commissionVersion defaultCommissionRate protectionEndTime }
      sellerCommissionRate
      sellerCommissionVersion
      shopId
      sold
      trace
    }
    page { hasMore limit offset totalCount }
    trace
  }
}`;

const CATEGORY_QUERY = `query GetLeaderboardCategoryListQuery($lang: String) {
  getLeaderboardCategoryList(lang: $lang) { feCatId image l1BeCatId name }
}`;

const SHOPEE_ENUMS = {
  leaderboardType: {
    BestSelling: 'LeaderboardBestSelling',
    Trending: 'LeaderboardTrending',
  },
  timeWindow: {
    Daily: 'LeaderBoardTimeWindowDaily',
    '7Day': 'LeaderBoardTimeWindow7Day',
    '30Day': 'LeaderBoardTimeWindow30Day',
  },
  channel: {
    All: 'LeaderboardChannelAll',
    Live: 'LeaderboardChannelShopeeLive',
    Video: 'LeaderboardChannelVideo',
    Social: 'LeaderboardChannelSocialMedia',
  },
};

async function fetchLeaderboardPage(params) {
  const { leaderboardType, timeWindow, channel, categoryId, offset = 0, limit = 20 } = params;
  const variables = {
    leaderboardType: SHOPEE_ENUMS.leaderboardType[leaderboardType] || leaderboardType,
    timeWindowFilter: SHOPEE_ENUMS.timeWindow[timeWindow] || timeWindow,
    channel: SHOPEE_ENUMS.channel[channel] || SHOPEE_ENUMS.channel.All,
    page: { offset, limit },
  };
  // categoryId: "0" for all, or specific id as string — Shopee requires this
  variables.categoryId = (categoryId && categoryId !== '0') ? String(categoryId) : '0';

  const res = await fetch('/api/v3/gql/?q=getLeaderboardList', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    credentials: 'include',
    body: JSON.stringify({ query: LEADERBOARD_QUERY, variables }),
  });
  if (!res.ok) throw new Error(`Shopee API error: ${res.status}`);
  const json = await res.json();
  return json.data?.getLeaderboardList || { offers: [], page: {} };
}

async function fetchAllLeaderboard(params, onProgress) {
  const allOffers = [];
  let offset = 0;
  const limit = 20;
  let pageNum = 1;
  let hasMore = true;

  while (hasMore && offset < 100) {
    if (onProgress) onProgress({ status: 'fetching', page: pageNum, offset, total: allOffers.length });
    const result = await fetchLeaderboardPage({ ...params, offset, limit });
    allOffers.push(...(result.offers || []));
    hasMore = result.page?.hasMore === true;
    offset += limit;
    pageNum++;
    if (hasMore) await new Promise(r => setTimeout(r, 800));
  }
  if (onProgress) onProgress({ status: 'done', total: allOffers.length });
  return allOffers;
}

async function fetchCategories() {
  const res = await fetch('/api/v3/gql/?q=getLeaderboardCategoryList', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    credentials: 'include',
    body: JSON.stringify({ query: CATEGORY_QUERY, variables: { lang: 'vi' } }),
  });
  if (!res.ok) throw new Error(`Categories API error: ${res.status}`);
  const json = await res.json();
  return json.data?.getLeaderboardCategoryList || [];
}

// Expose + listen for calls from content.js (ISOLATED world)
window.__shopeeApi = { fetchAllLeaderboard, fetchCategories, SHOPEE_ENUMS };

window.addEventListener('message', async (e) => {
  if (!e.data?.__tvCall) return;
  const { id, fn, args } = e.data;
  try {
    let result;
    if (fn === 'fetchAllLeaderboard') {
      result = await fetchAllLeaderboard(args[0], (progress) => {
        window.postMessage({ __tvProgress: true, id, progress }, '*');
      });
    } else if (fn === 'fetchCategories') {
      result = await fetchCategories();
    }
    window.postMessage({ __tvResult: true, id, data: result }, '*');
  } catch (err) {
    window.postMessage({ __tvResult: true, id, error: err.message }, '*');
  }
});
