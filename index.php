<?php
require __DIR__ . '/inc/bootstrap.php';
$c = content();
$g = $c['general'];
$n = $c['menu'];

/** Uploaded image, else the file in assets/, else a placeholder. */
function image($uploaded, $asset, $fallback = 'assets/placeholder-logo.svg')
{
    if ($uploaded !== '' && is_file(ROOT . '/' . $uploaded)) return $uploaded;
    return is_file(ROOT . '/' . $asset) ? $asset : $fallback;
}
function heading($s) { ?>
<div class="heading">
<?php if ($s['eyebrow'] !== ''): ?><span class="eyebrow"><?= e($s['eyebrow']) ?></span><?php endif ?>
<h2><?= e($s['heading']) ?></h2>
<?php if ($s['intro'] !== ''): ?><p class="pre"><?= e($s['intro']) ?></p><?php endif ?>
</div>
<?php }
function rich($s) { return preg_replace('/\*\*(.+?)\*\*/u', '<b>$1</b>', e($s)); }
function tel($phone)
{
    $t = strtr($phone, ['০'=>'0','১'=>'1','২'=>'2','৩'=>'3','৪'=>'4','৫'=>'5','৬'=>'6','৭'=>'7','৮'=>'8','৯'=>'9']);
    $t = preg_replace('/[^0-9+]/', '', $t);
    return strpos($t, '01') === 0 ? '+88' . $t : $t;
}
function on($key) { global $c; return !empty($c[$key]['show']); }

$logo = image($g['logo'], 'assets/logo.png');
$favicon = image($g['favicon'], 'assets/favicon.png', $logo);
$banner = image($c['donate']['banner'], 'assets/donation-banner.webp', '');
$scheme = (!empty($_SERVER['HTTPS']) && $_SERVER['HTTPS'] !== 'off') ? 'https' : 'http';
$base = $scheme . '://' . preg_replace('/[^A-Za-z0-9.\-:\[\]]/', '', $_SERVER['HTTP_HOST'] ?? 'localhost')
      . rtrim(str_replace('\\', '/', dirname($_SERVER['SCRIPT_NAME'])), '/') . '/';
?>
<!DOCTYPE html>
<html lang="bn">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="theme-color" content="#075aa5">
<meta name="description" content="<?= e($g['meta_description']) ?>">
<meta property="og:title" content="<?= e($g['page_title']) ?>">
<meta property="og:description" content="<?= e($g['share_description']) ?>">
<meta property="og:type" content="website">
<meta property="og:image" content="<?= e($base . $logo) ?>">
<title><?= e($g['page_title']) ?></title>
<link rel="icon" href="<?= e($favicon) ?>">
<link rel="apple-touch-icon" href="<?= e(image($g['favicon'], 'assets/apple-touch-icon.png', $logo)) ?>">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Noto+Sans+Bengali:wght@400;500;600;700;800;900&display=swap" rel="stylesheet">
<link rel="stylesheet" href="assets/style.css">
</head>
<body>

<header>
<div class="wrap nav">
<a class="brand" href="#home">
<img src="<?= e($logo) ?>" alt="<?= e($g['site_name']) ?> লোগো">
<span><strong><?= e($g['site_name']) ?></strong><small><?= e($g['tagline']) ?></small></span>
</a>
<button class="menu" id="menu" aria-label="মেনু খুলুন" aria-expanded="false">☰</button>
<nav class="links" id="links">
<a href="#home"><?= e($n['nav_home']) ?></a>
<?php foreach (['about', 'mission', 'activities', 'journey', 'donate'] as $k): if (on($k)): ?>
<a href="#<?= $k ?>"><?= e($n['nav_' . $k]) ?></a>
<?php endif; endforeach ?>
<?php if (on('address')): ?><a href="#contact"><?= e($n['nav_contact']) ?></a><?php endif ?>
<?php if (on('contacts')): ?><a class="donate-link" href="#contact-persons"><?= e($n['nav_contact_persons']) ?></a><?php endif ?>
</nav>
</div>
</header>

<main>
<?php $s = $c['hero']; ?>
<section class="hero" id="home">
<div class="wrap hero-grid">
<div>
<?php if ($s['badge'] !== ''): ?><span class="pill"><?= e($s['badge']) ?></span><?php endif ?>
<h1><?= e($s['title']) ?></h1>
<p class="subtitle"><?= e($s['subtitle']) ?></p>
<p class="place"><?= e($s['place']) ?></p>
<div class="actions">
<?php if (on('about')): ?><a class="btn" href="#about"><?= e($s['button1']) ?></a><?php endif ?>
<?php if (on('donate')): ?><a class="btn white" href="#donate"><?= e($s['button2']) ?></a><?php endif ?>
</div>
</div>
<div class="hero-mark"><img src="<?= e($logo) ?>" alt="<?= e($g['site_name'] . ' — ' . $g['motto_en']) ?>"></div>
</div>
</section>

<?php if ($s['facts']): ?>
<div class="wrap trust-strip"><div class="quickfacts">
<?php foreach ($s['facts'] as $i): ?>
<div class="quickfact"><b><?= e($i['value']) ?></b><span><?= e($i['label']) ?></span></div>
<?php endforeach ?>
</div></div>
<?php endif ?>

