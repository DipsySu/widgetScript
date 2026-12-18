// Variables used by Scriptable.
// These must be at the very top of the file. Do not edit.
// icon-color: cyan; icon-glyph: magic;

/**
 * hello-self.js v2.0 — 适配 Scriptable 1.8+ (iOS 17 / 18 / 26 / 27)
 *
 * 主要特性：
 * - 桌面端直接交互（Scriptable 1.8）：点击小组件内按钮即可切换「天气 / 诗词」或刷新数据
 * - 原生进度条与进度环（addProgress）+ 向下兼容旧版 Scriptable
 * - 零配置开箱即用：默认使用免费免 Key 的 Open-Meteo 天气接口，同时完整兼容彩云天气 Token
 * - 离线容错缓存：断网或接口超时自动回退上次缓存，永不白屏崩溃
 * - 多尺寸自适应：支持 Small / Medium / Large / ExtraLarge / 锁屏小组件
 * - 多主题支持：自动深浅色、极夜深色、清新浅色、Scriptable 1.8 原生透明背景（iOS 27.2+）
 * - 人生进度 / 全年进度 / 今日进度 / 设备电量可视化
 */

// ============================================================================
// 用户配置区域 (USER_CONFIG)
// ============================================================================
const USER_CONFIG = {
  // 问候语昵称
  name: '两好三坏',

  // 大号小组件展示的个人座右铭（留空则不显示）
  motto: '谦谦君子，温润如玉',

  // 天气数据源：'auto'（配置了 caiyunToken 用彩云，否则用免费免 Key 的 Open-Meteo）| 'open-meteo' | 'caiyun'
  weatherProvider: 'auto',

  // 彩云天气 API Token（可选，前往 https://dashboard.caiyunapp.com/ 申请）
  caiyunToken: '',

  // 地理位置（默认使用手动经纬度，速度快且省电；设为 auto: true 可自动定位并缓存）
  location: {
    longitude: 121.6544,
    latitude: 25.1552,
    auto: false,
  },

  // 默认展示模式：'weather'（天气）| 'poem'（随机诗词），可在桌面小组件内一键切换
  defaultMode: 'weather',

  // 天气图标样式：false 使用系统 SF Symbols（推荐）；true 使用 Emoji
  weatherEmoji: false,

  // 主题风格：'auto'（跟随系统深浅色）| 'dark' | 'light' | 'transparent'（iOS 27.2+ 原生透明背景）
  theme: 'auto',

  // 人生进度（原 isShowLife TODO）：填写出生日期如 '1998-05-20' 开启，留空则显示今日进度
  birthDate: '',
  lifeExpectancy: 80,

  // 建议系统刷新间隔（分钟）
  refreshIntervalMinutes: 30,

  // 节假日 & 纪念日（MM-dd 格式），当天问候语会优先显示这里的内容
  memorialDays: {
    '01-01': '🎉 新年快乐',
    '02-14': '💍 情人节快乐',
    '03-08': '💐 妇女节快乐',
    '03-12': '🌲 植树节',
    '04-01': '🤡 愚人节快乐',
    '05-01': '🛠️ 劳动节快乐',
    '05-12': '🩺 护士节快乐',
    '06-01': '🎈 儿童节快乐',
    '07-01': '🎉 建党节',
    '08-01': '🎖️ 建军节',
    '09-10': '📚 教师节快乐',
    '09-18': '🕯️ 勿忘历史',
    '10-01': '🇨🇳 国庆快乐',
    '11-11': '🛍️ 双十一快乐',
    '12-24': '🍎 平安夜快乐',
    '12-25': '🎄 圣诞节快乐',
    // 可自行添加生日或纪念日，例如：
    // '08-08': '🎂 生日快乐',
  },
};

// ============================================================================
// 常量与状态持久化
// ============================================================================
const STATE_FILE = 'hello-self-v2-state.json';
const CACHE_FILE = 'hello-self-v2-cache.json';
const WEATHER_CACHE_TTL_MS = 20 * 60 * 1000; // 20 分钟
const POEM_CACHE_TTL_MS = 60 * 60 * 1000; // 60 分钟
const LOCATION_CACHE_TTL_MS = 6 * 60 * 60 * 1000; // 6 小时

function getFileManager() {
  return FileManager.local();
}

function readJSONFile(filename, fallback) {
  try {
    const fm = getFileManager();
    const path = fm.joinPath(fm.cacheDirectory(), filename);
    if (!fm.fileExists(path)) return fallback;
    const raw = fm.readString(path);
    return raw ? JSON.parse(raw) : fallback;
  } catch (err) {
    return fallback;
  }
}

function writeJSONFile(filename, data) {
  try {
    const fm = getFileManager();
    const path = fm.joinPath(fm.cacheDirectory(), filename);
    fm.writeString(path, JSON.stringify(data));
  } catch (err) {
    console.warn(`写入缓存失败 (${filename}): ${err.message}`);
  }
}

function loadState() {
  const saved = readJSONFile(STATE_FILE, {});
  return {
    mode: saved.mode === 'poem' || saved.mode === 'weather' ? saved.mode : USER_CONFIG.defaultMode,
    theme: ['auto', 'dark', 'light', 'transparent'].includes(saved.theme)
      ? saved.theme
      : USER_CONFIG.theme,
  };
}

function saveState(state) {
  writeJSONFile(STATE_FILE, state);
}

function loadCache() {
  return readJSONFile(CACHE_FILE, {});
}

function saveCache(cache) {
  writeJSONFile(CACHE_FILE, cache);
}

// ============================================================================
// 日期、问候语与进度计算
// ============================================================================
function pad2(n) {
  return String(n).padStart(2, '0');
}

function formatDateMD(date) {
  return `${pad2(date.getMonth() + 1)}-${pad2(date.getDate())}`;
}

function formatChineseDate(date) {
  const weekdays = ['周日', '周一', '周二', '周三', '周四', '周五', '周六'];
  return `${date.getMonth() + 1}月${date.getDate()}日 ${weekdays[date.getDay()]}`;
}

function formatTimeHM(date) {
  return `${pad2(date.getHours())}:${pad2(date.getMinutes())}`;
}

