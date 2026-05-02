// Coupon types from AccessTrade API
export interface Coupon {
  id: string;
  name: string;
  content: string;
  aff_link: string;
  link: string;
  image: string;
  merchant: string;
  domain: string;
  discount_percentage: number;
  discount_value: number;
  min_spend: number;
  max_value: number;
  start_time: string;
  end_time: string;
  time_left: string;
  remain: number;
  remain_true: boolean;
  is_hot: string;
  shop_id: number;
  coupons: {
    coupon_code: string;
    coupon_desc: string;
  }[];
  categories: {
    category_name: string;
    category_name_show: string;
  }[];
  keyword: string[];
}

export interface CouponResponse {
  count: number;
  data: Coupon[];
}
