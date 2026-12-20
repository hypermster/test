# 철기 공성전 그림 넣기 안내

이 폴더(`siege/assets/`)에 아래 이름으로 그림을 넣으면 게임이 그 그림을 씁니다.
**그림이 없는 항목은 지금 그림 그대로** 나오므로, 하나씩 만들어 넣어도 됩니다.
파일 형식은 `png`, `jpg`, `webp` 중 아무거나 됩니다(투명 배경이 필요한 것은 `png`).

> 만든 그림은 **이 대화에 그대로 올려 주셔도** 됩니다. 제가 이름을 맞춰 이 폴더에 넣고 게임에 연결하겠습니다.

## 지금 들어 있는 그림

땅 7종(눈 지역 제외), 동·서양 성, 나라별 성 10종, 장수 초상화 10종, 망루, 나무 3종, 바위 2종, 첫 화면 그림은 Claude가 **SDXL-Turbo** 모델로 직접 생성했습니다
(`tools/gen_art.py`, CPU로 장당 약 10초). 마음에 들지 않는 그림은 같은 이름으로 덮어쓰면 바로 바뀝니다.
SDXL-Turbo는 Stability AI 커뮤니티 라이선스를 따릅니다. 개인 용도는 문제없고, 상업적으로 쓰려면 라이선스 조건을 확인하세요.

다시 만들기: `SDXL_TURBO_PATH=<모델 폴더> python tools/gen_art.py 출력폴더 ground_korea@102 castle_east@73` (이름 뒤 `@숫자`는 시드)

## 1. 준비 (내 컴퓨터에서)

