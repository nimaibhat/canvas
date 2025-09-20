#!/usr/bin/env python3
"""
Simple script to create placeholder icons for the Chrome extension.
Requires PIL (Pillow): pip install Pillow
"""

try:
    from PIL import Image, ImageDraw, ImageFont
    import os

    def create_icon(size, filename):
        # Create image with blue background
        img = Image.new('RGB', (size, size), color='#2c5aa0')
        draw = ImageDraw.Draw(img)

        # Try to use a font, fallback to default if not available
        try:
            font = ImageFont.truetype("Arial.ttf", size//3)
        except:
            try:
                font = ImageFont.truetype("/System/Library/Fonts/Arial.ttf", size//3)
            except:
                font = ImageFont.load_default()

        # Draw "C" for Cursor
        text = "C"
        bbox = draw.textbbox((0, 0), text, font=font)
        text_width = bbox[2] - bbox[0]
        text_height = bbox[3] - bbox[1]

        x = (size - text_width) // 2
        y = (size - text_height) // 2

        draw.text((x, y), text, fill='white', font=font)

        # Save icon
        img.save(f'icons/{filename}')
        print(f"Created {filename}")

    # Create icons directory
    os.makedirs('icons', exist_ok=True)

    # Create icons in different sizes
    create_icon(16, 'icon16.png')
    create_icon(32, 'icon32.png')
    create_icon(48, 'icon48.png')
    create_icon(128, 'icon128.png')

    print("All icons created successfully!")

except ImportError:
    print("PIL (Pillow) not installed. Creating simple text files as placeholders.")
    print("Install with: pip install Pillow")
    print("Then run: python3 create_placeholder_icons.py")

    # Create placeholder files
    os.makedirs('icons', exist_ok=True)
    for size in [16, 32, 48, 128]:
        with open(f'icons/icon{size}.png', 'w') as f:
            f.write(f"# Placeholder for {size}x{size} icon\n")
            f.write("# Replace with actual PNG icon file\n")
        print(f"Created placeholder icon{size}.png")