#!/usr/bin/env python3
"""之视下载：链接下载 + 跟随当前网页下载的桌面工具。"""

from __future__ import annotations

import json
import os
import queue
import sys
import threading
import uuid
from concurrent.futures import ThreadPoolExecutor
from datetime import datetime
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path

APP_NAME = "之视下载"
HOST = "127.0.0.1"
PORT = 17888

APP_DIR = Path(__file__).resolve().parent
VENDOR_DIR = APP_DIR / "vendor"
TOOLS_DIR = APP_DIR / "tools"
FFMPEG = TOOLS_DIR / "ffmpeg.exe"
ICON = APP_DIR / "app.ico"

_ytdlp_source = (
    VENDOR_DIR
    if (VENDOR_DIR / "yt_dlp" / "__init__.py").exists()
    else Path(os.environ.get("YTDLP_SOURCE", r"D:\yt-dlp-master"))
)
if str(_ytdlp_source) not in sys.path:
    sys.path.insert(0, str(_ytdlp_source))
if str(TOOLS_DIR) not in os.environ.get("PATH", ""):
    os.environ["PATH"] = str(TOOLS_DIR) + os.pathsep + os.environ.get("PATH", "")

import yt_dlp  # noqa: E402


def default_output_dir() -> Path:
    path = Path.home() / "Downloads" / APP_NAME
    path.mkdir(parents=True, exist_ok=True)
    return path


class Job:
    def __init__(self, url: str):
        self.id = uuid.uuid4().hex[:12]
        self.url = url
        self.status = "queued"
        self.title = ""
        self.progress: dict = {}
        self.files: list[Path] = []
        self.error = ""
        self.created_at = datetime.now()

    def summary(self) -> dict:
        return {
            "id": self.id,
            "url": self.url,
            "status": self.status,
            "title": self.title,
            "progress": self.progress,
            "files": [str(p) for p in self.files],
            "error": self.error,
        }


class DownloadEngine:
    def __init__(self, max_workers: int = 3):
        self.executor = ThreadPoolExecutor(max_workers=max_workers)
        self.jobs: dict[str, Job] = {}
        self.lock = threading.Lock()

    def submit(self, url: str, options: dict) -> Job:
        job = Job(url)
        with self.lock:
            self.jobs[job.id] = job
        self.executor.submit(self._run, job, options)
        return job

    def _progress_hook(self, job: Job):
        def hook(data: dict) -> None:
            status = data.get("status")
            filename = data.get("filename") or data.get("filepath") or ""
            total = data.get("total_bytes") or data.get("total_bytes_estimate")
            with self.lock:
                job.status = "downloading" if status != "finished" else "finished"
                job.progress = {
                    "status": status,
                    "downloaded_bytes": data.get("downloaded_bytes", 0),
                    "total_bytes": total,
                    "speed": data.get("speed"),
                    "eta": data.get("eta"),
                    "percent": data.get("_percent_str"),
                    "filename": Path(filename).name or None,
                }
                if status == "finished" and filename:
                    path = Path(filename)
                    if path not in job.files:
                        job.files.append(path)

        return hook

    def _run(self, job: Job, options: dict) -> None:
        with self.lock:
            job.status = "downloading"
        opts = {
            "quiet": True,
            "no_warnings": True,
            "noprogress": True,
            "ffmpeg_location": str(FFMPEG),
            "outtmpl": str(Path(options["output_dir"]) / "%(title).200B [%(id)s].%(ext)s"),
            "format": options["format"],
            "merge_output_format": options.get("merge_output_format") or "mp4",
            "noplaylist": not options.get("playlist", False),
            "concurrent_fragment_downloads": max(1, int(options.get("threads", 4))),
            "progress_hooks": [self._progress_hook(job)],
        }
        if options.get("playlist_items"):
            opts["playlist_items"] = options["playlist_items"]
        if options.get("proxy"):
            opts["proxy"] = options["proxy"]
        if options.get("cookiefile"):
            opts["cookiefile"] = options["cookiefile"]
        if options.get("audio_only"):
            opts["format"] = "bestaudio/best"
            opts["postprocessors"] = [
                {
                    "key": "FFmpegExtractAudio",
                    "preferredcodec": "mp3",
                    "preferredquality": "192",
                }
            ]
        if options.get("subtitles"):
            opts["writesubtitles"] = True
            opts["writeautomaticsub"] = True
            opts["subtitleslangs"] = ["all"]

        try:
            with yt_dlp.YoutubeDL(opts) as ydl:
                info = ydl.extract_info(job.url, download=True)
                if isinstance(info, dict):
                    with self.lock:
                        job.title = info.get("title") or ""
                if not job.files:
                    # Collect paths from the returned info dict.
                    entries = (info or {}).get("entries") or [info]
                    collected: list[Path] = []
                    for entry in entries or []:
                        if not isinstance(entry, dict):
                            continue
                        for requested in entry.get("requested_downloads") or []:
                            fp = requested.get("filepath") if isinstance(requested, dict) else None
                            if fp and Path(fp) not in collected:
                                collected.append(Path(fp))
                        fp = entry.get("filepath") or entry.get("_filename")
                        if fp and Path(fp) not in collected:
                            collected.append(Path(fp))
                    with self.lock:
                        for path in collected:
                            if path not in job.files:
                                job.files.append(path)
            with self.lock:
                if job.status != "error":
                    job.status = "finished"
        except Exception as exc:  # noqa: BLE001
            with self.lock:
                job.status = "error"
                job.error = str(exc)

    def shutdown(self) -> None:
        self.executor.shutdown(wait=False, cancel_futures=True)


