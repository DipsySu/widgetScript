// Variables used by Scriptable.
// These must be at the very top of the file. Do not edit.
// icon-color: orange; icon-glyph: dice;

/**
 * daily-decision.js — Scriptable 1.8+ 每日决策盲盒
 *
 * 专治选择困难症！直接在 iPhone 主屏幕一键抽取：
 * - 🍜 今天吃什么（28+ 精选菜单，自动防连续重复，支持自定义）
 * - 🎋 今日运势签（上上签/大吉/中吉 + 宜忌提示 + 幸运色/幸运数字）
 * - 🎲 抛硬币 & 决策骰子（帮你在两个选项间秒做决定）
 *
 * 支持 Small / Medium / Large，完全离线零配置，支持自动深浅色与原生透明背景。
 */

const USER_CONFIG = {
  // 默认模式：'food'（今天吃什么）| 'fortune'（今日运势）| 'oracle'（硬币骰子）
  defaultMode: 'food',

  // 主题：'auto' | 'dark' | 'light' | 'transparent'
  theme: 'auto',

  // 自定义美食清单（可自由增删）
  foods: [
    { name: '日式拉面', icon: '🍜', tag: '暖胃', tip: '加颗溏心蛋，快乐翻倍' },
    { name: '川渝火锅', icon: '🍲', tag: '解馋', tip: '没有一顿火锅解决不了的事' },
    { name: '台湾卤肉饭', icon: '🍚', tag: '下饭', tip: '肥瘦相间拌饭绝配' },
    { name: '韩式炸鸡', icon: '🍗', tag: '快乐水', tip: '配冰可乐直接起飞' },
    { name: '潮汕牛肉锅', icon: '🥩', tag: '鲜嫩', tip: '吊龙匙柄涮 8 秒最嫩' },
    { name: '轻食沙拉碗', icon: '🥗', tag: '清爽', tip: '今天稍微克制一下下' },
    { name: '炭火烤肉', icon: '🔥', tag: '大口吃肉', tip: '生菜包五花肉加蒜片' },
    { name: '寿司拼盘', icon: '🍣', tag: '精致', tip: '三文鱼厚切安排上' },
    { name: '酸菜鱼', icon: '🐟', tag: '开胃', tip: '汤泡饭能炫两大碗' },
    { name: '意式披萨', icon: '🍕', tag: '分享', tip: '拉丝芝士就是正义' },
    { name: '麦当劳套餐', icon: '🍔', tag: '省心', tip: '经典永不过时，来份麦辣鸡腿堡' },
    { name: '麻辣烫', icon: '🌶️', tag: '自选', tip: '想吃什么夹什么，加麻酱！' },
    { name: '粤式早茶点心', icon: '🥟', tag: '惬意', tip: '虾饺烧卖凤爪排骨四件套' },
    { name: '海南鸡饭', icon: '🍗', tag: '清淡', tip: '鸡油饭配姜蓉蘸料绝了' },
    { name: '香辣烤鱼', icon: '🐠', tag: '重口', tip: '多加豆皮金针菇和年糕' },
    { name: '兰州牛肉面', icon: '🍜', tag: '快捷', tip: '一清二白三红四绿，加肉！' },
    { name: '日式鳗鱼饭', icon: '🍱', tag: '治愈', tip: '炭烤焦香甜咸口超满足' },
    { name: '麻辣香锅', icon: '🥘', tag: '过瘾', tip: '午餐肉莲藕宽粉必点' },
    { name: '肉夹馍 + 凉皮', icon: '🥙', tag: '碳水快乐', tip: '再来一瓶冰峰/汽水' },
    { name: '意面 + 蘑菇汤', icon: '🍝', tag: '西式', tip: '黑椒牛柳或奶油培根都不错' },
    { name: '椰子鸡火锅', icon: '🥥', tag: '清甜', tip: '先喝两碗清甜椰子鸡汤' },
    { name: '寿喜烧', icon: '🍲', tag: '日料', tip: '无菌蛋液裹肥牛太丝滑' },
    { name: '关东煮 + 饭团', icon: '🍢', tag: '便利店', tip: '简单快捷又暖手' },
    { name: '铁板牛排', icon: '🥩', tag: '仪式感', tip: '五分熟配黑椒汁与薯角' },
  ],
};

