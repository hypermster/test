// 꾸러미 값을 받는 곳. 앱 가게(구글 플레이, 앱스토어)와 잇는 일은 이 파일만 고치면 된다.
// mode: 'trial' 시험 기간이라 어른이 확인하면 돈을 받지 않고 드린다 / 'live' 앱 가게에서 산다 / 'off' 꾸러미를 아예 보이지 않는다
export const PAY = { mode: 'trial', shop: null };      // shop: { price(id) → '글자', buy(id) → Promise<참/거짓>, restore() → Promise<[id]> }
export const priceOf = id => PAY.mode === 'live' && PAY.shop?.price(id) || '';
export async function buy(id) { if (PAY.mode === 'trial') return true; if (PAY.mode !== 'live' || !PAY.shop) return false; try { return !!await PAY.shop.buy(id); } catch { return false; } }
export async function restore() { if (PAY.mode !== 'live' || !PAY.shop) return []; try { return await PAY.shop.restore() || []; } catch { return []; } }
// 선물 극장 앞에 나오는 광고. 이어진 광고 회사가 없으면(ads: null) 아무것도 나오지 않는다. 어른이 부모님 방에서 켜야만 부른다
export const ADS = { ads: null };      // { ready() → 참/거짓, show() → Promise<끝까지 보았나> }
export const adReady = () => !!ADS.ads?.ready();
export async function showAd() { try { return !!await ADS.ads.show(); } catch { return false; } }
