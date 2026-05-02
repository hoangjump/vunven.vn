#!/bin/bash

# Vun Vén Partner Extension Build Script
# Creates ZIP file for Chrome Web Store or direct installation

set -e

SCRIPT_DIR="$(cd "$(dirname "$0")" && pwd)"
BUILD_DIR="$SCRIPT_DIR/dist"
ZIP_NAME="vunven-partner.zip"

echo "🔨 Building Vun Vén Partner Extension..."

# Create build directory
rm -rf "$BUILD_DIR"
mkdir -p "$BUILD_DIR"

# Check if icons exist, create placeholders if not
if [ ! -f "$SCRIPT_DIR/icons/icon16.png" ]; then
    echo "⚠️  Icons not found. Creating placeholder icons..."
    mkdir -p "$SCRIPT_DIR/icons"

    if command -v convert &> /dev/null; then
        # Create icons with ImageMagick
        convert -size 128x128 xc:'#F97316' \
            -fill white -gravity center \
            -font Arial-Bold -pointsize 72 \
            -annotate 0 'P' \
            "$SCRIPT_DIR/icons/icon128.png"

        convert "$SCRIPT_DIR/icons/icon128.png" -resize 48x48 "$SCRIPT_DIR/icons/icon48.png"
        convert "$SCRIPT_DIR/icons/icon128.png" -resize 16x16 "$SCRIPT_DIR/icons/icon16.png"

        echo "✅ Icons created with ImageMagick"
    else
        echo "⚠️  ImageMagick not installed. Creating simple placeholder icons..."

        # Base64 encoded 16x16 orange PNG
        echo "iVBORw0KGgoAAAANSUhEUgAAABAAAAAQCAYAAAAf8/9hAAAAH0lEQVQ4y2P46/n/PwMFgJGBioCJgQrAqAEjxoCRAgA/1QH95bB5fwAAAABJRU5ErkJggg==" | base64 -d > "$SCRIPT_DIR/icons/icon16.png"

        # Base64 encoded 48x48 orange PNG
        echo "iVBORw0KGgoAAAANSUhEUgAAADAAAAAwCAYAAABXAvmHAAAASklEQVRoge3PQQ0AIAwAQAqzH3iZC/1+FoHbAZBkJPl+owMAXmAADAYAYAAABgBgAAAGAGAAAAYAYAAABgBgAAAGAGAAAAYA8A8vVAH9FvCvLQAAAABJRU5ErkJggg==" | base64 -d > "$SCRIPT_DIR/icons/icon48.png"

        # Base64 encoded 128x128 orange PNG
        echo "iVBORw0KGgoAAAANSUhEUgAAAIAAAACACAYAAADDPmHLAAAAdklEQVR42u3BAQ0AAADCoPdPbQ8HFAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAADwY48AABc97f1IAAAABJRU5ErkJggg==" | base64 -d > "$SCRIPT_DIR/icons/icon128.png"

        echo "⚠️  Placeholder icons created. Please replace with real icons!"
    fi
fi

# Copy files to build directory
echo "📦 Copying files..."

cp "$SCRIPT_DIR/manifest.json" "$BUILD_DIR/"
cp -r "$SCRIPT_DIR/background" "$BUILD_DIR/"
cp -r "$SCRIPT_DIR/content" "$BUILD_DIR/"
cp -r "$SCRIPT_DIR/popup" "$BUILD_DIR/"
cp -r "$SCRIPT_DIR/styles" "$BUILD_DIR/"
cp -r "$SCRIPT_DIR/icons" "$BUILD_DIR/"

# Remove markdown files from build
find "$BUILD_DIR" -name "*.md" -delete 2>/dev/null || true

# Remove .DS_Store files
find "$BUILD_DIR" -name ".DS_Store" -delete 2>/dev/null || true

# Create ZIP file
echo "📦 Creating ZIP file..."
cd "$BUILD_DIR"
zip -r "../$ZIP_NAME" . -x "*.DS_Store" -x "*__MACOSX*"
cd "$SCRIPT_DIR"

# Calculate size
ZIP_SIZE=$(du -h "$SCRIPT_DIR/$ZIP_NAME" | cut -f1)

echo ""
echo "✅ Build complete!"
echo "📦 Output: $SCRIPT_DIR/$ZIP_NAME ($ZIP_SIZE)"
echo ""
echo "📝 Installation options:"
echo ""
echo "1. Load unpacked (Development):"
echo "   - Open chrome://extensions/"
echo "   - Enable 'Developer mode'"
echo "   - Click 'Load unpacked'"
echo "   - Select: $BUILD_DIR"
echo ""
echo "2. Install from ZIP:"
echo "   - Rename $ZIP_NAME to vunven-partner.crx"
echo "   - Drag into chrome://extensions/"
echo ""
echo "3. Chrome Web Store:"
echo "   - Upload $ZIP_NAME to Chrome Web Store Developer Dashboard"
echo ""