function getGreeting(now) {
  const key = formatDateMD(now);
  if (USER_CONFIG.memorialDays[key]) {
    return { text: USER_CONFIG.memorialDays[key], isMemorial: true };
  }
  const hour = now.getHours();
  const name = USER_CONFIG.name ? ` · ${USER_CONFIG.name}` : '';
  if (hour >= 1 && hour < 5) return { text: `早点休息${name}`, isMemorial: false };
  if (hour >= 23 || hour < 1) return { text: `夜深了${name}`, isMemorial: false };
  if (hour < 11) return { text: `早上好${name}`, isMemorial: false };
  if (hour <= 13) return { text: `中午好${name}`, isMemorial: false };
  if (hour <= 17) return { text: `下午好${name}`, isMemorial: false };
  return { text: `晚上好${name}`, isMemorial: false };
}

function getYearProgress(now) {
  const start = new Date(now.getFullYear(), 0, 1);
  const end = new Date(now.getFullYear() + 1, 0, 1);
  const ratio = Math.min(1, Math.max(0, (now - start) / (end - start)));
  return Math.round(ratio * 100);
}

function getDayProgress(now) {
  const start = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const ratio = Math.min(1, Math.max(0, (now - start) / (24 * 60 * 60 * 1000)));
  return Math.round(ratio * 100);
}

function getLifeProgress(now) {
  if (!USER_CONFIG.birthDate) return null;
  const parts = USER_CONFIG.birthDate.split('-').map(Number);
  if (parts.length !== 3 || parts.some(isNaN)) return null;
  const birth = new Date(parts[0], parts[1] - 1, parts[2]);
  const end = new Date(parts[0] + (USER_CONFIG.lifeExpectancy || 80), parts[1] - 1, parts[2]);
  if (end <= birth) return null;
  const ratio = Math.min(1, Math.max(0, (now - birth) / (end - birth)));
  return Math.round(ratio * 100);
}

function getBatteryInfo() {
  const rawLevel = typeof Device.batteryLevel === 'function' ? Device.batteryLevel() : -1;
  const isCharging = typeof Device.isCharging === 'function' ? Device.isCharging() : false;
  const isFull = typeof Device.isFullyCharged === 'function' ? Device.isFullyCharged() : false;
  const level = rawLevel >= 0 && rawLevel <= 1 ? Math.round(rawLevel * 100) : 100;

  let status = '电量充足';
  let symbol = 'battery.100';
  let tone = 'good';

  if (isCharging || isFull) {
    symbol = 'battery.100.bolt';
    tone = 'charging';
    status = level >= 100 || isFull ? '已充满，可拔电源' : '充电中';
  } else if (level >= 80) {
    symbol = 'battery.100';
    tone = 'good';
    status = '电量充足，很有安全感';
  } else if (level >= 55) {
    symbol = 'battery.75';
    tone = 'good';
    status = '电量充裕，放心出门';
  } else if (level >= 35) {
    symbol = 'battery.50';
    tone = 'warn';
    status = '电量过半，有空充一下';
  } else if (level >= 20) {
    symbol = 'battery.25';
    tone = 'warn';
    status = '电量偏低，尽快充电';
  } else {
    symbol = 'battery.0';
    tone = 'low';
    status = '电量告急，立即充电';
  }

  return { level, isCharging: isCharging || isFull, status, symbol, tone };
}

// ============================================================================
// 天气映射（Open-Meteo WMO & 彩云天气 Skycon）
// ============================================================================
function mapCaiyunSkycon(skycon) {
  const table = {
    CLEAR_DAY: { text: '晴', emoji: '☀️', symbol: 'sun.max.fill' },
    CLEAR_NIGHT: { text: '晴夜', emoji: '🌙', symbol: 'moon.stars.fill' },
    PARTLY_CLOUDY_DAY: { text: '多云', emoji: '⛅', symbol: 'cloud.sun.fill' },
    PARTLY_CLOUDY_NIGHT: { text: '多云', emoji: '☁️', symbol: 'cloud.moon.fill' },
    CLOUDY: { text: '阴', emoji: '☁️', symbol: 'cloud.fill' },
    LIGHT_HAZE: { text: '轻度雾霾', emoji: '🌫️', symbol: 'sun.haze.fill' },
    MODERATE_HAZE: { text: '中度雾霾', emoji: '🌫️', symbol: 'sun.haze.fill' },
    HEAVY_HAZE: { text: '重度雾霾', emoji: '🌫️', symbol: 'aqi.high' },
    LIGHT_RAIN: { text: '小雨', emoji: '🌦️', symbol: 'cloud.drizzle.fill' },
    MODERATE_RAIN: { text: '中雨', emoji: '🌧️', symbol: 'cloud.rain.fill' },
    HEAVY_RAIN: { text: '大雨', emoji: '🌧️', symbol: 'cloud.heavyrain.fill' },
    STORM_RAIN: { text: '暴雨', emoji: '⛈️', symbol: 'cloud.bolt.rain.fill' },
    FOG: { text: '雾', emoji: '🌫️', symbol: 'cloud.fog.fill' },
    LIGHT_SNOW: { text: '小雪', emoji: '🌨️', symbol: 'cloud.snow.fill' },
    MODERATE_SNOW: { text: '中雪', emoji: '❄️', symbol: 'cloud.snow.fill' },
    HEAVY_SNOW: { text: '大雪', emoji: '❄️', symbol: 'snowflake' },
    STORM_SNOW: { text: '暴雪', emoji: '❄️', symbol: 'wind.snow' },
    DUST: { text: '浮尘', emoji: '🌬️', symbol: 'sun.dust.fill' },
    SAND: { text: '沙尘', emoji: '🌬️', symbol: 'sun.dust.fill' },
    WIND: { text: '大风', emoji: '💨', symbol: 'wind' },
  };
  return table[skycon] || { text: '未知', emoji: '🌤️', symbol: 'cloud.sun.fill' };
}

function mapWmoCode(code, isDay) {
  if (code === 0) {
    return isDay
      ? { text: '晴', emoji: '☀️', symbol: 'sun.max.fill' }
      : { text: '晴夜', emoji: '🌙', symbol: 'moon.stars.fill' };
  }
  if (code === 1 || code === 2) {
    return isDay
      ? { text: '多云', emoji: '⛅', symbol: 'cloud.sun.fill' }
      : { text: '多云', emoji: '☁️', symbol: 'cloud.moon.fill' };
  }
  if (code === 3) return { text: '阴', emoji: '☁️', symbol: 'cloud.fill' };
  if (code === 45 || code === 48) return { text: '雾', emoji: '🌫️', symbol: 'cloud.fog.fill' };
  if ([51, 53, 55, 56, 57].includes(code)) return { text: '毛毛雨', emoji: '🌦️', symbol: 'cloud.drizzle.fill' };
  if ([61, 63, 80, 81].includes(code)) return { text: '小雨', emoji: '🌧️', symbol: 'cloud.rain.fill' };
  if ([65, 66, 67, 82].includes(code)) return { text: '大雨', emoji: '🌧️', symbol: 'cloud.heavyrain.fill' };
  if ([71, 73, 75, 77, 85, 86].includes(code)) return { text: '降雪', emoji: '❄️', symbol: 'cloud.snow.fill' };
  if ([95, 96, 99].includes(code)) return { text: '雷阵雨', emoji: '⛈️', symbol: 'cloud.bolt.rain.fill' };
  return { text: '多云', emoji: '🌤️', symbol: 'cloud.sun.fill' };
}

