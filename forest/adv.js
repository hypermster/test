// 깜짝 모험: 저마다 노는 방법이 다른 짧은 모험들. 각 모험은 adv/ 안의 파일 하나이고, 처음 고를 때만 불러온다.
// 모험 파일은 start(c) 하나를 내보내고, { step(dt, T), view(l, e, tall, asp), bot() ... } 를 돌려준다. bot()은 시험에서 대신 놀아 줄 때 쓴다.
export const ADV = {
  jump: { name: '구름 계단', tip: '왼쪽, 오른쪽으로 밀어요', line: '깡충깡충 뛰어서 하늘 성까지', how: '구름을 밟으면 저절로 뛰어올라요. 왼쪽, 오른쪽으로 움직여 다음 구름을 밟으세요. 먹구름은 위에서 밟으면 웃어요!', card: '#5aa6e0', gift: 'g_castle', song: 2 },
  sled: { name: '씽씽 눈썰매', tip: '옆으로 피하고, 단추로 폴짝!', line: '동물 친구들과 눈길 경주', how: '왼쪽, 오른쪽으로 피하고 단추를 눌러 뛰어넘어요. 화살표 길을 밟으면 더 빨라져요!', card: '#5a8fd6', btn: '점프', gift: 'g_sled', song: 4 },
  fly: { name: '무지개 비행', tip: '고리 쪽으로 밀어요', line: '유니콘을 타고 고리 통과하기', how: '유니콘을 위아래, 옆으로 움직여 고리를 지나가요. 먹구름이 막으면 반짝이를 뿌려요!', card: '#a477d8', btn: '반짝이', gift: 'g_ring', song: 5 },
  night: { name: '밤숲 숨바꼭질', tip: '부스럭거리는 덤불을 찾아요', line: '깜깜한 숲에 숨은 친구 찾기', how: '덤불이 부스럭거리면 가까이 가 보세요. 반딧불이를 잡으면 등불이 밝아지고, 별빛을 던지면 먼 곳이 환해져요.', card: '#4a4f8f', btn: '별빛', gift: 'g_lamp', song: 3 },
  maze: { name: '사탕 미로', tip: '가고 싶은 쪽으로 밀어요', line: '먹구름을 피해 사탕 모으기', how: '미로의 사탕을 모두 모으면 끝! 큰 별사탕을 먹으면 먹구름을 웃게 할 수 있어요.', card: '#e06a9a', gift: 'g_gate', song: 5 },
  shop: { name: '아이스크림 가게', tip: '아래 칸부터 차례로 눌러요', line: '주문대로 쌓아서 건네주기', how: '손님 머리 위 그림을 보고, 아래 칸부터 차례로 눌러 쌓아요. 똑같이 만들면 바로 건네줘요!', card: '#f08a6a', gift: 'g_cart', song: 1 },
  song: { name: '숲속 음악회', tip: '별이 버섯에 닿을 때 톡!', line: '노래에 맞춰 통통 두드리기', how: '별이 동그라미에 닿을 때 그 줄을 눌러요. 잘 맞추면 노래가 이어져요!', card: '#c0609a', gift: 'g_piano', song: -1 },
  dig: { name: '보물섬', tip: '깃발에서 화살표만큼 걸어가 파요', line: '지도를 읽고 보물 파내기', how: '지도의 깃발에서 출발해 화살표대로 한 칸씩 걸어요. 다 왔으면 단추를 눌러 땅을 파요!', card: '#d99a3a', btn: '파기', gift: 'g_chest', song: 2 },
  bath: { name: '거품 목욕탕', tip: '손가락으로 쓱쓱 문질러요', line: '흙투성이 친구 씻겨 주기', how: '손가락으로 문질러 거품을 내고, 물로 헹구고, 수건으로 말려 주세요. 마지막에 예쁘게 꾸며 줘요!', card: '#4fb8b0', gift: 'g_tub', song: 0 },
};
export const load = id => import(`./adv/${id}.js`).then(m => m.default);
// 날마다 하나씩 돌아가는 오늘의 모험 (별 두 배)
export const today = (d = new Date()) => { const k = Object.keys(ADV), n = Math.floor((d - new Date(d.getFullYear(), 0, 0)) / 864e5); return k[(n * 4 + d.getFullYear()) % k.length]; };
