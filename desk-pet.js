// Variables used by Scriptable.
// These must be at the very top of the file. Do not edit.
// icon-color: pink; icon-glyph: paw;

/**
 * desk-pet.js — Scriptable 1.8+ 桌面电子宠物
 *
 * 玩法特性：
 * - 直接在 iPhone 主屏幕点击按钮互动：喂食 / 撸一撸 / 睡觉(叫醒)
 * - 真实时间衰减机制：饥饿、心情、精力会随时间自然变化，睡觉时精力恢复加快
 * - 成长与进化系统：互动获得经验值（XP），从 🥚 蛋 → 🐣 幼崽 → 🐱 成长体 → 👑 桌面霸主
 * - 原生进度条（addProgress）实时展示饱食度 / 心情 / 精力
 * - 支持 Small / Medium / Large / 锁屏小组件，支持自动深浅色与原生透明背景
 */

const USER_CONFIG = {
  // 宠物名字
  petName: '团子',

  // 主题风格：'auto' | 'dark' | 'light' | 'transparent'
  theme: 'auto',

  // 宠物形态图标主题：'cat'（小猫）| 'dog'（小狗）| 'dragon'（小龙）
  species: 'cat',
};

const STATE_FILE = 'desk-pet-v1-state.json';

const SPECIES_STAGES = {
  cat: [
    { minLv: 1, icon: '🥚', title: '神秘蛋' },
    { minLv: 2, icon: '🐣', title: '奶团幼崽' },
    { minLv: 5, icon: '🐱', title: '元气小猫' },
    { minLv: 10, icon: '🦁', title: '桌面霸主' },
  ],
  dog: [
    { minLv: 1, icon: '🥚', title: '神秘蛋' },
    { minLv: 2, icon: '🐶', title: '小奶狗' },
    { minLv: 5, icon: '🐕', title: '拆家健将' },
    { minLv: 10, icon: '🦊', title: '九尾灵犬' },
  ],
  dragon: [
    { minLv: 1, icon: '🥚', title: '龙蛋' },
    { minLv: 2, icon: '🦎', title: '小火蜥' },
    { minLv: 5, icon: '🦖', title: '暴走恐龙' },
    { minLv: 10, icon: '🐉', title: '云端神龙' },
  ],
};

// ============================================================================
// 状态持久化与时间模拟
// ============================================================================
function getFM() {
  return FileManager.local();
}

function defaultPetState(now) {
  return {
    name: USER_CONFIG.petName,
    species: USER_CONFIG.species,
    theme: USER_CONFIG.theme,
    hunger: 82,
    mood: 85,
    energy: 88,
    xp: 0,
    level: 1,
    sleeping: false,
    interactions: 0,
    lastSpeech: '你好呀！点右边按钮和我玩吧～',
    lastTick: now,
    createdAt: now,
  };
}

function loadState(now) {
  try {
    const fm = getFM();
    const path = fm.joinPath(fm.cacheDirectory(), STATE_FILE);
    if (!fm.fileExists(path)) return defaultPetState(now);
    const parsed = JSON.parse(fm.readString(path));
    return { ...defaultPetState(now), ...parsed };
  } catch (err) {
    return defaultPetState(now);
  }
}

function saveState(state) {
  try {
    const fm = getFM();
    const path = fm.joinPath(fm.cacheDirectory(), STATE_FILE);
    fm.writeString(path, JSON.stringify(state));
  } catch (err) {
    console.warn(`保存宠物状态失败: ${err.message}`);
  }
}

function clamp(v, min = 0, max = 100) {
  return Math.round(Math.min(max, Math.max(min, v)));
}

function applyTimeDecay(state, now) {
  const elapsedHours = Math.max(0, (now - (state.lastTick || now)) / (3600 * 1000));
  if (elapsedHours < 0.02) return state;

  const next = { ...state, lastTick: now };
  if (next.sleeping) {
    // 睡觉时精力快速回复，饱食度缓慢下降
    next.energy = clamp(next.energy + elapsedHours * 18);
    next.hunger = clamp(next.hunger - elapsedHours * 2.5);
    next.mood = clamp(next.mood + elapsedHours * 2);
    if (next.energy >= 100) {
      next.sleeping = false;
      next.lastSpeech = '睡饱啦！精神满满 ☀️';
    }
  } else {
    next.hunger = clamp(next.hunger - elapsedHours * 5.5);
    next.energy = clamp(next.energy - elapsedHours * 4.0);
    const moodDrop = next.hunger < 25 ? 7.0 : 3.5;
    next.mood = clamp(next.mood - elapsedHours * moodDrop);
  }
  return next;
}