// ============================================================================
// 数据获取（定位 / 天气 / 诗词）+ 缓存兜底
// ============================================================================
async function resolveLocation(cache, forceRefresh) {
  const fallback = {
    longitude: USER_CONFIG.location.longitude,
    latitude: USER_CONFIG.location.latitude,
  };
  if (!USER_CONFIG.location.auto) return fallback;

  const now = Date.now();
  if (!forceRefresh && cache.location && now - cache.location.updatedAt < LOCATION_CACHE_TTL_MS) {
    return cache.location;
  }

  try {
    Location.setAccuracyToHundredMeters();
    const loc = await Location.current();
    const resolved = {
      longitude: Number(loc.longitude.toFixed(4)),
      latitude: Number(loc.latitude.toFixed(4)),
      updatedAt: now,
    };
    cache.location = resolved;
    saveCache(cache);
    return resolved;
  } catch (err) {
    console.warn(`自动定位失败，回退默认坐标: ${err.message}`);
    return cache.location || fallback;
  }
}

async function fetchJsonWithTimeout(url, timeoutSec = 8) {
  const req = new Request(url);
  req.timeoutInterval = timeoutSec;
  return await req.loadJSON();
}

async function fetchWeatherFromCaiyun(loc) {
  const url = `https://api.caiyunapp.com/v2.5/${USER_CONFIG.caiyunToken}/${loc.longitude},${loc.latitude}/realtime.json`;
  const res = await fetchJsonWithTimeout(url);
  const rt = res && res.result && res.result.realtime;
  if (!rt || typeof rt.temperature !== 'number') {
    throw new Error('彩云天气返回数据无效');
  }
  const meta = mapCaiyunSkycon(rt.skycon);
  return {
    temp: Math.round(rt.temperature),
    apparentTemp: Math.round(rt.apparent_temperature ?? rt.temperature),
    tempMin: null,
    tempMax: null,
    humidity: typeof rt.humidity === 'number' ? Math.round(rt.humidity * 100) : null,
    description: meta.text,
    emoji: meta.emoji,
    symbol: meta.symbol,
    source: '彩云天气',
    updatedAt: Date.now(),
    stale: false,
  };
}

async function fetchWeatherFromOpenMeteo(loc) {
  const url =
    `https://api.open-meteo.com/v1/forecast?latitude=${loc.latitude}&longitude=${loc.longitude}` +
    `&current=temperature_2m,apparent_temperature,relative_humidity_2m,is_day,weather_code` +
    `&daily=temperature_2m_max,temperature_2m_min&timezone=auto&forecast_days=1`;
  const res = await fetchJsonWithTimeout(url);
  const cur = res && res.current;
  if (!cur || typeof cur.temperature_2m !== 'number') {
    throw new Error('Open-Meteo 返回数据无效');
  }
  const meta = mapWmoCode(cur.weather_code, cur.is_day === 1);
  const daily = res.daily || {};
  return {
    temp: Math.round(cur.temperature_2m),
    apparentTemp: Math.round(cur.apparent_temperature ?? cur.temperature_2m),
    tempMin: Array.isArray(daily.temperature_2m_min) ? Math.round(daily.temperature_2m_min[0]) : null,
    tempMax: Array.isArray(daily.temperature_2m_max) ? Math.round(daily.temperature_2m_max[0]) : null,
    humidity: typeof cur.relative_humidity_2m === 'number' ? Math.round(cur.relative_humidity_2m) : null,
    description: meta.text,
    emoji: meta.emoji,
    symbol: meta.symbol,
    source: 'Open-Meteo',
    updatedAt: Date.now(),
    stale: false,
  };
}

async function getWeatherData(cache, forceRefresh) {
  const now = Date.now();
  if (!forceRefresh && cache.weather && now - cache.weather.updatedAt < WEATHER_CACHE_TTL_MS) {
    return { ...cache.weather, stale: false };
  }

  const loc = await resolveLocation(cache, forceRefresh);
  const useCaiyun =
    USER_CONFIG.weatherProvider === 'caiyun' ||
    (USER_CONFIG.weatherProvider === 'auto' && Boolean(USER_CONFIG.caiyunToken));

  try {
    const data = useCaiyun
      ? await fetchWeatherFromCaiyun(loc)
      : await fetchWeatherFromOpenMeteo(loc);
    cache.weather = data;
    saveCache(cache);
    return data;
  } catch (err) {
    console.warn(`天气请求失败: ${err.message}`);
    // 若彩云失败且处于 auto 模式，尝试降级到 Open-Meteo
    if (useCaiyun && USER_CONFIG.weatherProvider === 'auto') {
      try {
        const fallbackData = await fetchWeatherFromOpenMeteo(loc);
        cache.weather = fallbackData;
        saveCache(cache);
        return fallbackData;
      } catch (e2) {
        console.warn(`Open-Meteo 降级请求也失败: ${e2.message}`);
      }
    }
    if (cache.weather) {
      return { ...cache.weather, stale: true };
    }
    return {
      temp: '--',
      apparentTemp: '--',
      tempMin: null,
      tempMax: null,
      humidity: null,
      description: '暂无天气',
      emoji: '🌤️',
      symbol: 'cloud.slash.fill',
      source: '离线',
      updatedAt: now,
      stale: true,
    };
  }
}

