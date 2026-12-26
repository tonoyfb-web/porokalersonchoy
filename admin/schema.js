const SCHEMA = {
    "general": [
        "সাধারণ তথ্য / General",
        {
            "site_name": [
                "Organisation name",
                "text"
            ],
            "tagline": [
                "Tagline",
                "text"
            ],
            "motto_en": [
                "Motto",
                "text"
            ],
            "logo": [
                "Logo",
                "image"
            ],
            "favicon": [
                "Browser tab icon",
                "image"
            ],
            "page_title": [
                "Page title (browser / Google)",
                "text"
            ],
            "copyright": [
                "Footer copyright text",
                "text"
            ],
            "facebook": [
                "Facebook page link (e.g. https://www.facebook.com/yourpage)",
                "link"
            ],
            "whatsapp": [
                "WhatsApp number (e.g. 01813742578) or WhatsApp link",
                "link"
            ]
        }
    ],
    "menu": [
        "মেনু / Menu",
        {
            "order": [
                "Menu and page section order (use the arrows, then press Save)",
                "order"
            ],
            "nav_home": [
                "Home",
                "text"
            ],
            "nav_about": [
                "About",
                "text"
            ],
            "nav_mission": [
                "Mission",
                "text"
            ],
            "nav_activities": [
                "Service areas",
                "text"
            ],
            "nav_journey": [
                "History",
                "text"
            ],
            "nav_donate": [
                "Donation",
                "text"
            ],
            "nav_contact": [
                "Address",
                "text"
            ],
            "nav_contact_persons": [
                "Contact button",
                "text"
            ],
            "nav_gallery": [
                "Gallery",
                "text"
            ]
        }
    ],
    "hero": [
        "প্রথম অংশ / Top banner",
        {
            "badge": [
                "Badge",
                "text"
            ],
            "title": [
                "Big title",
                "text"
            ],
            "subtitle": [
                "Subtitle",
                "text"
            ],
            "place": [
                "Address line",
                "text"
            ],
            "button1": [
                "First button",
                "text"
            ],
            "button2": [
                "Donation button",
                "text"
            ],
            "facts": [
                "Quick facts",
                "list",
                {
                    "value": [
                        "Main text",
                        "text"
                    ],
                    "label": [
                        "Small text",
                        "text"
                    ]
                }
            ]
        }
    ],
    "about": [
        "আমাদের সম্পর্কে / About",
        {
            "show": [
                "Show this section on the website",
                "check"
            ],
            "eyebrow": [
                "Small label above heading",
                "text"
            ],
            "heading": [
                "Heading",
                "text"
            ],
            "intro": [
                "Intro text",
                "area"
            ],
            "title": [
                "Sub-heading",
                "text"
            ],
            "body": [
                "Details (empty line = new paragraph, **word** = bold)",
                "area"
            ],
            "motto": [
                "Highlighted motto",
                "area"
            ]
        }
    ],
    "mission": [
        "লক্ষ্য ও মূল্যবোধ / Mission",
        {
            "show": [
                "Show this section on the website",
                "check"
            ],
            "eyebrow": [
                "Small label above heading",
                "text"
            ],
            "heading": [
                "Heading",
                "text"
            ],
            "intro": [
                "Intro text",
                "area"
            ],
            "items": [
                "Cards",
                "list",
                {
                    "icon": [
                        "Icon (emoji or symbol)",
                        "text"
                    ],
                    "title": [
                        "Title",
                        "text"
                    ],
                    "text": [
                        "Description",
                        "area"
                    ]
                }
            ]
        }
    ],
    "activities": [
        "সেবার ক্ষেত্র / Services",
        {
            "show": [
                "Show this section on the website",
                "check"
            ],
            "eyebrow": [
                "Small label above heading",
                "text"
            ],
            "heading": [
                "Heading",
                "text"
            ],
            "intro": [
                "Intro text",
                "area"
            ],
            "items": [
                "Cards",
                "list",
                {
                    "icon": [
                        "Icon (emoji or symbol)",
                        "text"
                    ],
                    "title": [
                        "Title",
                        "text"
                    ],
                    "text": [
                        "Description",
                        "area"
                    ]
                }
            ],
            "notice": [
                "Notice below cards (leave empty to hide)",
                "area"
            ]
        }
    ],
    "values": [
        "অঙ্গীকার / Values",
        {
            "show": [
                "Show this section on the website",
                "check"
            ],
            "eyebrow": [
                "Small label above heading",
                "text"
            ],
            "heading": [
                "Heading",
                "text"
            ],
            "intro": [
                "Intro text",
                "area"
            ],
            "items": [
                "Values",
                "list",
                {
                    "title": [
                        "Title",
                        "text"
                    ],
                    "text": [
                        "Short text",
                        "text"
                    ]
                }
            ]
        }
    ],
    "journey": [
        "পথচলা / History",
        {
            "show": [
                "Show this section on the website",
                "check"
            ],
            "eyebrow": [
                "Small label above heading",
                "text"
            ],
            "heading": [
                "Heading",
                "text"
            ],
            "intro": [
                "Intro text",
                "area"
            ],
            "items": [
                "Timeline",
                "list",
                {
                    "year": [
                        "Year",
                        "text"
                    ],
                    "title": [
                        "Title",
                        "text"
                    ],
                    "text": [
                        "Description",
                        "area"
                    ]
                }
            ]
        }
    ],
    "callout": [
        "আহ্বান / Call-out box",
        {
            "show": [
                "Show this section on the website",
                "check"
            ],
            "heading": [
                "Heading",
                "text"
            ],
            "text": [
                "Text",
                "area"
            ],
            "button": [
                "Button",
                "text"
            ]
        }
    ],
    "gallery": [
        "গ্যালারি / Gallery",
        {
            "show": [
                "Show this section on the website",
                "check"
            ],
            "eyebrow": [
                "Small label above heading",
                "text"
            ],
            "heading": [
                "Heading",
                "text"
            ],
            "intro": [
                "Intro text",
                "area"
            ],
            "photos": [
                "Photos",
                "photos",
                {
                    "caption": [
                        "Caption",
                        "text"
                    ]
                }
            ]
        }
    ],
    "donate": [
        "অনুদান / Donation",
        {
            "show": [
                "Show this section on the website",
                "check"
            ],
            "eyebrow": [
                "Small label above heading",
                "text"
            ],
            "heading": [
                "Heading",
                "text"
            ],
            "intro": [
                "Intro text",
                "area"
            ],
            "accounts": [
                "Bank, bKash, Nagad accounts",
                "list",
                {
                    "photo": [
                        "Photo (logo, QR code or passbook)",
                        "photo"
                    ],
                    "method": [
                        "Method (e.g. bKash)",
                        "text"
                    ],
                    "number": [
                        "Number",
                        "text"
                    ],
                    "details": [
                        "Details",
                        "area"
                    ]
                }
            ]
        }
    ],
    "contacts": [
        "যোগাযোগ ব্যক্তি / Contact people",
        {
            "show": [
                "Show this section on the website",
                "check"
            ],
            "eyebrow": [
                "Small label above heading",
                "text"
            ],
            "heading": [
                "Heading",
                "text"
            ],
            "intro": [
                "Intro text",
                "area"
            ],
            "items": [
                "People",
                "list",
                {
                    "name": [
                        "Name",
                        "text"
                    ],
                    "role": [
                        "Position (optional)",
                        "text"
                    ],
                    "phone": [
                        "Phone",
                        "text"
                    ]
                }
            ]
        }
    ],
    "address": [
        "ঠিকানা / Address",
        {
            "show": [
                "Show this section on the website",
                "check"
            ],
            "eyebrow": [
                "Small label above heading",
                "text"
            ],
            "heading": [
                "Heading",
                "text"
            ],
            "intro": [
                "Intro text",
                "area"
            ],
            "box_title": [
                "Box title",
                "text"
            ],
            "rows": [
                "Information rows",
                "list",
                {
                    "label": [
                        "Label",
                        "text"
                    ],
                    "value": [
                        "Value",
                        "text"
                    ]
                }
            ]
        }
    ],
    "faq": [
        "প্রশ্নোত্তর / FAQ",
        {
            "show": [
                "Show this section on the website",
                "check"
            ],
            "eyebrow": [
                "Small label above heading",
                "text"
            ],
            "heading": [
                "Heading",
                "text"
            ],
            "intro": [
                "Intro text",
                "area"
            ],
            "items": [
                "Questions",
                "list",
                {
                    "question": [
                        "Question",
                        "text"
                    ],
                    "answer": [
                        "Answer",
                        "area"
                    ]
                }
            ]
        }
    ]
};
