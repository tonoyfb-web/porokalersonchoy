<?php
define('ROOT', dirname(__DIR__));
define('DATA', ROOT . '/data');
define('UPLOADS', ROOT . '/uploads');
// Data files start with this line so a browser can never read them, even without .htaccess.
define('GUARD', "<?php http_response_code(404); exit; ?>\n");

function e($s) { return htmlspecialchars((string) $s, ENT_QUOTES | ENT_SUBSTITUTE, 'UTF-8'); }

function read_store($file)
{
    if (!is_file($file)) return null;
    $raw = file_get_contents($file);
    if (strpos($raw, GUARD) === 0) $raw = substr($raw, strlen(GUARD));
    $data = json_decode($raw, true);
    return is_array($data) ? $data : null;
}

function write_store($file, array $data)
{
    $json = json_encode($data, JSON_UNESCAPED_UNICODE | JSON_PRETTY_PRINT | JSON_INVALID_UTF8_SUBSTITUTE);
    $tmp = $file . '.' . bin2hex(random_bytes(4)) . '.tmp.php';
    if (@file_put_contents($tmp, GUARD . $json, LOCK_EX) === false || !@rename($tmp, $file)) {
        @unlink($tmp);
        throw new RuntimeException('Could not save. Make the "data" folder writable (permission 755 or 775).');
    }
}

/** Live content if it exists, otherwise the original content shipped with the project. */
function content()
{
    $default = json_decode(file_get_contents(DATA . '/default-content.json'), true);
    $live = read_store(DATA . '/content.php');
    if ($live === null) {
        if (is_file(DATA . '/content.php')) error_log('content.php is damaged; showing default content');
        return $default;
    }
    return array_replace($default, $live);
}
