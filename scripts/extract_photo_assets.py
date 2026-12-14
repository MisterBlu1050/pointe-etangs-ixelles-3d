import os
import math
import numpy as np
from PIL import Image, ImageFilter, ImageEnhance

BASE = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
REF_DIR = os.path.join(BASE, "public", "references")
OUT_DIR = os.path.join(BASE, "public", "textures")
os.makedirs(OUT_DIR, exist_ok=True)

v1 = Image.open(os.path.join(REF_DIR, "vue1.jpg")).convert("RGB")
v2 = Image.open(os.path.join(REF_DIR, "vue2.jpg")).convert("RGB")
v3 = Image.open(os.path.join(REF_DIR, "vue3.jpg")).convert("RGB")


def make_seamless_mirror(img):
    """Create a 2x2 mirrored tile so textures repeat smoothly with zero hard seams."""
    w, h = img.size
    out = Image.new("RGB", (w * 2, h * 2))
    flip_x = img.transpose(Image.FLIP_LEFT_RIGHT)
    flip_y = img.transpose(Image.FLIP_TOP_BOTTOM)
    flip_xy = flip_x.transpose(Image.FLIP_TOP_BOTTOM)
    out.paste(img, (0, 0))
    out.paste(flip_x, (w, 0))
    out.paste(flip_y, (0, h))
    out.paste(flip_xy, (w, h))
    return out


def make_seamless_h(img):
    """Horizontally mirrored seamless strip (for sky domes, facades, stone quays)."""
    w, h = img.size
    out = Image.new("RGB", (w * 2, h))
    out.paste(img, (0, 0))
    out.paste(img.transpose(Image.FLIP_LEFT_RIGHT), (w, 0))
    return out


def save_jpg(img, name, size=None, quality=90):
    if size:
        img = img.resize(size, Image.Resampling.LANCZOS)
    img.save(os.path.join(OUT_DIR, name), "JPEG", quality=quality)


def key_out_background(img_rgb, bg_mode="sky", feather=1.2):
    """
    Create a clean RGBA alpha-cutout from a photo crop.
    bg_mode='sky' removes bright low-saturation sky pixels.
    bg_mode='water' removes reflective pond water pixels around boats/willows.
    """
    arr = np.array(img_rgb, dtype=np.float32)
    r, g, b = arr[:, :, 0], arr[:, :, 1], arr[:, :, 2]
    lum = 0.299 * r + 0.587 * g + 0.114 * b
    mx = np.maximum(np.maximum(r, g), b)
    mn = np.minimum(np.minimum(r, g), b)
    sat = (mx - mn) / (mx + 1e-5)

    if bg_mode == "sky":
        # Sky in vue1/vue2/vue3 is bright (lum > 142) and low-saturation (sat < 0.24) or bluish
        is_sky = ((lum > 148) & (sat < 0.22)) | ((lum > 125) & (b > r + 4) & (b > g - 2))
        alpha = np.where(is_sky, 0.0, 255.0)
    elif bg_mode == "water_boat":
        # Sample border water color from top & bottom rows
        border = np.concatenate([arr[:8, :, :].reshape(-1, 3), arr[-8:, :, :].reshape(-1, 3)], axis=0)
        med = np.median(border, axis=0)
        dist = np.linalg.norm(arr - med, axis=2)
        # Keep crisp wooden hull & passengers; aggressively remove surrounding water & glare
        is_bg = (dist < 40) | ((lum > 135) & (sat < 0.22))
        alpha = np.where(is_bg, 0.0, 255.0)
    elif bg_mode == "willow":
        # Remove bright sky/water behind gnarled willow branches & bright reflections
        is_bg = ((lum > 132) & (sat < 0.22)) | ((lum > 152) & (g - r < 18))
        alpha = np.where(is_bg, 0.0, 255.0)
    elif bg_mode == "parvis_cart":
        # Sample bright dirt/stone background around cart
        is_bg = (lum > 140) & (sat < 0.25)
        alpha = np.where(is_bg, 0.0, 255.0)
    else:
        alpha = np.full((arr.shape[0], arr.shape[1]), 255.0)

    # Soften alpha edges slightly to avoid jagged pixels
    alpha_img = Image.fromarray(alpha.astype(np.uint8), mode="L")
    if feather > 0:
        alpha_img = alpha_img.filter(ImageFilter.GaussianBlur(radius=feather))
        # Tighten semi-transparent halo
        a_np = np.array(alpha_img, dtype=np.float32)
        a_np = np.clip((a_np - 55.0) * 1.45, 0, 255)
        alpha_img = Image.fromarray(a_np.astype(np.uint8), mode="L")

    rgba = img_rgb.convert("RGBA")
    rgba.putalpha(alpha_img)
    # Feather outer 3px border to 0 alpha so no rectangular card edge can EVER appear
    r_np = np.array(rgba)
    r_np[:4, :, 3] = 0
    r_np[-3:, :, 3] = 0
    r_np[:, :4, 3] = 0
    r_np[:, -4:, 3] = 0
    return Image.fromarray(r_np)


