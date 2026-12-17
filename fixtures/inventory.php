<?php
// Compare meaningful data without mistaking expected URL changes for loss.
$home = untrailingslashit((string) get_option('home'));
$canon = static function ($value) use ($home) {
    return is_string($value) ? str_replace($home, '@SITE@', $value) : $value;
};
$posts = [];
foreach (get_posts([
    'post_type' => ['post', 'page', 'attachment'],
    'post_status' => ['publish', 'inherit', 'draft', 'pending', 'private', 'future', 'trash'],
    'posts_per_page' => -1,
    'orderby' => 'ID',
    'order' => 'ASC',
]) as $p) {
    $posts[] = [
        'id' => (int) $p->ID,
        'type' => $p->post_type,
        'status' => $p->post_status,
        'slug' => $p->post_name,
        'parent' => (int) $p->post_parent,
        'author' => (int) $p->post_author,
        'title' => $p->post_title,
        'content' => $canon($p->post_content),
        // WordPress GUIDs are identifiers, not migration URLs; preserve exactly.
        'guid' => $p->guid,
        'attached_file' => (string) get_post_meta($p->ID, '_wp_attached_file', true),
    ];
}
$users = [];
foreach (get_users(['orderby' => 'ID', 'order' => 'ASC']) as $user) {
    $roles = $user->roles;
    sort($roles, SORT_STRING);
    $users[] = ['id' => (int) $user->ID, 'login' => $user->user_login,
        'display' => $user->display_name, 'roles' => $roles];
}
$files = [];
$base = wp_upload_dir()['basedir'];
if (is_dir($base)) {
    foreach (new RecursiveIteratorIterator(new RecursiveDirectoryIterator($base, FilesystemIterator::SKIP_DOTS)) as $file) {
        if ($file->isLink() || !$file->isFile()) {
            WP_CLI::error('Non-regular upload file.');
        }
        $relative = substr($file->getPathname(), strlen($base) + 1);
        $files[$relative] = hash_file('sha256', $file->getPathname());
    }
    ksort($files, SORT_STRING);
}

$observed = get_option('sitemove_serialized');
$fixture = get_option('sitemove_fixture');
if (!$fixture || !is_array($observed) || !isset($observed['nested']['home'], $observed['nested']['asset'])) {
    WP_CLI::error('Fixture options missing.');
}
echo wp_json_encode([
    'fixture' => $fixture,
    'posts' => $posts,
    'users' => $users,
    'uploads' => $files,
    'asset' => $canon($observed['nested']['asset']),
    'serialized' => $canon($observed['nested']['home']),
    'front_page' => (int) get_option('page_on_front'),
], JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES | JSON_PRETTY_PRINT) . "\n";
