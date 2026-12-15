/* وستا: باز شدن سریع و آفلاین. نسخه‌ی ذخیره‌شده فوراً نمایش داده می‌شود و در پس‌زمینه به‌روز می‌شود.
   درخواست‌های Supabase و هر آدرس دیگری دست‌نخورده می‌مانند. */
const CACHE = 'vesta-v1';
const APP = ['./', './s.html'];
const LIBS = [
  'https://unpkg.com/jalali-moment/dist/jalali-moment.browser.js',
  'https://cdn.jsdelivr.net/npm/chart.js',
  'https://cdn.jsdelivr.net/npm/chartjs-chart-sankey',
  'https://cdn.jsdelivr.net/npm/xlsx/dist/xlsx.full.min.js',
  'https://cdn.jsdelivr.net/npm/tesseract.js@5/dist/tesseract.min.js',
  'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2',
  'https://cdn.jsdelivr.net/gh/rastikerdar/vazirmatn@v33.003/Vazirmatn-font-face.css'
];
const CDN = ['cdn.jsdelivr.net', 'fastly.jsdelivr.net', 'gcore.jsdelivr.net', 'unpkg.com'];
const home = new URL('./', self.location).pathname;

// آدرس صفحه بدون پارامتر؛ index.html همان ./ است
function keyOf(url) {
  const u = new URL(url);
  if (u.origin !== self.location.origin) return u.href;
  return u.origin + u.pathname.replace(/\/index\.html$/, '/');
}
async function refresh(key, url) {
  const res = await fetch(url, { mode: 'cors', cache: 'no-cache' });
  if (res.ok) await (await caches.open(CACHE)).put(key, res.clone());
  return res;
}

self.addEventListener('install', e => {
  e.waitUntil(Promise.allSettled([...APP, ...LIBS].map(p => {
    const url = new URL(p, self.location).href;
    return refresh(keyOf(url), url);
  })));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys()
    .then(k => Promise.all(k.filter(n => n.startsWith('vesta-') && n !== CACHE).map(n => caches.delete(n))))
    .then(() => self.clients.claim()));
});
self.addEventListener('message', e => {
  if (e.data && e.data.type === 'SKIP_WAITING') self.skipWaiting();
});
self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const u = new URL(req.url);
  const isPage = u.origin === self.location.origin &&
    [home, home + 'index.html', home + 's.html'].includes(u.pathname);
  if (!isPage && !CDN.includes(u.hostname)) return;
  const key = keyOf(req.url);
  const network = refresh(key, isPage ? key : req.url);
  e.waitUntil(network.catch(() => {}));
  e.respondWith(caches.open(CACHE).then(c => c.match(key)).then(hit => hit || network.catch(() => fetch(req))));
});
