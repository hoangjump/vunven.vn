# Assets Folder

Đây là thư mục chứa các icon của extension.

## Cần thêm các file sau:

1. **icon16.png** (16x16 pixels)
   - Hiển thị trên toolbar Chrome
   
2. **icon48.png** (48x48 pixels)
   - Hiển thị trên trang Extensions
   
3. **icon128.png** (128x128 pixels)
   - Hiển thị trên Chrome Web Store

## Tạo icon nhanh

### Option 1: Dùng ImageMagick

```bash
# Tạo icon đơn giản với màu cam VunVen
convert -size 128x128 xc:'#ee4d2d' \
  -fill white -gravity center \
  -font Arial-Bold -pointsize 48 \
  -annotate 0 'T' \
  icon128.png

# Resize
convert icon128.png -resize 48x48 icon48.png
convert icon128.png -resize 16x16 icon16.png
```

### Option 2: Tạo từ logo

1. Mở logo gốc trong Photoshop/Figma
2. Export ra 3 kích thước: 16, 48, 128 pixels
3. Đặt vào thư mục này

### Option 3: Online tools

- https://favicon.io/favicon-converter/
- https://www.favicon-generator.org/

## Yêu cầu icon

- Format: PNG
- Transparent background (khuyến nghị)
- Màu chủ đạo: #ee4d2d (cam Shopee style)
