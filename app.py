import re
import time
import os
import threading
import requests
from flask import Flask, render_template, jsonify, send_from_directory

app = Flask(__name__)

# ─── Extension stats cache ────────────────────────────────
_cache = {"users": None, "rating": None, "fetched_at": 0}
_CACHE_TTL = 3600          # re-scrape at most once per hour
_EXT_URL   = ("https://chromewebstore.google.com/detail/"
               "tabby-cats-extension/jbcjahgocncdmgacdjhkkpajlemmpigb")
_HEADERS   = {
    "User-Agent": (
        "Mozilla/5.0 (Windows NT 10.0; Win64; x64) "
        "AppleWebKit/537.36 (KHTML, like Gecko) "
        "Chrome/124.0.0.0 Safari/537.36"
    ),
    "Accept-Language": "en-US,en;q=0.9",
}


def _scrape_stats():
    """Fetch user count + rating from the Chrome Web Store listing."""
    try:
        r = requests.get(_EXT_URL, headers=_HEADERS, timeout=10)
        text = r.text

        users = rating = None

        m = re.search(r"([\d,]+)\s*users", text)
        if m:
            users = m.group(1).replace(",", "")

        # Rating appears as e.g.  "5.0(4 ratings)"  or  "5 out of 5"
        m2 = re.search(r'"ratingValue"\s*:\s*"?([\d.]+)"?', text)
        if not m2:
            m2 = re.search(r'([\d.]+)\s*out of 5', text)
        if not m2:
            m2 = re.search(r'(\d(?:\.\d)?)\s*\(\s*\d+\s*rating', text)
        if m2:
            rating = m2.group(1)

        return users, rating
    except Exception as e:
        print(f"[stats] scrape failed: {e}")
        return None, None


def _refresh_if_stale():
    if time.time() - _cache["fetched_at"] > _CACHE_TTL:
        users, rating = _scrape_stats()
        _cache.update({"users": users, "rating": rating,
                        "fetched_at": time.time()})


# Warm the cache in the background on startup
threading.Thread(target=_refresh_if_stale, daemon=True).start()


@app.route("/")
def index():
    return render_template("index.html")


@app.route("/api/extension-stats")
def extension_stats():
    _refresh_if_stale()
    return jsonify({
        "users":  _cache["users"],
        "rating": _cache["rating"],
        "cached_at": int(_cache["fetched_at"]),
    })

@app.route("/garden_game")
def game():
    return send_from_directory("static/garden_game/www", "index.html")

@app.route("/gangster_goose")
def gangster_goose():
    return send_from_directory("static/gangster_goose", "index.html")

@app.route("/gangster_goose/<path:filename>")
def gangster_goose_static(filename):
    return send_from_directory("static/gangster_goose", filename)

if __name__ == "__main__":
    port = int(os.environ.get("PORT", 5000))
    app.run(host="0.0.0.0", port=port)