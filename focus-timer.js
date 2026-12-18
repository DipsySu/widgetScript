// Variables used by Scriptable.
// These must be at the very top of the file. Do not edit.
// icon-color: red; icon-glyph: clock;

/**
 * focus-timer.js — Scriptable 1.8+ 桌面番茄钟 & 专注打卡
 *
 * 主要特性：
 * - 桌面端直接控制：无需打开 App，点击小组件即可 开始 / 暂停 / 重置 / 切换专注与休息模式
 * - 实时逐秒倒计时：使用 iOS 原生 WidgetDate.applyTimerStyle()，锁屏与主屏幕实时跳秒
 * - 结束本地通知提醒：开始计时自动预约 iOS 本地通知，暂停或重置自动取消通知
 * - 每日目标打卡统计：自动记录今日完成番茄数、总专注分钟数，并用原生环形进度条展示达成率
 * - 支持 Small / Medium / Large / 锁屏小组件
 */

const USER_CONFIG = {
  // 专注时长（分钟）
  focusMinutes: 25,
  // 短休息时长（分钟）
  shortBreakMinutes: 5,
  // 长休息时长（分钟）
  longBreakMinutes: 15,
  // 每日目标番茄数
  dailyGoal: 6,
  // 是否开启计时结束本地通知
  enableNotification: true,
  // 主题：'auto' | 'dark' | 'light' | 'transparent'
  theme: 'auto',
};

const STATE_FILE = 'focus-timer-v1-state.json';
const NOTIF_ID = 'widget-script-focus-timer-done';

const MODES = {
  focus: { label: '专注中', idleLabel: '准备专注', minutes: () => USER_CONFIG.focusMinutes, icon: 'flame.fill' },
  shortBreak: { label: '短休息', idleLabel: '准备短休', minutes: () => USER_CONFIG.shortBreakMinutes, icon: 'cup.and.saucer.fill' },
  longBreak: { label: '长休息', idleLabel: '准备长休', minutes: () => USER_CONFIG.longBreakMinutes, icon: 'leaf.fill' },
};

// ============================================================================
// 状态管理与通知控制
// ============================================================================
function todayKey(now = new Date()) {
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
}

function defaultState() {
  return {
    mode: 'focus', // 'focus' | 'shortBreak' | 'longBreak'
    status: 'idle', // 'idle' | 'running' | 'paused' | 'done'
    remainingSec: USER_CONFIG.focusMinutes * 60,
    endAt: null,
    today: todayKey(),
    completedToday: 0,
    totalMinutesToday: 0,
    theme: USER_CONFIG.theme,
  };
}

function loadState() {
  try {
    const fm = FileManager.local();
    const path = fm.joinPath(fm.cacheDirectory(), STATE_FILE);
    if (!fm.fileExists(path)) return defaultState();
    const saved = JSON.parse(fm.readString(path));
    const merged = { ...defaultState(), ...saved };
    // 跨天重置今日统计
    const today = todayKey();
    if (merged.today !== today) {
      merged.today = today;
      merged.completedToday = 0;
      merged.totalMinutesToday = 0;
    }
    return merged;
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
    console.warn(`保存番茄钟状态失败: ${err.message}`);
  }
}

async function cancelEndNotification() {
  try {
    if (typeof Notification !== 'undefined' && typeof Notification.removePending === 'function') {
      await Notification.removePending([NOTIF_ID]);
    }
  } catch (err) {
    console.warn(`取消通知失败: ${err.message}`);
  }
}

async function scheduleEndNotification(mode, endAtMs) {
  if (!USER_CONFIG.enableNotification || typeof Notification === 'undefined') return;
  try {
    await cancelEndNotification();
    const n = new Notification();
    n.identifier = NOTIF_ID;
    n.title = mode === 'focus' ? '🍅 番茄专注完成！' : '☕ 休息结束！';
    n.body =
      mode === 'focus'
        ? `太棒了！刚刚完成 ${USER_CONFIG.focusMinutes} 分钟专注，起来喝口水吧。`
        : '休息时间到，准备好开启下一轮专注了吗？';
    n.sound = 'complete';
    n.setTriggerDate(new Date(endAtMs));
    await n.schedule();
  } catch (err) {
    console.warn(`预约通知失败: ${err.message}`);
  }
}

