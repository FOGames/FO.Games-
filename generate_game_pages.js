const fs = require('fs');
const path = require('path');

const dataPath = path.resolve(__dirname, 'games.json');
const outputDir = path.resolve(__dirname, 'games');
const cssLink = '../style.css';
const iconLink = '../icon.png';

const data = JSON.parse(fs.readFileSync(dataPath, 'utf8'));
const games = data.segments.flatMap(segment => segment.hits || []);

if (!fs.existsSync(outputDir)) fs.mkdirSync(outputDir, { recursive: true });

const sanitize = (text) => {
  if (!text) return '';
  return text.replace(/[&<>'"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', "'": '&#39;', '"': '&quot;' })[c]);
};

const formatList = (items) => items && items.length ? items.map(i => `<span class="tag-item">${sanitize(i)}</span>`).join('') : '-';

const findSimilarGames = (baseGame) => {
  const baseGenres = new Set(baseGame.genres || []);
  const baseTags = new Set(baseGame.tags || []);
  return games
    .filter(g => g.id !== baseGame.id)
    .map(g => {
      const genresOverlap = (g.genres || []).filter(x => baseGenres.has(x)).length;
      const tagsOverlap = (g.tags || []).filter(x => baseTags.has(x)).length;
      return { g, score: genresOverlap * 3 + tagsOverlap };
    })
    .filter(item => item.score > 0)
    .sort((a, b) => b.score - a.score || a.g.title.localeCompare(b.g.title))
    .slice(0, 4)
    .map(item => item.g);
};