function addXp(state, amount) {
  state.xp += amount;
  let needed = state.level * 40;
  let leveledUp = false;
  while (state.xp >= needed) {
    state.xp -= needed;
    state.level += 1;
    needed = state.level * 40;
    leveledUp = true;
  }
  return leveledUp;
}

function handleInteraction(state, actionId) {
  const next = { ...state };
  let leveledUp = false;

  if (actionId === 'feed') {
    if (next.sleeping) {
      next.sleeping = false;
    }
    if (next.hunger >= 95) {
      next.mood = clamp(next.mood + 3);
      next.lastSpeech = '吃太撑啦，再塞要变圆球了 🍙';
    } else {
      next.hunger = clamp(next.hunger + 26);
      next.mood = clamp(next.mood + 6);
      next.energy = clamp(next.energy + 4);
      next.interactions += 1;
      leveledUp = addXp(next, 14);
      const snacks = ['小鱼干', '草莓蛋糕', '热牛奶', '脆脆饼干', '溏心蛋'];
      const snack = snacks[next.interactions % snacks.length];
      next.lastSpeech = leveledUp
        ? `吃了${snack}，叮！升到 Lv.${next.level} 啦 🎉`
        : `啊呜～${snack}好好吃！`;
    }
  } else if (actionId === 'play') {
    if (next.sleeping) {
      next.lastSpeech = '嘘…还在呼呼大睡呢 (zzZ)';
    } else if (next.energy < 15) {
      next.lastSpeech = '好困呀，先让我睡一觉吧 😪';
    } else {
      next.mood = clamp(next.mood + 24);
      next.energy = clamp(next.energy - 12);
      next.hunger = clamp(next.hunger - 6);
      next.interactions += 1;
      leveledUp = addXp(next, 18);
      const lines = ['被撸得好舒服～呼噜呼噜', '贴贴！今天也要开心呀', '转圈圈接飞盘！太好玩了', '嘿嘿，最喜欢你啦 ♡'];
      next.lastSpeech = leveledUp
        ? `玩得超开心！进化升级 Lv.${next.level} ✨`
        : lines[next.interactions % lines.length];
    }
  } else if (actionId === 'sleep') {
    next.sleeping = !next.sleeping;
    if (next.sleeping) {
      next.lastSpeech = '盖好小被子，晚安… (zzZ)';
    } else {
      next.mood = clamp(next.mood + 4);
      next.lastSpeech = '伸个懒腰～早安！';
    }
  }
  return next;
}

function getStage(state) {
  const list = SPECIES_STAGES[state.species] || SPECIES_STAGES.cat;
  let current = list[0];
  for (const s of list) {
    if (state.level >= s.minLv) current = s;
  }
  return current;
}

function getMoodFace(state) {
  if (state.sleeping) return '(－ω－) zzZ';
  if (state.hunger < 25) return '(｡•́︿•̀｡) 饿了';
  if (state.energy < 20) return '(￣ρ￣)..zzZZ';
  if (state.mood >= 80) return '(*≧ω≦) 超开心';
  if (state.mood >= 45) return '(◕ᴗ◕✿) 悠闲';
  return '(・へ・) 想要抱抱';
}