function settleTimer(state, nowMs) {
  if (state.status !== 'running' || !state.endAt) return state;
  if (nowMs >= state.endAt) {
    const next = { ...state, status: 'done', remainingSec: 0, endAt: null };
    if (next.mode === 'focus') {
      next.completedToday += 1;
      next.totalMinutesToday += USER_CONFIG.focusMinutes;
    }
    return next;
  }
  return {
    ...state,
    remainingSec: Math.max(0, Math.ceil((state.endAt - nowMs) / 1000)),
  };
}

async function handleAction(state, actionId, nowMs) {
  const next = { ...state };
  const modeDurationSec = MODES[next.mode].minutes() * 60;

  if (actionId === 'toggle') {
    if (next.status === 'running') {
      next.remainingSec = Math.max(0, Math.ceil((next.endAt - nowMs) / 1000));
      next.status = 'paused';
      next.endAt = null;
      await cancelEndNotification();
    } else {
      const dur = next.status === 'paused' && next.remainingSec > 0 ? next.remainingSec : modeDurationSec;
      next.remainingSec = dur;
      next.endAt = nowMs + dur * 1000;
      next.status = 'running';
      await scheduleEndNotification(next.mode, next.endAt);
    }
  } else if (actionId === 'reset') {
    next.status = 'idle';
    next.remainingSec = modeDurationSec;
    next.endAt = null;
    await cancelEndNotification();
  } else if (actionId === 'switch_mode') {
    const order = ['focus', 'shortBreak', 'longBreak'];
    const nextMode = order[(order.indexOf(next.mode) + 1) % order.length];
    next.mode = nextMode;
    next.status = 'idle';
    next.remainingSec = MODES[nextMode].minutes() * 60;
    next.endAt = null;
    await cancelEndNotification();
  }

  return next;
}

function formatMMSS(sec) {
  const s = Math.max(0, Math.floor(sec));
  const m = Math.floor(s / 60);
  const r = s % 60;
  return `${String(m).padStart(2, '0')}:${String(r).padStart(2, '0')}`;
}