async function getPoemData(cache, forceRefresh) {
  const now = Date.now();
  if (!forceRefresh && cache.poem && now - cache.poem.updatedAt < POEM_CACHE_TTL_MS) {
    return { ...cache.poem, stale: false };
  }

  try {
    const res = await fetchJsonWithTimeout('https://v2.jinrishici.com/one.json');
    const data = res && res.data;
    const content = data && (data.content || (data.origin && data.origin.content && data.origin.content[0]));
    if (!content) throw new Error('诗词返回数据为空');

    const poem = {
      content,
      title: (data.origin && data.origin.title) || '',
      author: (data.origin && data.origin.author) || '',
      updatedAt: now,
      stale: false,
    };
    cache.poem = poem;
    saveCache(cache);
    return poem;
  } catch (err) {
    console.warn(`诗词请求失败: ${err.message}`);
    if (cache.poem) {
      return { ...cache.poem, stale: true };
    }
    return {
      content: '山高月小，水落石出。',
      title: '后赤壁赋',
      author: '苏轼',
      updatedAt: now,
      stale: true,
    };
  }
}

// ============================================================================
// 视觉主题与 UI 辅助函数
// ============================================================================
function getPalette(themeName) {
  const isTransparent = themeName === 'transparent';

  if (themeName === 'light') {
    return {
      isTransparent: false,
      bgColors: [new Color('#F8FAFC'), new Color('#E6F0FA')],
      cardBg: new Color('#FFFFFF', 0.78),
      pillBg: new Color('#0F172A', 0.08),
      primary: new Color('#0F172A'),
      secondary: new Color('#475569'),
      muted: new Color('#64748B'),
      accent: new Color('#0284C7'),
      yearColor: new Color('#6366F1'),
      dayColor: new Color('#0EA5E9'),
      lifeColor: new Color('#EC4899'),
      track: new Color('#0F172A', 0.12),
      battery: {
        charging: new Color('#0EA5E9'),
        good: new Color('#10B981'),
        warn: new Color('#F59E0B'),
        low: new Color('#EF4444'),
      },
      shadow: null,
    };
  }

  if (themeName === 'dark' || isTransparent) {
    return {
      isTransparent,
      bgColors: [new Color('#0B1120'), new Color('#17253B')],
      cardBg: new Color('#FFFFFF', isTransparent ? 0.16 : 0.08),
      pillBg: new Color('#FFFFFF', isTransparent ? 0.22 : 0.12),
      primary: new Color('#F8FAFC'),
      secondary: new Color('#CBD5E1'),
      muted: new Color('#94A3B8'),
      accent: new Color('#38BDF8'),
      yearColor: new Color('#818CF8'),
      dayColor: new Color('#38BDF8'),
      lifeColor: new Color('#F472B6'),
      track: new Color('#FFFFFF', 0.18),
      battery: {
        charging: new Color('#38BDF8'),
        good: new Color('#34D399'),
        warn: new Color('#FBBF24'),
        low: new Color('#F87171'),
      },
      shadow: isTransparent ? new Color('#000000', 0.45) : null,
    };
  }

  // 'auto': 自适应系统深浅色
  return {
    isTransparent: false,
    bgColors: [
      Color.dynamic(new Color('#F8FAFC'), new Color('#0B1120')),
      Color.dynamic(new Color('#E6F0FA'), new Color('#17253B')),
    ],
    cardBg: Color.dynamic(new Color('#FFFFFF', 0.76), new Color('#FFFFFF', 0.08)),
    pillBg: Color.dynamic(new Color('#0F172A', 0.08), new Color('#FFFFFF', 0.12)),
    primary: Color.dynamic(new Color('#0F172A'), new Color('#F8FAFC')),
    secondary: Color.dynamic(new Color('#475569'), new Color('#CBD5E1')),
    muted: Color.dynamic(new Color('#64748B'), new Color('#94A3B8')),
    accent: Color.dynamic(new Color('#0284C7'), new Color('#38BDF8')),
    yearColor: Color.dynamic(new Color('#6366F1'), new Color('#818CF8')),
    dayColor: Color.dynamic(new Color('#0EA5E9'), new Color('#38BDF8')),
    lifeColor: Color.dynamic(new Color('#EC4899'), new Color('#F472B6')),
    track: Color.dynamic(new Color('#0F172A', 0.12), new Color('#FFFFFF', 0.18)),
    battery: {
      charging: Color.dynamic(new Color('#0284C7'), new Color('#38BDF8')),
      good: Color.dynamic(new Color('#10B981'), new Color('#34D399')),
      warn: Color.dynamic(new Color('#D97706'), new Color('#FBBF24')),
      low: Color.dynamic(new Color('#DC2626'), new Color('#F87171')),
    },
    shadow: null,
  };
}

function applyBackground(widget, palette) {
  if (palette.isTransparent) {
    // Scriptable 1.8 原生透明背景（iOS / iPadOS 27.2+ 生效；旧系统自动回退为渐变背景）
    try {
      widget.backgroundStyle = 'transparent';
    } catch (err) {
      // ignore on older Scriptable
    }
  }
  const gradient = new LinearGradient();
  gradient.colors = palette.bgColors;
  gradient.locations = [0, 1];
  gradient.startPoint = new Point(0, 0);
  gradient.endPoint = new Point(1, 1);
  widget.backgroundGradient = gradient;
}

function styleText(el, font, color, palette, opts = {}) {
  el.font = font;
  el.textColor = color;
  if (opts.opacity !== undefined) el.textOpacity = opts.opacity;
  if (opts.lineLimit !== undefined) el.lineLimit = opts.lineLimit;
  if (opts.minScale !== undefined) el.minimumScaleFactor = opts.minScale;
  if (palette && palette.shadow) {
    el.shadowColor = palette.shadow;
    el.shadowRadius = 2;
    el.shadowOffset = new Point(0, 1);
  }
  return el;
}

function addSymbol(stack, name, size, color) {
  const sym = SFSymbol.named(name) || SFSymbol.named('sparkles');
  sym.applyFont(Font.mediumSystemFont(size));
  const img = stack.addImage(sym.image);
  img.imageSize = new Size(size, size);
  if (color) img.tintColor = color;
  return img;
}

/**
 * 原生进度条（Scriptable 1.8 addProgress）+ 旧版 Unicode 兜底
 */
function addLinearProgress(parent, percent, { width = 110, height = 5, progressColor, trackColor, palette }) {
  const clamped = Math.min(100, Math.max(0, Math.round(percent)));
  if (typeof parent.addProgress === 'function') {
    const bar = parent.addProgress(clamped, {
      style: 'linear',
      progressColor,
      trackColor,
      thickness: height,
    });
    bar.size = new Size(width, height);
    return bar;
  }
  // 兼容 Scriptable < 1.8
  const blocks = 10;
  const filled = Math.round((clamped / 100) * blocks);
  const ascii = '━'.repeat(filled) + '─'.repeat(blocks - filled);
  const t = parent.addText(ascii);
  return styleText(t, Font.mediumMonospacedSystemFont(9), progressColor, palette, { lineLimit: 1 });
}

