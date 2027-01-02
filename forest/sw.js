// Offline support for 숲속 마을 구조대. The page and its scripts are fetched network-first so updates
// arrive as soon as you are online; everything else is served from the cache.
const CACHE = 'forest-v117';
const CORE = ['./', 'index.html', 'manifest.webmanifest', 'manifest.en.webmanifest', 'manifest.es.webmanifest', 'manifest.ja.webmanifest', 'manifest.pt.webmanifest', 'manifest.de.webmanifest', 'manifest.fr.webmanifest', 'manifest.zh.webmanifest', 'fonts/jua.woff2', 'fonts/ko.woff2', 'fonts/fredoka.woff2', 'fonts/ja.woff2', 'fonts/jk.woff2', 'fonts/zh.woff2', 'icon-192.png', 'icon-512.png', 'apple-touch-icon.png',
  'game.js', 'friends.js', 'pace.js', 'size.js', 'face.js', 'bare.js', 'dare.js', 'daily.js', 'pick.js', 'album.js', 'bread.js', 'pottery.js', 'potstand.js', 'models.js', 'lands.js', 'pets.js', 'toys.js', 'secrets.js', 'lush.js', 'eco.js', 'rig.js', 'coat.js', 'cloth.js', 'neck.js', 'mouth.js', 'backs.js', 'wings.js', 'chars.js', 'puzzles.js', 'sound.js', 'music/band.js', 'music/songs.js', 'music/shelf.js', 'lang.js', 'lang/en.js', 'lang/es.js', 'lang/ja.js', 'lang/jk.js', 'lang/pt.js', 'lang/de.js', 'lang/fr.js', 'lang/zh.js', 'decos.js', 'lost.js', 'quest.js', 'quest/kit.js', 'quest/nature.js', 'village.js', 'house.js', 'rooms.js', 'tale.js', 'bugs.js', 'wear.js', ...'base plants things town ground index indoor food big'.split(' ').map(n => `shop/${n}.js`), 'vendor/three.module.min.js', 'assets/closet.webp',
  ...'jump sled fly night maze shop song dig bath train golf cake fish snow star kart pop still room splash paint floe whale coaster case show puppet balloon sea crayon bean bake mole cans claw vet echo popup globe domino herd flow yut'.split(' ').flatMap(n => [`quest/${n}.js`, `assets/quest_${n}.jpg`]),
  'assets/quest_airmail.jpg', 'assets/quest_kart_4.jpg', 'assets/quest_flow_4.jpg', 'assets/quest_doodle.jpg', 'quest/vetcure.js', 'quest/vetkit.js', 'vendor/planck.min.js',
  ...'run climb stack duo tale shadows stage puppets aloft reef seafolk deepfolk doodle pages easel yard yardmap yardfolk booth dough bakeart bakefolk echomap poprule popart poppage globerule globeart globeroom dominorule dominoart herdrule herdart flowrule flowart flowbox sandart kartcar kartdusk yutrule yutart clawsim'.split(' ').map(n => `quest/${n}.js`),
  ...'art town shrub bubble lake fish farm fair todo plush stage gems mate party partyart derby derbyart season seasonart fest snow festkit kite kiteart fire fireart leaf leafart hello museum museart fashion fashionart fly skyart hours air airplay weather wplay nest nestart tort memory pals palart gym lunch skip roast askart asks askbox askphoto askhide askalbum bandrule bandart gig tricks cuddle trickart dawn dawnart soup soupart souprule pot potart potrule hand baby babyart babyrule dol dolart dolrule outing tidy see spread wild wildsea wildgem wildwind wildbee wildart shells'.split(' ').map(n => `town/${n}.js`),
  ...'shape houses rides trails gear packs pay stand shop index'.split(' ').map(n => `style/${n}.js`),
  ...'grain sky matter lens motes mirror water bounce less cast clouds index'.split(' ').map(n => `look/${n}.js`),
  'assets/sky/clouds.webp', ...['home', 0, 1, 2, 3, 4].map(n => `assets/go_${n}.jpg`), ...[1, 2, 3, 4, 5, 6].map(n => `assets/tale_${n}.jpg`),
  ...'b_bear b_cat cloud_bad cloud_good b_deer b_duck b_fox h_bag h_bee h_beret h_bob h_bun h_bunny h_butterfly h_cape h_crown h_curl h_fairy h_gown h_hanbok h_long h_overall h_pony h_rain h_ribbon h_straw h_wizard h_wreath b_hamster b_hedgehog b_penguin b_puppy b_rabbit b_seal b_sheep b_squirrel tree b_turtle b_unicorn'.split(' ').map(n => `bodies/${n}.js`),
  ...'t_hero face wings b_bear b_cat cloud_bad cloud_good b_deer b_duck b_fox b_hamster b_hedgehog hero b_penguin b_puppy b_rabbit b_seal b_sheep b_squirrel tree b_turtle b_unicorn'.split(' ').map(n => `skins/${n}.webp`),
  ...'bag bee beret bob bun bunny butterfly cape crown curl fairy gown hanbok long overall pony rain ribbon straw wizard wreath'.split(' ').map(n => `skins/h_${n}.webp`)];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(CORE)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(caches.keys()
    .then(keys => Promise.all(keys.filter(k => k.startsWith('forest-') && k !== CACHE).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});

// On a stalled connection, stop waiting after a few seconds when a cached copy exists.
const quick = req => Promise.race([fetch(req), new Promise((_, no) => setTimeout(() => caches.match(req, { ignoreSearch: true }).then(hit => hit && no(new Error('slow'))), 5000))]);

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  const isPage = req.mode === 'navigate' || (url.origin === location.origin && url.pathname.endsWith('.html'));
  const isCode = url.origin === location.origin && /\.js$/.test(url.pathname) && !url.pathname.includes('/vendor/');
  if (isCode) {
    e.respondWith(quick(req).then(res => {
      if (res.ok) { const copy = res.clone(); caches.open(CACHE).then(c => c.put(req, copy)); return res; }
      return caches.match(req, { ignoreSearch: true }).then(hit => hit || res);      // 새 판에서 치운 파일은 갖고 있던 것으로
    }).catch(() => caches.match(req, { ignoreSearch: true })));
    return;
  }
  if (isPage) {
    e.respondWith(quick(req).then(res => {
      const copy = res.clone(); caches.open(CACHE).then(c => c.put('index.html', copy));
      return res;
    }).catch(() => caches.match('index.html')));
    return;
  }
  // other same-origin files: cache first, fill the cache on first use
  if (url.origin === location.origin) {
    e.respondWith(caches.match(req).then(hit => hit || fetch(req).then(res => {
      if (res.ok || res.type === 'opaque') { const copy = res.clone(); caches.open(CACHE).then(c => c.put(req, copy)); }
      return res;
    })));
  }
});
