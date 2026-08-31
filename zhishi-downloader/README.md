# 之视下载

把「Video Download API」的全站下载能力与「m3u8-downloader」的桌面体验结合在一起的下载工具。

- 基于 yt-dlp，支持 YouTube、Bilibili 等 1752 个解析器，也支持直接下载 M3U8。
- 内置 FFmpeg，自动合并并输出 MP4，支持仅音频 MP3、播放列表、字幕、Cookie、代理。
- 本地 HTTP 接口 + 浏览器插件，可一键“跟随当前网页”下载。
- 图形界面：任务列表、实时进度、断点续传（由 yt-dlp 原生提供）。

## 运行

使用项目内置 venv 启动：

```powershell
.venv\Scripts\pythonw.exe zhishi_download.pyw
```

或双击 `启动之视下载.cmd`。

## 目录

- `zhishi_download.pyw`：主程序（GUI + 本地接口 + 下载引擎）。
- `vendor/yt_dlp`：yt-dlp 源码。
- `tools/ffmpeg.exe`：FFmpeg。
- `browser-extension/`：Chrome/Edge 浏览器插件。
- `installer.iss`：Inno Setup 7 安装脚本。

## Git 仓库说明

`tools/ffmpeg.exe`（约 144 MB）与 `vendor/yt_dlp/`（第三方源码）未提交到 Git。
程序默认回退到本机 `D:\yt-dlp-master`；使用前请参考 `获取依赖.txt` 补齐 FFmpeg 和 yt-dlp。
