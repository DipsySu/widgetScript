// Variables used by Scriptable.
// These must be at the very top of the file. Do not edit.
// icon-color: blue; icon-glyph: cloud-download-alt;

/**
 * sync-all.js — DipsySu/widgetScript 一键同步 / 更新脚本
 *
 * 使用方法：
 * 1. 在 iPhone 的 Scriptable 中只需手动新建并粘贴本脚本一次。
 * 2. 以后点击运行，即可自动从 GitHub 拉取并更新仓库中的全部小组件脚本到 iCloud Drive / 本地 Scriptable 目录。
 * 3. 支持自动发现仓库新增的 .js 脚本，也支持单独勾选更新或自更新。
 */

const REPO_CONFIG = {
  owner: 'DipsySu',
  repo: 'widgetScript',
  branch: 'main',
  // 保存子目录：留空 '' 直接保存在 Scriptable 根目录；也可填如 'widgetScript' 归档到文件夹
  subfolder: '',
  // 优先使用 iCloud Drive（推荐，可多设备同步）；若未开启 iCloud 会自动回退本地存储
  preferICloud: true,
  // 当 GitHub Contents API 限流时的内置兜底脚本列表
  fallbackFiles: [
    'hello-self.js',
    'desk-pet.js',
    'focus-timer.js',
    'daily-decision.js',
  ],
};

function getFileManager() {
  if (REPO_CONFIG.preferICloud) {
    try {
      const fm = FileManager.iCloud();
      // Scriptable 在调用 documentsDirectory() 时才会抛出 iCloud 不可用异常，需在此提前校验
      fm.documentsDirectory();
      return fm;
    } catch (err) {
      console.warn(`iCloud 不可用，回退本地存储: ${err.message}`);
    }
  }
  return FileManager.local();
}

function getTargetDir(fm) {
  const root = fm.documentsDirectory();
  if (!REPO_CONFIG.subfolder) return root;
  const dir = fm.joinPath(root, REPO_CONFIG.subfolder);
  if (!fm.fileExists(dir)) {
    fm.createDirectory(dir, true);
  }
  return dir;
}

async function fetchRemoteScriptList() {
  const apiUrl = `https://api.github.com/repos/${REPO_CONFIG.owner}/${REPO_CONFIG.repo}/contents?ref=${REPO_CONFIG.branch}`;
  try {
    const req = new Request(apiUrl);
    req.timeoutInterval = 10;
    req.headers = { Accept: 'application/vnd.github+json', 'User-Agent': 'Scriptable-widgetScript-Sync' };
    const items = await req.loadJSON();
    if (Array.isArray(items)) {
      const jsFiles = items
        .filter((item) => item && item.type === 'file' && typeof item.name === 'string' && item.name.endsWith('.js'))
        .map((item) => item.name)
        .filter((name) => name !== 'sync-all.js')
        .sort();
      if (jsFiles.length > 0) return jsFiles;
    }
  } catch (err) {
    console.warn(`获取仓库文件列表失败，使用内置列表: ${err.message}`);
  }
  return [...REPO_CONFIG.fallbackFiles];
}

async function downloadScript(filename) {
  const rawUrl = `https://raw.githubusercontent.com/${REPO_CONFIG.owner}/${REPO_CONFIG.repo}/${REPO_CONFIG.branch}/${filename}`;
  const req = new Request(rawUrl);
  req.timeoutInterval = 12;
  const content = await req.loadString();
  const status = req.response && req.response.statusCode;
  if (status && (status < 200 || status >= 300)) {
    throw new Error(`HTTP ${status}`);
  }
  if (!content || content.trim().length < 20) {
    throw new Error('下载内容为空或异常');
  }
  return content;
}

async function syncFiles(filenames) {
  const fm = getFileManager();
  const dir = getTargetDir(fm);
  const ok = [];
  const failed = [];

  for (const name of filenames) {
    try {
      const content = await downloadScript(name);
      const targetPath = fm.joinPath(dir, name);
      fm.writeString(targetPath, content);
      ok.push(name);
    } catch (err) {
      failed.push(`${name} (${err.message})`);
    }
  }

  return { ok, failed, dir };
}

async function showResultAlert(title, { ok, failed }) {
  const alert = new Alert();
  alert.title = title;
  const lines = [];
  if (ok.length > 0) {
    lines.push(`✅ 成功同步 (${ok.length})：\n${ok.map((n) => `• ${n}`).join('\n')}`);
  }
  if (failed.length > 0) {
    lines.push(`❌ 失败 (${failed.length})：\n${failed.map((n) => `• ${n}`).join('\n')}`);
  }
  alert.message = lines.join('\n\n') || '没有需要同步的脚本。';
  alert.addAction('好的');
  await alert.presentAlert();
}

async function main() {
  const scripts = await fetchRemoteScriptList();

  const menu = new Alert();
  menu.title = '⬇️ widgetScript 一键同步';
  menu.message = `仓库：${REPO_CONFIG.owner}/${REPO_CONFIG.repo} (${REPO_CONFIG.branch})\n发现 ${scripts.length} 个小组件脚本`;
  menu.addAction(`一键同步全部 (${scripts.length} 个脚本)`);
  menu.addAction('选择单个脚本同步 / 更新');
  menu.addAction('更新 sync-all.js 自身');
  menu.addCancelAction('取消');

  const choice = await menu.presentSheet();
  if (choice === -1) {
    Script.complete();
    return;
  }

  if (choice === 0) {
    const res = await syncFiles(scripts);
    await showResultAlert('同步完成', res);
  } else if (choice === 1) {
    const picker = new Alert();
    picker.title = '选择要同步的脚本';
    for (const name of scripts) {
      picker.addAction(name);
    }
    picker.addCancelAction('取消');
    const idx = await picker.presentSheet();
    if (idx >= 0 && scripts[idx]) {
      const res = await syncFiles([scripts[idx]]);
      await showResultAlert('同步完成', res);
    }
  } else if (choice === 2) {
    const res = await syncFiles(['sync-all.js']);
    await showResultAlert('自更新完成', res);
  }

  Script.complete();
}

await main();