const FORTUNES = [
  { rank: '上上签', icon: '✨', good: '推进拖延已久的小目标、喝杯好咖啡', avoid: '自我怀疑', color: '天青色' },
  { rank: '大吉', icon: '🌟', good: '主动联系老朋友、尝试新餐厅', avoid: '熬夜刷手机', color: '琥珀金' },
  { rank: '中吉', icon: '🍀', good: '整理桌面与待办、听一张老专辑', avoid: '冲动下单', color: '薄荷绿' },
  { rank: '小吉', icon: '🌤️', good: '按部就班完成主线任务、散步 15 分钟', avoid: '临时改需求', color: '珊瑚橙' },
  { rank: '吉', icon: '🎋', good: '写点代码、复盘近期收获', avoid: '空腹喝冰饮', color: '鸢尾紫' },
  { rank: '平签', icon: '🍵', good: '放慢节奏、早点休息养精蓄锐', avoid: '过度内耗', color: '米白色' },
];

const ORACLES = [
  { answer: '果断冲！', icon: '🚀', coin: '正面', note: '直觉已经给你答案了' },
  { answer: '就这么定了', icon: '✅', coin: '正面', note: '行动比纠结更重要' },
  { answer: '先缓一缓', icon: '⏸️', coin: '反面', note: '睡一觉明天再看或许更清楚' },
  { answer: '换个方案吧', icon: '🔄', coin: '反面', note: '也许有更轻松的 B 计划' },
  { answer: '试试无妨', icon: '🎯', coin: '正面', note: '小步试错，成本很低' },
  { answer: '听从内心', icon: '💫', coin: '正面', note: '抛起硬币那一刻你已经有了偏向' },
];

const STATE_FILE = 'daily-decision-v1-state.json';

// ============================================================================
// 状态与抽签逻辑
// ============================================================================
function pickRandom(list, excludeKey, keyFn) {
  if (!list || list.length === 0) return null;
  if (list.length === 1) return list[0];
  let candidate = list[Math.floor(Math.random() * list.length)];
  for (let i = 0; i < 6; i++) {
    if (!excludeKey || keyFn(candidate) !== excludeKey) break;
    candidate = list[Math.floor(Math.random() * list.length)];
  }
  return candidate;
}

function rollForMode(mode, prevResult) {
  if (mode === 'fortune') {
    const picked = pickRandom(FORTUNES, prevResult && prevResult.rank, (x) => x.rank);
    return {
      ...picked,
      luckyNumber: Math.floor(Math.random() * 99) + 1,
      rolledAt: Date.now(),
    };
  }
  if (mode === 'oracle') {
    const picked = pickRandom(ORACLES, prevResult && prevResult.answer, (x) => x.answer);
    return {
      ...picked,
      dice: Math.floor(Math.random() * 6) + 1,
      rolledAt: Date.now(),
    };
  }
  const picked = pickRandom(USER_CONFIG.foods, prevResult && prevResult.name, (x) => x.name);
  return { ...picked, rolledAt: Date.now() };
}

function defaultState() {
  const mode = USER_CONFIG.defaultMode;
  const first = rollForMode(mode, null);
  return {
    mode,
    theme: USER_CONFIG.theme,
    rollCount: 1,
    results: {
      food: mode === 'food' ? first : rollForMode('food', null),
      fortune: mode === 'fortune' ? first : rollForMode('fortune', null),
      oracle: mode === 'oracle' ? first : rollForMode('oracle', null),
    },
    history: [mode === 'food' ? `${first.icon} ${first.name}` : mode === 'fortune' ? `${first.icon} ${first.rank}` : `${first.icon} ${first.answer}`],
  };
}

function loadState() {
  try {
    const fm = FileManager.local();
    const path = fm.joinPath(fm.cacheDirectory(), STATE_FILE);
    if (!fm.fileExists(path)) return defaultState();
    const saved = JSON.parse(fm.readString(path));
    return { ...defaultState(), ...saved };
  } catch (err) {
    return defaultState();
  }
}

function saveState(state) {
  try {
    const fm = FileManager.local();
    const path = fm.joinPath(fm.cacheDirectory(), STATE_FILE);
    fm.writeString(path, JSON.stringify(state));
  } catch (err) {
    console.warn(`保存决策盲盒状态失败: ${err.message}`);
  }
}

function handleAction(state, actionId) {
  const next = {
    ...state,
    results: { ...state.results },
    history: Array.isArray(state.history) ? [...state.history] : [],
  };

  if (actionId === 'switch_mode') {
    const order = ['food', 'fortune', 'oracle'];
    next.mode = order[(order.indexOf(next.mode) + 1) % order.length];
    return next;
  }

  if (actionId === 'roll') {
    const res = rollForMode(next.mode, next.results[next.mode]);
    next.results[next.mode] = res;
    next.rollCount = (next.rollCount || 0) + 1;
    const summary =
      next.mode === 'food'
        ? `${res.icon} ${res.name}`
        : next.mode === 'fortune'
          ? `${res.icon} ${res.rank} (幸运数 ${res.luckyNumber})`
          : `${res.icon} ${res.answer} (${res.coin}·🎲${res.dice})`;
    next.history.unshift(summary);
    next.history = next.history.slice(0, 5);
  }
  return next;
}

