#!/usr/bin/env python3
"""Builds the Windows-style PC's file system for /vm/.
usage: build.py TinyCore15Wine11.0-web.zip apps/ out.zip
  TinyCore15Wine11.0-web.zip   from npm @ai-ecoverse/boxedwine-fs 48.0.0-1 (byte for byte Boxedwine's own)
  apps/                        calc.exe mspaint.exe sol.exe spider.exe (ReactOS source) and puzzles.exe (Simon Tatham's puzzles)
"""
import io, os, re, struct, sys, zipfile
from PIL import Image, ImageDraw, ImageFilter, ImageFont

SRC, APPS, OUT = sys.argv[1:4]
HOME = "home/username/.wine/"; C = HOME + "drive_c/"
src = zipfile.ZipFile(SRC); names = {i.filename: i for i in src.infolist()}
stub = {}
for n in names:
    m = re.match(r"opt/wine/lib/wine/i386-windows/([^/]+)$", n)
    if m: stub[m.group(1)] = n
drop = re.compile(r"opt/wine/lib/wine/i386-(unix|windows)/winedbg\.|usr/local/lib/lib(avcodec|avutil|gst)|/shader-package\.zip$|opt/wine/share/man/")

def put(z, name, data, like=None, mode=0o644):
    i = zipfile.ZipInfo(name, like.date_time if like else (2026, 12, 25, 0, 0, 0)); i.create_system = 3
    i.external_attr = like.external_attr if like else ((0o40755 << 16 | 0x10) if name.endswith("/") else ((0o100000 | mode) << 16))
    i.compress_type = zipfile.ZIP_STORED if not data else zipfile.ZIP_DEFLATED
    z.writestr(i, data, compresslevel=9)

W, H = 1024, 640  # the PC's screen
def wallpaper(labels):
    im = Image.new("RGB", (W, H)); px = im.load()
    for y in range(H):
        for x in range(W):
            t = x / W * .45 + y / H * .55; px[x, y] = (int(20 + 62 * t), int(24 + 40 * t), int(58 + 122 * t))
    lay = Image.new("RGBA", (W, H), (0, 0, 0, 0)); d = ImageDraw.Draw(lay)
    for cx, cy, r, c in [(760, 740, 520, (124, 106, 239, 120)), (980, 680, 420, (236, 106, 180, 90)), (420, 840, 470, (56, 160, 240, 90))]:
        d.ellipse((cx - r, cy - r, cx + r, cy + r), fill=c)
    im = Image.alpha_composite(im.convert("RGBA"), lay.filter(ImageFilter.GaussianBlur(46))).convert("RGB")
    # Wine draws the desktop icons (sorted by name, 106 px apart) but not their names, so the names are part of the picture
    d = ImageDraw.Draw(im); f = ImageFont.truetype(io.BytesIO(src.read("usr/local/share/fonts/liberation/LiberationSans-Regular.ttf")), 12)
    for i, t in enumerate(sorted(labels, key=str.lower)):
        for dx, dy, c in ((1, 1, (10, 10, 30)), (0, 0, (255, 255, 255))): d.text((53 + 106 * i + dx, 48 + dy), t, font=f, fill=c, anchor="mm")
    b = io.BytesIO(); im.save(b, "BMP"); return b.getvalue()

def lnk(target):
    """A plain Windows shortcut: header, where the file is, its folder, and its icon (no shell ID list, Wine works that out)."""
    flags = 0x02 | 0x10 | 0x40 | 0x80  # link info, working folder, icon, unicode
    head = struct.pack("<L16sLL8s8s8sLLLHHLL", 0x4C, bytes.fromhex("0114020000000000C000000000000046"), flags, 0x20, b"\0" * 8, b"\0" * 8, b"\0" * 8, 0, 0, 1, 0, 0, 0, 0)
    vol = struct.pack("<LLLL", 17, 3, 0, 16) + b"\0"; path = target.encode("ascii") + b"\0"
    info = struct.pack("<LLLLLLL", 28 + len(vol) + len(path) + 1, 28, 1, 28, 28 + len(vol), 0, 28 + len(vol) + len(path)) + vol + path + b"\0"
    text = lambda t: struct.pack("<H", len(t)) + t.encode("utf-16le")
    return head + info + text(target.rsplit("\\", 1)[0]) + text(target) + struct.pack("<L", 0)

