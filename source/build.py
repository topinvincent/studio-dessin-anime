"""Assemble src/ en une seule page : python3 build.py"""
import pathlib, hashlib
R = pathlib.Path(__file__).parent; S = R / 'src'; D = R / 'site'; D.mkdir(exist_ok=True)
r = lambda n: (S / n).read_text(encoding='utf-8')
sym = ''.join(f'<symbol id="i-{l.split("|",1)[0]}" viewBox="0 0 24 24">{l.split("|",1)[1]}</symbol>' for l in r('icons.txt').splitlines() if l.strip())
html = f'''<!DOCTYPE html>
<html lang="fr"><head><meta charset="utf-8"><title>Studio Dessin Animé</title>
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<meta name="robots" content="noindex"><meta name="theme-color" content="#e6f3fb">
<meta name="apple-mobile-web-app-capable" content="yes"><meta name="mobile-web-app-capable" content="yes">
<meta name="apple-mobile-web-app-title" content="Dessin animé"><link rel="apple-touch-icon" href="icone.png"><link rel="icon" href="icone.png"><link rel="manifest" href="manifest.webmanifest">
<style>{r('style.css')}</style></head><body>
<svg width="0" height="0" style="position:absolute" aria-hidden="true"><defs>{sym}</defs></svg>
{r('body.html')}
<script>window.PWA=true;
{r('peinture.js')}
{r('persos.js')}
{r('draw.js')}
{r('decors.js')}
{r('core.js')}
{r('son.js')}
{r('dessin.js')}
{r('scene.js')}
{r('moteur.js')}
{r('crayon.js')}
{r('montage.js')}
{r('app.js')}</script></body></html>'''
(D / 'index.html').write_text(html, encoding='utf-8')
v = hashlib.sha1(html.encode()).hexdigest()[:10]
(D / 'sw.js').write_text(f"""// Permet d'ouvrir l'appli sans internet. Le réseau passe d'abord pour recevoir les mises à jour.
const C = 'dessin-anime-{v}', F = ['./', 'icone.png', 'manifest.webmanifest'];
self.addEventListener('install', e => e.waitUntil(caches.open(C).then(c => c.addAll(F)).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => x.startsWith('dessin-anime-') && x !== C).map(x => caches.delete(x)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {{ if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith(fetch(e.request).then(r => {{ if (r.ok) {{ const k = r.clone(); caches.open(C).then(c => c.put(e.request, k)); }} return r; }}).catch(() => caches.match(e.request, {{ ignoreSearch: true }}).then(r => r || caches.match('./')))); }});
""", encoding='utf-8')
(D / 'manifest.webmanifest').write_text('{"name":"Studio Dessin Animé","short_name":"Dessin animé","lang":"fr","start_url":"./","scope":"./","display":"standalone","background_color":"#e6f3fb","theme_color":"#e6f3fb","icons":[{"src":"icone.png","sizes":"512x512","type":"image/png"}]}', encoding='utf-8')
print('index.html', len(html) // 1024, 'Ko')
