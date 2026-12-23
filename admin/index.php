<?php
require dirname(__DIR__) . '/inc/bootstrap.php';
$schema = require ROOT . '/inc/schema.php';

$https = (!empty($_SERVER['HTTPS']) && $_SERVER['HTTPS'] !== 'off');
ini_set('session.use_strict_mode', '1');
session_name('ps_admin');
session_set_cookie_params(['httponly' => true, 'samesite' => 'Strict', 'secure' => $https, 'path' => '/']);
session_start();
header('X-Frame-Options: DENY');
header('X-Content-Type-Options: nosniff');
header('Cache-Control: no-store');

if (empty($_SESSION['csrf'])) $_SESSION['csrf'] = bin2hex(random_bytes(32));
$adminFile = DATA . '/admin.php';
$codeFile = DATA . '/setup-code.php';
$admin = read_store($adminFile);
if ($admin === null && is_file($adminFile)) { http_response_code(500); exit('data/admin.php is damaged. Delete it to set up again.'); }
// Login is tied to the password hash, so changing the password logs out other sessions.
$loggedIn = $admin && isset($_SESSION['auth']) && hash_equals(hash('sha256', $admin['hash']), $_SESSION['auth'])
    && time() - ($_SESSION['seen'] ?? 0) < 7200;
if ($loggedIn) $_SESSION['seen'] = time();

function go($query = '') { header('Location: index.php' . $query); exit; }
function flash($msg, $type = 'ok') { $_SESSION['flash'] = [$msg, $type]; }
function sign_in($hash) { session_regenerate_id(true); $_SESSION['auth'] = hash('sha256', $hash); $_SESSION['seen'] = time(); }
function clean_text($v) { return is_string($v) ? trim(str_replace("\r\n", "\n", mb_substr($v, 0, 5000))) : ''; }
function valid_image_path($v) { return is_string($v) && preg_match('#^uploads/[a-f0-9]{24}\.(jpg|png|webp|gif)$#', $v) ? $v : ''; }

/** Keep only the fields the schema knows about. */
function clean_fields(array $fields, array $in, array $old)
{
    $out = [];
    foreach ($fields as $name => $f) {
        if ($f[1] === 'list') {
            $out[$name] = [];
            foreach ((array) ($in[$name] ?? []) as $row) {
                if (!is_array($row)) continue;
                $item = [];
                foreach ($f[2] as $k => $_) $item[$k] = clean_text($row[$k] ?? '');
                if (implode('', $item) !== '') $out[$name][] = $item;
            }
        } elseif ($f[1] === 'check') {
            $out[$name] = empty($in[$name]) ? '' : '1';
        } elseif ($f[1] === 'image') {
            $out[$name] = $old[$name] ?? '';
        } else {
            $out[$name] = clean_text($in[$name] ?? '');
        }
    }
    return $out;
}

function upload_image($name)
{
    $f = $_FILES[$name] ?? null;
    if (!$f || $f['error'] === UPLOAD_ERR_NO_FILE) return null;
    if ($f['error'] !== UPLOAD_ERR_OK || $f['size'] > 5 * 1024 * 1024) throw new RuntimeException('Image upload failed. Maximum size is 5 MB (your host may set a lower limit).');
    $types = [IMAGETYPE_JPEG => 'jpg', IMAGETYPE_PNG => 'png', IMAGETYPE_WEBP => 'webp', IMAGETYPE_GIF => 'gif'];
    $info = @getimagesize($f['tmp_name']);
    if (!$info || !isset($types[$info[2]])) throw new RuntimeException('Only JPG, PNG, WEBP or GIF images are allowed.');
    $path = 'uploads/' . bin2hex(random_bytes(12)) . '.' . $types[$info[2]];
    if (!move_uploaded_file($f['tmp_name'], ROOT . '/' . $path)) throw new RuntimeException('Could not save the image. Make the "uploads" folder writable.');
    return $path;
}

$action = '';
if ($_SERVER['REQUEST_METHOD'] === 'POST') {
    if (!$_POST) { flash('The upload was too large for the server.', 'error'); go(); }
    if (!is_string($_POST['csrf'] ?? null) || !hash_equals($_SESSION['csrf'], $_POST['csrf'])) { flash('Session expired. Please try again.', 'error'); go(); }
    $action = is_string($_POST['action'] ?? null) ? $_POST['action'] : '';
}
// A temporary password must be replaced before anything else can be done.
$mustChange = $loggedIn && !empty($admin['must_change']);
if ($mustChange && $action !== '' && !in_array($action, ['password', 'logout'], true)) { flash('Change your password first.', 'error'); go('?s=account'); }
$str = function ($k) { return is_string($_POST[$k] ?? null) ? $_POST[$k] : ''; };

