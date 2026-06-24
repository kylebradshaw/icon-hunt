#!/usr/bin/env python3
"""Compose the SPOTTED app icon (1024x1024) from the project's real Phosphor
icon paths + candy palette, and rasterize it to an opaque RGB PNG."""
import io
import cairosvg
from PIL import Image

# --- real icon path markup (from src/app/core/icons.ts), color slot = ="C" ---
P = {
    "star": '<path d="M234.29,114.85l-45,38.83L203,211.75a16.4,16.4,0,0,1-24.5,17.82L128,198.49,77.47,229.57A16.4,16.4,0,0,1,53,211.75l13.76-58.07-45-38.83A16.46,16.46,0,0,1,31.08,86l59-4.76,22.76-55.08a16.36,16.36,0,0,1,30.27,0l22.75,55.08,59,4.76a16.46,16.46,0,0,1,9.37,28.86Z" fill="C"/>',
    "cloud": '<path d="M160.06,40A88.1,88.1,0,0,0,81.29,88.67h0A87.48,87.48,0,0,0,72,127.73,8.18,8.18,0,0,1,64.57,136,8,8,0,0,1,56,128a103.66,103.66,0,0,1,5.34-32.92,4,4,0,0,0-4.75-5.18A64.09,64.09,0,0,0,8,152c0,35.19,29.75,64,65,64H160a88.09,88.09,0,0,0,87.93-91.48C246.11,77.54,207.07,40,160.06,40Z" fill="C"/>',
    "rainbow": '<path d="M128,48A120.13,120.13,0,0,0,8,168v16a8,8,0,0,0,8,8H240a8,8,0,0,0,8-8V168A120.13,120.13,0,0,0,128,48Zm32,128a8,8,0,0,1-8-8,24,24,0,0,0-48,0,8,8,0,0,1-16,0,40,40,0,0,1,80,0A8,8,0,0,1,160,176Zm32,0a8,8,0,0,1-8-8,56,56,0,0,0-112,0,8,8,0,0,1-16,0,72,72,0,0,1,144,0A8,8,0,0,1,192,176Zm32,0a8,8,0,0,1-8-8,88,88,0,0,0-176,0,8,8,0,0,1-16,0,104,104,0,0,1,208,0A8,8,0,0,1,224,176Z" fill="C"/>',
    "heart": '<path d="M240,102c0,70-103.79,126.66-108.21,129a8,8,0,0,1-7.58,0C119.79,228.66,16,172,16,102A62.07,62.07,0,0,1,78,40c20.65,0,38.73,8.88,50,23.89C139.27,48.88,157.35,40,178,40A62.07,62.07,0,0,1,240,102Z" fill="C"/>',
    "balloon": '<path d="M128,16a88.1,88.1,0,0,0-88,88c0,23.43,9.4,49.42,25.13,69.5,12.08,15.41,26.5,26,41.91,31.09L96.65,228.85A8,8,0,0,0,104,240h48a8,8,0,0,0,7.35-11.15L149,204.59c15.4-5.07,29.83-15.68,41.91-31.09C206.6,153.42,216,127.43,216,104A88.1,88.1,0,0,0,128,16Zm49.32,87.89A8.52,8.52,0,0,1,176,104a8,8,0,0,1-7.88-6.68,41.29,41.29,0,0,0-33.43-33.43,8,8,0,1,1,2.64-15.78,57.5,57.5,0,0,1,46.57,46.57A8,8,0,0,1,177.32,103.89Z" fill="C"/>',
    "butterfly": '<path d="M128,100.17a108.42,108.42,0,0,0-8-12.64V56a8,8,0,0,1,16,0V87.53A108.42,108.42,0,0,0,128,100.17ZM232.7,50.48C229,45.7,221.84,40,209,40c-16.85,0-38.46,11.28-57.81,30.16A140.07,140.07,0,0,0,136,87.53V180a8,8,0,0,1-16,0V87.53a140.07,140.07,0,0,0-15.15-17.37C85.49,51.28,63.88,40,47,40,34.16,40,27,45.7,23.3,50.48c-6.82,8.77-12.18,24.08-.21,71.2,6.05,23.83,19.51,33,30.63,36.42A44,44,0,0,0,128,205.27a44,44,0,0,0,74.28-47.17c11.12-3.4,24.57-12.59,30.63-36.42C239.63,95.24,244.85,66.1,232.7,50.48Z" fill="C"/>',
    "flower": '<path d="M210.35,129.36c-.81-.47-1.7-.92-2.62-1.36.92-.44,1.81-.89,2.62-1.36a40,40,0,1,0-40-69.28c-.81.47-1.65,1-2.48,1.59.08-1,.13-2,.13-3a40,40,0,0,0-80,0c0,.94,0,1.94.13,3-.83-.57-1.67-1.12-2.48-1.59a40,40,0,1,0-40,69.28c.81.47,1.7.92,2.62,1.36-.92.44-1.81.89-2.62,1.36a40,40,0,1,0,40,69.28c.81-.47,1.65-1,2.48-1.59-.08,1-.13,2-.13,2.95a40,40,0,0,0,80,0c0-.94-.05-1.94-.13-2.95.83.57,1.67,1.12,2.48,1.59A39.79,39.79,0,0,0,190.29,204a40.43,40.43,0,0,0,10.42-1.38,40,40,0,0,0,9.64-73.28ZM128,156a28,28,0,1,1,28-28A28,28,0,0,1,128,156Z" fill="C"/>',
}