# 1. REAL PHOTOGRAPHIC ARCHITECTURAL FACADES & ROOFS
# Chapelle Sainte-Croix South Flank (5 semicircular lunette windows — exact crop from vue2!)
save_jpg(v2.crop((330, 440, 792, 538)), "chapel_south_facade.jpg", (1024, 256))

# Chapelle Sainte-Croix Weathered Grey Slate Roof (exact crop from vue2!)
slate_crop = v2.crop((380, 344, 710, 436))
save_jpg(make_seamless_mirror(slate_crop), "chapel_slate_roof.jpg", (512, 512))

# Chapelle Sainte-Croix West Gable & Portal (from vue1!)
save_jpg(v1.crop((486, 372, 550, 488)), "chapel_west_facade.jpg", (256, 512))

# Chapelle Clocheton (belfry texture from vue2!)
save_jpg(v2.crop((344, 260, 394, 342)), "clocheton_belfry.jpg", (256, 256))

# Maison à Colombages facade & dark roof (from vue1!)
save_jpg(v1.crop((136, 405, 254, 486)), "colombages_facade.jpg", (512, 384))
save_jpg(make_seamless_mirror(v1.crop((152, 355, 236, 404))), "dark_tile_roof.jpg", (512, 512))

# Red-roofed Annex facade & terracotta roof (from vue1!)
save_jpg(v1.crop((256, 434, 378, 488)), "annexe_rouge_facade.jpg", (512, 256))
save_jpg(make_seamless_mirror(v1.crop((312, 398, 372, 438))), "red_tile_roof.jpg", (512, 512))

# "AU GRAND PIERRE" Brabant Inn & Townhouses (exact crop from vue2!)
save_jpg(v2.crop((816, 388, 998, 526)), "au_grand_pierre.jpg", (512, 384))

# Left Brabant Whitewashed Townhouses row (exact crop from vue2!)
save_jpg(v2.crop((34, 386, 330, 502)), "brabant_left_row.jpg", (768, 320))

# East Quay Whitewashed Row Houses (from vue1!)
save_jpg(v1.crop((752, 412, 1020, 496)), "east_quay_houses.jpg", (768, 256))

# Dressed Stone Quay Wall (from vue1!)
quay_crop = v1.crop((795, 506, 975, 534))
save_jpg(make_seamless_h(quay_crop), "quay_stone_wall.jpg", (512, 128))

# Distant Brick Manor facade (from vue1 top-left!)
save_jpg(v1.crop((16, 294, 78, 344)), "brick_manor.jpg", (256, 256))

# 2. REAL PHOTOGRAPHIC TERRAIN TEXTURES (Seamless)
# Dirt parvis (vue2)
parvis_crop = v2.crop((450, 548, 680, 594))
save_jpg(make_seamless_mirror(parvis_crop), "ground_parvis.jpg", (512, 512))

# Grassy shoreline & meadow (vue2 + vue3)
grass_crop = v2.crop((18, 540, 240, 588))
save_jpg(make_seamless_mirror(grass_crop), "ground_grass.jpg", (512, 512))

