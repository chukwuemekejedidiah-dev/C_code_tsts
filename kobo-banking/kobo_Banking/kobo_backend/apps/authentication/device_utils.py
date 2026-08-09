import re


def parse_device_label(user_agent: str) -> str:
    """
    Turns a raw User-Agent string into a short, human-friendly label
    like "Chrome on macOS" or "Safari on iPhone", good enough for a
    "manage your devices" screen without pulling in a full UA-parsing
    dependency.
    """
    if not user_agent:
        return "Unknown device"

    ua = user_agent

    if "iPhone" in ua:
        os_label = "iPhone"
    elif "iPad" in ua:
        os_label = "iPad"
    elif "Android" in ua:
        os_label = "Android"
    elif "Macintosh" in ua or "Mac OS X" in ua:
        os_label = "macOS"
    elif "Windows" in ua:
        os_label = "Windows"
    elif "Linux" in ua:
        os_label = "Linux"
    else:
        os_label = "Unknown OS"

    if "Edg/" in ua:
        browser_label = "Edge"
    elif "OPR/" in ua or "Opera" in ua:
        browser_label = "Opera"
    elif "Chrome/" in ua and "Chromium" not in ua:
        browser_label = "Chrome"
    elif "CriOS" in ua:
        browser_label = "Chrome"
    elif "Firefox/" in ua:
        browser_label = "Firefox"
    elif "Safari/" in ua and "Version/" in ua:
        browser_label = "Safari"
    else:
        match = re.search(r"([A-Za-z]+)/\d", ua)
        browser_label = match.group(1) if match else "Unknown browser"

    return f"{browser_label} on {os_label}"


def get_client_ip(request) -> str | None:
    if request is None:
        return None

    forwarded_for = request.META.get("HTTP_X_FORWARDED_FOR")
    if forwarded_for:
        return forwarded_for.split(",")[0].strip()

    return request.META.get("REMOTE_ADDR")
