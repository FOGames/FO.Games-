$basePath = Split-Path -Parent $MyInvocation.MyCommand.Path
$dataPath = Join-Path $basePath 'games.json'
$outputDir = Join-Path $basePath 'games'

if (-not (Test-Path $outputDir)) { New-Item -ItemType Directory -Path $outputDir | Out-Null }

$json = Get-Content $dataPath -Raw | ConvertFrom-Json
$games = $json.segments | ForEach-Object { $_.hits } | Where-Object { $_ } | Select-Object -ExpandProperty Value

function EscapeHtml($text) {
    if (-not $text) { return '' }
    $text = $text -replace '&', '&amp;'
    $text = $text -replace '<', '&lt;'
    $text = $text -replace '>', '&gt;'
    $text = $text -replace '"', '&quot;'
    $text = $text -replace "'", '&#39;'
    return $text
}

function FormatTags($items) {
    if (-not $items) { return '-' }
    return ($items | ForEach-Object { "<span class='tag-item'>$(EscapeHtml $_)</span>" }) -join ''
}

function FindSimilarGames($baseGame) {
    $baseGenres = New-Object System.Collections.Generic.HashSet[string] ($baseGame.genres)
    $baseTags = New-Object System.Collections.Generic.HashSet[string] ($baseGame.tags)
    return $games |
        Where-Object { $_.id -ne $baseGame.id } |
        ForEach-Object {
            $genresOverlap = ($_.genres | Where-Object { $baseGenres.Contains($_) }).Count
            $tagsOverlap = ($_.tags | Where-Object { $baseTags.Contains($_) }).Count
            [PSCustomObject]@{ game = $_; score = $genresOverlap * 3 + $tagsOverlap }
        } |
        Where-Object { $_.score -gt 0 } |
        Sort-Object -Property @{Expression = 'score'; Descending = $true}, @{Expression = {$_.game.title}; Descending = $false} |
        Select-Object -First 4 |
        ForEach-Object { $_.game }
}

$template = @'
<!DOCTYPE html>
<html lang="ar" dir="rtl">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>{{title}} | FO.Games</title>
  <meta name="description" content="{{descriptionShort}}">
  <meta property="og:title" content="{{title}} | FO.Games">
  <meta property="og:description" content="{{descriptionShort}}">
  <meta property="og:image" content="{{image}}">
  <link rel="stylesheet" href="../style.css">
  <link rel="stylesheet" href="https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.4.0/css/all.min.css">
</head>
<body>
  <header>
    <a href="../index.html" class="logo">FO.Games<img id="icon-logo" src="../icon.png" alt="icon"></a>
    <nav class="nav-controls">
      <a href="../index.html" class="nav-link"><i class="fa-solid fa-house"></i> «·—∆Ì”Ì…</a>
      <a href="../index.html" class="nav-link"><i class="fa-solid fa-gamepad"></i> «·√·⁄«»</a>
      <a href="../index.html" class="nav-link"><i class="fa-solid fa-share-nodes"></i> „‘«—ﬂ…</a>
    </nav>
  </header>
  <main class="game-page-container">
    <section class="game-hero">
      <div class="hero-cover" style="background-image:url('{{image}}')"></div>
      <div class="hero-info">
        <img class="game-cover-icon" src="{{icon}}" alt="{{title}}">
        <div>
          <span class="label-badge">·⁄»… „„Ì“…</span>
          <h1>{{title}}</h1>
          <p class="game-short-desc">{{description}}</p>
          <div class="game-actions">
            <a href="#play-section" class="btn btn-primary"><i class="fa-solid fa-play"></i> «·⁄» «·¬‰</a>
            <button class="btn btn-secondary" onclick="navigator.share && navigator.share({title:'{{title}}', text:'√·⁄» {{title}} «·¬‰ ⁄·Ï FO.Games', url:window.location.href})"><i class="fa-solid fa-share-nodes"></i> ‘«—ﬂ</button>
          </div>
        </div>
      </div>
    </section>
    <section class="game-details">
      <div class="detail-card">
        <h2><i class="fa-solid fa-circle-info"></i> ⁄‰ «··⁄»…</h2>
        <p>{{description}}</p>
      </div>
      <div class="detail-card">
        <h2><i class="fa-solid fa-gears"></i> ﬂÌ›  ·⁄»</h2>
        <p>{{howto}}</p>
      </div>
      <div class="detail-card stats-card">
        <h2><i class="fa-solid fa-info-circle"></i> „⁄·Ê„«  ”—Ì⁄…</h2>
        <div class="info-row"><span><i class="fa-solid fa-tags"></i> «·›∆« </span><span>{{genres}}</span></div>
        <div class="info-row"><span><i class="fa-solid fa-tags"></i> «·Ê”Ê„</span><span>{{tags}}</span></div>
        <div class="info-row"><span><i class="fa-solid fa-mobile-screen-button"></i> «·√ÃÂ“…</span><span>{{devices}}</span></div>
        <div class="info-row"><span><i class="fa-solid fa-coins"></i> „‘ —Ì«  œ«Œ·Ì…</span><span>{{purchases}}</span></div>
        <div class="info-row"><span><i class="fa-solid fa-arrows-left-right"></i> «·« Ã«Â</span><span>{{orientation}}</span></div>
      </div>
    </section>
    <section id="play-section" class="game-play-section">
      <div class="play-header">
        <div>
          <h2><i class="fa-solid fa-play-circle"></i> «·⁄» {{title}}</h2>
          <p>’›Õ… „” ﬁ·… ·ﬂ· ·⁄»… · Ã—»… √”—⁄ Ê Õ„Ì· √›÷· ⁄·Ï Ã„Ì⁄ «·√ÃÂ“….</p>
        </div>
        <a href="{{gameURL}}" target="_blank" rel="noopener" class="btn btn-primary"><i class="fa-solid fa-arrow-up-right-from-square"></i> › Õ «··⁄»… ›Ì ‰«›–… ÃœÌœ…</a>
      </div>
      <div class="embed-wrapper">
        {{embed}}
      </div>
    </section>
    {{similarSection}}
  </main>
  <footer>
    <div class="footer-links">
      <a href="../index.html">«·—∆Ì”Ì…</a>
      <a href="../index.html">ÕÊ·</a>
      <a href="../index.html">œ⁄„</a>
    </div>
    <p>© 2026 FO.Games - Ã„Ì⁄ «·ÕﬁÊﬁ „Õ›ÊŸ…</p>
  </footer>
</body>
</html>