// ============================================================================
// 主题与 UI 工具
// ============================================================================
function getPalette(themeName, mode) {
  const isTransparent = themeName === 'transparent';
  const accents = {
    food: [new Color('#EA580C'), new Color('#FB923C')],
    fortune: [new Color('#7C3AED'), new Color('#A78BFA')],
    oracle: [new Color('#0284C7'), new Color('#38BDF8')],
  };
  const [accL, accD] = accents[mode] || accents.food;

  if (themeName === 'light') {
    return {
      isTransparent: false,
      bg: [new Color('#FFFBEB'), new Color('#FEF3C7')],
      card: new Color('#FFFFFF', 0.84),
      pill: new Color('#0F172A', 0.08),
      primary: new Color('#0F172A'),
      secondary: new Color('#475569'),
      muted: new Color('#64748B'),
      accent: accL,
      shadow: null,
    };
  }
  if (themeName === 'dark' || isTransparent) {
    return {
      isTransparent,
      bg: [new Color('#1C1917'), new Color('#0F172A')],
      card: new Color('#FFFFFF', isTransparent ? 0.16 : 0.09),
      pill: new Color('#FFFFFF', isTransparent ? 0.22 : 0.14),
      primary: new Color('#F8FAFC'),
      secondary: new Color('#CBD5E1'),
      muted: new Color('#94A3B8'),
      accent: accD,
      shadow: isTransparent ? new Color('#000000', 0.45) : null,
    };
  }
  return {
    isTransparent: false,
    bg: [
      Color.dynamic(new Color('#FFFBEB'), new Color('#1C1917')),
      Color.dynamic(new Color('#FEF3C7'), new Color('#0F172A')),
    ],
    card: Color.dynamic(new Color('#FFFFFF', 0.84), new Color('#FFFFFF', 0.09)),
    pill: Color.dynamic(new Color('#0F172A', 0.08), new Color('#FFFFFF', 0.14)),
    primary: Color.dynamic(new Color('#0F172A'), new Color('#F8FAFC')),
    secondary: Color.dynamic(new Color('#475569'), new Color('#CBD5E1')),
    muted: Color.dynamic(new Color('#64748B'), new Color('#94A3B8')),
    accent: Color.dynamic(accL, accD),
    shadow: null,
  };
}

function applyBg(widget, palette) {
  if (palette.isTransparent) {
    try {
      widget.backgroundStyle = 'transparent';
    } catch (e) {}
  }
  const g = new LinearGradient();
  g.colors = palette.bg;
  g.locations = [0, 1];
  g.startPoint = new Point(0, 0);
  g.endPoint = new Point(1, 1);
  widget.backgroundGradient = g;
}

function styleText(el, font, color, palette, opts = {}) {
  el.font = font;
  el.textColor = color;
  if (opts.lineLimit !== undefined) el.lineLimit = opts.lineLimit;
  if (opts.minScale !== undefined) el.minimumScaleFactor = opts.minScale;
  if (palette.shadow) {
    el.shadowColor = palette.shadow;
    el.shadowRadius = 2;
    el.shadowOffset = new Point(0, 1);
  }
  return el;
}

function addSymbol(stack, name, size, color) {
  const s = SFSymbol.named(name) || SFSymbol.named('sparkles');
  s.applyFont(Font.semiboldSystemFont(size));
  const img = stack.addImage(s.image);
  img.imageSize = new Size(size, size);
  img.tintColor = color;
  return img;
}

function addBtn(parent, { icon, title, actionId, highlight, palette }) {
  const pill = parent.addStack();
  pill.layoutHorizontally();
  pill.centerAlignContent();
  pill.backgroundColor = highlight ? palette.accent : palette.pill;
  pill.cornerRadius = 11;
  pill.setPadding(5, 9, 5, 9);
  pill.spacing = 4;

  const fg = highlight ? Color.white() : palette.primary;
  addSymbol(pill, icon, 11, fg);
  if (title) {
    styleText(pill.addText(title), Font.semiboldSystemFont(10), fg, highlight ? { shadow: null } : palette, {
      lineLimit: 1,
    });
  }
  if (typeof pill.setAction === 'function') {
    pill.setAction(title || actionId, { id: actionId });
  }
  return pill;
}

