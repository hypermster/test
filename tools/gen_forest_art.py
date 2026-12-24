"""Storybook pictures for 숲속 마을 구조대 (shown while travelling to a village), made with SDXL-Turbo on CPU.

usage: python tools/gen_forest_art.py SDXL_TURBO_FOLDER OUTDIR   -> OUTDIR/{0..4,home}.png, saved in the game as forest/assets/go_*.jpg
"""
import sys,torch,time
from diffusers import AutoPipelineForText2Image
P=AutoPipelineForText2Image.from_pretrained(sys.argv[1],torch_dtype=torch.bfloat16,variant="fp16"); P.set_progress_bar_config(disable=True)
S=", children's storybook illustration, soft gouache painting, pastel colors, rounded cute shapes, warm sunlight, empty path in the middle, no people, no text"
J={"0":"a cherry blossom forest with a winding path and tiny flowers","1":"a sunny summer beach with palm trees, a sandcastle and turquoise sea","2":"an autumn hill with orange maple trees, pumpkins and falling leaves","3":"a snowy village with igloos, snow covered pine trees and a snowman","4":"a candy land with lollipop trees, cupcakes and pink ground","home":"a cozy little cottage with a pink roof in a flower meadow"}
for n,p in J.items(): t=time.time(); P(p+S,num_inference_steps=4,guidance_scale=0.0,width=640,height=640,generator=torch.Generator().manual_seed(12)).images[0].save(f"{sys.argv[2]}/{n}.png"); print(n,round(time.time()-t,1),flush=True)
