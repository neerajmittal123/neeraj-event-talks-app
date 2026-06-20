# BigQuery Release Notes Explorer

A beautiful, premium web application built with Python Flask and vanilla HTML/JS/CSS that fetches the BigQuery Release Notes RSS feed, parses them, organizes them into searchable/filterable cards, and lets you tweet updates with a customized tweet builder!

## Features

- **Automated RSS Fetching**: Connects to the live GCP BigQuery Release Notes Atom Feed.
- **Granular Parsing**: Parses updates by category (Features, Announcements, Issues, Deprecations) even if multiple updates are published on the same day.
- **Search & Filter**: Find specific features or query terms instantly with clean text-based searching.
- **Twitter/X Integration**: Click "Tweet" on any card to open a custom glassmorphic Tweet Composer modal. It prepares the tweet, manages the 280-character limit dynamically with an interactive circular progress indicator, and generates a pre-formatted X share intent.
- **Premium Design System**: Uses responsive design, modern Google typography (Outfit and Plus Jakarta Sans), sleek gradients, and glassmorphic card elements with vibrant hovering glow effects.

## Quick Start

1. **Prerequisites**: Python 3.x.
2. **Setup and Start**:
   The virtual environment is already prepared and configured. To run the development server, run:
   ```bash
   .venv/bin/python app.py
   ```
3. **Open the App**:
   Navigate to `http://127.0.0.1:5001` in your web browser.

## File Structure

- [app.py](file:///Users/neerajmittal/agy2-projects/agy-cli-projects/app.py): Main Python backend server that fetches and parses the XML feed.
- [templates/index.html](file:///Users/neerajmittal/agy2-projects/agy-cli-projects/templates/index.html): HTML page layout and structure.
- [static/css/style.css](file:///Users/neerajmittal/agy2-projects/agy-cli-projects/static/css/style.css): Premium dark-theme styling, transitions, animations, and typography definitions.
- [static/js/main.js](file:///Users/neerajmittal/agy2-projects/agy-cli-projects/static/js/main.js): Feed parser, search engine, filter logic, and interactive Tweet builder.