/**
 * 原生环形进度条（Scriptable 1.8 addProgress circular）
 */
function addCircularProgress(parent, percent, { size = 46, thickness = 5, progressColor, trackColor, label, palette }) {
  const clamped = Math.min(100, Math.max(0, Math.round(percent)));
  if (typeof parent.addProgress === 'function') {
    const ring = parent.addProgress(clamped, {
      style: 'circular',
      progressColor,
      trackColor,
      thickness,
    });
    ring.size = new Size(size, size);
    const val = ring.addText(label || `${clamped}%`);
    styleText(val, Font.boldRoundedSystemFont(11), palette.primary, palette, {
      lineLimit: 1,
      minScale: 0.7,
    });
    return ring;
  }
  // 兼容旧版
  const fallback = parent.addStack();
  fallback.size = new Size(size, size);
  fallback.centerAlignContent();
  fallback.backgroundColor = trackColor;
  fallback.cornerRadius = size / 2;
  const val = fallback.addText(label || `${clamped}%`);
  styleText(val, Font.boldRoundedSystemFont(11), progressColor, palette, { lineLimit: 1 });
  return fallback;
}

/**
 * Scriptable 1.8 交互胶囊按钮（不支持交互的版本自动跳过或仅展示静态图标）
 */
function addActionPill(parent, { icon, title, actionId, accessibilityLabel, palette }) {
  const pill = parent.addStack();
  pill.layoutHorizontally();
  pill.centerAlignContent();
  pill.backgroundColor = palette.pillBg;
  pill.cornerRadius = 11;
  pill.setPadding(4, 7, 4, 7);
  pill.spacing = 3;

  if (icon) {
    addSymbol(pill, icon, 11, palette.primary);
  }
  if (title) {
    const t = pill.addText(title);
    styleText(t, Font.semiboldSystemFont(10), palette.primary, palette, { lineLimit: 1 });
  }

  if (typeof pill.setAction === 'function' && actionId) {
    pill.setAction(accessibilityLabel || title || actionId, { id: actionId });
  }
  return pill;
}

// ============================================================================
// 多尺寸小组件渲染器
// ============================================================================
function renderSmallWidget(widget, ctx) {
  const { now, greeting, battery, yearPct, weather, poem, state, palette } = ctx;
  widget.setPadding(14, 14, 14, 14);

  // 顶部：日期 + 问候
  const dateText = widget.addText(formatChineseDate(now));
  styleText(dateText, Font.mediumSystemFont(11), palette.muted, palette, { lineLimit: 1 });

  widget.addSpacer(2);
  const greetText = widget.addText(greeting.text);
  styleText(greetText, Font.boldRoundedSystemFont(16), palette.primary, palette, {
    lineLimit: 1,
    minScale: 0.72,
  });

  widget.addSpacer();

  // 中部：天气或诗词
  if (state.mode === 'poem') {
    const pText = widget.addText(poem.content);
    styleText(pText, Font.mediumSystemFont(12), palette.secondary, palette, {
      lineLimit: 3,
      minScale: 0.8,
    });
  } else {
    const wRow = widget.addStack();
    wRow.layoutHorizontally();
    wRow.centerAlignContent();
    wRow.spacing = 6;

    if (USER_CONFIG.weatherEmoji) {
      const emo = wRow.addText(weather.emoji);
      styleText(emo, Font.systemFont(24), palette.primary, palette);
    } else {
      addSymbol(wRow, weather.symbol, 24, palette.accent);
    }

    const tempText = wRow.addText(`${weather.temp}°`);
    styleText(tempText, Font.boldRoundedSystemFont(28), palette.primary, palette, {
      lineLimit: 1,
      minScale: 0.8,
    });

    widget.addSpacer(2);
    const desc = widget.addText(`${weather.description} · 体感 ${weather.apparentTemp}°`);
    styleText(desc, Font.regularSystemFont(11), palette.secondary, palette, {
      lineLimit: 1,
      minScale: 0.8,
    });
  }

  widget.addSpacer();

  // 底部：电量 + 全年进度条
  const footer = widget.addStack();
  footer.layoutHorizontally();
  footer.centerAlignContent();
  footer.spacing = 5;

  const batColor = palette.battery[battery.tone];
  addSymbol(footer, battery.symbol, 11, batColor);
  const batText = footer.addText(`${battery.level}%`);
  styleText(batText, Font.semiboldMonospacedSystemFont(10), batColor, palette, { lineLimit: 1 });

  footer.addSpacer();

  const yrText = footer.addText(`年 ${yearPct}%`);
  styleText(yrText, Font.mediumMonospacedSystemFont(10), palette.yearColor, palette, { lineLimit: 1 });

  widget.addSpacer(4);
  addLinearProgress(widget, battery.level, {
    width: 126,
    height: 4,
    progressColor: batColor,
    trackColor: palette.track,
    palette,
  });
}