try {
    if (!$admin) {
        // First run: the setup code proves you have access to the server files.
        if (!is_file($codeFile)) write_store($codeFile, ['code' => bin2hex(random_bytes(6))]);
        if ($action === 'setup') {
            $code = read_store($codeFile)['code'] ?? '';
            if ($code === '' || !hash_equals($code, trim($str('code')))) throw new RuntimeException('Wrong setup code.');
            if (!preg_match('/^[A-Za-z0-9_.-]{3,30}$/', $str('username'))) throw new RuntimeException('Username: 3-30 English letters or numbers.');
            if (strlen($str('password')) < 8 || $str('password') !== $str('password2')) throw new RuntimeException('Password needs at least 8 characters and both boxes must match.');
            $hash = password_hash($str('password'), PASSWORD_DEFAULT);
            write_store($adminFile, ['user' => $str('username'), 'hash' => $hash]);
            @unlink($codeFile);
            sign_in($hash);
            flash('Admin account created.');
            go();
        }
    } elseif (!$loggedIn) {
        if ($action === 'login') {
            $lockFile = DATA . '/attempts.php';
            $all = read_store($lockFile) ?: [];
            $all = array_filter($all, function ($a) { return time() - $a['time'] < 900; });
            $ip = hash('sha256', $_SERVER['REMOTE_ADDR'] ?? '');
            $count = $all[$ip]['count'] ?? 0;
            if ($count >= 5) throw new RuntimeException('Too many wrong attempts. Try again in 15 minutes.');
            $ok = password_verify($str('password'), $admin['hash']);
            if ($ok && hash_equals($admin['user'], $str('username'))) {
                unset($all[$ip]);
                write_store($lockFile, $all);
                sign_in($admin['hash']);
                go();
            }
            $all[$ip] = ['count' => $count + 1, 'time' => time()];
            write_store($lockFile, $all);
            throw new RuntimeException('Wrong username or password.');
        }
    } elseif ($action !== '') {
        if ($action === 'logout') { $_SESSION = []; session_destroy(); go(); }

        if ($action === 'save') {
            $key = $str('section');
            if (!isset($schema[$key])) go();
            if (!isset($_POST['complete'])) throw new RuntimeException('Not saved: the form was cut off. Increase max_input_vars on your host.');
            $all = content();
            $fields = $schema[$key][1];
            $new = clean_fields($fields, (array) ($_POST['f'] ?? []), $all[$key]);
            foreach ($fields as $name => $f) {
                if ($f[1] !== 'image') continue;
                if (!empty($_POST['remove'][$name])) $new[$name] = '';
                $path = upload_image($name);
                if ($path) $new[$name] = $path;
            }
            $all[$key] = $new;
            write_store(DATA . '/content.php', $all);
            flash('Saved. The website is updated.');
            go('?s=' . urlencode($key));
        }

        if ($action === 'password') {
            if (!password_verify($str('current'), $admin['hash'])) throw new RuntimeException('Current password is wrong.');
            if (strlen($str('password')) < 8 || $str('password') !== $str('password2')) throw new RuntimeException('New password needs at least 8 characters and both boxes must match.');
            $admin['hash'] = password_hash($str('password'), PASSWORD_DEFAULT);
            unset($admin['must_change']);
            write_store($adminFile, $admin);
            sign_in($admin['hash']);
            flash('Password changed.');
            go('?s=account');
        }

        if ($action === 'profile') {
            $username = trim($str('username'));
            if (!preg_match('/^[A-Za-z0-9_.-]{3,30}$/', $username)) throw new RuntimeException('Username: 3-30 English letters or numbers.');
            if ($username !== $admin['user'] && !password_verify($str('current'), $admin['hash'])) throw new RuntimeException('Enter your current password to change the username.');
            $email = trim($str('email'));
            if ($email !== '' && !filter_var($email, FILTER_VALIDATE_EMAIL)) throw new RuntimeException('That email address is not valid.');
            $admin['user'] = $username;
            $admin['email'] = $email;
            foreach (['name', 'position', 'phone'] as $k) $admin[$k] = clean_text($str($k));
            if (!empty($_POST['remove_photo'])) $admin['photo'] = '';
            $path = upload_image('photo');
            if ($path) $admin['photo'] = $path;
            write_store($adminFile, $admin);
            flash('Profile saved.');
            go('?s=account');
        }

        if ($action === 'backup') {
            header('Content-Type: application/json; charset=utf-8');
            header('Content-Disposition: attachment; filename="content-backup-' . date('Y-m-d') . '.json"');
            echo json_encode(content(), JSON_UNESCAPED_UNICODE | JSON_PRETTY_PRINT);
            exit;
        }

        if ($action === 'restore') {
            $f = $_FILES['backup'] ?? null;
            $in = ($f && $f['error'] === UPLOAD_ERR_OK && $f['size'] < 1000000) ? json_decode(file_get_contents($f['tmp_name']), true) : null;
            if (!is_array($in) || !array_intersect_key($in, $schema)) throw new RuntimeException('That is not a valid backup file.');
            $all = content();
            foreach ($schema as $key => $section) {
                if (!is_array($in[$key] ?? null)) continue;
                $new = clean_fields($section[1], $in[$key], $all[$key]);
                foreach ($section[1] as $name => $field) {
                    if ($field[1] === 'image') $new[$name] = valid_image_path($in[$key][$name] ?? '');
                }
                $all[$key] = $new;
            }
            write_store(DATA . '/content.php', $all);
            flash('Backup restored.');
            go('?s=account');
        }
    }
} catch (RuntimeException $ex) {
    flash($ex->getMessage(), 'error');
    $s = $str('section');
    go(isset($schema[$s]) ? '?s=' . $s : (in_array($action, ['password', 'restore', 'profile'], true) ? '?s=account' : ''));
}

require __DIR__ . '/view.php';
