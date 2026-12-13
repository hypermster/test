"""Generate game art for 철기 공성전 with SDXL-Turbo on CPU.

usage: python tools/gen_art.py OUTDIR name[@seed] [...]   (or "all")
Needs: pip install torch diffusers transformers accelerate safetensors pillow numpy
Runs on CPU in bfloat16 (about 10 s per image on 4 cores); a GPU is much faster.
"""
import sys, time, os
import numpy as np
import torch
from PIL import Image, ImageFilter
from diffusers import AutoPipelineForText2Image

MODEL = os.environ.get("SDXL_TURBO_PATH", "stabilityai/sdxl-turbo")  # local folder or Hugging Face id
STYLE = "hand-painted 2D game art, top-down three-quarter view, soft natural light from the top left, crisp clean details, muted earthy palette"
TOP = "seamless tileable game terrain texture, top-down view, small fine details, flat lighting, muted colors"
ISO = "game asset sprite, white background, hand-painted, isolated"

JOBS = {
    # name: (prompt, mode, (gen_w, gen_h), (out_w, out_h), seed)
    "ground_korea":   ("plain short grass with a few tiny wildflowers, " + TOP, "tile", (512, 512), (1024, 1024), 11),
    "ground_china":   ("yellow loess soil with sparse grass, " + TOP, "tile", (512, 512), (1024, 1024), 12),
    "ground_steppe":  ("pale dry steppe grass, " + TOP, "tile", (512, 512), (1024, 1024), 13),
    "ground_desert":  ("desert sand with small ripples, " + TOP, "tile", (512, 512), (1024, 1024), 14),
    "ground_medit":   ("dry pale earth with olive scrub grass, " + TOP, "tile", (512, 512), (1024, 1024), 15),
    "ground_europe":  ("lush dark green grass and moss, " + TOP, "tile", (512, 512), (1024, 1024), 16),
    "ground_north":   ("snow covered ground with frozen grass patches, " + TOP, "tile", (512, 512), (1024, 1024), 17),
    "ground_prairie": ("golden dry prairie grass, " + TOP, "tile", (512, 512), (1024, 1024), 18),
    "castle_east":    ("Korean stone fortress gate with tiled roof pavilion, red pillars, " + ISO, "cut", (640, 512), (1024, 820), 21),
    "castle_west":    ("medieval stone castle with round towers and battlements, " + ISO, "cut", (640, 512), (1024, 820), 22),
    "tower":          ("wooden watchtower with tiled roof on four legs, " + ISO, "cut", (384, 576), (512, 768), 23),
    "tree_broadleaf": ("one round green leafy tree, " + ISO, "cut", (448, 512), (512, 585), 24),
    "tree_pine":      ("one tall dark green pine tree, " + ISO, "cut", (448, 512), (512, 585), 25),
    "tree_palm":      ("one palm tree, " + ISO, "cut", (448, 512), (512, 585), 26),
    "rock_1":         ("one grey mossy boulder, " + ISO, "cut", (512, 384), (512, 384), 27),
    "rock_2":         ("two sandstone rocks, " + ISO, "cut", (512, 384), (512, 384), 28),
    "title":          ("epic cinematic painting, a Korean general in golden lamellar armor and a red cape standing on a hill, a large ancient army with red banners marching toward a fortress at sunset, dust and light rays, cinematic wide shot", "plain", (768, 432), (1600, 900), 31),
}
NEG = "text, letters, watermark, signature, logo, frame, border, blurry, lowres, landscape, mountains, sky, clouds, horizon"


def circular(model, on=True):
    for m in model.modules():
        if isinstance(m, torch.nn.Conv2d):
            m.padding_mode = "circular" if on else "zeros"


def cut_background(img, tol=26):
    """Remove the flat light background by flood-filling inwards from the border."""
    a = np.asarray(img.convert("RGB")).astype(np.int16)
    h, w, _ = a.shape
    # the prompt asks for a plain white backdrop: treat bright, unsaturated pixels as background
    mx, mn = a.max(axis=2), a.min(axis=2)
    close = (mn > 255 - tol * 2) & ((mx - mn) < tol)
    mask = np.zeros((h, w), bool)
    stack = [(0, x) for x in range(w)] + [(h - 1, x) for x in range(w)] + [(y, 0) for y in range(h)] + [(y, w - 1) for y in range(h)]
    while stack:
        y, x = stack.pop()
        if mask[y, x] or not close[y, x]:
            continue
        mask[y, x] = True
        if y > 0: stack.append((y - 1, x))
        if y < h - 1: stack.append((y + 1, x))
        if x > 0: stack.append((y, x - 1))
        if x < w - 1: stack.append((y, x + 1))
    alpha = Image.fromarray(((~mask) * 255).astype(np.uint8)).filter(ImageFilter.MinFilter(3)).filter(ImageFilter.GaussianBlur(1.2))
    out = img.convert("RGBA"); out.putalpha(alpha)
    bbox = alpha.getbbox()
    return out.crop(bbox) if bbox else out


def main():
    outdir, names = sys.argv[1], sys.argv[2:]
    if names == ["all"]:
        names = list(JOBS)
    os.makedirs(outdir, exist_ok=True)
    torch.set_num_threads(os.cpu_count() or 4)
    t0 = time.time()
    pipe = AutoPipelineForText2Image.from_pretrained(MODEL, torch_dtype=torch.bfloat16, variant="fp16")
    pipe.set_progress_bar_config(disable=True)
    print(f"loaded in {time.time() - t0:.0f}s", flush=True)
    from PIL import ImageEnhance
    for spec in names:
        name, _, sd = spec.partition('@')
        prompt, mode, (gw, gh), (ow, oh), seed = JOBS[name]
        if sd: seed = int(sd)
        circular(pipe.unet, mode == "tile"); circular(pipe.vae, mode == "tile")
        t = time.time()
        img = pipe(prompt=prompt, negative_prompt=NEG, width=gw, height=gh, num_inference_steps=4, guidance_scale=0.0,
                   generator=torch.Generator().manual_seed(seed)).images[0]
        img = img.convert("RGB").resize((ow, oh), Image.LANCZOS)
        if mode == "cut":
            img = ImageEnhance.Color(img).enhance(0.82); img = ImageEnhance.Brightness(img).enhance(0.96)
            img = cut_background(img)
            img.save(f"{outdir}/{spec}.png")
        elif mode == "tile":
            img = ImageEnhance.Color(img).enhance(0.72); img = ImageEnhance.Brightness(img).enhance(0.92)
            img.convert("RGB").save(f"{outdir}/{spec}.jpg", quality=88)
        else:
            img.convert("RGB").save(f"{outdir}/{spec}.jpg", quality=86)
        print(f"{spec}: {time.time() - t:.0f}s", flush=True)


if __name__ == "__main__":
    main()
