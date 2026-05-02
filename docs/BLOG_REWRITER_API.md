# 📝 Blog Rewriter API — Tự động đăng bài viết lên vunven.vn

## Endpoint

```
POST https://api.vunven.vn/api/v1/blog/create
```

## Authentication

Sử dụng **1 trong 2 cách**:

```
X-API-Key: <BLOG_API_KEY>
```

hoặc:

```
Authorization: Bearer <BLOG_API_KEY>
```

> **Env variable:** `BLOG_API_KEY` (trên server backend)
> Fallback: `PUBLIC_API_KEYS` (comma-separated)
> Dev default: `vunven-blog-api-key-2026`

---

## Request Body

```json
{
  "title": "Top 9 Quà Tặng 8/3 Ý Nghĩa 2025",
  "content": "<h1>Tiêu đề</h1><p>HTML content...</p>",
  "content_markdown": "# Tiêu đề\n\nMarkdown content...",
  "seo_title": "Top 9 Quà Tặng 8/3 Ý Nghĩa 2025 | Hoàn Tiền 20%",
  "seo_description": "Khám phá 9 món quà 8/3 đặc biệt cho mẹ...",
  "excerpt": "Đoạn trích ngắn hấp dẫn cho listing/card",
  "slug": "top-9-mon-qua-tang-8-3-dac-biet",
  "category": "Mẹo mua sắm",
  "tags": ["quà tặng 8/3", "món quà 8/3", "quà cho mẹ"],
  "focus_keyword": "quà tặng 8/3",
  "secondary_keywords": ["món quà 8/3 cho mẹ", "quà 8/3 cho vợ"],
  "featured_image_url": "https://img.riokupon.com/.../abc.jpg",
  "featured_image_alt": "Bó hoa hồng quà tặng 8/3",
  "word_count": 1587,
  "reading_time": 8,
  "schema_markup": { "@context": "https://schema.org", "@type": "Article", "..." : "..." },
  "status": "published",
  "source_url": "https://riokupon.com/vn/blog/.../1234",
  "source_author": "Tác giả gốc",
  "all_images": [
    { "src": "https://img.riokupon.com/.../img1.jpg", "alt": "Mô tả ảnh", "position": "Section 1" }
  ],
  "all_shopee_links": [
    {
      "anchor_text": "Bó Hoa Hồng Sáp",
      "shopee_url": "https://goto.riokupon.com/...",
      "resolved_url": "https://shopee.vn/...",
      "original_url": "https://goto.riokupon.com/...",
      "link_type": "product",
      "position": "Section 1"
    }
  ]
}
```

### Required Fields

| Field | Type | Mô tả |
|-------|------|--------|
| `title` | string | Tiêu đề bài viết (max 500 ký tự) |
| `content` | string | Nội dung HTML |
| `slug` | string | URL slug (max 255 ký tự, tự thêm -2, -3 nếu trùng) |

### Optional Fields

| Field | Type | Default | Mô tả |
|-------|------|---------|--------|
| `content_markdown` | string | null | Nội dung Markdown backup |
| `seo_title` | string | = title | `<title>` tag |
| `seo_description` | string | = excerpt | `<meta description>` |
| `excerpt` | string | null | Đoạn trích cho listing/card |
| `category` | string | "Review sản phẩm" | Tên chuyên mục (auto map → category_id) |
| `tags` | string[] | [] | Danh sách tags |
| `focus_keyword` | string | null | Từ khóa SEO chính |
| `secondary_keywords` | string[] | [] | Từ khóa SEO phụ |
| `featured_image_url` | string | null | URL ảnh đại diện |
| `featured_image_alt` | string | null | Alt text ảnh đại diện |
| `word_count` | number | 0 | Số từ |
| `reading_time` | number | 0 | Thời gian đọc (phút) |
| `schema_markup` | object | null | JSON-LD schema |
| `status` | string | "draft" | `"published"` hoặc `"draft"` |
| `source_url` | string | null | URL bài gốc |
| `source_author` | string | null | Tác giả gốc |
| `all_images` | array | [] | Tất cả ảnh trong bài |
| `all_shopee_links` | array | [] | Tất cả link Shopee |

