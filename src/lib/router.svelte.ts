/* =========================================================
   一个极简的路由：用 runes 维护当前 view。
   view = 'catalog' 或 'scene'，后者带 scriptId。
   和 location.hash 同步，方便刷新/分享。
   ========================================================= */

interface RouteState {
  view: 'catalog' | 'scene';
  scriptId?: string;
  /** 进入场景时鼠标/点击的 viewport 坐标，给转场的蒙版用 */
  originX: number;
  originY: number;
}

export const route = $state<RouteState>({
  view: 'catalog',
  scriptId: undefined,
  originX: 0.5,
  originY: 0.5,
});

function parseHash(): RouteState {
  const h = (location.hash || '#/').replace(/^#\/?/, '');
  if (h.startsWith('play/')) {
    return { view: 'scene', scriptId: h.slice(5), originX: 0.5, originY: 0.5 };
  }
  return { view: 'catalog', scriptId: undefined, originX: 0.5, originY: 0.5 };
}

export function initRouter() {
  const initial = parseHash();
  route.view = initial.view;
  route.scriptId = initial.scriptId;
  window.addEventListener('hashchange', () => {
    const r = parseHash();
    route.view = r.view;
    route.scriptId = r.scriptId;
  });
}

export function enterScene(scriptId: string, originX = 0.5, originY = 0.5) {
  route.originX = originX;
  route.originY = originY;
  location.hash = `#/play/${scriptId}`;
}

export function backToCatalog() {
  location.hash = '#/';
}