function renderMediumWidget(widget, ctx) {
  const { now, greeting, battery, yearPct, dayPct, lifePct, weather, poem, state, palette } = ctx;
  widget.setPadding(14, 16, 12, 16);

  // ---- 顶部栏：问候语 + 交互控制按钮 ----
  const header = widget.addStack();
  header.layoutHorizontally();
  header.centerAlignContent();

  const titleCol = header.addStack();
  titleCol.layoutVertically();
  titleCol.spacing = 1;

  const greetText = titleCol.addText(greeting.text);
  styleText(greetText, Font.boldRoundedSystemFont(18), palette.primary, palette, {
    lineLimit: 1,
    minScale: 0.75,
  });

  const subDate = titleCol.addText(formatChineseDate(now));
  styleText(subDate, Font.mediumSystemFont(11), palette.muted, palette, { lineLimit: 1 });

  header.addSpacer();

  // 交互胶囊按钮组（Scriptable 1.8）
  const controls = header.addStack();
  controls.layoutHorizontally();
  controls.centerAlignContent();
  controls.spacing = 6;

  addActionPill(controls, {
    icon: state.mode === 'weather' ? 'quote.opening' : 'cloud.sun.fill',
    title: state.mode === 'weather' ? '诗词' : '天气',
    actionId: 'toggle_mode',
    accessibilityLabel: '切换天气或诗词模式',
    palette,
  });

  addActionPill(controls, {
    icon: 'arrow.clockwise',
    actionId: state.mode === 'poem' ? 'next_poem' : 'refresh',
    accessibilityLabel: state.mode === 'poem' ? '换一首诗词' : '刷新天气数据',
    palette,
  });

  widget.addSpacer(10);

  // ---- 主体两栏：左（天气/诗词） + 右（全年 & 电量进度） ----
  const body = widget.addStack();
  body.layoutHorizontally();
  body.centerAlignContent();
  body.spacing = 12;

  // 左栏卡片
  const leftCard = body.addStack();
  leftCard.layoutVertically();
  leftCard.backgroundColor = palette.cardBg;
  leftCard.cornerRadius = 12;
  leftCard.setPadding(9, 11, 9, 11);

  if (state.mode === 'poem') {
    const pText = leftCard.addText(`“${poem.content}”`);
    styleText(pText, Font.mediumSystemFont(12), palette.primary, palette, {
      lineLimit: 2,
      minScale: 0.78,
    });
    leftCard.addSpacer(4);
    const metaStr = [poem.author, poem.title ? `《${poem.title}》` : ''].filter(Boolean).join(' ');
    const pMeta = leftCard.addText(metaStr || '今日诗词');
    styleText(pMeta, Font.regularSystemFont(10), palette.muted, palette, {
      lineLimit: 1,
      minScale: 0.8,
    });
  } else {
    const heroRow = leftCard.addStack();
    heroRow.layoutHorizontally();
    heroRow.centerAlignContent();
    heroRow.spacing = 6;

    if (USER_CONFIG.weatherEmoji) {
      const emo = heroRow.addText(weather.emoji);
      styleText(emo, Font.systemFont(24), palette.primary, palette);
    } else {
      addSymbol(heroRow, weather.symbol, 24, palette.accent);
    }

    const tempText = heroRow.addText(`${weather.temp}°`);
    styleText(tempText, Font.boldRoundedSystemFont(28), palette.primary, palette, {
      lineLimit: 1,
      minScale: 0.8,
    });

    leftCard.addSpacer(3);
    const rangeParts = [weather.description, `体感 ${weather.apparentTemp}°`];
    if (weather.tempMin !== null && weather.tempMax !== null) {
      rangeParts.push(`${weather.tempMin}°/${weather.tempMax}°`);
    }
    const wSub = leftCard.addText(rangeParts.join(' · '));
    styleText(wSub, Font.regularSystemFont(10), palette.secondary, palette, {
      lineLimit: 1,
      minScale: 0.78,
    });
  }

  // 右栏进度指标
  const rightCol = body.addStack();
  rightCol.layoutVertically();
  rightCol.spacing = 7;

  // 指标 1：全年进度（若配置了出生日期则附带人生进度提示）
  const yearBlock = rightCol.addStack();
  yearBlock.layoutVertically();
  yearBlock.spacing = 3;

  const yRow = yearBlock.addStack();
  yRow.layoutHorizontally();
  yRow.centerAlignContent();
  yRow.spacing = 4;
  addSymbol(yRow, 'calendar', 10, palette.yearColor);
  const yLabel = yRow.addText(lifePct !== null ? `全年 / 人生` : '全年进度');
  styleText(yLabel, Font.mediumSystemFont(10), palette.secondary, palette, { lineLimit: 1 });
  yRow.addSpacer();
  const yVal = yRow.addText(lifePct !== null ? `${yearPct}% · ${lifePct}%` : `${yearPct}%`);
  styleText(yVal, Font.semiboldMonospacedSystemFont(10), palette.yearColor, palette, { lineLimit: 1 });

  addLinearProgress(yearBlock, yearPct, {
    width: 128,
    height: 5,
    progressColor: palette.yearColor,
    trackColor: palette.track,
    palette,
  });

  // 指标 2：设备电量
  const batColor = palette.battery[battery.tone];
  const batBlock = rightCol.addStack();
  batBlock.layoutVertically();
  batBlock.spacing = 3;

  const bRow = batBlock.addStack();
  bRow.layoutHorizontally();
  bRow.centerAlignContent();
  bRow.spacing = 4;
  addSymbol(bRow, battery.symbol, 11, batColor);
  const bLabel = bRow.addText(battery.isCharging ? '充电中' : '设备电量');
  styleText(bLabel, Font.mediumSystemFont(10), palette.secondary, palette, { lineLimit: 1 });
  bRow.addSpacer();
  const bVal = bRow.addText(`${battery.level}%`);
  styleText(bVal, Font.semiboldMonospacedSystemFont(10), batColor, palette, { lineLimit: 1 });

  addLinearProgress(batBlock, battery.level, {
    width: 128,
    height: 5,
    progressColor: batColor,
    trackColor: palette.track,
    palette,
  });

  widget.addSpacer();

  // ---- 底部状态栏 ----
  const footer = widget.addStack();
  footer.layoutHorizontally();
  footer.centerAlignContent();
  footer.spacing = 4;

  const footerNote =
    state.mode === 'poem'
      ? `${weather.description} ${weather.temp}° · ${battery.status}`
      : `${battery.status} · 今日已过 ${dayPct}%`;
  const footLeft = footer.addText(footerNote);
  styleText(footLeft, Font.regularSystemFont(10), palette.muted, palette, {
    lineLimit: 1,
    minScale: 0.8,
  });

  footer.addSpacer();

  const updatedLabel = `${weather.stale ? '缓存 ' : ''}${formatTimeHM(new Date(weather.updatedAt))}`;
  const footRight = footer.addText(updatedLabel);
  styleText(footRight, Font.regularMonospacedSystemFont(9), palette.muted, palette, {
    opacity: 0.85,
    lineLimit: 1,
  });
}