| 항목 | 권장 |
|---|---|
| 프로그램 | [ComfyUI](https://github.com/comfyanonymous/ComfyUI) (무료) |
| 모델 | SDXL 계열 (예: SDXL 1.0 base 또는 Juggernaut XL) |
| 설정 | Steps 30 · CFG 6 · Sampler `dpmpp_2m` · Scheduler `karras` |
| 그래픽카드 | NVIDIA VRAM 8GB 이상 (없으면 매우 느림) |

- **투명 배경 만들기:** 흰 배경으로 생성한 뒤 ComfyUI의 배경 제거 노드(BiRefNet, rembg 등)나 배경 제거 사이트로 지웁니다.
- **반복 타일(땅):** ComfyUI의 seamless/tiling 노드를 켜고 생성하면 이어 붙여도 경계가 보이지 않습니다. 경계가 보이면 다시 생성하세요.
- **라이선스:** 개인용이면 상관없지만, 나중에 앱스토어 등에 낼 생각이면 상업적 사용이 허용된 모델(SDXL 1.0 등)을 쓰세요. Flux dev는 상업적 사용이 제한됩니다.

## 2. 모든 그림에 공통으로 붙일 문구

**스타일 (프롬프트 끝에 붙이기)**

```
hand-painted 2D game art, top-down three-quarter view at about 45 degrees, soft natural light from the top left, crisp clean details, muted earthy palette, no text, no watermark
```

**네거티브 프롬프트**

```
text, letters, watermark, signature, logo, frame, border, UI, people, soldiers, blurry, lowres, jpeg artifacts, strong perspective distortion, isometric grid, cropped
```

땅 텍스처만은 "45도"가 아니라 **바로 위에서 내려다본** 그림이어야 합니다(아래 프롬프트에 이미 들어 있음).

## 3. 만들 그림 목록 (위에서부터 효과가 큰 순서)

### ① 땅 텍스처 — 효과 가장 큼

크기 **1024 × 1024**, 반복 타일, 투명 배경 아님. 지역마다 하나씩, 지금 하고 있는 지역부터 만드세요.

| 파일 이름 | 쓰이는 곳 | 프롬프트 (앞부분) |
|---|---|---|
| `ground_korea` | 1~4장 백제·고구려 | `seamless tileable texture, grassy meadow seen from directly above, short green grass with patches of dry grass and clover, tiny wildflowers, Korean countryside` |
| `ground_china` | 5~6장 당 | `seamless tileable texture seen from directly above, yellowish loess soil with sparse green grass and small stones` |
| `ground_steppe` | 7~8장 돌궐 | `seamless tileable texture seen from directly above, pale dry steppe grass, wind-flattened, sandy patches` |
| `ground_desert` | 9~10장 페르시아 | `seamless tileable texture seen from directly above, warm desert sand with gentle ripples and scattered pebbles` |
| `ground_medit` | 11~12장 동로마 | `seamless tileable texture seen from directly above, dry Mediterranean ground, olive-green scrub, pale earth` |
| `ground_europe` | 13~14장 프랑크 | `seamless tileable texture seen from directly above, lush dark green grass with moss and clover` |
| `ground_north` | 15~16장 바이킹 | `seamless tileable texture seen from directly above, snow-covered ground with patches of frozen grass` |
| `ground_prairie` | 17~18장 아메리카 | `seamless tileable texture seen from directly above, golden prairie grass, dry and windswept` |

### ② 성

투명 배경 `png`, 가로 **1024**. 그림 아래쪽 가운데가 땅에 닿는 지점입니다.

| 파일 이름 | 쓰이는 곳 | 프롬프트 (앞부분) |
|---|---|---|
| `castle_east` | 신라 성, 백제·고구려·당·돌궐·페르시아 성 | `ancient Korean Three Kingdoms era fortress, stone walls with crenellations and a gate, two-tier wooden pavilion with curved dark tiled roof and red pillars, isolated on plain white background` |
| `castle_west` | 동로마·프랑크·바이킹·아메리카 성 | `medieval stone castle keep with four round towers and battlements, wooden gate, isolated on plain white background` |

나라마다 성을 따로 넣을 수도 있습니다: `castle_silla`(우리 성), `castle_baekje`, `castle_goguryeo`, `castle_tang`, `castle_turk`, `castle_persia`, `castle_rome`, `castle_frank`, `castle_viking`, `castle_america`. 나라별 성이 없으면 위의 동·서양 성을 씁니다.

### ②-1 장수 초상화

정사각형 `jpg`/`png`(320 × 320 정도). `portrait_silla`는 내 장수(화면 왼쪽 위 체력 칸, 승리 화면), 나머지 `portrait_<나라>`는 그 나라 적장(적장 등장·처치 알림, 패배 화면)에 나옵니다. 나라 이름은 성과 같습니다.

성 위에 나라 깃발과 체력 막대는 게임이 직접 그립니다(그림에 깃발이 있어도 괜찮습니다).

### ③ 망루

| 파일 이름 | 크기 | 프롬프트 (앞부분) |
|---|---|---|
| `tower` | 512 × 768, 투명 `png` | `ancient East Asian wooden watchtower on four sturdy legs with a small curved tiled roof and railing, isolated on plain white background` |

### ④ 나무와 바위

투명 `png`. 그림 아래쪽 가운데가 나무 밑동입니다.

| 파일 이름 | 크기 | 쓰이는 곳 | 프롬프트 (앞부분) |
|---|---|---|---|
| `tree_broadleaf` | 512 × 640 | 대부분 지역 | `single broadleaf tree with a round lush canopy and visible trunk base, isolated on plain white background` |
| `tree_pine` | 512 × 640 | 유럽 일부, 북쪽 | `single tall pine tree, dark green needles, isolated on plain white background` |
| `tree_palm` | 512 × 640 | 사막 | `single date palm tree with a slender trunk, isolated on plain white background` |
| `rock_1` | 512 × 400 | 전 지역 | `single grey granite boulder with a little moss, isolated on plain white background` |
| `rock_2` | 512 × 400 | 전 지역 | `cluster of two weathered sandstone rocks, isolated on plain white background` |

### ⑤ 첫 화면 그림

| 파일 이름 | 크기 | 프롬프트 (예시, 원하는 대로 바꿔도 됨) |
|---|---|---|
| `title` | 1920 × 1080, `jpg` | `epic cinematic painting, a Silla general in gold lamellar armor and a red cape standing on a hill, a large ancient Korean army with red banners marching toward a fortress at sunset, dust and light rays` |

첫 화면 그림은 45도 시점 문구 대신 `cinematic wide shot, 16:9`를 붙이세요.

## 4. 다음 단계: 병사와 장수 (나중에)

병사는 나라·병종·동작마다 그림이 수백 장 필요하고, AI가 같은 캐릭터를 똑같이 유지하기 어렵습니다.
그래서 배경과 건물로 그림체가 정해지면, 병종마다 **무기를 들지 않은 몸 그림 한 장**씩 만들고
걷기·휘두르기·쓰러짐은 지금처럼 게임이 움직이는 방식으로 이어 가겠습니다. 그때 이 문서에 목록을 추가합니다.