---

## 12 Chuyên mục (Category Mapping)

API tự map `category` (string) → `category_id` (int):

| Tên chuyên mục | Slug |
|-----------------|------|
| Review sản phẩm | review-san-pham |
| Mẹo mua sắm | meo-mua-sam |
| Khuyến mãi | khuyen-mai |
| So sánh sản phẩm | so-sanh-san-pham |
| Hướng dẫn | huong-dan |
| Tin tức | tin-tuc-blog |
| Làm đẹp | lam-dep |
| Thời trang | thoi-trang |
| Công nghệ | cong-nghe |
| Gia dụng | gia-dung |
| Sức khỏe | suc-khoe |
| Ẩm thực | am-thuc |

> Nếu category không khớp → fallback "Review sản phẩm"

---

## Response

### Success (200)

```json
{
  "success": true,
  "post_id": 12345,
  "url": "https://vunven.vn/blog/top-9-mon-qua-tang-8-3-dac-biet",
  "status": "published",
  "message": "Bài viết đã được tạo và đăng thành công"
}
```

### Error (400)

```json
{
  "success": false,
  "error": "Slug đã tồn tại",
  "code": "DUPLICATE_SLUG"
}
```

### Error (401)

```json
{
  "statusCode": 401,
  "message": "Missing API key. Provide X-API-Key header or Authorization: Bearer <key>."
}
```

---

## Logic xử lý đặc biệt

| Case | Xử lý |
|------|--------|
| Slug trùng | Tự thêm suffix: `slug-2`, `slug-3`... |
| Category không match | Fallback → "Review sản phẩm" |
| `word_count < 300` | Tự chuyển status → "draft" |

---

## Gọi thử (cURL)

```bash
curl -X POST https://api.vunven.vn/api/v1/blog/create \
  -H "Content-Type: application/json" \
  -H "X-API-Key: YOUR_BLOG_API_KEY" \
  -d '{
    "title": "Test bài viết từ Blog Rewriter",
    "content": "<h1>Hello</h1><p>Đây là bài test</p>",
    "slug": "test-bai-viet-blog-rewriter",
    "category": "Mẹo mua sắm",
    "status": "draft",
    "word_count": 500,
    "reading_time": 3
  }'
```

---

## Flow tự động từ n8n

```
Step 1: POST webdrive.byvanhoang.com/api/blog/rewrite
        Body: { "url": "https://riokupon.com/vn/blog/.../1234" }

Step 2: Check response.status === "success"

Step 3: POST api.vunven.vn/api/v1/blog/create
        Headers: { "X-API-Key": "{{BLOG_API_KEY}}" }
        Body: {
          "title": "{{rewritten_title}}",
          "content": "{{rewritten_html}}",
          "content_markdown": "{{rewritten_markdown}}",
          "seo_title": "{{seo_meta.meta_title}}",
          "seo_description": "{{seo_meta.meta_description}}",
          "excerpt": "{{seo_meta.excerpt}}",
          "slug": "{{seo_meta.slug}}",
          "category": "{{seo_meta.category}}",
          "tags": {{seo_meta.tags}},
          "focus_keyword": "{{seo_meta.focus_keyword}}",
          "secondary_keywords": {{seo_meta.secondary_keywords}},
          "featured_image_url": "{{featured_image.src}}",
          "featured_image_alt": "{{featured_image.alt}}",
          "word_count": {{word_count}},
          "reading_time": {{reading_time}},
          "schema_markup": {{schema_markup}},
          "status": "{{publish_ready ? 'published' : 'draft'}}",
          "source_url": "{{original_url}}",
          "source_author": "{{crawl_source.author}}",
          "all_images": {{all_images}},
          "all_shopee_links": {{all_shopee_links}}
        }

Step 4: Log result → post_id, url
```

---

## Env Variables cần set

| Variable | Mô tả | Ví dụ |
|----------|--------|-------|
| `BLOG_API_KEY` | API key cho blog automation | `my-secure-blog-key-xyz` |

Thêm vào `backend/.env`:
```
BLOG_API_KEY=my-secure-blog-key-xyz
```