const MODE_META = {
  food: { label: '今天吃什么', icon: 'fork.knife', nextLabel: '运势' },
  fortune: { label: '今日运势签', icon: 'sparkles', nextLabel: '硬币' },
  oracle: { label: '决策硬币骰', icon: 'dice.fill', nextLabel: '美食' },
};

// ============================================================================
// 小组件渲染
// ============================================================================
function buildWidget(family, state) {
  const palette = getPalette(state.theme, state.mode);
  const meta = MODE_META[state.mode] || MODE_META.food;
  const cur = state.results[state.mode] || rollForMode(state.mode, null);

  const widget = new ListWidget();
  widget.refreshAfterDate = new Date(Date.now() + 60 * 60 * 1000);
  applyBg(widget, palette);

  if (family === 'small') {
    widget.setPadding(13, 13, 13, 13);
    const head = widget.addStack();
    head.layoutHorizontally();
    head.centerAlignContent();
    head.spacing = 4;
    addSymbol(head, meta.icon, 11, palette.accent);
    styleText(head.addText(meta.label), Font.semiboldSystemFont(11), palette.accent, palette, { lineLimit: 1 });

    widget.addSpacer();

    if (state.mode === 'food') {
      styleText(widget.addText(cur.icon), Font.systemFont(28), palette.primary, palette);
      styleText(widget.addText(cur.name), Font.boldRoundedSystemFont(18), palette.primary, palette, {
        lineLimit: 1,
        minScale: 0.75,
      });
      styleText(widget.addText(cur.tip), Font.regularSystemFont(10), palette.secondary, palette, { lineLimit: 1 });
    } else if (state.mode === 'fortune') {
      styleText(widget.addText(`${cur.icon} ${cur.rank}`), Font.boldRoundedSystemFont(22), palette.primary, palette, {
        lineLimit: 1,
      });
      styleText(widget.addText(`宜：${cur.good}`), Font.regularSystemFont(10), palette.secondary, palette, {
        lineLimit: 2,
      });
    } else {
      styleText(widget.addText(`${cur.icon} ${cur.answer}`), Font.boldRoundedSystemFont(18), palette.primary, palette, {
        lineLimit: 1,
        minScale: 0.75,
      });
      styleText(widget.addText(`硬币：${cur.coin} · 🎲 ${cur.dice}`), Font.mediumSystemFont(11), palette.secondary, palette);
    }

    widget.addSpacer();
    addBtn(widget, { icon: 'shuffle', title: '再来一次', actionId: 'roll', highlight: true, palette });
    return widget;
  }

  const isLarge = family === 'large' || family === 'extraLarge' || family === 'extraLargePortrait';
  widget.setPadding(14, 16, 13, 16);

  // Header
  const header = widget.addStack();
  header.layoutHorizontally();
  header.centerAlignContent();
  header.spacing = 6;
  addSymbol(header, meta.icon, 13, palette.accent);
  styleText(header.addText(meta.label), Font.boldRoundedSystemFont(15), palette.accent, palette, { lineLimit: 1 });
  header.addSpacer();

  addBtn(header, {
    icon: 'arrow.left.arrow.right',
    title: meta.nextLabel,
    actionId: 'switch_mode',
    palette,
  });
  header.addSpacer(6);
  addBtn(header, {
    icon: 'shuffle',
    title: '抽一次',
    actionId: 'roll',
    highlight: true,
    palette,
  });

  widget.addSpacer(10);

  // Hero 卡片
  const card = widget.addStack();
  card.layoutHorizontally();
  card.centerAlignContent();
  card.backgroundColor = palette.card;
  card.cornerRadius = 14;
  card.setPadding(12, 14, 12, 14);
  card.spacing = 12;

  styleText(card.addText(cur.icon), Font.systemFont(isLarge ? 44 : 36), palette.primary, palette);

  const textCol = card.addStack();
  textCol.layoutVertically();
  textCol.spacing = 3;

  if (state.mode === 'food') {
    const titleRow = textCol.addStack();
    titleRow.layoutHorizontally();
    titleRow.centerAlignContent();
    titleRow.spacing = 6;
    styleText(titleRow.addText(cur.name), Font.boldRoundedSystemFont(isLarge ? 24 : 21), palette.primary, palette, {
      lineLimit: 1,
      minScale: 0.78,
    });
    styleText(titleRow.addText(`#${cur.tag}`), Font.semiboldSystemFont(10), palette.accent, palette, { lineLimit: 1 });
    styleText(textCol.addText(cur.tip), Font.regularSystemFont(12), palette.secondary, palette, {
      lineLimit: 2,
      minScale: 0.85,
    });
  } else if (state.mode === 'fortune') {
    const titleRow = textCol.addStack();
    titleRow.layoutHorizontally();
    titleRow.centerAlignContent();
    titleRow.spacing = 8;
    styleText(titleRow.addText(cur.rank), Font.boldRoundedSystemFont(isLarge ? 24 : 21), palette.primary, palette);
    styleText(
      titleRow.addText(`幸运色 ${cur.color} · No.${cur.luckyNumber}`),
      Font.mediumSystemFont(10),
      palette.accent,
      palette,
      { lineLimit: 1 }
    );
    styleText(textCol.addText(`宜：${cur.good}`), Font.regularSystemFont(11), palette.secondary, palette, { lineLimit: 1 });
    styleText(textCol.addText(`忌：${cur.avoid}`), Font.regularSystemFont(11), palette.muted, palette, { lineLimit: 1 });
  } else {
    const titleRow = textCol.addStack();
    titleRow.layoutHorizontally();
    titleRow.centerAlignContent();
    titleRow.spacing = 8;
    styleText(titleRow.addText(cur.answer), Font.boldRoundedSystemFont(isLarge ? 24 : 21), palette.primary, palette);
    styleText(titleRow.addText(`硬币 ${cur.coin} · 🎲 ${cur.dice}`), Font.semiboldSystemFont(11), palette.accent, palette);
    styleText(textCol.addText(cur.note), Font.regularSystemFont(12), palette.secondary, palette, { lineLimit: 1 });
  }

  card.addSpacer();

  if (isLarge && Array.isArray(state.history) && state.history.length > 0) {
    widget.addSpacer(12);
    const histCard = widget.addStack();
    histCard.layoutVertically();
    histCard.backgroundColor = palette.card;
    histCard.cornerRadius = 14;
    histCard.setPadding(11, 14, 11, 14);
    histCard.spacing = 5;

    styleText(histCard.addText('最近抽取记录'), Font.semiboldSystemFont(11), palette.muted, palette);
    for (const item of state.history.slice(0, 4)) {
      styleText(histCard.addText(`• ${item}`), Font.regularSystemFont(12), palette.secondary, palette, { lineLimit: 1 });
    }
  }

  widget.addSpacer();

  const footer = widget.addStack();
  footer.layoutHorizontally();
  styleText(footer.addText(`累计已抽取 ${state.rollCount} 次 · 点击右上角立即重抽`), Font.regularSystemFont(10), palette.muted, palette);
  footer.addSpacer();

  return widget;
}