// ============================================================================
// 主题与 UI 工具
// ============================================================================
function getPalette(themeName, mode) {
  const isBreak = mode !== 'focus';
  const isTransparent = themeName === 'transparent';

  const accentLight = isBreak ? new Color('#059669') : new Color('#E11D48');
  const accentDark = isBreak ? new Color('#34D399') : new Color('#FB7185');

  if (themeName === 'light') {
    return {
      isTransparent: false,
      bg: isBreak ? [new Color('#ECFDF5'), new Color('#D1FAE5')] : [new Color('#FFF1F2'), new Color('#FFE4E6')],
      card: new Color('#FFFFFF', 0.8),
      pill: new Color('#0F172A', 0.08),
      primary: new Color('#0F172A'),
      secondary: new Color('#475569'),
      muted: new Color('#64748B'),
      accent: accentLight,
      track: new Color('#0F172A', 0.12),
      shadow: null,
    };
  }
  if (themeName === 'dark' || isTransparent) {
    return {
      isTransparent,
      bg: isBreak ? [new Color('#06281E'), new Color('#0F172A')] : [new Color('#260D17'), new Color('#0F172A')],
      card: new Color('#FFFFFF', isTransparent ? 0.16 : 0.08),
      pill: new Color('#FFFFFF', isTransparent ? 0.22 : 0.14),
      primary: new Color('#F8FAFC'),
      secondary: new Color('#CBD5E1'),
      muted: new Color('#94A3B8'),
      accent: accentDark,
      track: new Color('#FFFFFF', 0.18),
      shadow: isTransparent ? new Color('#000000', 0.45) : null,
    };
  }
  return {
    isTransparent: false,
    bg: isBreak
      ? [Color.dynamic(new Color('#ECFDF5'), new Color('#06281E')), Color.dynamic(new Color('#D1FAE5'), new Color('#0F172A'))]
      : [Color.dynamic(new Color('#FFF1F2'), new Color('#260D17')), Color.dynamic(new Color('#FFE4E6'), new Color('#0F172A'))],
    card: Color.dynamic(new Color('#FFFFFF', 0.8), new Color('#FFFFFF', 0.08)),
    pill: Color.dynamic(new Color('#0F172A', 0.08), new Color('#FFFFFF', 0.14)),
    primary: Color.dynamic(new Color('#0F172A'), new Color('#F8FAFC')),
    secondary: Color.dynamic(new Color('#475569'), new Color('#CBD5E1')),
    muted: Color.dynamic(new Color('#64748B'), new Color('#94A3B8')),
    accent: Color.dynamic(accentLight, accentDark),
    track: Color.dynamic(new Color('#0F172A', 0.12), new Color('#FFFFFF', 0.18)),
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
  const s = SFSymbol.named(name) || SFSymbol.named('timer');
  s.applyFont(Font.semiboldSystemFont(size));
  const img = stack.addImage(s.image);
  img.imageSize = new Size(size, size);
  img.tintColor = color;
  return img;
}

function addActionBtn(parent, { icon, title, actionId, highlight, palette }) {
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

function addCountdownDisplay(parent, state, fontSize, palette) {
  if (state.status === 'running' && state.endAt) {
    const d = parent.addDate(new Date(state.endAt));
    d.applyTimerStyle();
    return styleText(d, Font.boldMonospacedSystemFont(fontSize), palette.primary, palette, {
      lineLimit: 1,
      minScale: 0.75,
    });
  }
  const text = state.status === 'done' ? '00:00' : formatMMSS(state.remainingSec);
  const t = parent.addText(text);
  return styleText(t, Font.boldMonospacedSystemFont(fontSize), palette.primary, palette, {
    lineLimit: 1,
    minScale: 0.75,
  });
}

function addGoalRing(parent, completed, goal, size, palette) {
  const pct = Math.min(100, Math.round((completed / Math.max(1, goal)) * 100));
  if (typeof parent.addProgress === 'function') {
    const ring = parent.addProgress(pct, {
      style: 'circular',
      progressColor: palette.accent,
      trackColor: palette.track,
      thickness: 6,
    });
    ring.size = new Size(size, size);
    styleText(ring.addText(`${completed}/${goal}`), Font.boldRoundedSystemFont(12), palette.primary, palette, {
      lineLimit: 1,
      minScale: 0.7,
    });
    return ring;
  }
  const box = parent.addStack();
  box.size = new Size(size, size);
  box.centerAlignContent();
  box.backgroundColor = palette.track;
  box.cornerRadius = size / 2;
  styleText(box.addText(`${completed}/${goal}`), Font.boldRoundedSystemFont(12), palette.accent, palette);
  return box;
}

// ============================================================================
// 小组件渲染
// ============================================================================
function buildWidget(family, state) {
  const palette = getPalette(state.theme, state.mode);
  const modeMeta = MODES[state.mode];
  const statusLabel =
    state.status === 'running'
      ? modeMeta.label
      : state.status === 'paused'
        ? '已暂停'
        : state.status === 'done'
          ? '本轮完成 🎉'
          : modeMeta.idleLabel;

  const widget = new ListWidget();
  // 如果正在计时，提示系统在计时结束时刷新小组件
  if (state.status === 'running' && state.endAt) {
    widget.refreshAfterDate = new Date(state.endAt + 2000);
  } else {
    widget.refreshAfterDate = new Date(Date.now() + 30 * 60 * 1000);
  }

  if (family === 'accessoryRectangular' || family === 'accessoryCircular' || family === 'accessoryInline') {
    widget.addAccessoryWidgetBackground = true;
    if (family === 'accessoryInline') {
      const t = widget.addText(`🍅 ${statusLabel} · 今日 ${state.completedToday}/${USER_CONFIG.dailyGoal}`);
      t.font = Font.mediumSystemFont(12);
    } else if (family === 'accessoryCircular') {
      if (state.status === 'running' && state.endAt) {
        const d = widget.addDate(new Date(state.endAt));
        d.applyTimerStyle();
        d.font = Font.boldMonospacedSystemFont(12);
      } else {
        const t = widget.addText(`${state.completedToday}/${USER_CONFIG.dailyGoal}`);
        t.font = Font.boldRoundedSystemFont(14);
      }
    } else {
      const l1 = widget.addText(`🍅 ${statusLabel}`);
      l1.font = Font.boldSystemFont(12);
      if (state.status === 'running' && state.endAt) {
        const d = widget.addDate(new Date(state.endAt));
        d.applyTimerStyle();
        d.font = Font.boldMonospacedSystemFont(16);
      } else {
        const t = widget.addText(formatMMSS(state.remainingSec));
        t.font = Font.boldMonospacedSystemFont(16);
      }
      const l3 = widget.addText(`今日 ${state.completedToday}/${USER_CONFIG.dailyGoal} 番茄`);
      l3.font = Font.regularSystemFont(10);
      l3.textOpacity = 0.8;
    }
    return widget;
  }

  applyBg(widget, palette);

  if (family === 'small') {
    widget.setPadding(14, 14, 14, 14);
    const head = widget.addStack();
    head.layoutHorizontally();
    head.centerAlignContent();
    head.spacing = 4;
    addSymbol(head, modeMeta.icon, 12, palette.accent);
    styleText(head.addText(statusLabel), Font.semiboldSystemFont(11), palette.accent, palette, { lineLimit: 1 });

    widget.addSpacer();
    addCountdownDisplay(widget, state, 30, palette);
    widget.addSpacer(4);
    styleText(
      widget.addText(`今日 ${state.completedToday}/${USER_CONFIG.dailyGoal} · ${state.totalMinutesToday} 分钟`),
      Font.regularSystemFont(10),
      palette.secondary,
      palette,
      { lineLimit: 1 }
    );
    widget.addSpacer();

    const row = widget.addStack();
    row.layoutHorizontally();
    row.spacing = 6;
    addActionBtn(row, {
      icon: state.status === 'running' ? 'pause.fill' : 'play.fill',
      title: state.status === 'running' ? '暂停' : '开始',
      actionId: 'toggle',
      highlight: true,
      palette,
    });
    addActionBtn(row, { icon: 'arrow.counterclockwise', actionId: 'reset', palette });
    return widget;
  }

  // Medium & Large
  const isLarge = family === 'large' || family === 'extraLarge' || family === 'extraLargePortrait';
  widget.setPadding(15, 16, 14, 16);

  const header = widget.addStack();
  header.layoutHorizontally();
  header.centerAlignContent();
  header.spacing = 6;
  addSymbol(header, modeMeta.icon, 14, palette.accent);
  styleText(header.addText(statusLabel), Font.boldRoundedSystemFont(15), palette.accent, palette, { lineLimit: 1 });
  header.addSpacer();
  addActionBtn(header, {
    icon: 'arrow.left.arrow.right',
    title: state.mode === 'focus' ? '切短休' : state.mode === 'shortBreak' ? '切长休' : '切专注',
    actionId: 'switch_mode',
    palette,
  });

  widget.addSpacer(isLarge ? 16 : 8);

  const body = widget.addStack();
  body.layoutHorizontally();
  body.centerAlignContent();
  body.spacing = 14;

  // 左侧大倒计时
  const timerCol = body.addStack();
  timerCol.layoutVertically();
  timerCol.spacing = 4;
  addCountdownDisplay(timerCol, state, isLarge ? 48 : 38, palette);
  styleText(
    timerCol.addText(`今日累计专注 ${state.totalMinutesToday} 分钟`),
    Font.regularSystemFont(11),
    palette.secondary,
    palette,
    { lineLimit: 1 }
  );

  body.addSpacer();

  // 右侧目标进度环
  const ringCol = body.addStack();
  ringCol.layoutVertically();
  ringCol.centerAlignContent();
  ringCol.spacing = 4;
  addGoalRing(ringCol, state.completedToday, USER_CONFIG.dailyGoal, isLarge ? 68 : 54, palette);
  styleText(ringCol.addText('今日目标'), Font.mediumSystemFont(10), palette.muted, palette);

  if (isLarge) {
    widget.addSpacer(18);
    const card = widget.addStack();
    card.layoutVertically();
    card.backgroundColor = palette.card;
    card.cornerRadius = 14;
    card.setPadding(12, 14, 12, 14);
    card.spacing = 6;
    styleText(card.addText('今日番茄记录'), Font.semiboldSystemFont(12), palette.primary, palette);
    const icons =
      state.completedToday > 0
        ? '🍅'.repeat(Math.min(12, state.completedToday)) +
          '⚪'.repeat(Math.max(0, USER_CONFIG.dailyGoal - state.completedToday))
        : '⚪'.repeat(USER_CONFIG.dailyGoal) + '  点击下方开始第一个番茄';
    styleText(card.addText(icons), Font.regularSystemFont(13), palette.secondary, palette, { lineLimit: 2 });
  }

  widget.addSpacer();

  // 底部交互按钮栏
  const btnRow = widget.addStack();
  btnRow.layoutHorizontally();
  btnRow.centerAlignContent();
  btnRow.spacing = 8;

  addActionBtn(btnRow, {
    icon: state.status === 'running' ? 'pause.fill' : 'play.fill',
    title: state.status === 'running' ? '暂停' : state.status === 'paused' ? '继续' : '开始计时',
    actionId: 'toggle',
    highlight: true,
    palette,
  });
  addActionBtn(btnRow, { icon: 'arrow.counterclockwise', title: '重置', actionId: 'reset', palette });
  btnRow.addSpacer();

  return widget;
}

async function runInAppMenu(state, nowMs) {
  const alert = new Alert();
  alert.title = '🍅 桌面番茄钟';
  alert.message = `当前：${MODES[state.mode].label} ｜ 今日完成 ${state.completedToday}/${USER_CONFIG.dailyGoal}`;
  alert.addAction('预览中号小组件 (Medium)');
  alert.addAction('预览大号小组件 (Large)');
  alert.addAction('预览小号小组件 (Small)');
  alert.addAction(state.status === 'running' ? '暂停计时' : '开始计时');
  alert.addAction('切换模式（专注 / 短休 / 长休）');
  alert.addAction('重置计时器');
  alert.addCancelAction('取消');

  const idx = await alert.presentSheet();
  if (idx === -1) return;

  if (idx === 0) await buildWidget('medium', state).presentMedium();
  else if (idx === 1) await buildWidget('large', state).presentLarge();
  else if (idx === 2) await buildWidget('small', state).presentSmall();
  else if (idx === 3) {
    const next = await handleAction(state, 'toggle', nowMs);
    saveState(next);
    await buildWidget('medium', next).presentMedium();
  } else if (idx === 4) {
    const next = await handleAction(state, 'switch_mode', nowMs);
    saveState(next);
    await buildWidget('medium', next).presentMedium();
  } else if (idx === 5) {
    const next = await handleAction(state, 'reset', nowMs);
    saveState(next);
    await buildWidget('medium', next).presentMedium();
  }
}

async function main() {
  const nowMs = Date.now();
  let state = settleTimer(loadState(), nowMs);

  const param = typeof args !== 'undefined' && args.widgetParameter ? String(args.widgetParameter).trim().toLowerCase() : '';
  if (['auto', 'dark', 'light', 'transparent'].includes(param)) {
    state.theme = param;
  }

  const action = typeof args !== 'undefined' ? args.widgetAction : null;
  if (action && action.id) {
    state = await handleAction(state, action.id, nowMs);
  }
  saveState(state);

  if (config.runsInWidget || (action && action.id)) {
    const widget = buildWidget(config.widgetFamily || 'medium', state);
    Script.setWidget(widget);
  } else {
    await runInAppMenu(state, nowMs);
  }

  Script.complete();
}

await main();
