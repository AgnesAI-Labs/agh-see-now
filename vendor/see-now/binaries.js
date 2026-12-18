/**
 * binaries.js — 找 ffmpeg 在哪。
 *
 * 为什么需要：AGH 桌面版把媒体工具装在 `~/.agh/tools/ffmpeg/bin/`，**不进 PATH**
 * （和 agh-video-storyboard 用的是同一份）。插件里写裸 `'ffmpeg'`，在 Windows 上
 * 可能刚好能用（OBS 之类会往 PATH 里塞），在 macOS 上就是 ENOENT —— 而这一个
 * ENOENT 会伪装成"插件坏了"。
 *
 * 优先级：
 *  1. 显式环境变量（AGH_FFMPEG_PATH / FFMPEG_PATH / AGH_FFMPEG_DIR）
 *  2. $AGH_HOME/tools/ffmpeg/bin/ffmpeg
 *  3. $AGH_HOME/bin/ffmpeg
 *  4. 裸 `ffmpeg`，交给 PATH —— 找不到时由 ffmpeg 自己报 ENOENT，错误信息原样保留
 */

import { existsSync } from 'node:fs';
import { homedir } from 'node:os';
import { join } from 'node:path';

const exe = (platform) => (platform === 'win32' ? '.exe' : '');

/** 本机默认会去找哪几个绝对路径（不含 PATH 上的裸命令）。 */
function defaultCandidates({ env = process.env, platform = process.platform } = {}) {
  const name = `ffmpeg${exe(platform)}`;
  const home = env.AGH_HOME || join(env.USERPROFILE || env.HOME || homedir(), '.agh');
  return [join(home, 'tools', 'ffmpeg', 'bin', name), join(home, 'bin', name)];
}

/**
 * @param {{env?:NodeJS.ProcessEnv, platform?:NodeJS.Platform}} [opts]
 * @returns {{path:string, source:string, searched:string[]}} `searched` 只在没命中时有意义
 */
export function resolveFfmpeg({ env = process.env, platform = process.platform } = {}) {
  const name = `ffmpeg${exe(platform)}`;
  const explicit = env.AGH_FFMPEG_PATH || env.FFMPEG_PATH || '';
  if (explicit) return { path: explicit, source: 'env', searched: [explicit] };

  const dir = env.AGH_FFMPEG_DIR;
  if (dir) return { path: join(dir, name), source: 'AGH_FFMPEG_DIR', searched: [join(dir, name)] };

  const candidates = defaultCandidates({ env, platform });
  for (const path of candidates) {
    if (existsSync(path)) return { path, source: path, searched: candidates };
  }
  return { path: name, source: 'PATH', searched: candidates };
}

/**
 * 找不到 ffmpeg 时**能照着做**的一句话（issue #79）。
 *
 * 为什么不能只说"装一个"：这个插件在 Windows/macOS 上**屏幕采集全靠 ffmpeg**
 * （`ddagrab`/`gdigrab`/`avfoundation` 都是 ffmpeg 的输入设备，没有第二条路）。
 * 报告人以为"缺 ffmpeg 不影响采集"，是因为 README 里那行"屏幕采集不受影响"
 * 其实只属于 Linux 的 Wayland portal 那条链。所以报错里必须同时给出
 * **找过哪些路径**和**放哪最省事**，否则用户只能猜。
 *
 * @param {{env?:NodeJS.ProcessEnv, platform?:NodeJS.Platform}} [opts]
 */
export function missingFfmpegHint({ env = process.env, platform = process.platform } = {}) {
  const searched = defaultCandidates({ env, platform });
  const install = platform === 'win32'
    ? 'Windows：把 ffmpeg.exe 放进上面第一个目录（或 `winget install Gyan.FFmpeg` / 解压 essentials build 后把它加到 PATH）'
    : platform === 'darwin'
      ? 'macOS：`brew install ffmpeg`'
      : 'Linux：`apt install ffmpeg`（Wayland 的 portal 那条链不用 ffmpeg，但 screen 模式没有别的路）';
  return '没找到 ffmpeg。屏幕采集只能靠它（Windows 的 ddagrab/gdigrab、macOS 的 avfoundation '
    + '都是 ffmpeg 的输入设备，没有第二条路）。找过：PATH 上的 `ffmpeg`、'
    + `${searched.join('、')}。${install}；也可以设 AGH_FFMPEG_PATH 指到可执行文件的绝对路径。`;
}
