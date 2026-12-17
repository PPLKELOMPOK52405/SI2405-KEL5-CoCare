import base64
import json
import os
import re
import subprocess
import threading
import time
from pathlib import Path

import requests
import websocket


VIDEO_DIR = Path(__file__).resolve().parent / "videos"
FFMPEG = os.environ.get("FFMPEG_PATH", "ffmpeg")


def safe_name(value):
    return re.sub(r"[^A-Za-z0-9_.-]+", "_", value).strip("_")


class ChromeTabRecorder:
    def __init__(self, test_name, driver):
        VIDEO_DIR.mkdir(parents=True, exist_ok=True)
        self.output = VIDEO_DIR / f"video_{safe_name(test_name)}.mp4"
        self.driver = driver
        self.socket = None
        self.process = None
        self.thread = None
        self.writer_thread = None
        self.stop_requested = threading.Event()
        self.frame_lock = threading.Lock()
        self.latest_frame = None
        self.message_id = 0

    def _next_id(self):
        self.message_id += 1
        return self.message_id

    def start(self):
        debugger_address = self.driver.capabilities["goog:chromeOptions"]["debuggerAddress"]
        pages = requests.get(
            f"http://{debugger_address}/json",
            timeout=5,
        ).json()
        current_url = self.driver.current_url
        page = next(
            (
                item
                for item in pages
                if item.get("type") == "page"
                and item.get("webSocketDebuggerUrl")
                and item.get("url") == current_url
            ),
            None,
        )
        if not page:
            page = next(
                (
                    item
                    for item in pages
                    if item.get("type") == "page"
                    and item.get("webSocketDebuggerUrl")
                    and not item.get("url", "").startswith("chrome://")
                ),
                None,
            )
        if not page:
            raise RuntimeError("Tab Chrome DevTools tidak ditemukan untuk perekaman.")

        websocket_url = page["webSocketDebuggerUrl"].replace(
            "://localhost:", "://127.0.0.1:"
        )
        self.socket = websocket.create_connection(
            websocket_url,
            timeout=2,
            http_proxy_host=None,
            http_proxy_port=None,
        )
        self.process = subprocess.Popen(
            [
                FFMPEG,
                "-y",
                "-f",
                "image2pipe",
                "-vcodec",
                "png",
                "-framerate",
                "15",
                "-i",
                "-",
                "-c:v",
                "libx264",
                "-preset",
                "ultrafast",
                "-pix_fmt",
                "yuv420p",
                str(self.output),
            ],
            stdin=subprocess.PIPE,
            stdout=subprocess.DEVNULL,
            stderr=subprocess.DEVNULL,
            creationflags=getattr(subprocess, "CREATE_NO_WINDOW", 0),
        )
        self.socket.send(
            json.dumps(
                {
                    "id": self._next_id(),
                    "method": "Page.startScreencast",
                    "params": {
                        "format": "png",
                        "quality": 80,
                        "maxWidth": 1920,
                        "maxHeight": 1080,
                        "everyNthFrame": 1,
                    },
                }
            )
        )
        self.thread = threading.Thread(target=self._capture, daemon=True)
        self.thread.start()
        self.writer_thread = threading.Thread(target=self._write_frames, daemon=True)
        self.writer_thread.start()
        return self.process, self.output

    def _capture(self):
        while not self.stop_requested.is_set():
            try:
                message = json.loads(self.socket.recv())
                if message.get("method") != "Page.screencastFrame":
                    continue
                params = message["params"]
                with self.frame_lock:
                    self.latest_frame = base64.b64decode(params["data"])
                self.socket.send(
                    json.dumps(
                        {
                            "id": self._next_id(),
                            "method": "Page.screencastFrameAck",
                            "params": {"sessionId": params["sessionId"]},
                        }
                    )
                )
            except Exception:
                break

    def _write_frames(self):
        while not self.stop_requested.is_set():
            with self.frame_lock:
                frame = self.latest_frame
            if frame and self.process and self.process.stdin:
                try:
                    self.process.stdin.write(frame)
                    self.process.stdin.flush()
                except Exception:
                    break
            time.sleep(1 / 15)

    def stop(self):
        self.stop_requested.set()
        try:
            self.socket.send(
                json.dumps(
                    {"id": self._next_id(), "method": "Page.stopScreencast"}
                )
            )
        except Exception:
            pass
        if self.thread:
            self.thread.join(timeout=5)
        if self.writer_thread:
            self.writer_thread.join(timeout=5)
        try:
            self.socket.close()
        except Exception:
            pass
        if self.process:
            try:
                if self.process.stdin:
                    self.process.stdin.close()
                self.process.wait(timeout=15)
            except Exception:
                self.process.kill()
        if self.output.exists() and self.output.stat().st_size > 0:
            print(f"\n[VIDEO] Rekaman tab Chrome tersimpan: {self.output}")


def start_screen_recording(test_name, driver):
    recorder = ChromeTabRecorder(test_name, driver)
    recorder.start()
    return recorder, recorder.output


def stop_screen_recording(recorder, _output):
    if recorder is not None:
        recorder.stop()