// ============================================================================
// 主题与 UI 工具
// ============================================================================
function getPalette(themeName) {
  const isTransparent = themeName === 'transparent';
  if (themeName === 'light') {
    return {
      isTransparent: false,
      bg: [new Color('#FFF7ED'), new Color('#FCE7F3')],
      card: new Color('#FFFFFF', 0.8),
      pill: new Color('#0F172A', 0.08),
      primary: new Color('#1E293B'),
      secondary: new Color('#475569'),
      muted: new Color('#64748B'),
      hunger: new Color('#F97316'),
      mood: new Color('#EC4899'),
      energy: new Color('#10B981'),
      accent: new Color('#8B5CF6'),
      track: new Color('#0F172A', 0.1),
      shadow: null,
    };
  }
  if (themeName === 'dark' || isTransparent) {
    return {
      isTransparent,
      bg: [new Color('#1A1025'), new Color('#111827')],
      card: new Color('#FFFFFF', isTransparent ? 0.16 : 0.09),
      pill: new Color('#FFFFFF', isTransparent ? 0.22 : 0.13),
      primary: new Color('#F8FAFC'),
      secondary: new Color('#CBD5E1'),
      muted: new Color('#94A3B8'),
      hunger: new Color('#FB923C'),
      mood: new Color('#F472B6'),
      energy: new Color('#34D399'),
      accent: new Color('#A78BFA'),
      track: new Color('#FFFFFF', 0.18),
      shadow: isTransparent ? new Color('#000000', 0.45) : null,
    };
  }
  return {
    isTransparent: false,
    bg: [
      Color.dynamic(new Color('#FFF7ED'), new Color('#1A1025')),
      Color.dynamic(new Color('#FCE7F3'), new Color('#111827')),
    ],
    card: Color.dynamic(new Color('#FFFFFF', 0.8), new Color('#FFFFFF', 0.09)),
    pill: Color.dynamic(new Color('#0F172A', 0.08), new Color('#FFFFFF', 0.13)),
    primary: Color.dynamic(new Color('#1E293B'), new Color('#F8FAFC')),
    secondary: Color.dynamic(new Color('#475569'), new Color('#CBD5E1')),
    muted: Color.dynamic(new Color('#64748B'), new Color('#94A3B8')),
    hunger: Color.dynamic(new Color('#EA580C'), new Color('#FB923C')),
    mood: Color.dynamic(new Color('#DB2777'), new Color('#F472B6')),
    energy: Color.dynamic(new Color('#059669'), new Color('#34D399')),
    accent: Color.dynamic(new Color('#7C3AED'), new Color('#A78BFA')),
    track: Color.dynamic(new Color('#0F172A', 0.11), new Color('#FFFFFF', 0.18)),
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

function addBar(parent, val, { width = 105, height = 5, color, palette }) {
  if (typeof parent.addProgress === 'function') {
    const bar = parent.addProgress(clamp(val), {
      style: 'linear',
      progressColor: color,
      trackColor: palette.track,
      thickness: height,
    });
    bar.size = new Size(width, height);
    return bar;
  }
  const n = Math.round(clamp(val) / 10);
  const t = parent.addText('━'.repeat(n) + '─'.repeat(10 - n));
  return styleText(t, Font.mediumMonospacedSystemFont(9), color, palette, { lineLimit: 1 });
}

function addBtn(parent, { icon, title, actionId, color, palette }) {
  const pill = parent.addStack();
  pill.layoutHorizontally();
  pill.centerAlignContent();
  pill.backgroundColor = palette.pill;
  pill.cornerRadius = 11;
  pill.setPadding(5, 8, 5, 8);
  pill.spacing = 4;

  addSymbol(pill, icon, 11, color || palette.primary);
  if (title) {
    const t = pill.addText(title);
    styleText(t, Font.semiboldSystemFont(10), palette.primary, palette, { lineLimit: 1 });
  }
  if (typeof pill.setAction === 'function') {
    pill.setAction(title || actionId, { id: actionId });
  }
  return pill;
}

function addStatRow(parent, { icon, label, value, color, width, palette }) {
  const block = parent.addStack();
  block.layoutVertically();
  block.spacing = 2;

  const row = block.addStack();
  row.layoutHorizontally();
  row.centerAlignContent();
  row.spacing = 4;
  addSymbol(row, icon, 10, color);
  styleText(row.addText(label), Font.mediumSystemFont(10), palette.secondary, palette, { lineLimit: 1 });
  row.addSpacer();
  styleText(row.addText(`${value}%`), Font.semiboldMonospacedSystemFont(10), color, palette, { lineLimit: 1 });

  addBar(block, value, { width, height: 5, color, palette });
}

// ============================================================================
// 小组件渲染
// ============================================================================
function buildWidget(family, state) {
  const palette = getPalette(state.theme);
  const stage = getStage(state);
  const face = getMoodFace(state);
  const widget = new ListWidget();
  widget.refreshAfterDate = new Date(Date.now() + 30 * 60 * 1000);

  if (family === 'accessoryRectangular' || family === 'accessoryCircular' || family === 'accessoryInline') {
    widget.addAccessoryWidgetBackground = true;
    if (family === 'accessoryInline') {
      const t = widget.addText(`${stage.icon} ${state.name} Lv.${state.level} · 饱${state.hunger}%`);
      t.font = Font.mediumSystemFont(12);
    } else if (family === 'accessoryCircular') {
      const t = widget.addText(stage.icon);
      t.font = Font.systemFont(24);
    } else {
      const l1 = widget.addText(`${stage.icon} ${state.name} · Lv.${state.level}`);
      l1.font = Font.boldSystemFont(13);
      const l2 = widget.addText(face);
      l2.font = Font.regularSystemFont(11);
      const l3 = widget.addText(`饱${state.hunger}% 乐${state.mood}% 精${state.energy}%`);
      l3.font = Font.mediumMonospacedSystemFont(10);
      l3.textOpacity = 0.85;
    }
    return widget;
  }

  applyBg(widget, palette);

  if (family === 'small') {
    widget.setPadding(12, 13, 12, 13);
    const head = widget.addStack();
    head.layoutHorizontally();
    head.centerAlignContent();
    styleText(head.addText(state.name), Font.boldRoundedSystemFont(15), palette.primary, palette, { lineLimit: 1 });
    head.addSpacer();
    styleText(head.addText(`Lv.${state.level}`), Font.boldMonospacedSystemFont(11), palette.accent, palette);

    widget.addSpacer(4);
    const petRow = widget.addStack();
    petRow.layoutHorizontally();
    petRow.centerAlignContent();
    petRow.spacing = 6;
    styleText(petRow.addText(stage.icon), Font.systemFont(34), palette.primary, palette);
    const info = petRow.addStack();
    info.layoutVertically();
    styleText(info.addText(stage.title), Font.semiboldSystemFont(11), palette.secondary, palette, { lineLimit: 1 });
    styleText(info.addText(face), Font.regularSystemFont(10), palette.muted, palette, { lineLimit: 1, minScale: 0.75 });

    widget.addSpacer();
    addStatRow(widget, { icon: 'fork.knife', label: '饱食', value: state.hunger, color: palette.hunger, width: 124, palette });
    widget.addSpacer(4);
    addStatRow(widget, { icon: 'heart.fill', label: '心情', value: state.mood, color: palette.mood, width: 124, palette });
    return widget;
  }

  // Medium & Large
  const isLarge = family === 'large' || family === 'extraLarge' || family === 'extraLargePortrait';
  widget.setPadding(14, 16, 13, 16);

  // Header
  const header = widget.addStack();
  header.layoutHorizontally();
  header.centerAlignContent();
  header.spacing = 6;
  styleText(header.addText(`${state.name}`), Font.boldRoundedSystemFont(isLarge ? 20 : 17), palette.primary, palette, {
    lineLimit: 1,
  });
  styleText(header.addText(`${stage.title} · Lv.${state.level}`), Font.semiboldSystemFont(11), palette.accent, palette, {
    lineLimit: 1,
  });
  header.addSpacer();
  styleText(header.addText(face), Font.mediumSystemFont(11), palette.muted, palette, {
    lineLimit: 1,
    minScale: 0.8,
  });

  widget.addSpacer(10);

  // Body
  const body = widget.addStack();
  body.layoutHorizontally();
  body.centerAlignContent();
  body.spacing = 12;

  // 左侧宠物卡片
  const petCard = body.addStack();
  petCard.layoutVertically();
  petCard.centerAlignContent();
  petCard.backgroundColor = palette.card;
  petCard.cornerRadius = 14;
  petCard.setPadding(10, 12, 10, 12);

  styleText(petCard.addText(stage.icon), Font.systemFont(isLarge ? 56 : 42), palette.primary, palette);
  petCard.addSpacer(4);
  const xpNeed = state.level * 40;
  styleText(petCard.addText(`XP ${state.xp}/${xpNeed}`), Font.mediumMonospacedSystemFont(9), palette.muted, palette, {
    lineLimit: 1,
  });

  // 右侧三条属性进度
  const statsCol = body.addStack();
  statsCol.layoutVertically();
  statsCol.spacing = 6;
  const barW = isLarge ? 165 : 148;
  addStatRow(statsCol, { icon: 'fork.knife', label: '饱食度', value: state.hunger, color: palette.hunger, width: barW, palette });
  addStatRow(statsCol, { icon: 'heart.fill', label: '心情值', value: state.mood, color: palette.mood, width: barW, palette });
  addStatRow(statsCol, { icon: 'bolt.fill', label: '精力值', value: state.energy, color: palette.energy, width: barW, palette });

  widget.addSpacer(isLarge ? 14 : 8);

  // 对话气泡
  const bubble = widget.addStack();
  bubble.layoutHorizontally();
  bubble.centerAlignContent();
  bubble.backgroundColor = palette.card;
  bubble.cornerRadius = 10;
  bubble.setPadding(6, 10, 6, 10);
  styleText(bubble.addText(`💬 ${state.lastSpeech}`), Font.mediumSystemFont(isLarge ? 13 : 11), palette.primary, palette, {
    lineLimit: isLarge ? 2 : 1,
    minScale: 0.8,
  });
  bubble.addSpacer();

  if (isLarge) {
    widget.addSpacer(12);
    const days = Math.max(1, Math.floor((Date.now() - state.createdAt) / (86400 * 1000)) + 1);
    const metaRow = widget.addStack();
    metaRow.layoutHorizontally();
    styleText(metaRow.addText(`已陪伴你 ${days} 天 · 累计互动 ${state.interactions} 次`), Font.regularSystemFont(11), palette.muted, palette);
    metaRow.addSpacer();
  }

  widget.addSpacer();

  // 底部交互按钮栏（Scriptable 1.8）
  const btnRow = widget.addStack();
  btnRow.layoutHorizontally();
  btnRow.centerAlignContent();
  btnRow.spacing = 8;

  addBtn(btnRow, { icon: 'fork.knife', title: '喂食', actionId: 'feed', color: palette.hunger, palette });
  addBtn(btnRow, { icon: 'hand.wave.fill', title: '撸一撸', actionId: 'play', color: palette.mood, palette });
  addBtn(btnRow, {
    icon: state.sleeping ? 'sun.max.fill' : 'moon.zzz.fill',
    title: state.sleeping ? '叫醒' : '睡觉',
    actionId: 'sleep',
    color: palette.energy,
    palette,
  });
  btnRow.addSpacer();

  return widget;
}

async function runInAppMenu(state) {
  const alert = new Alert();
  alert.title = `🐾 ${state.name} (Lv.${state.level})`;
  alert.message = `饱食 ${state.hunger}% ｜ 心情 ${state.mood}% ｜ 精力 ${state.energy}%`;
  alert.addAction('预览中号小组件 (Medium)');
  alert.addAction('预览大号小组件 (Large)');
  alert.addAction('预览小号小组件 (Small)');
  alert.addAction('喂食 (+饱食)');
  alert.addAction('撸一撸 (+心情)');
  alert.addAction(state.sleeping ? '叫醒宠物' : '哄去睡觉');
  alert.addDestructiveAction('重置宠物档案');
  alert.addCancelAction('取消');

  const idx = await alert.presentSheet();
  if (idx === -1) return;

  if (idx === 0) await buildWidget('medium', state).presentMedium();
  else if (idx === 1) await buildWidget('large', state).presentLarge();
  else if (idx === 2) await buildWidget('small', state).presentSmall();
  else if (idx === 3) {
    const next = handleInteraction(state, 'feed');
    saveState(next);
    await buildWidget('medium', next).presentMedium();
  } else if (idx === 4) {
    const next = handleInteraction(state, 'play');
    saveState(next);
    await buildWidget('medium', next).presentMedium();
  } else if (idx === 5) {
    const next = handleInteraction(state, 'sleep');
    saveState(next);
    await buildWidget('medium', next).presentMedium();
  } else if (idx === 6) {
    const fresh = defaultPetState(Date.now());
    saveState(fresh);
    await buildWidget('medium', fresh).presentMedium();
  }
}

async function main() {
  const now = Date.now();
  let state = applyTimeDecay(loadState(now), now);

  // 支持通过 widgetParameter 覆盖主题（例如 transparent / dark / light）
  const param = typeof args !== 'undefined' && args.widgetParameter ? String(args.widgetParameter).trim().toLowerCase() : '';
  if (['auto', 'dark', 'light', 'transparent'].includes(param)) {
    state.theme = param;
  }

  const action = typeof args !== 'undefined' ? args.widgetAction : null;
  if (action && action.id) {
    state = handleInteraction(state, action.id);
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
