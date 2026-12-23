<?php
// Every editable field on the website. The admin panel is built from this list.
// Field format: name => [label, type]   types: text, area, check, image
// A list is:    name => [label, 'list', [sub-fields]]

$head = [
    'show'    => ['Show this section on the website', 'check'],
    'eyebrow' => ['Small label above heading', 'text'],
    'heading' => ['Heading', 'text'],
    'intro'   => ['Intro text', 'area'],
];
$card = ['icon' => ['Icon (emoji or symbol)', 'text'], 'title' => ['Title', 'text'], 'text' => ['Description', 'area']];

return [
    'general' => ['সাধারণ তথ্য / General', [
        'site_name' => ['Organisation name', 'text'],
        'tagline' => ['Tagline', 'text'],
        'motto_en' => ['Motto', 'text'],
        'logo' => ['Logo', 'image'],
        'favicon' => ['Browser tab icon', 'image'],
        'page_title' => ['Page title (browser / Google)', 'text'],
        'meta_description' => ['Google description', 'area'],
        'share_description' => ['Facebook share description', 'area'],
        'copyright' => ['Footer copyright text', 'text'],
    ]],
    'menu' => ['মেনু / Menu', [
        'nav_home' => ['Home', 'text'],
        'nav_about' => ['About', 'text'],
        'nav_mission' => ['Mission', 'text'],
        'nav_activities' => ['Service areas', 'text'],
        'nav_journey' => ['History', 'text'],
        'nav_donate' => ['Donation', 'text'],
        'nav_contact' => ['Address', 'text'],
        'nav_contact_persons' => ['Contact button', 'text'],
    ]],
    'hero' => ['প্রথম অংশ / Top banner', [
        'badge' => ['Badge', 'text'],
        'title' => ['Big title', 'text'],
        'subtitle' => ['Subtitle', 'text'],
        'place' => ['Address line', 'text'],
        'button1' => ['First button', 'text'],
        'button2' => ['Donation button', 'text'],
        'facts' => ['Quick facts', 'list', ['value' => ['Main text', 'text'], 'label' => ['Small text', 'text']]],
    ]],
    'about' => ['আমাদের সম্পর্কে / About', $head + [
        'title' => ['Sub-heading', 'text'],
        'body' => ['Details (empty line = new paragraph, **word** = bold)', 'area'],
        'motto' => ['Highlighted motto', 'area'],
    ]],
    'mission' => ['লক্ষ্য ও মূল্যবোধ / Mission', $head + ['items' => ['Cards', 'list', $card]]],
    'activities' => ['সেবার ক্ষেত্র / Services', $head + [
        'items' => ['Cards', 'list', $card],
        'notice' => ['Notice below cards (leave empty to hide)', 'area'],
    ]],
    'values' => ['অঙ্গীকার / Values', $head + [
        'items' => ['Values', 'list', ['title' => ['Title', 'text'], 'text' => ['Short text', 'text']]],
    ]],
    'journey' => ['পথচলা / History', $head + [
        'items' => ['Timeline', 'list', ['year' => ['Year', 'text'], 'title' => ['Title', 'text'], 'text' => ['Description', 'area']]],
    ]],
    'callout' => ['আহ্বান / Call-out box', [
        'show' => $head['show'],
        'heading' => ['Heading', 'text'],
        'text' => ['Text', 'area'],
        'button' => ['Button', 'text'],
    ]],
    'donate' => ['অনুদান / Donation', $head + [
        'banner' => ['Donation banner image', 'image'],
        'accounts' => ['Accounts as text (bank, bKash, Nagad)', 'list', [
            'method' => ['Method (e.g. bKash)', 'text'], 'number' => ['Number', 'text'], 'details' => ['Details', 'area']]],
    ]],
    'contacts' => ['যোগাযোগ ব্যক্তি / Contact people', $head + [
        'items' => ['People', 'list', ['name' => ['Name', 'text'], 'role' => ['Position (optional)', 'text'], 'phone' => ['Phone', 'text']]],
    ]],
    'address' => ['ঠিকানা / Address', $head + [
        'box_title' => ['Box title', 'text'],
        'rows' => ['Information rows', 'list', ['label' => ['Label', 'text'], 'value' => ['Value', 'text']]],
    ]],
    'faq' => ['প্রশ্নোত্তর / FAQ', $head + [
        'items' => ['Questions', 'list', ['question' => ['Question', 'text'], 'answer' => ['Answer', 'area']]],
    ]],
];
