-- 033_collections.sql
-- Bộ sưu tập sản phẩm (Collections) — độc lập với Share Deals

-- Sản phẩm đã lưu (auto-save khi tạo link affiliate)
CREATE TABLE saved_products (
    id SERIAL PRIMARY KEY,
    user_id INTEGER NOT NULL REFERENCES users(user_id) ON DELETE CASCADE,
    name VARCHAR(255),
    platform VARCHAR(50) NOT NULL,
    product_url TEXT NOT NULL,
    affiliate_url TEXT,
    short_url VARCHAR(500),
    image_url TEXT,
    price DECIMAL(15,2),
    shop_name VARCHAR(255),
    product_id VARCHAR(100),
    created_at TIMESTAMP DEFAULT NOW(),
    updated_at TIMESTAMP DEFAULT NOW()
);

CREATE INDEX idx_saved_products_user_id ON saved_products(user_id);
CREATE INDEX idx_saved_products_platform ON saved_products(platform);

-- Bộ sưu tập
CREATE TABLE collections (
    id SERIAL PRIMARY KEY,
    user_id INTEGER NOT NULL REFERENCES users(user_id) ON DELETE CASCADE,
    title VARCHAR(255) NOT NULL,
    description TEXT,
    slug VARCHAR(100) NOT NULL UNIQUE,
    cover_image TEXT,
    is_public BOOLEAN DEFAULT true,
    view_count INTEGER DEFAULT 0,
    created_at TIMESTAMP DEFAULT NOW(),
    updated_at TIMESTAMP DEFAULT NOW()
);

CREATE INDEX idx_collections_user_id ON collections(user_id);
CREATE INDEX idx_collections_slug ON collections(slug);

-- Items trong bộ sưu tập
CREATE TABLE collection_items (
    id SERIAL PRIMARY KEY,
    collection_id INTEGER NOT NULL REFERENCES collections(id) ON DELETE CASCADE,
    saved_product_id INTEGER NOT NULL REFERENCES saved_products(id) ON DELETE CASCADE,
    sort_order INTEGER DEFAULT 0,
    note TEXT,
    created_at TIMESTAMP DEFAULT NOW(),
    UNIQUE(collection_id, saved_product_id)
);

CREATE INDEX idx_collection_items_collection ON collection_items(collection_id);