SHORTCUTS = [  # name, target, desktop?, start menu folder
    ("Notepad", r"C:\windows\notepad.exe", 1, "Accessories"), ("Paint", r"C:\windows\system32\mspaint.exe", 1, "Accessories"),
    ("WordPad", r"C:\Program Files\Windows NT\Accessories\wordpad.exe", 1, "Accessories"), ("Calculator", r"C:\windows\system32\calc.exe", 1, "Accessories"),
    ("Files", r"C:\windows\system32\winefile.exe", 1, ""), ("Command Prompt", r"C:\windows\system32\cmd.exe", 0, "Accessories"),
    ("Solitaire", r"C:\windows\system32\sol.exe", 1, "Games"), ("Spider", r"C:\windows\system32\spider.exe", 1, "Games"),
    ("Minesweeper", r"C:\windows\system32\winemine.exe", 1, "Games"), ("Puzzles", r"C:\Program Files\Puzzles\puzzles.exe", 1, "Games"),
    ("Task Manager", r"C:\windows\system32\taskmgr.exe", 0, "System"), ("Registry Editor", r"C:\windows\regedit.exe", 0, "System"),
]
def reg(text, section, values):
    m = re.search(r"^\[" + re.escape(section.replace("\\", "\\\\")) + r"\][^\n]*\n(?:#[^\n]*\n)?", text, re.M)
    if not m: return text + "\n[" + section.replace("\\", "\\\\") + "] 1794691783\n" + "".join(f'"{k}"={v}\n' for k, v in values.items())
    e = text.find("\n[", m.end()); e = len(text) if e < 0 else e; body = text[m.end():e]
    for k, v in values.items():
        body, n = re.subn(r'^"' + re.escape(k) + r'"=[^\n]*', lambda _: f'"{k}"={v}', body, flags=re.M)
        if not n: body = f'"{k}"={v}\n' + body
    return text[:m.end()] + body + text[e:]

linked = 0
with zipfile.ZipFile(OUT, "w", zipfile.ZIP_DEFLATED) as z:
    for n, i in names.items():
        if drop.search(n): continue
        data = src.read(i)
        m = re.match(re.escape(C) + r"windows/(?:system32|globalization/sorting)/([^/]+)$", n)
        twin = m and (stub.get(m.group(1)) or ("opt/wine/share/wine/nls/" + m.group(1) if "opt/wine/share/wine/nls/" + m.group(1) in names else None))
        if twin and len(data) > 2048 and src.read(twin) == data:
            put(z, n + ".link", b"/" + twin.encode()); linked += 1; continue
        if n == HOME + "user.reg":
            t = data.decode("utf-8")
            t = reg(t, r"Control Panel\Desktop", {"Wallpaper": r'"C:\\windows\\mathspot.bmp"', "WallpaperStyle": '"2"', "TileWallpaper": '"0"', "MenuShowDelay": '"80"'})
            t = reg(t, r"Control Panel\Colors", {"Background": '"34 32 84"', "ActiveTitle": '"92 78 200"', "GradientActiveTitle": '"124 106 239"', "TitleText": '"255 255 255"', "InactiveTitle": '"150 150 166"', "GradientInactiveTitle": '"176 176 190"', "InactiveTitleText": '"255 255 255"', "Hilight": '"108 92 224"', "MenuHilight": '"108 92 224"', "HotTrackingColor": '"108 92 224"', "Scrollbar": '"240 240 244"'})
            data = t.encode("utf-8")
        put(z, n, data, i)
    put(z, C + "windows/mathspot.bmp", wallpaper([x[0] for x in SHORTCUTS if x[2]]))
    for f, to in [("calc.exe", "windows/system32/"), ("mspaint.exe", "windows/system32/"), ("sol.exe", "windows/system32/"), ("spider.exe", "windows/system32/"), ("puzzles.exe", "Program Files/Puzzles/")]:
        if to.endswith("Puzzles/"): put(z, C + to, b"")
        put(z, C + to + f, open(os.path.join(APPS, f), "rb").read(), mode=0o755)
    menu = C + "ProgramData/Microsoft/Windows/Start Menu/Programs/"
    for d in ("Accessories/", "Games/", "System/"): put(z, menu + d, b"")
    for name, target, desk, folder in SHORTCUTS:
        l = lnk(target)
        put(z, menu + (folder + "/" if folder else "") + name + ".lnk", l)
        if desk: put(z, C + "users/Public/Desktop/" + name + ".lnk", l)
print("linked", linked, "size", os.path.getsize(OUT))
