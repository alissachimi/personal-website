import re
import time
import os
import threading
import requests
from bs4 import BeautifulSoup
from flask import Flask, render_template, jsonify, send_from_directory

app = Flask(__name__)

# ─── Extension stats cache ────────────────────────────────
_cache = {"users": None, "rating": None, "fetched_at": 0, "live": False,
          "users_at": 0, "rating_at": 0}
_lock = threading.Lock()
_CACHE_TTL = 3600          # re-scrape at most once per hour
_MAX_AGE   = 86400         # show "—" if not loaded within a day
_RETRY_TTL = 300           # after a failure, try again in 5 minutes
_EXT_ID    = "jbcjahgocncdmgacdjhkkpajlemmpigb"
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


def _scrape_store():
    """Read user count + rating from the Chrome Web Store listing."""
    r = requests.get(_EXT_URL, params={"hl": "en-US"}, headers=_HEADERS, timeout=10)
    r.raise_for_status()
    # Match against visible text, so HTML tags between words don't matter
    text = BeautifulSoup(r.text, "html.parser").get_text(" ")

    m = re.search(r"(\d[\d,]*)\s*users\b", text)
    users = m.group(1).replace(",", "") if m else None
    m = re.search(r"(\d(?:\.\d)?)\s*out of 5", text)
    rating = m.group(1) if m else None
    return users, rating


def _shields_value(kind):
    """Backup source: the public shields.io badge data."""
    r = requests.get(f"https://img.shields.io/chrome-web-store/{kind}/{_EXT_ID}.json",
                     timeout=10)
    r.raise_for_status()
    # e.g. "229", "1.2k" or "5/5": only accept a plain number
    m = re.fullmatch(r"([\d.]+)(?:/5)?", str(r.json().get("value", "")))
    return m.group(1) if m else None


def _refresh():
    found = {"users": None, "rating": None}
    try:
        found["users"], found["rating"] = _scrape_store()
    except Exception as e:
        print(f"[stats] store scrape failed: {e}")

    for key in found:
        if found[key] is None:
            try:
                found[key] = _shields_value(key)
            except Exception as e:
                print(f"[stats] backup {key} failed: {e}")
        if found[key] is None:
            print(f"[stats] no {key} found, this time")
        else:
            _cache[key] = found[key]      # never overwrite good data with nothing
            _cache[key + "_at"] = time.time()

    _cache["live"] = found["users"] is not None


def _refresh_if_stale():
    """Refresh in the background so no visitor ever waits on it."""
    ttl = _CACHE_TTL if _cache["live"] else _RETRY_TTL
    with _lock:
        if time.time() - _cache["fetched_at"] <= ttl:
            return
        _cache["fetched_at"] = time.time()
    threading.Thread(target=_refresh, daemon=True).start()


# Warm the cache on startup
_refresh_if_stale()


def _recent(key):
    """The last good value, or None if it is more than a day old."""
    if time.time() - _cache[key + "_at"] > _MAX_AGE:
        return None
    return _cache[key]


@app.route("/")
def index():
    return render_template("index.html")


@app.route("/api/extension-stats")
def extension_stats():
    _refresh_if_stale()
    return jsonify({
        "users":  _recent("users"),
        "rating": _recent("rating"),
        "cached_at": int(_cache["fetched_at"]),
        "live":   _cache["live"],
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