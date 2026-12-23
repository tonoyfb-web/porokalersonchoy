<?php
if (!isset($schema)) { http_response_code(404); exit; }

$flash = $_SESSION['flash'] ?? null;
unset($_SESSION['flash']);
$csrf = '<input type="hidden" name="csrf" value="' . e($_SESSION['csrf']) . '">';
$current = is_string($_GET['s'] ?? null) ? $_GET['s'] : 'general';
if (!isset($schema[$current]) && $current !== 'account') $current = 'general';
if ($mustChange) $current = 'account';

function input($name, $type, $value)
{
    if ($type === 'area') return '<textarea name="' . e($name) . '" rows="3">' . e($value) . '</textarea>';
    return '<input type="text" name="' . e($name) . '" value="' . e($value) . '">';
}
function list_item($name, $index, array $fields, array $item)
{
    echo '<div class="item"><div class="tools">'
       . '<button type="button" data-move="up" title="Move up">↑</button>'
       . '<button type="button" data-move="down" title="Move down">↓</button>'
       . '<button type="button" data-move="remove" class="danger">Delete</button></div>';
    foreach ($fields as $k => $f) {
        echo '<label>' . e($f[0]) . input("f[$name][$index][$k]", $f[1], $item[$k] ?? '') . '</label>';
    }
    echo '</div>';
}
?>
<!DOCTYPE html>
<html lang="bn">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex,nofollow">
<title>Admin Panel</title>
<link rel="stylesheet" href="admin.css">
</head>
<body>
<?php if (!$loggedIn): ?>
<main class="auth">
<h1><?= $admin ? 'Admin Login' : 'Create admin account' ?></h1>
<?php if ($flash): ?><p class="flash <?= e($flash[1]) ?>"><?= e($flash[0]) ?></p><?php endif ?>
<form method="post" class="box">
<?= $csrf ?>
<input type="hidden" name="action" value="<?= $admin ? 'login' : 'setup' ?>">
<?php if (!$admin): ?>
<p class="help">Open the file <code>data/setup-code.php</code> on your server (hosting File Manager) and copy the code here.</p>
<label>Setup code<input type="text" name="code" required autocomplete="off"></label>
<?php endif ?>
<label>Username<input type="text" name="username" required autocomplete="username"></label>
<label>Password<input type="password" name="password" required autocomplete="<?= $admin ? 'current-password' : 'new-password' ?>"></label>
<?php if (!$admin): ?><label>Password again<input type="password" name="password2" required autocomplete="new-password"></label><?php endif ?>
<button class="primary"><?= $admin ? 'Log in' : 'Create account' ?></button>
</form>
</main>
<?php else: ?>
<header>
<b class="who"><?php if (!empty($admin['photo'])): ?><img src="../<?= e($admin['photo']) ?>" alt=""><?php endif ?>Admin Panel · <?= e(($admin['name'] ?? '') ?: $admin['user']) ?></b>
<span><a href="../" target="_blank" rel="noopener">View website ↗</a>
<form method="post"><?= $csrf ?><input type="hidden" name="action" value="logout"><button>Log out</button></form></span>
</header>
<div class="layout">
<nav>
<?php foreach ($schema as $key => $section): ?>
<a href="?s=<?= e($key) ?>" class="<?= $key === $current ? 'active' : '' ?>"><?= e($section[0]) ?></a>
<?php endforeach ?>
<a href="?s=account" class="<?= $current === 'account' ? 'active' : '' ?>">My profile</a>
</nav>
<main>
<?php if ($flash): ?><p class="flash <?= e($flash[1]) ?>"><?= e($flash[0]) ?></p><?php endif ?>
<?php if ($current === 'account'): ?>
<h1>My profile</h1>
<?php if ($mustChange): ?><p class="flash error">You are using a temporary password. Change it below to unlock the admin panel.</p><?php else: ?>
<form method="post" class="box" enctype="multipart/form-data"><?= $csrf ?><input type="hidden" name="action" value="profile">
<?php foreach (['name' => 'Full name', 'position' => 'Position', 'phone' => 'Phone', 'email' => 'Email'] as $k => $label): ?>
<label><?= $label ?><?= input($k, 'text', $admin[$k] ?? '') ?></label>
<?php endforeach ?>
<label>Username<?= input('username', 'text', $admin['user']) ?></label>
<label>Current password (only to change username)<input type="password" name="current" autocomplete="current-password"></label>
<label>Profile photo<input type="file" name="photo" accept="image/jpeg,image/png,image/webp,image/gif"></label>
<?php if (!empty($admin['photo'])): ?><img src="../<?= e($admin['photo']) ?>" alt=""><label class="check"><input type="checkbox" name="remove_photo" value="1"> Remove photo</label><?php endif ?>
<button class="primary">Save profile</button></form>
<?php endif ?>
<h2>Change password</h2>
<form method="post" class="box"><?= $csrf ?><input type="hidden" name="action" value="password">
<label>Current password<input type="password" name="current" required></label>
<label>New password<input type="password" name="password" required></label>
<label>New password again<input type="password" name="password2" required></label>
<button class="primary">Change password</button></form>
<?php if (!$mustChange): ?>
<h2>Backup</h2>
<form method="post" class="box"><?= $csrf ?><input type="hidden" name="action" value="backup">
<p class="help">Download all website text. Images are in the <code>uploads</code> folder; copy them separately.</p>
<button class="primary">Download backup</button></form>
<form method="post" class="box" enctype="multipart/form-data" data-confirm="Replace the current website text with this backup?"><?= $csrf ?><input type="hidden" name="action" value="restore">
<label>Backup file (.json)<input type="file" name="backup" accept=".json" required></label>
<button>Restore backup</button></form>
<?php endif ?>
<?php else: $data = content()[$current]; ?>
<h1><?= e($schema[$current][0]) ?></h1>
<form method="post" enctype="multipart/form-data" id="edit">
<?= $csrf ?>
<input type="hidden" name="action" value="save">
<input type="hidden" name="section" value="<?= e($current) ?>">
<?php foreach ($schema[$current][1] as $name => $f): ?>
<?php if ($f[1] === 'list'): ?>
<fieldset><legend><?= e($f[0]) ?></legend>
<div class="items">
<?php foreach (array_values($data[$name] ?? []) as $i => $item) list_item($name, $i, $f[2], $item); ?>
</div>
<template><?php list_item($name, '__i__', $f[2], []) ?></template>
<button type="button" class="add">+ Add new</button>
</fieldset>
<?php elseif ($f[1] === 'check'): ?>
<label class="check"><input type="checkbox" name="f[<?= e($name) ?>]" value="1" <?= !empty($data[$name]) ? 'checked' : '' ?>> <?= e($f[0]) ?></label>
<?php elseif ($f[1] === 'image'): ?>
<div class="box">
<label><?= e($f[0]) ?> (JPG, PNG, WEBP, GIF; max 5 MB)<input type="file" name="<?= e($name) ?>" accept="image/jpeg,image/png,image/webp,image/gif"></label>
<?php if (!empty($data[$name])): ?>
<img src="../<?= e($data[$name]) ?>" alt="">
<label class="check"><input type="checkbox" name="remove[<?= e($name) ?>]" value="1"> Remove this image</label>
<?php endif ?>
</div>
<?php else: ?>
<label><?= e($f[0]) ?><?= input("f[$name]", $f[1], $data[$name] ?? '') ?></label>
<?php endif ?>
<?php endforeach ?>
<input type="hidden" name="complete" value="1">
<div class="savebar"><button class="primary">Save changes</button></div>
</form>
<?php endif ?>
</main>
</div>
<script src="admin.js"></script>
<?php endif ?>
</body>
</html>