def ic(name, color, tx, ty, scale, opacity=1.0):
    paths = P[name].replace('="C"', f'="{color}"')
    return (
        f'<g transform="translate({tx},{ty}) scale({scale})" '
        f'opacity="{opacity}">{paths}</g>'
    )


def sparkle(cx, cy, r, color, op=1.0):
    return (
        f'<g transform="translate({cx},{cy})" fill="{color}" opacity="{op}">'
        f'<path d="M0,{-r} L{r*0.27},{-r*0.27} {r},0 {r*0.27},{r*0.27} '
        f'0,{r} {-r*0.27},{r*0.27} {-r},0 {-r*0.27},{-r*0.27} Z"/></g>'
    )


# magnifying glass geometry
CX, CY, R = 430, 412, 232  # lens centre + fill radius
RING = 42

svg = f'''<svg xmlns="http://www.w3.org/2000/svg" width="1024" height="1024" viewBox="0 0 1024 1024">
  <defs>
    <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="#5fb5ff"/>
      <stop offset="0.55" stop-color="#6f86ff"/>
      <stop offset="1" stop-color="#a063ef"/>
    </linearGradient>
    <linearGradient id="lens" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#fffdf7"/>
      <stop offset="1" stop-color="#ffe9c7"/>
    </linearGradient>
    <radialGradient id="vig" cx="0.5" cy="0.42" r="0.75">
      <stop offset="0.62" stop-color="#000000" stop-opacity="0"/>
      <stop offset="1" stop-color="#241a52" stop-opacity="0.28"/>
    </radialGradient>
  </defs>

  <!-- full-bleed background (opaque; iOS rounds the corners itself) -->
  <rect width="1024" height="1024" fill="url(#bg)"/>

  <!-- faint scattered theme icons for texture -->
  {ic("cloud",   "#ffffff", 22,  74,  1.02, 0.15)}
  {ic("rainbow", "#ffffff", 14,  724, 0.95, 0.14)}
  {ic("balloon", "#ffffff", 812, 352, 0.78, 0.15)}
  {ic("heart",   "#ffffff", 802, 766, 0.80, 0.14)}
  {ic("butterfly","#ffffff",742, 70,  0.80, 0.14)}
  {ic("flower",  "#ffffff", 470, 812, 0.62, 0.13)}

  <!-- soft vignette to lift the glass off the background -->
  <rect width="1024" height="1024" fill="url(#vig)"/>

  <!-- magnifying glass drop shadow -->
  <circle cx="{CX}" cy="{CY+22}" r="{R+RING/2}" fill="#241a52" opacity="0.22"/>

  <!-- handle: base + glossy highlight -->
  <line x1="586" y1="570" x2="804" y2="788" stroke="#e8650f" stroke-width="94" stroke-linecap="round"/>
  <line x1="600" y1="584" x2="794" y2="778" stroke="#ffa05c" stroke-width="30" stroke-linecap="round" opacity="0.85"/>

  <!-- lens fill -->
  <circle cx="{CX}" cy="{CY}" r="{R}" fill="url(#lens)"/>

  <!-- the "spotted!" star inside the lens -->
  {ic("star", "#f5a623", CX-1.2*128, CY-1.2*128, 1.2)}

  <!-- lens frame (drawn over fill + star for a clean edge) -->
  <circle cx="{CX}" cy="{CY}" r="{R}" fill="none" stroke="#ff7a1a" stroke-width="{RING}"/>
  <circle cx="{CX}" cy="{CY}" r="{R-RING/2-3}" fill="none" stroke="#ffffff" stroke-width="6" opacity="0.55"/>

  <!-- sparkles: "found it!" -->
  {sparkle(560, 250, 30, "#fff7da", 0.95)}
  {sparkle(232, 470, 18, "#fff7da", 0.9)}
  {sparkle(322, 250, 13, "#fff7da", 0.85)}
</svg>'''

png_bytes = cairosvg.svg2png(
    bytestring=svg.encode("utf-8"), output_width=1024, output_height=1024
)

# Flatten to opaque RGB — App Store icons must NOT have an alpha channel.
img = Image.open(io.BytesIO(png_bytes)).convert("RGBA")
flat = Image.new("RGB", img.size, (95, 181, 255))
flat.paste(img, mask=img.split()[3])
out = "/sessions/optimistic-epic-maxwell/mnt/outputs/AppIcon-1024.png"
flat.save(out, "PNG")
print("wrote", out, flat.size, flat.mode)
