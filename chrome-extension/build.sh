#!/bin/bash

# VunVen Chrome Extension Build Script
# Creates ZIP file for Chrome Web Store or direct installation

set -e

SCRIPT_DIR="$(cd "$(dirname "$0")" && pwd)"
BUILD_DIR="$SCRIPT_DIR/dist"
ZIP_NAME="vunven-extension.zip"

echo "🔨 Building VunVen Chrome Extension..."

# Create build directory
rm -rf "$BUILD_DIR"
mkdir -p "$BUILD_DIR"

# Check if icons exist, create placeholders if not
if [ ! -f "$SCRIPT_DIR/assets/icon16.png" ]; then
    echo "⚠️  Icons not found. Creating placeholder icons..."
    
    # Check if ImageMagick is available
    if command -v convert &> /dev/null; then
        # Create icons with ImageMagick
        convert -size 128x128 xc:'#ee4d2d' \
            -fill white -gravity center \
            -font Arial-Bold -pointsize 72 \
            -annotate 0 'T' \
            "$SCRIPT_DIR/assets/icon128.png"
        
        convert "$SCRIPT_DIR/assets/icon128.png" -resize 48x48 "$SCRIPT_DIR/assets/icon48.png"
        convert "$SCRIPT_DIR/assets/icon128.png" -resize 16x16 "$SCRIPT_DIR/assets/icon16.png"
        
        echo "✅ Icons created with ImageMagick"
    else
        echo "⚠️  ImageMagick not installed. Creating simple placeholder icons..."
        
        # Create simple 1x1 pixel PNG placeholders (will work but look bad)
        # Users should replace with real icons
        
        # Base64 encoded 16x16 orange PNG
        echo "iVBORw0KGgoAAAANSUhEUgAAABAAAAAQCAYAAAAf8/9hAAAAH0lEQVQ4y2P46/n/PwMFgJGBioCJgQrAqAEjxoCRAgA/1QH95bB5fwAAAABJRU5ErkJggg==" | base64 -d > "$SCRIPT_DIR/assets/icon16.png"
        
        # Base64 encoded 48x48 orange PNG
        echo "iVBORw0KGgoAAAANSUhEUgAAADAAAAAwCAYAAABXAvmHAAAASklEQVRoge3PQQ0AIAwAQAqzH3iZC/1+FoHbAZBkJPl+owMAXmAADAYAYAAABgBgAAAGAGAAAAYAYAAABgBgAAAGAGAAAAYA8A8vVAH9FvCvLQAAAABJRU5ErkJggg==" | base64 -d > "$SCRIPT_DIR/assets/icon48.png"
        
        # Base64 encoded 128x128 orange PNG  
        echo "iVBORw0KGgoAAAANSUhEUgAAAIAAAACACAYAAADDPmHLAAAAdklEQVR42u3BAQ0AAADCoPdPbQ8HFAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAADwY48AABc97f1IAAAABJRU5ErkJggg==" | base64 -d > "$SCRIPT_DIR/assets/icon128.png"
        
        echo "⚠️  Placeholder icons created. Please replace with real icons!"
    fi
fi

# Copy files to build directory
echo "📦 Copying files..."

cp "$SCRIPT_DIR/manifest.json" "$BUILD_DIR/"
cp -r "$SCRIPT_DIR/popup" "$BUILD_DIR/"
cp -r "$SCRIPT_DIR/background" "$BUILD_DIR/"
cp -r "$SCRIPT_DIR/content" "$BUILD_DIR/"
cp -r "$SCRIPT_DIR/assets" "$BUILD_DIR/"

# Remove README files from build
find "$BUILD_DIR" -name "README.md" -delete
find "$BUILD_DIR" -name "*.md" -delete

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
echo "   - Rename $ZIP_NAME to vunven-extension.crx"
echo "   - Drag into chrome://extensions/"
echo ""
echo "3. Chrome Web Store:"
echo "   - Upload $ZIP_NAME to Chrome Web Store Developer Dashboard"
echo ""
