// 화면 크기. innerWidth를 그때그때 읽으면 브라우저가 글자 자리를 다시 재느라 달릴 때 버벅이므로, 한 장면에 한 번만 읽어 함께 쓴다
export const SCR = { w: innerWidth, h: innerHeight };
export const sizeUp = () => { SCR.w = innerWidth; SCR.h = innerHeight; };