class _HttpHandler(BaseHTTPRequestHandler):
    app: "ZhiyinApp" = None  # type: ignore
    server_version = "ZhiyinDownload/1.0"

    def _cors(self) -> None:
        self.send_header("Access-Control-Allow-Origin", "*")
        self.send_header("Access-Control-Allow-Methods", "GET, POST, OPTIONS")
        self.send_header("Access-Control-Allow-Headers", "Content-Type")

    def _json(self, code: int, obj) -> None:
        body = json.dumps(obj, ensure_ascii=False).encode("utf-8")
        self.send_response(code)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Content-Length", str(len(body)))
        self._cors()
        self.end_headers()
        self.wfile.write(body)

    def do_OPTIONS(self) -> None:  # noqa: N802
        self.send_response(204)
        self._cors()
        self.end_headers()

    def do_GET(self) -> None:  # noqa: N802
        if self.path == "/ping":
            self._json(200, {"ok": True, "name": APP_NAME})
            return
        if self.path == "/jobs":
            with self.app.engine.lock:
                jobs = [j.summary() for j in self.app.engine.jobs.values()]
            self._json(200, {"jobs": jobs})
            return
        self._json(404, {"error": "not found"})

    def do_POST(self) -> None:  # noqa: N802
        if self.path != "/current":
            self._json(404, {"error": "not found"})
            return
        try:
            length = int(self.headers.get("Content-Length", "0"))
            data = json.loads(self.rfile.read(length) or b"{}")
            url = (data.get("url") or "").strip()
            if not url:
                self._json(400, {"error": "missing url"})
                return
            self.app.current_queue.put(url)
            self._json(200, {"ok": True, "url": url})
        except Exception as exc:  # noqa: BLE001
            self._json(400, {"error": str(exc)})

    def log_message(self, format, *args) -> None:
        pass


def _start_server(app: "ZhiyinApp") -> None:
    _HttpHandler.app = app
    httpd = ThreadingHTTPServer((HOST, PORT), _HttpHandler)
    thread = threading.Thread(target=httpd.serve_forever, daemon=True)
    thread.start()
    app.server = httpd