# Wooded hill grass (vue3 background hill)
hill_crop = v3.crop((310, 336, 445, 372))
save_jpg(make_seamless_mirror(hill_crop), "ground_hill.jpg", (512, 512))

# 3. REAL PHOTOGRAPHIC SKY DOME PANORAMA (stitched from vue1 & vue3 skies!)
sky1 = v1.crop((0, 0, 1024, 250))
sky3 = v3.crop((0, 0, 1024, 250))
sky_pano = Image.new("RGB", (2048, 512))
# Blend sky1 and sky3 side by side seamlessly
sky_pano.paste(sky1.resize((1024, 512), Image.Resampling.LANCZOS), (0, 0))
sky_pano.paste(sky3.transpose(Image.FLIP_LEFT_RIGHT).resize((1024, 512), Image.Resampling.LANCZOS), (1024, 0))
# Cross-fade seam at x=1024 and edges
sp_arr = np.array(sky_pano, dtype=np.float32)
blend_w = 96
for dx in range(blend_w):
    t = dx / blend_w
    left_c = sp_arr[:, 1024 - blend_w + dx]
    right_c = sp_arr[:, 1024 + dx]
    sp_arr[:, 1024 - blend_w // 2 + dx] = left_c * (1 - t) + right_c * t
sky_pano = Image.fromarray(np.clip(sp_arr, 0, 255).astype(np.uint8))
save_jpg(sky_pano, "sky_clouds_pano.jpg", (2048, 512), quality=92)

# 4. PHOTOREALISTIC ALPHA-CUTOUT TREES, WILLOWS, BOATS & CARTS
# Tall Lombardy Poplar (vue1) — isolate clean crown + trunk
poplar_crop = v1.crop((68, 232, 134, 468))
poplar_rgba = key_out_background(poplar_crop, bg_mode="sky", feather=0.9)
p_arr = np.array(poplar_rgba)
# Soft oval mask near bottom to remove ground/people remnants
ph, pw = p_arr.shape[:2]
yy, xx = np.mgrid[0:ph, 0:pw]
# Taper bottom edges
p_arr[:, :, 3] = np.where((yy > ph * 0.88) & ((xx < pw * 0.25) | (xx > pw * 0.75)), 0, p_arr[:, :, 3])
Image.fromarray(p_arr).resize((256, 512), Image.Resampling.LANCZOS).save(os.path.join(OUT_DIR, "tree_poplar.png"))

# Autumn-tinted mature oak (vue1 right of chapel)
oak_crop = v1.crop((664, 300, 748, 476))
oak_rgba = key_out_background(oak_crop, bg_mode="sky", feather=1.0)
o_arr = np.array(oak_rgba)
oh, ow = o_arr.shape[:2]
yy, xx = np.mgrid[0:oh, 0:ow]
o_arr[:, :, 3] = np.where((yy > oh * 0.85) & ((xx < ow * 0.3) | (xx > ow * 0.7)), 0, o_arr[:, :, 3])
Image.fromarray(o_arr).resize((256, 512), Image.Resampling.LANCZOS).save(os.path.join(OUT_DIR, "tree_oak.png"))

# Green deciduous tree (vue3 left tall tree) — crop above distant roof!
green_crop = v3.crop((152, 42, 366, 365))
green_rgba = key_out_background(green_crop, bg_mode="sky", feather=1.0)
g_arr = np.array(green_rgba)
gh, gw = g_arr.shape[:2]
yy, xx = np.mgrid[0:gh, 0:gw]
# Remove any distant hill/roof in bottom-right corner & far-left neighbor edge
g_arr[:, :, 3] = np.where((yy > gh * 0.78) & (xx > gw * 0.62), 0, g_arr[:, :, 3])
g_arr[:, :, 3] = np.where((yy > gh * 0.85) & (xx < gw * 0.22), 0, g_arr[:, :, 3])
Image.fromarray(g_arr).resize((384, 512), Image.Resampling.LANCZOS).save(os.path.join(OUT_DIR, "tree_lush.png"))

# Gnarled pollarded willows on the islet (vue3!) — clean mask removing top reflection & right duck
willow_crop = v3.crop((628, 434, 842, 548))
willow_rgba = key_out_background(willow_crop, bg_mode="willow", feather=0.8)
w_arr = np.array(willow_rgba)
wh, ww = w_arr.shape[:2]
yy, xx = np.mgrid[0:wh, 0:ww]
# Remove top-left distant reflection patch and bottom-right duck/reeds
w_arr[:, :, 3] = np.where((yy < wh * 0.42) & (xx < ww * 0.52) & (xx > ww * 0.34), 0, w_arr[:, :, 3])
w_arr[:, :, 3] = np.where((yy < wh * 0.22) & (xx < ww * 0.25), 0, w_arr[:, :, 3])
w_arr[:, :, 3] = np.where((yy > wh * 0.52) & (xx < ww * 0.14), 0, w_arr[:, :, 3])
w_arr[:, :, 3] = np.where((yy > wh * 0.55) & (xx > ww * 0.78), 0, w_arr[:, :, 3])
# Fill solid grassy mound at the bottom center of the islet
in_mound = (((xx - ww * 0.49) / (ww * 0.28)) ** 2 + ((yy - wh * 0.94) / (wh * 0.14)) ** 2) < 1.0
w_arr[:, :, 3] = np.where(in_mound, 255, w_arr[:, :, 3])
Image.fromarray(w_arr).resize((512, 288), Image.Resampling.LANCZOS).save(os.path.join(OUT_DIR, "islet_willows.png"))

# Real wooden rowboat with lady & rower (vue1!)
boat1_rgba = key_out_background(v1.crop((552, 566, 718, 634)), bg_mode="water_boat", feather=0.8)
boat1_rgba.resize((384, 160), Image.Resampling.LANCZOS).save(os.path.join(OUT_DIR, "boat_vue1.png"))

# Real wooden rowboat (vue3!)
boat3_rgba = key_out_background(v3.crop((474, 526, 616, 574)), bg_mode="water_boat", feather=0.8)
boat3_rgba.resize((384, 144), Image.Resampling.LANCZOS).save(os.path.join(OUT_DIR, "boat_vue3.png"))

# Real horse-drawn farm cart (vue2!)
cart_rgba = key_out_background(v2.crop((684, 492, 804, 554)), bg_mode="parvis_cart", feather=0.8)
cart_rgba.resize((320, 176), Image.Resampling.LANCZOS).save(os.path.join(OUT_DIR, "horse_cart.png"))

# 5. REALISTIC SEAMLESS WATER NORMAL MAP (for Three.js real-time planar mirror Water!)
N = 512
y_idx, x_idx = np.mgrid[0:N, 0:N].astype(np.float32) / N * 2.0 * math.pi
# Sum of multi-frequency periodic waves (100% tileable!)
h = (
    0.35 * np.sin(x_idx * 2 + y_idx * 1)
    + 0.28 * np.sin(x_idx * -3 + y_idx * 4 + 1.2)
    + 0.20 * np.sin(x_idx * 6 + y_idx * -5 + 2.4)
    + 0.14 * np.sin(x_idx * -9 + y_idx * 7 + 0.7)
    + 0.10 * np.sin(x_idx * 14 + y_idx * 11 + 3.1)
    + 0.06 * np.sin(x_idx * -19 + y_idx * 17 + 1.9)
)
dx = np.roll(h, -1, axis=1) - np.roll(h, 1, axis=1)
dy = np.roll(h, -1, axis=0) - np.roll(h, 1, axis=0)
strength = 2.6
nx = -dx * strength
ny = -dy * strength
nz = np.ones_like(h)
norm = np.sqrt(nx * nx + ny * ny + nz * nz)
normal_rgb = np.stack(
    [((nx / norm) * 0.5 + 0.5) * 255, ((ny / norm) * 0.5 + 0.5) * 255, ((nz / norm) * 0.5 + 0.5) * 255],
    axis=2,
).astype(np.uint8)
Image.fromarray(normal_rgb, mode="RGB").save(os.path.join(OUT_DIR, "waternormals.png"))

print("Extracted all photorealistic textures & cutouts to:", OUT_DIR)
print("Files:", sorted(os.listdir(OUT_DIR)))
