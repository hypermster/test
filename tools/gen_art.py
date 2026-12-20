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
    # one fortress per kingdom (the enemy castle changes with the campaign)
    "castle_silla":    ("Korean Silla stone fortress gate with tiled roof pavilion and red pillars, " + ISO, "cut", (640, 512), (1024, 820), 41),
    "castle_baekje":   ("Korean wooden fortress gate on earthen rampart, grey tiled roof, blue banners, " + ISO, "cut", (640, 512), (1024, 820), 42),
    "castle_goguryeo": ("ancient Korean mountain fortress of stacked grey stone blocks with a wooden gate tower, " + ISO, "cut", (640, 512), (1024, 820), 43),
    "castle_tang":     ("Chinese Tang dynasty city gate tower with yellow tiled roof on thick rammed earth walls, " + ISO, "cut", (640, 512), (1024, 820), 44),
    "castle_turk":     ("nomad steppe stronghold, wooden palisade with felt yurts and horse banners, " + ISO, "cut", (640, 512), (1024, 820), 45),
    "castle_persia":   ("ancient Persian mud brick fortress with a big arched gate and round towers, " + ISO, "cut", (640, 512), (1024, 820), 46),
    "castle_rome":     ("Byzantine stone city walls with an arched gate and square towers with domes, " + ISO, "cut", (640, 512), (1024, 820), 47),
    "castle_frank":    ("medieval stone keep castle with blue roofs and a drawbridge gate, " + ISO, "cut", (640, 512), (1024, 820), 48),
    "castle_viking":   ("viking wooden stronghold, log palisade around a longhouse with dragon head roof, " + ISO, "cut", (640, 512), (1024, 820), 49),
    "castle_america":  ("colonial wooden log fort with corner blockhouses and a gate, " + ISO, "cut", (640, 512), (1024, 820), 50),
    # commander portraits: the player's Silla general and one enemy general per kingdom
    "portrait_silla":    ("Korean Silla general in red and gold lamellar armor, helmet with red plume", "face", (512, 512), (320, 320), 61),
    "portrait_baekje":   ("Korean Baekje general in blue lamellar armor and tasseled helmet, stern face, beard", "face", (512, 512), (320, 320), 62),
    "portrait_goguryeo": ("Korean Goguryeo general in green scale armor, helmet with feathers, fierce face", "face", (512, 512), (320, 320), 63),
    "portrait_tang":     ("Chinese Tang dynasty general in golden armor and round helmet, long beard", "face", (512, 512), (320, 320), 64),
    "portrait_turk":     ("Gokturk steppe warlord in leather armor and fur hat, braided hair", "face", (512, 512), (320, 320), 65),
    "portrait_persia":   ("Sasanian Persian commander in teal robes and chainmail, turban helmet, curled beard", "face", (512, 512), (320, 320), 66),
    "portrait_rome":     ("Byzantine general in purple cloak and bronze armor, crested helmet", "face", (512, 512), (320, 320), 67),
    "portrait_frank":    ("Frankish knight commander in chainmail and nasal helmet, blue surcoat", "face", (512, 512), (320, 320), 68),
    "portrait_viking":   ("viking chieftain with horned iron helmet, big braided beard, fur cloak", "face", (512, 512), (320, 320), 69),
    "portrait_america":  ("18th century colonial militia commander in navy blue coat and tricorne hat", "face", (512, 512), (320, 320), 70),
}
FACE = ", head and shoulders portrait, painterly hand-painted game character portrait, dramatic side light, plain dark background, original character"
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
        if mode == "face": prompt += FACE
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
