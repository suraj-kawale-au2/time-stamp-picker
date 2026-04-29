# Timestamp Picker

A Chrome extension that converts Unix timestamps to your local time on the fly.
Double-click any timestamp on a page (in seconds, milliseconds, microseconds, or
nanoseconds) and a small popup shows the local time, UTC, and a relative
description like "3h ago".

Think of it as an eyedropper / color picker, but for time.

## Install (unpacked)

1. Open `chrome://extensions` in Chrome (or any Chromium browser).
2. Toggle **Developer mode** on (top right).
3. Click **Load unpacked** and select this folder.
4. Visit any page with Unix timestamps (e.g. the DevTools network preview in
   your screenshot) and double-click on a number.

## Supported formats

The extension auto-detects the unit based on magnitude:

| Unit         | Range                           |
|--------------|---------------------------------|
| seconds      | ~10 digits (2001 – 2100)        |
| milliseconds | ~13 digits                      |
| microseconds | ~16 digits                      |
| nanoseconds  | ~19 digits                      |

Numbers outside these ranges are ignored (so phone numbers, IDs, etc. don't
trigger the popup).

## Dismiss

- Click anywhere outside the popup
- Press `Esc`
- Scroll the page
