"""Adds the website's extras to the Daylight DEMO database, after daylight-2/demo/seed_demo.py.

Only touches %APPDATA%\\com.phu.daylight2.demo (the demo build), never the installed app.
Today gets a full afternoon and evening, so Home's agenda reads well at 17:10, and the
Focus page gets a week of finished sessions.

    python ../daylight-2/demo/seed_demo.py && python tools/seed_site_demo.py   (demo app closed)
"""
import os
import sqlite3
import sys
from datetime import date, datetime, timedelta

db_path = os.path.join(os.environ["APPDATA"], "com.phu.daylight2.demo", "my-dashboard.db")
if "com.phu.daylight2.demo" not in db_path or not os.path.exists(db_path):
    sys.exit(f"no demo database at {db_path}")

today = date.today()
con = sqlite3.connect(db_path)
con.execute("PRAGMA foreign_keys=ON")

# ---------------------------------------------------------------- today's agenda (rerunnable)
AGENDA = ["Data Structures lecture", "Gym: upper body", "UX group meeting", "Read chapter 4"]
con.execute(f"DELETE FROM calendar_items WHERE start_date=? AND title IN ({','.join('?' * len(AGENDA))})", (today.isoformat(), *AGENDA))
for title, notes, start, end, color in [
    ("Data Structures lecture", "Room 402", "13:00", "14:30", "#3b82f6"),
    ("Gym: upper body", "Training plan", "15:00", "16:00", "#22c55e"),
    ("UX group meeting", "Online", "18:30", "19:30", "#a855f7"),
    ("Read chapter 4", "Project: Thesis", "20:00", "21:00", "#f59e0b"),
]:
    con.execute(
        "INSERT INTO calendar_items (kind, title, notes, start_date, start_time, end_time, color, repeat_rule) VALUES ('event',?,?,?,?,?,?,'none')",
        (title, notes, today.isoformat(), start, end, color),
    )

# ---------------------------------------------------------------- a week of focus
tasks = {row[1]: (row[0], row[2]) for row in con.execute("SELECT id, title, project_id FROM tasks")}
picks = list(tasks.items())[:4]
con.execute("DELETE FROM focus_sessions")
for day in range(-6, 1):
    for slot, (hour, minutes) in enumerate([(9, 50), (14, 25), (16, 45)]):
        if day == 0 and hour > 16:
            continue
        title, (task_id, project_id) = picks[(day + slot) % len(picks)]
        start = datetime.combine(today + timedelta(days=day), datetime.min.time()).replace(hour=hour)
        end = start + timedelta(minutes=minutes)
        con.execute(
            "INSERT INTO focus_sessions (task_id, task_title, project_id, started_at, ended_at, planned_seconds, focused_seconds, completed) VALUES (?,?,?,?,?,?,?,1)",
            (task_id, title, project_id, start.strftime("%Y-%m-%dT%H:%M:%S"), end.strftime("%Y-%m-%dT%H:%M:%S"), minutes * 60, minutes * 60),
        )

# ---------------------------------------------------------------- listening: only the site's made-up songs
# (wipes whatever the demo app logged from the PC's own Spotify).
import base64
import io
from PIL import Image, ImageDraw, ImageFilter


def cover(top: str, mid: str, low: str, size: int = 96) -> str:
    rgb = lambda h: tuple(int(h[i : i + 2], 16) for i in (1, 3, 5))
    a, b, c = rgb(top), rgb(mid), rgb(low)
    img = Image.new("RGB", (size, size))
    px = img.load()
    for y in range(size):
        t = y / (size - 1)
        if t < 0.62:
            k = t / 0.62
            col = tuple(round(a[i] + (b[i] - a[i]) * k) for i in range(3))
        else:
            k = (t - 0.62) / 0.38
            col = tuple(round(b[i] + (c[i] - b[i]) * k) for i in range(3))
        for x in range(size):
            px[x, y] = col
    glow = Image.new("RGBA", (size, size), (0, 0, 0, 0))
    ImageDraw.Draw(glow).ellipse([0.5 * size, 0.52 * size, 0.86 * size, 0.88 * size], fill=c + (200,))
    img.paste(glow.filter(ImageFilter.GaussianBlur(size * 0.08)), (0, 0), glow.filter(ImageFilter.GaussianBlur(size * 0.08)))
    draw = ImageDraw.Draw(img)
    r = 0.09 * size
    draw.ellipse([0.68 * size - r, 0.70 * size - r, 0.68 * size + r, 0.70 * size + r], fill=(255, 244, 220))
    sky = "0,84 6,84 6,78 11,78 11,86 16,86 16,72 20,72 20,68 24,68 24,80 30,80 30,75 35,75 35,88 41,88 41,70 44,70 44,64 47,64 47,70 50,70 50,82 56,82 56,77 62,77 62,90 70,90 70,80 75,80 75,74 80,74 80,85 86,85 86,79 92,79 92,87 100,87 100,100 0,100"
    points = [(float(x) * size / 100, float(y) * size / 100) for x, y in (pt.split(",") for pt in sky.split())]
    draw.polygon(points, fill=a)
    out = io.BytesIO()
    img.save(out, "JPEG", quality=85)
    return "data:image/jpeg;base64," + base64.b64encode(out.getvalue()).decode()


con.execute("DELETE FROM music_plays")
con.execute("DELETE FROM music_tracks")
songs = [
    ("Rooftop at 17:10", ("#2b2f7a", "#c0567a", "#ffb05a"), 214000, 9),
    ("Night Market", ("#1a1240", "#6b2a7a", "#ff7a9a"), 236000, 6),
    ("Slow Commute", ("#0f2a44", "#1f7a86", "#9fe6d6"), 187000, 4),
]
for title, colours, length, plays in songs:
    track_id = con.execute(
        "INSERT INTO music_tracks (title, artist, album, art) VALUES (?, 'Daylight Sessions', 'Golden Hour', ?)", (title, cover(*colours))
    ).lastrowid
    for n in range(plays):
        day = today - timedelta(days=(n * 2) % 6)
        start = datetime.combine(day, datetime.min.time()).replace(hour=9 + (n * 3) % 9, minute=(n * 17) % 60)
        if day == today and start.hour >= 17:
            start = start.replace(hour=16)
        con.execute(
            "INSERT INTO music_plays (track_id, started_at, listened_ms, duration_ms) VALUES (?,?,?,?)",
            (track_id, start.strftime("%Y-%m-%d %H:%M:%S"), length - 5000, length),
        )

con.commit()
print("tracks:", con.execute("SELECT group_concat(artist || ' - ' || title, '; ') FROM music_tracks").fetchone()[0])
print("calendar today:", con.execute("SELECT count(*) FROM calendar_items WHERE start_date=?", (today.isoformat(),)).fetchone()[0])
print("focus sessions:", con.execute("SELECT count(*) FROM focus_sessions").fetchone()[0])
print("integrity:", con.execute("PRAGMA integrity_check").fetchone()[0])
con.close()