function renderLargeWidget(widget, ctx) {
  const { now, greeting, battery, yearPct, dayPct, lifePct, weather, poem, palette } = ctx;
  widget.setPadding(16, 16, 14, 16);

  // ---- 顶部栏 ----
  const header = widget.addStack();
  header.layoutHorizontally();
  header.centerAlignContent();

  const titleCol = header.addStack();
  titleCol.layoutVertically();
  titleCol.spacing = 2;

  const greetText = titleCol.addText(greeting.text);
  styleText(greetText, Font.boldRoundedSystemFont(22), palette.primary, palette, {
    lineLimit: 1,
    minScale: 0.75,
  });

  const dateLine = titleCol.addText(
    USER_CONFIG.motto ? `${formatChineseDate(now)} · ${USER_CONFIG.motto}` : formatChineseDate(now)
  );
  styleText(dateLine, Font.mediumSystemFont(11), palette.muted, palette, {
    lineLimit: 1,
    minScale: 0.8,
  });

  header.addSpacer();

  const controls = header.addStack();
  controls.layoutHorizontally();
  controls.spacing = 6;
  addActionPill(controls, {
    icon: 'quote.opening',
    title: '换一首',
    actionId: 'next_poem',
    accessibilityLabel: '换一首诗词',
    palette,
  });
  addActionPill(controls, {
    icon: 'arrow.clockwise',
    actionId: 'refresh',
    accessibilityLabel: '刷新所有数据',
    palette,
  });

  widget.addSpacer(12);

  // ---- 天气卡片 ----
  const weatherCard = widget.addStack();
  weatherCard.layoutHorizontally();
  weatherCard.centerAlignContent();
  weatherCard.backgroundColor = palette.cardBg;
  weatherCard.cornerRadius = 14;
  weatherCard.setPadding(12, 14, 12, 14);
  weatherCard.spacing = 10;

  if (USER_CONFIG.weatherEmoji) {
    const emo = weatherCard.addText(weather.emoji);
    styleText(emo, Font.systemFont(32), palette.primary, palette);
  } else {
    addSymbol(weatherCard, weather.symbol, 32, palette.accent);
  }

  const wMain = weatherCard.addStack();
  wMain.layoutVertically();
  wMain.spacing = 2;
  const wTemp = wMain.addText(`${weather.temp}° ${weather.description}`);
  styleText(wTemp, Font.boldRoundedSystemFont(22), palette.primary, palette, { lineLimit: 1 });

  const detailItems = [`体感 ${weather.apparentTemp}°`];
  if (weather.tempMin !== null && weather.tempMax !== null) {
    detailItems.push(`高 ${weather.tempMax}° / 低 ${weather.tempMin}°`);
  }
  if (weather.humidity !== null) {
    detailItems.push(`湿度 ${weather.humidity}%`);
  }
  const wDetail = wMain.addText(detailItems.join(' · '));
  styleText(wDetail, Font.regularSystemFont(11), palette.secondary, palette, {
    lineLimit: 1,
    minScale: 0.8,
  });

  weatherCard.addSpacer();

  widget.addSpacer(12);

  // ---- 进度仪表盘（原生环形进度条） ----
  const ringsCard = widget.addStack();
  ringsCard.layoutHorizontally();
  ringsCard.centerAlignContent();
  ringsCard.backgroundColor = palette.cardBg;
  ringsCard.cornerRadius = 14;
  ringsCard.setPadding(12, 10, 12, 10);

  const batColor = palette.battery[battery.tone];
  const metrics = [
    { label: '今日进度', value: dayPct, color: palette.dayColor },
    { label: '全年进度', value: yearPct, color: palette.yearColor },
    { label: battery.isCharging ? '充电中' : '设备电量', value: battery.level, color: batColor },
  ];
  if (lifePct !== null) {
    metrics.push({ label: '人生进度', value: lifePct, color: palette.lifeColor });
  }

  for (let i = 0; i < metrics.length; i++) {
    const m = metrics[i];
    if (i > 0) ringsCard.addSpacer();
    const item = ringsCard.addStack();
    item.layoutVertically();
    item.centerAlignContent();
    item.spacing = 5;

    addCircularProgress(item, m.value, {
      size: metrics.length > 3 ? 44 : 50,
      thickness: 5,
      progressColor: m.color,
      trackColor: palette.track,
      label: `${m.value}%`,
      palette,
    });

    const lbl = item.addText(m.label);
    styleText(lbl, Font.mediumSystemFont(10), palette.secondary, palette, { lineLimit: 1 });
  }

  widget.addSpacer(12);

  // ---- 诗词卡片 ----
  const poemCard = widget.addStack();
  poemCard.layoutVertically();
  poemCard.backgroundColor = palette.cardBg;
  poemCard.cornerRadius = 14;
  poemCard.setPadding(12, 14, 12, 14);
  poemCard.spacing = 5;

  const pHead = poemCard.addStack();
  pHead.layoutHorizontally();
  pHead.centerAlignContent();
  pHead.spacing = 5;
  addSymbol(pHead, 'quote.opening', 11, palette.accent);
  const pTitle = pHead.addText('每日诗词');
  styleText(pTitle, Font.semiboldSystemFont(11), palette.accent, palette, { lineLimit: 1 });
  pHead.addSpacer();
  const metaStr = [poem.author, poem.title ? `《${poem.title}》` : ''].filter(Boolean).join(' ');
  const pAuthor = pHead.addText(metaStr);
  styleText(pAuthor, Font.regularSystemFont(10), palette.muted, palette, { lineLimit: 1 });

  const pBody = poemCard.addText(poem.content);
  styleText(pBody, Font.mediumSystemFont(14), palette.primary, palette, {
    lineLimit: 2,
    minScale: 0.85,
  });

  widget.addSpacer();

  // ---- 底部状态 ----
  const footer = widget.addStack();
  footer.layoutHorizontally();
  footer.centerAlignContent();
  const footLeft = footer.addText(`${battery.status} · 数据源 ${weather.source}`);
  styleText(footLeft, Font.regularSystemFont(10), palette.muted, palette, { lineLimit: 1 });
  footer.addSpacer();
  const footRight = footer.addText(formatTimeHM(new Date(weather.updatedAt)));
  styleText(footRight, Font.regularMonospacedSystemFont(10), palette.muted, palette, { lineLimit: 1 });
}