class ZhiyinApp:
    def __init__(self, root):
        import tkinter as tk
        from tkinter import filedialog, messagebox, scrolledtext, ttk

        self.root = root
        self.tk = tk
        self.ttk = ttk
        self.filedialog = filedialog
        self.messagebox = messagebox
        self.scrolledtext = scrolledtext

        self.engine = DownloadEngine()
        self.current_queue: queue.Queue = queue.Queue()
        self.log_queue: queue.Queue = queue.Queue()
        self.server = None

        root.title(APP_NAME)
        root.geometry("900x640")
        root.minsize(760, 520)
        try:
            root.iconbitmap(default=str(ICON))
        except Exception:
            pass

        self._build_ui()
        self._start_http_server()
        root.after(200, self._poll_queues)
        root.protocol("WM_DELETE_WINDOW", self._on_close)

    def _build_ui(self) -> None:
        pad = {"padx": 8, "pady": 5}
        main = self.ttk.Frame(self.root, padding=10)
        main.pack(fill="both", expand=True)

        head = self.ttk.Frame(main)
        head.pack(fill="x")
        self.ttk.Label(head, text="视频链接（支持 YouTube / Bilibili / M3U8 等，每行一个）").pack(anchor="w")
        self.url_text = self.scrolledtext.ScrolledText(head, height=4)
        self.url_text.pack(fill="x", **pad)

        btns = self.ttk.Frame(main)
        btns.pack(fill="x")
        self.ttk.Button(btns, text="下载链接", command=self._download_urls).pack(side="left", **pad)
        self.ttk.Button(btns, text="从剪贴板读取", command=self._from_clipboard).pack(side="left", **pad)
        self.ttk.Button(btns, text="打开输出目录", command=self._open_output_dir).pack(side="left", **pad)
        self.ttk.Button(btns, text="安装浏览器插件", command=self._open_extension_page).pack(side="left", **pad)

        opts = self.ttk.LabelFrame(main, text="选项", padding=6)
        opts.pack(fill="x", pady=6)
        r1 = self.ttk.Frame(opts)
        r1.pack(fill="x")
        self.ttk.Label(r1, text="输出目录").pack(side="left")
        self.output_var = self.tk.StringVar(value=str(default_output_dir()))
        self.ttk.Entry(r1, textvariable=self.output_var).pack(side="left", fill="x", expand=True, padx=6)
        self.ttk.Button(r1, text="浏览…", command=self._browse_output).pack(side="left")

        r2 = self.ttk.Frame(opts)
        r2.pack(fill="x", pady=4)
        self.ttk.Label(r2, text="格式").pack(side="left")
        self.format_var = self.tk.StringVar(value="bestvideo+bestaudio/best")
        self.format_box = self.ttk.Combobox(
            r2, textvariable=self.format_var, width=32,
            values=["bestvideo+bestaudio/best", "best", "bv*+ba/b", "仅音频 MP3"],
        )
        self.format_box.pack(side="left", padx=6)
        self.ttk.Label(r2, text="并发分片").pack(side="left", padx=(12, 0))
        self.threads_var = self.tk.IntVar(value=4)
        self.ttk.Spinbox(r2, from_=1, to=64, textvariable=self.threads_var, width=5).pack(side="left", padx=6)
        self.playlist_var = self.tk.BooleanVar(value=False)
        self.ttk.Checkbutton(r2, text="下载播放列表", variable=self.playlist_var).pack(side="left", padx=6)
        self.subs_var = self.tk.BooleanVar(value=False)
        self.ttk.Checkbutton(r2, text="字幕", variable=self.subs_var).pack(side="left", padx=6)
        self.autostart_var = self.tk.BooleanVar(value=True)
        self.ttk.Checkbutton(r2, text="自动开始当前网页", variable=self.autostart_var).pack(side="left", padx=6)

        r3 = self.ttk.Frame(opts)
        r3.pack(fill="x")
        self.ttk.Label(r3, text="Cookie 文件").pack(side="left")
        self.cookie_var = self.tk.StringVar()
        self.ttk.Entry(r3, textvariable=self.cookie_var, width=36).pack(side="left", padx=6)
        self.ttk.Label(r3, text="代理").pack(side="left", padx=(12, 0))
        self.proxy_var = self.tk.StringVar()
        self.ttk.Entry(r3, textvariable=self.proxy_var, width=28).pack(side="left", padx=6)

        hint = self.ttk.Label(
            main,
            text="跟随当前网页：安装浏览器插件后，在网页上点击工具栏的“之视下载”图标即可自动抓取当前页并下载。",
            foreground="#555555",
        )
        hint.pack(anchor="w", pady=(2, 0))

        mid = self.ttk.Frame(main)
        mid.pack(fill="both", expand=True, pady=6)
        self.tree = self.ttk.Treeview(
            mid, columns=("status", "title", "percent", "speed"), show="headings", height=6
        )
        self.tree.heading("status", text="状态")
        self.tree.heading("title", text="标题")
        self.tree.heading("percent", text="进度")
        self.tree.heading("speed", text="速度")
        self.tree.column("status", width=90, anchor="center")
        self.tree.column("title", width=430)
        self.tree.column("percent", width=110, anchor="center")
        self.tree.column("speed", width=140, anchor="center")
        self.tree.pack(side="left", fill="both", expand=True)
        scroll = self.ttk.Scrollbar(mid, orient="vertical", command=self.tree.yview)
        scroll.pack(side="right", fill="y")
        self.tree.configure(yscrollcommand=scroll.set)

        self.log_text = self.scrolledtext.ScrolledText(main, height=7, state="disabled")
        self.log_text.pack(fill="both", expand=True, **pad)

    def _log(self, message: str) -> None:
        self.log_queue.put(str(message))

    def _start_http_server(self) -> None:
        try:
            _start_server(self)
            self._log(f"本地接口已启动：http://{HOST}:{PORT}")
        except OSError as exc:
            self._log(f"本地接口启动失败（可能端口被占用）：{exc}")

    def _poll_queues(self) -> None:
        while True:
            try:
                msg = self.log_queue.get_nowait()
            except queue.Empty:
                break
            self.log_text.configure(state="normal")
            self.log_text.insert("end", msg + "\n")
            self.log_text.see("end")
            self.log_text.configure(state="disabled")

        while True:
            try:
                url = self.current_queue.get_nowait()
            except queue.Empty:
                break
            self.url_text.insert("end", (url + "\n").rstrip() + "\n")
            self._log(f"收到当前网页：{url}")
            if self.autostart_var.get():
                self._start_downloads([url])

        self._refresh_tree()
        self.root.after(200, self._poll_queues)

    def _refresh_tree(self) -> None:
        with self.engine.lock:
            jobs = list(self.engine.jobs.values())
        jobs.sort(key=lambda j: j.created_at)
        existing = {self.tree.item(iid)["values"][0] if self.tree.item(iid)["values"] else "" for iid in self.tree.get_children()}
        # Keep it simple: rebuild the visible rows each tick.
        self.tree.delete(*self.tree.get_children())
        status_cn = {
            "queued": "排队中",
            "downloading": "下载中",
            "finished": "完成",
            "error": "失败",
        }
        for job in jobs:
            p = job.progress
            percent = p.get("percent") or ""
            speed = p.get("speed")
            speed_s = f"{speed / 1024 / 1024:.2f} MB/s" if isinstance(speed, (int, float)) else ""
            title = job.title or Path(job.url).name or job.url
            self.tree.insert("", "end", iid=job.id, values=(status_cn.get(job.status, job.status), title, percent, speed_s))

    def _options(self) -> dict:
        format_value = self.format_var.get().strip()
        audio_only = format_value == "仅音频 MP3"
        if audio_only:
            format_value = "bestaudio/best"
        return {
            "output_dir": self.output_var.get().strip() or str(default_output_dir()),
            "format": format_value or "bestvideo+bestaudio/best",
            "audio_only": audio_only,
            "playlist": bool(self.playlist_var.get()),
            "subtitles": bool(self.subs_var.get()),
            "threads": max(1, int(self.threads_var.get())),
            "proxy": self.proxy_var.get().strip(),
            "cookiefile": self.cookie_var.get().strip(),
        }

    def _start_downloads(self, urls: list[str]) -> None:
        if not urls:
            self.messagebox.showwarning("提示", "请先填写链接")
            return
        options = self._options()
        out = Path(options["output_dir"])
        out.mkdir(parents=True, exist_ok=True)
        for url in urls:
            url = url.strip()
            if not url:
                continue
            job = self.engine.submit(url, options)
            self._log(f"已添加任务：{url}")

    def _download_urls(self) -> None:
        urls = [line.strip() for line in self.url_text.get("1.0", "end").splitlines() if line.strip()]
        self._start_downloads(urls)

    def _from_clipboard(self) -> None:
        try:
            text = self.root.clipboard_get().strip()
        except Exception:
            text = ""
        if text:
            self.url_text.insert("end", (text + "\n").rstrip() + "\n")
            self._log(f"已从剪贴板读取：{text}")
        else:
            self.messagebox.showinfo("提示", "剪贴板为空")

    def _browse_output(self) -> None:
        chosen = self.filedialog.askdirectory(initialdir=self.output_var.get() or str(Path.home()))
        if chosen:
            self.output_var.set(chosen)

    def _open_output_dir(self) -> None:
        out = Path(self.output_var.get().strip() or default_output_dir())
        out.mkdir(parents=True, exist_ok=True)
        os.startfile(str(out))

    def _open_extension_page(self) -> None:
        for url in ("chrome://extensions", "edge://extensions"):
            try:
                os.startfile(url)
            except Exception:
                pass
        self._log("请在浏览器扩展页开启“开发者模式”，选择“加载已解压的扩展程序”，指向安装目录下的 browser-extension 文件夹。")

    def _on_close(self) -> None:
        self.engine.shutdown()
        if self.server is not None:
            self.server.shutdown()
        self.root.destroy()


def main() -> int:
    import tkinter as tk

    root = tk.Tk()
    ZhiyinApp(root)
    root.mainloop()
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