<?php if (on('about')): $s = $c['about']; ?>
<section id="about"><div class="wrap">
<?php heading($s) ?>
<div class="about">
<div class="logo-panel"><img src="<?= e($logo) ?>" alt="<?= e($g['site_name']) ?> লোগো"></div>
<div class="copy">
<h3><?= e($s['title']) ?></h3>
<?php foreach (preg_split('/\R\s*\R/u', trim($s['body'])) as $p): ?><p class="pre"><?= rich($p) ?></p><?php endforeach ?>
<?php if ($s['motto'] !== ''): ?><div class="motto pre"><?= e($s['motto']) ?></div><?php endif ?>
</div>
</div>
</div></section>
<?php endif ?>

<?php foreach (['mission' => 'soft', 'activities' => ''] as $key => $class): if (on($key)): $s = $c[$key]; ?>
<section class="<?= $class ?>" id="<?= $key ?>"><div class="wrap">
<?php heading($s) ?>
<div class="cards">
<?php foreach ($s['items'] as $i): ?>
<article class="card">
<?php if ($i['icon'] !== ''): ?><div class="ico"><?= e($i['icon']) ?></div><?php endif ?>
<h3><?= e($i['title']) ?></h3>
<p class="pre"><?= e($i['text']) ?></p>
</article>
<?php endforeach ?>
</div>
<?php if (!empty($s['notice'])): ?><div class="notice pre"><?= e($s['notice']) ?></div><?php endif ?>
</div></section>
<?php endif; endforeach ?>

<?php if (on('values')): $s = $c['values']; ?>
<section class="soft"><div class="wrap">
<?php heading($s) ?>
<div class="values">
<?php foreach ($s['items'] as $i): ?><div class="value"><b><?= e($i['title']) ?></b><span><?= e($i['text']) ?></span></div><?php endforeach ?>
</div>
</div></section>
<?php endif ?>

<?php if (on('journey')): $s = $c['journey']; ?>
<section id="journey"><div class="wrap">
<?php heading($s) ?>
<div class="timeline">
<?php foreach ($s['items'] as $i): ?>
<div class="timeitem"><div class="timeyear"><?= e($i['year']) ?></div><div><h3><?= e($i['title']) ?></h3><p class="pre"><?= e($i['text']) ?></p></div></div>
<?php endforeach ?>
</div>
</div></section>
<?php endif ?>

<?php if (on('callout')): $s = $c['callout']; ?>
<section class="soft"><div class="wrap"><div class="callout">
<div><h2><?= e($s['heading']) ?></h2><p class="pre"><?= e($s['text']) ?></p></div>
<?php if (on('contacts')): ?><a class="btn white" href="#contact-persons"><?= e($s['button']) ?></a><?php endif ?>
</div></div></section>
<?php endif ?>

<?php if (on('donate')): $s = $c['donate']; ?>
<section class="donation-banner-section" id="donate"><div class="wrap">
<?php heading($s) ?>
<?php if ($banner !== ''): ?>
<div class="donation-banner-card"><img src="<?= e($banner) ?>" alt="<?= e($g['site_name']) ?> — অনুদানের তথ্য" loading="lazy"></div>
<?php elseif (!$s['accounts']): ?>
<div class="donation-banner-card empty-banner">অনুদানের তথ্য শীঘ্রই যুক্ত করা হবে।</div>
<?php endif ?>
<?php if ($s['accounts']): ?>
<div class="cards accounts">
<?php foreach ($s['accounts'] as $i): ?>
<article class="card"><h3><?= e($i['method']) ?></h3><p><b><?= e($i['number']) ?></b></p><p class="pre"><?= e($i['details']) ?></p></article>
<?php endforeach ?>
</div>
<?php endif ?>
</div></section>
<?php endif ?>

<?php if (on('contacts')): $s = $c['contacts']; ?>
<section id="contact-persons"><div class="wrap">
<?php heading($s) ?>
<div class="cards">
<?php foreach ($s['items'] as $i): ?>
<article class="card">
<div class="ico">☎</div>
<h3><?= e($i['name']) ?></h3>
<?php if ($i['role'] !== ''): ?><p><?= e($i['role']) ?></p><?php endif ?>
<?php if ($i['phone'] !== ''): ?><p>ফোন: <a href="tel:<?= e(tel($i['phone'])) ?>"><b><?= e($i['phone']) ?></b></a></p><?php endif ?>
</article>
<?php endforeach ?>
</div>
</div></section>
<?php endif ?>

<?php if (on('address')): $s = $c['address']; ?>
<section class="soft" id="contact"><div class="wrap">
<?php heading($s) ?>
<div class="contact-grid"><div class="contactbox">
<h3><?= e($s['box_title']) ?></h3>
<?php foreach ($s['rows'] as $i): ?><div class="contactrow"><b><?= e($i['label']) ?>:</b> <?= e($i['value']) ?></div><?php endforeach ?>
</div></div>
</div></section>
<?php endif ?>

<?php if (on('faq')): $s = $c['faq']; ?>
<section><div class="wrap">
<?php heading($s) ?>
<div class="faq">
<?php foreach ($s['items'] as $i): ?><details><summary><?= e($i['question']) ?></summary><p class="pre"><?= e($i['answer']) ?></p></details><?php endforeach ?>
</div>
</div></section>
<?php endif ?>
</main>

<footer>
<div class="wrap foot">
<div class="footbrand">
<img src="<?= e($logo) ?>" alt="<?= e($g['site_name']) ?> লোগো">
<span><b><?= e($g['site_name']) ?></b><br><small><?= e($g['tagline'] . ' · ' . $g['motto_en']) ?></small></span>
</div>
<div class="copyright">© <?= date('Y') ?> <?= e($g['site_name']) ?>। <?= e($g['copyright']) ?></div>
</div>
</footer>
<script src="assets/site.js"></script>
</body>
</html>
