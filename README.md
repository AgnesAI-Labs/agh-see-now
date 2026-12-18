# agh-see-now

让模型实时看见屏幕或摄像头：按画面变化挑帧，只把「画面变了」的那几帧拼成一张图。

这是上游 see-now 0.4.2 的 AGH 社区插件转换版：采帧、打分、选档、装箱、拼图全部保留，
上游依赖宿主进程内部面的部分（会话附件注入、悬浮窗、语音转写、设置页）改为本机 PNG
落盘 + 返回值清单。

## 安装

```sh
agh plugins install ./agh-see-now-0.4.2.tgz
```

需要本机有 `ffmpeg`。插件按以下顺序找它：

1. `AGH_FFMPEG_PATH` 或 `FFMPEG_PATH` 环境变量；
2. `$AGH_HOME/tools/ffmpeg/bin/ffmpeg`；
3. `$AGH_HOME/bin/ffmpeg`；
4. PATH 上的 `ffmpeg`。

## 用

```
see_now({ action: "watch" })                     // 阻塞到攒够一张，返回那一张
see_now({ action: "peek", quality: "high" })     // 立刻要此刻的一张，高清
see_now({ action: "status" })                    // 采集状态与输出目录
see_now({ action: "stop" })                      // 停掉常驻采集
see_now({ action: "help" })                      // 参数说明
```

输出是拼图 PNG，写在 `out` 参数指定的目录（默认系统临时目录下的 `agh-see-now/`），
返回值里有每帧的相对秒数、留帧原因与档位，以及 PNG 的绝对路径。

## 故障排查

- **没找到 ffmpeg**：按上面的顺序放好可执行文件，或设 `AGH_FFMPEG_PATH`。
- **macOS 黑屏**：系统设置 → 隐私与安全性 → 屏幕录制，勾上运行 AGH 的那个 App，重启它。
- **Linux 没有画面**：需要有可用的 X11 显示（`DISPLAY`），Wayland 会话请用
  `region` 或本地视频文件；`ffmpeg -f x11grab` 是这条链的唯一来源。
- **一直不出图**：画面完全静止时不会攒够帧，用 `peek` 立刻拿一张，或把 `seconds` 调小。

## 许可

Apache-2.0，见 LICENSE 与上游仓库的 NOTICE/CREDITS。