const buildPage = (game) => {
  const title = sanitize(game.title);
  const description = sanitize(game.description || '');
  const howTo = sanitize(game.howToPlayText || '-').replace(/\n/g, '<br>');
  const genres = formatList(game.genres);
  const tags = formatList(game.tags);
  const devices = sanitize(game.mobileReady ? game.mobileReady.join(' • ') : 'متاح لجميع الأجهزة');
  const purchases = sanitize(game.inGamePurchases || 'لا');
  const orientation = game.screenOrientation?.horizontal ? 'أفقي' : 'رأسي';
  const image = sanitize(game.images?.[0] || game.images?.[1] || iconLink);
  const icon = sanitize(game.images?.[1] || game.images?.[0] || iconLink);
  const embed = game.embed || `<iframe src="${sanitize(game.gameURL)}" allowfullscreen allow="fullscreen; autoplay" loading="lazy" width="100%" height="640" style="border:none;"></iframe>`;
  const slug = sanitize(game.slug || `${game.id}`);
  const similarGames = findSimilarGames(game);
  const similar = similarGames.length ? `
    <section class="similar-games-section">
      <h2><i class="fa-solid fa-thumbs-up"></i> ألعاب مشابهة</h2>
      <div class="similar-games-grid">
        ${similarGames.map(s => `
          <a class="similar-game-card" href="./${sanitize(s.slug || s.id)}.html">
            <img src="${sanitize(s.images?.[0] || iconLink)}" alt="${sanitize(s.title)}">
            <div class="similar-game-body">
              <h3>${sanitize(s.title)}</h3>
              <div class="tag-row">${formatList(s.tags?.slice(0, 3))}</div>
            </div>
          </a>
        `).join('')}
      </div>
    </section>
  ` : '';

  return `<!DOCTYPE html>
<html lang="ar" dir="rtl">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>${title} | FO.Games</title>
  <meta name="description" content="${description.substring(0, 150)}">
  <meta property="og:title" content="${title} | FO.Games">
  <meta property="og:description" content="${description.substring(0, 150)}">
  <meta property="og:image" content="${icon}">
  <link rel="stylesheet" href="${cssLink}">
  <link rel="stylesheet" href="https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.4.0/css/all.min.css">
</head>
<body>
  <header>
    <a href="../index.html" class="logo">FO.Games<img id="icon-logo" src="${iconLink}" alt="icon"></a>
    <nav class="nav-controls">
      <a href="../index.html" class="nav-link"><i class="fa-solid fa-house"></i> الرئيسية</a>
      <a href="../index.html" class="nav-link"><i class="fa-solid fa-gamepad"></i> الألعاب</a>
      <a href="../index.html" class="nav-link"><i class="fa-solid fa-share-nodes"></i> مشاركة</a>
    </nav>
  </header>

  <main class="game-page-container">
    <section class="game-hero">
      <div class="hero-cover" style="background-image:url('${image}')"></div>
      <div class="hero-info">
        <img class="game-cover-icon" src="${icon}" alt="${title}">
        <div>
          <span class="label-badge">لعبة مميزة</span>
          <h1>${title}</h1>
          <p class="game-short-desc">${description}</p>
          <div class="game-actions">
            <a href="#play-section" class="btn btn-primary"><i class="fa-solid fa-play"></i> العب الآن</a>
            <button class="btn btn-secondary" onclick="navigator.share && navigator.share({title:'${title}', text:'ألعب ${title} الآن على FO.Games', url:window.location.href})"><i class="fa-solid fa-share-nodes"></i> شارك</button>
          </div>
        </div>
      </div>
    </section>

    <section class="game-details">
      <div class="detail-card">
        <h2><i class="fa-solid fa-circle-info"></i> عن اللعبة</h2>
        <p>${description}</p>
      </div>
      <div class="detail-card">
        <h2><i class="fa-solid fa-gears"></i> كيف تلعب</h2>
        <p>${howTo}</p>
      </div>
      <div class="detail-card stats-card">
        <h2><i class="fa-solid fa-info-circle"></i> معلومات سريعة</h2>
        <div class="info-row"><span><i class="fa-solid fa-tags"></i> الفئات</span><span>${genres || '-'}</span></div>
        <div class="info-row"><span><i class="fa-solid fa-tags"></i> الوسوم</span><span>${tags || '-'}</span></div>
        <div class="info-row"><span><i class="fa-solid fa-mobile-screen-button"></i> الأجهزة</span><span>${devices}</span></div>
        <div class="info-row"><span><i class="fa-solid fa-coins"></i> مشتريات داخلية</span><span>${purchases}</span></div>
        <div class="info-row"><span><i class="fa-solid fa-arrows-left-right"></i> الاتجاه</span><span>${orientation}</span></div>
      </div>
    </section>

    <section id="play-section" class="game-play-section">
      <div class="play-header">
        <div>
          <h2><i class="fa-solid fa-play-circle"></i> العب ${title}</h2>
          <p>الموقع يعمل بسرعة مع صفحة مستقلة لكل لعبة للحصول على تحميل فوري وتجربة سلسة.</p>
        </div>
        <a href="${game.gameURL}" target="_blank" rel="noopener" class="btn btn-primary"><i class="fa-solid fa-arrow-up-right-from-square"></i> فتح اللعبة في نافذة جديدة</a>
      </div>
      <div class="embed-wrapper">
        ${game.embed || `<iframe src="${sanitize(game.gameURL)}" allowfullscreen allow="fullscreen; autoplay" loading="lazy" width="100%" height="640" style="border:none;"></iframe>`}
      </div>
    </section>
    ${similar}
  </main>

  <footer>
    <div class="footer-links">
      <a href="../index.html">الرئيسية</a>
      <a href="../index.html">حول</a>
      <a href="../index.html">دعم</a>
    </div>
    <p>© 2026 FO.Games - كل الحقوق محفوظة</p>
  </footer>
</body>
</html>`;
};

for (const game of games) {
  const slug = game.slug || `${game.id}`;
  const filename = path.join(outputDir, `${slug}.html`);
  fs.writeFileSync(filename, buildPage(game), 'utf8');
}

console.log(`Generated ${games.length} game pages in ${outputDir}`);
