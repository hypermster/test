// 화면 크기. innerWidth를 그때그때 읽으면 브라우저가 글자 자리를 다시 재느라 달릴 때 버벅이므로, 크기가 바뀔 때만 읽어 함께 쓴다
export const SCR = { w: innerWidth, h: innerHeight };
// 캐릭터에 얹는 틈새 그늘의 세기 (1 = 물건과 똑같이). 캐릭터는 그림 속에 이미 그늘이 그려져 있어서 옅게만 얹는다. 그림의 투명 칸에 적어 두면 마지막 화면(look/lens.js)이 읽는다
export const SHY = { value: 1 };
const read = () => { SCR.w = innerWidth; SCR.h = innerHeight; }; let k = 0;
addEventListener('resize', read); export const sizeUp = () => { if (++k % 30 === 0) read(); };      // 알림을 빠뜨리는 휴대폰이 있어서 가끔은 직접 본다
