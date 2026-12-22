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
[hidden]{{display:none!important}}
#seasons{{margin-bottom:8px}} #seasons button{{background:#fff;color:#1d2a20;border:1px solid #a9b5a6}} #seasons button[aria-pressed=true]{{background:#2f5d3a;color:#fff}}
.leaflet-image-layer{{image-rendering:pixelated}}
#thumbs{{display:flex;gap:8px;overflow-x:auto;margin-bottom:8px}}
.thumb{{flex:0 0 auto;padding:4px;border-radius:8px;font-size:12px;display:flex;flex-direction:column;align-items:center}}
.thumb img{{width:64px;height:48px;object-fit:cover;border-radius:4px}}
.pin b{{position:absolute;inset:0;display:flex;align-items:center;justify-content:center;background:#1d2a20;color:#fff;border-radius:50%;border:2px solid #fff;box-sizing:border-box}}
.arrow{{position:absolute;inset:0}} .arrow::before{{content:"";position:absolute;left:5px;top:-18px;border-left:9px solid transparent;border-right:9px solid transparent;border-bottom:18px solid #ffb000}}
</style></head><body>
<header><h1 id="title">Draw your garden</h1>
<form id="search"><input id="q" aria-label="Address" placeholder="Street, number, town"><button>Find</button></form>
<p id="hint" role="status"></p></header>
<div id="map"></div>
<footer><div id="thumbs" hidden></div><div id="result"></div><div id="seasons" class="row" hidden><button id="march">Mar / Sep</button><button id="june">June</button><button id="december">December</button></div><div class="row">
<button id="done">Close shape</button><button id="undo">Undo</button><button id="reset">Clear</button><button id="next">Photos →</button>
<button id="back" hidden>Back</button><button id="add" hidden>Add photo</button><button id="sun" hidden>Sun →</button><button id="save" hidden>Save</button><input id="file" type="file" accept="image/*" hidden>
</div></footer>
<script>{read('vendor/leaflet/leaflet.js')}</script>
<script>{read('vendor/geotiff/geotiff.js')}</script>
<script>{read('src/geo.js')}</script>
<script>{read('src/sun.js')}</script>
<script>{read('src/shade.js')}</script>
<script>{read('src/app.js')}</script>
</body></html>"""
(r / 'index.html').write_text(html)
