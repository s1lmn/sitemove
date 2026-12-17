<?php
// This fixture has no customer data and is intentionally unique to SiteMove.
$role = getenv('SITEMOVE_FIXTURE');
if (!in_array($role, ['source', 'target'], true)) {
    WP_CLI::error('Invalid fixture role.');
}
if (get_option('sitemove_fixture')) {
    if (get_option('sitemove_fixture') !== $role) {
        WP_CLI::error('This site has already been migrated; use a fresh lab to reseed.');
    }
    return;
}

$author = $role === 'source' ? 'studio_editor' : 'receiving_editor';
$id = username_exists($author);
if (!$id) {
    $id = wp_insert_user([
        'user_login' => $author,
        'user_pass' => wp_generate_password(24),
        'user_email' => $author . '@sitemove.test',
        'display_name' => $role === 'source' ? 'Studio Editor' : 'Receiving Editor',
        'role' => 'editor',
    ]);
}
if (is_wp_error($id) || !$id) {
    WP_CLI::error('Could not provision fixture author.');
}

$media = $role . '-receipt.txt';
$up = wp_upload_bits($media, null, "SiteMove fixture bytes ($role)\n");
if ($up['error']) {
    WP_CLI::error($up['error']);
}
$title = $role === 'source' ? 'Field journal' : 'Receiving desk';
$body = '<p>SiteMove ' . esc_html($role) . ' publishing desk</p><p><a href="' . esc_url($up['url']) . '">Download the fixture receipt</a></p>';
$post_id = wp_insert_post([
    'post_title' => $title,
    'post_name' => 'sitemove-proof',
    'post_type' => 'page',
    'post_status' => 'publish',
    'post_author' => $id,
    'post_content' => $body,
], true);
if (is_wp_error($post_id) || !$post_id) {
    WP_CLI::error('Could not create fixture page.');
}
$attach = wp_insert_attachment([
    'post_title' => $media,
    'post_status' => 'inherit',
    'post_mime_type' => 'text/plain',
    'post_author' => $id,
    'post_parent' => $post_id,
], $up['file'], $post_id, true);
if (is_wp_error($attach) || !$attach) {
    WP_CLI::error('Could not create fixture media.');
}

update_option('show_on_front', 'page');
update_option('page_on_front', $post_id);
update_option('sitemove_serialized', ['nested' => ['home' => home_url('/'), 'asset' => $up['url']]]);
update_option('sitemove_fixture', $role);
