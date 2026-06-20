from flask import Flask, jsonify, render_template, request
import xml.etree.ElementTree as ET
import logging
import requests
import urllib3

# Disable insecure request warning when verification is disabled
urllib3.disable_warnings(urllib3.exceptions.InsecureRequestWarning)

app = Flask(__name__)
logging.basicConfig(level=logging.INFO)

FEED_URL = "https://docs.cloud.google.com/feeds/bigquery-release-notes.xml"

def fetch_and_parse_feed():
    try:
        response = requests.get(
            FEED_URL,
            headers={'User-Agent': 'Mozilla/5.0'},
            timeout=30,
            verify=False
        )

        response.raise_for_status()
        xml_data = response.text

            
        # Parse XML
        root = ET.fromstring(xml_data)
        
        # Atom Namespace
        namespaces = {'atom': 'http://www.w3.org/2005/Atom'}
        
        entries = []
        for entry in root.findall('atom:entry', namespaces):
            title_el = entry.find('atom:title', namespaces)
            title = title_el.text if title_el is not None else "Unknown Date"
            
            updated_el = entry.find('atom:updated', namespaces)
            updated = updated_el.text if updated_el is not None else ""
            
            link_el = entry.find('atom:link', namespaces)
            link = ""
            if link_el is not None:
                link = link_el.attrib.get('href', '')
                
            content_el = entry.find('atom:content', namespaces)
            content = content_el.text if content_el is not None else ""
            
            entries.append({
                'title': title,
                'updated': updated,
                'link': link,
                'content': content
            })
            
        return entries, None
    except Exception as e:
        logging.error(f"Error fetching/parsing feed: {str(e)}")
        return [], str(e)

@app.route('/')
def index():
    return render_template('index.html')

@app.route('/api/release-notes')
def get_release_notes():
    entries, error = fetch_and_parse_feed()
    if error:
        return jsonify({'success': False, 'error': error}), 500
    return jsonify({'success': True, 'entries': entries})

if __name__ == '__main__':
    app.run(debug=True, port=5001)