async function runInAppMenu(state) {
  const alert = new Alert();
  alert.title = '🎲 每日决策盲盒';
  alert.message = `当前模式：${MODE_META[state.mode].label} ｜ 累计抽取 ${state.rollCount} 次`;
  alert.addAction('预览中号小组件 (Medium)');
  alert.addAction('预览大号小组件 (Large)');
  alert.addAction('预览小号小组件 (Small)');
  alert.addAction('立刻再抽一次');
  alert.addAction('切换模式（美食 / 运势 / 硬币）');
  alert.addCancelAction('取消');

  const idx = await alert.presentSheet();
  if (idx === -1) return;

  if (idx === 0) await buildWidget('medium', state).presentMedium();
  else if (idx === 1) await buildWidget('large', state).presentLarge();
  else if (idx === 2) await buildWidget('small', state).presentSmall();
  else if (idx === 3) {
    const next = handleAction(state, 'roll');
    saveState(next);
    await buildWidget('medium', next).presentMedium();
  } else if (idx === 4) {
    const next = handleAction(state, 'switch_mode');
    saveState(next);
    await buildWidget('medium', next).presentMedium();
  }
}

async function main() {
  let state = loadState();

  const param = typeof args !== 'undefined' && args.widgetParameter ? String(args.widgetParameter).trim().toLowerCase() : '';
  for (const token of param.split(/[\s,|]+/).filter(Boolean)) {
    if (['food', 'fortune', 'oracle'].includes(token)) state.mode = token;
    if (['auto', 'dark', 'light', 'transparent'].includes(token)) state.theme = token;
  }

  const action = typeof args !== 'undefined' ? args.widgetAction : null;
  if (action && action.id) {
    state = handleAction(state, action.id);
  }
  saveState(state);

  if (config.runsInWidget || (action && action.id)) {
    const widget = buildWidget(config.widgetFamily || 'medium', state);
    Script.setWidget(widget);
  } else {
    await runInAppMenu(state);
  }

  Script.complete();
}

await main();