function renderAccessoryWidget(widget, family, ctx) {
  const { greeting, battery, yearPct, weather } = ctx;
  widget.addAccessoryWidgetBackground = true;

  if (family === 'accessoryInline') {
    const t = widget.addText(`${weather.temp}° ${weather.description} · 电${battery.level}%`);
    t.font = Font.mediumSystemFont(12);
    return;
  }

  if (family === 'accessoryCircular') {
    if (typeof widget.addProgress === 'function') {
      const ring = widget.addProgress(battery.level, {
        style: 'circular',
        progressColor: Color.white(),
        trackColor: new Color('#FFFFFF', 0.28),
        thickness: 4,
      });
      ring.size = new Size(46, 46);
      const t = ring.addText(`${weather.temp}°`);
      t.font = Font.boldRoundedSystemFont(14);
      t.minimumScaleFactor = 0.7;
    } else {
      const t = widget.addText(`${weather.temp}°`);
      t.font = Font.boldRoundedSystemFont(18);
    }
    return;
  }

  // accessoryRectangular
  widget.setPadding(2, 4, 2, 4);
  const line1 = widget.addText(greeting.text);
  line1.font = Font.boldSystemFont(13);
  line1.lineLimit = 1;
  line1.minimumScaleFactor = 0.8;

  const line2 = widget.addText(`${weather.description} ${weather.temp}° · 体感 ${weather.apparentTemp}°`);
  line2.font = Font.regularSystemFont(11);
  line2.lineLimit = 1;

  const line3 = widget.addText(`电量 ${battery.level}% · 全年 ${yearPct}%`);
  line3.font = Font.mediumMonospacedSystemFont(10);
  line3.textOpacity = 0.8;
  line3.lineLimit = 1;
}

// ============================================================================
// 主构建函数与入口
// ============================================================================
function applyWidgetParameterOverrides(state) {
  const rawParam = typeof args !== 'undefined' && args.widgetParameter ? String(args.widgetParameter).trim() : '';
  if (!rawParam) return state;

  const tokens = rawParam
    .toLowerCase()
    .split(/[\s,|]+/)
    .filter(Boolean);
  const next = { ...state };
  for (const token of tokens) {
    if (token === 'weather' || token === 'poem') next.mode = token;
    if (['auto', 'dark', 'light', 'transparent'].includes(token)) next.theme = token;
  }
  return next;
}

async function buildWidget(family, state, { forceWeather = false, forcePoem = false } = {}) {
  const now = new Date();
  const cache = loadCache();
  const [weather, poem] = await Promise.all([
    getWeatherData(cache, forceWeather),
    getPoemData(cache, forcePoem),
  ]);

  const effectiveState = applyWidgetParameterOverrides(state);
  const palette = getPalette(effectiveState.theme);
  const widget = new ListWidget();

  // 设置刷新时间
  const refreshMs = Math.max(5, USER_CONFIG.refreshIntervalMinutes || 30) * 60 * 1000;
  widget.refreshAfterDate = new Date(now.getTime() + refreshMs);

  const ctx = {
    now,
    greeting: getGreeting(now),
    battery: getBatteryInfo(),
    yearPct: getYearProgress(now),
    dayPct: getDayProgress(now),
    lifePct: getLifeProgress(now),
    weather,
    poem,
    state: effectiveState,
    palette,
  };

  if (
    family === 'accessoryRectangular' ||
    family === 'accessoryCircular' ||
    family === 'accessoryInline'
  ) {
    renderAccessoryWidget(widget, family, ctx);
  } else {
    applyBackground(widget, palette);
    if (family === 'small') {
      renderSmallWidget(widget, ctx);
    } else if (family === 'large' || family === 'extraLarge' || family === 'extraLargePortrait') {
      renderLargeWidget(widget, ctx);
    } else {
      renderMediumWidget(widget, ctx);
    }
  }

  return widget;
}

async function runInAppMenu() {
  const state = loadState();
  const modeLabel = state.mode === 'weather' ? '天气' : '诗词';
  const themeLabels = {
    auto: '自动深浅色',
    dark: '极夜深色',
    light: '清新浅色',
    transparent: '原生透明 (iOS 27.2+)',
  };

  const alert = new Alert();
  alert.title = 'helloSelf v2.0';
  alert.message = `当前模式：${modeLabel} ｜ 当前主题：${themeLabels[state.theme] || state.theme}`;
  alert.addAction('预览中号小组件 (Medium)');
  alert.addAction('预览小号小组件 (Small)');
  alert.addAction('预览大号小组件 (Large)');
  alert.addAction('预览锁屏小组件 (Lock Screen)');
  alert.addAction(`切换显示模式（→ ${state.mode === 'weather' ? '诗词' : '天气'}）`);
  alert.addAction('切换主题风格');
  alert.addAction('强制刷新天气与诗词缓存');
  alert.addCancelAction('取消');

  const choice = await alert.presentSheet();
  if (choice === -1) return;

  if (choice === 0) {
    const w = await buildWidget('medium', state);
    await w.presentMedium();
  } else if (choice === 1) {
    const w = await buildWidget('small', state);
    await w.presentSmall();
  } else if (choice === 2) {
    const w = await buildWidget('large', state);
    await w.presentLarge();
  } else if (choice === 3) {
    const w = await buildWidget('accessoryRectangular', state);
    await w.presentAccessoryRectangular();
  } else if (choice === 4) {
    state.mode = state.mode === 'weather' ? 'poem' : 'weather';
    saveState(state);
    const w = await buildWidget('medium', state);
    await w.presentMedium();
  } else if (choice === 5) {
    const tAlert = new Alert();
    tAlert.title = '选择主题风格';
    tAlert.addAction('自动深浅色 (auto)');
    tAlert.addAction('极夜深色 (dark)');
    tAlert.addAction('清新浅色 (light)');
    tAlert.addAction('原生透明背景 (transparent)');
    tAlert.addCancelAction('取消');
    const tChoice = await tAlert.presentSheet();
    const map = ['auto', 'dark', 'light', 'transparent'];
    if (tChoice >= 0 && map[tChoice]) {
      state.theme = map[tChoice];
      saveState(state);
      const w = await buildWidget('medium', state);
      await w.presentMedium();
    }
  } else if (choice === 6) {
    const w = await buildWidget('medium', state, { forceWeather: true, forcePoem: true });
    await w.presentMedium();
  }
}

async function main() {
  const state = loadState();
  const action = typeof args !== 'undefined' ? args.widgetAction : null;
  let forceWeather = false;
  let forcePoem = false;

  // 处理 Scriptable 1.8 桌面小组件交互动作
  if (action && action.id) {
    if (action.id === 'toggle_mode') {
      state.mode = state.mode === 'weather' ? 'poem' : 'weather';
      saveState(state);
    } else if (action.id === 'next_poem') {
      forcePoem = true;
    } else if (action.id === 'refresh') {
      forceWeather = true;
      forcePoem = true;
    }
  }

  if (config.runsInWidget || (action && action.id)) {
    const family = config.widgetFamily || 'medium';
    const widget = await buildWidget(family, state, { forceWeather, forcePoem });
    Script.setWidget(widget);
  } else {
    await runInAppMenu();
  }

  Script.complete();
}

await main();