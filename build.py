# Builds one self-contained index.html from the sources.
import pathlib
r = pathlib.Path(__file__).parent
read = lambda p: (r / p).read_text()
html = f"""<!doctype html>
<html lang="en"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>Draw your garden</title>
<style>{read('vendor/leaflet/leaflet.css')}
html,body{{margin:0;height:100%;font-family:system-ui,sans-serif;background:#f5f6f0;color:#1d2a20}}
body{{display:flex;flex-direction:column;height:100dvh}}
header,footer{{padding:10px 12px}} h1{{font-size:20px;margin:0 0 8px}}
form,.row{{display:flex;gap:8px}} input{{flex:1;min-width:0;font-size:16px;padding:0 10px;border:1px solid #a9b5a6;border-radius:8px}}
button{{min-height:44px;padding:0 14px;border:0;border-radius:22px;background:#1d2a20;color:#fff;font-size:15px}}
button:disabled{{opacity:.35}} .row button{{flex:1}} #map{{flex:1;min-height:260px}}
#result{{font-weight:600;min-height:20px;margin-bottom:6px}} #hint{{font-size:14px;margin:8px 0 0}}
</style></head><body>
<header><h1>Draw your garden</h1>
<form id="search"><input id="q" aria-label="Address" placeholder="Street, number, town"><button>Find</button></form>
<p id="hint" role="status"></p></header>
<div id="map"></div>
<footer><div id="result"></div><div class="row">
<button id="done">Close shape</button><button id="undo">Undo</button><button id="reset">Clear</button><button id="save">Save</button>
</div></footer>
<script>{read('vendor/leaflet/leaflet.js')}</script>
<script>{read('src/geo.js')}</script>
<script>{read('src/app.js')}</script>
</body></html>"""
(r / 'index.html').write_text(html)
