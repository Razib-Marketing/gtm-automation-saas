export interface VanityHotelBrandDef {
  id: string;
  brandName: string;
  domainPattern: string;
  isUniversal?: boolean;
}

const CHAIN_PATTERNS = [
  'marriott\\.com',
  'marriott\\.co\\.',
  'ritzcarlton\\.com',
  'editionhotels\\.com',
  'bulgarihotels\\.com',
  'hilton\\.com',
  'hilton\\.co\\.',
  'doubletree\\.com',
  'hamptoninn\\.com',
  'embassysuites\\.com',
  'homewoodsuites\\.com',
  'waldorfastoria\\.com',
  'conradhotels\\.com',
  'ihg\\.com',
  'holidayinn\\.com',
  'hiexpress\\.com',
  'crowneplaza\\.com',
  'intercontinental\\.com',
  'hotelindigo\\.com',
  'kimptonhotels\\.com',
  'staybridge\\.com',
  'candlewoodsuites\\.com',
  'hyatt\\.com',
  'hyatt\\.co\\.',
  'andaz\\.com',
  'thompsonhotels\\.com',
  'alilahotels\\.com',
  'miravalresorts\\.com',
  'wyndhamhotels\\.com',
  'wyndham\\.com',
  'lq\\.com',
  'ramada\\.com',
  'daysinn\\.com',
  'super8\\.com',
  'travelodge\\.com',
  'hojo\\.com',
  'choicehotels\\.com',
  'radissonhotelsamericas\\.com',
  'countryinns\\.com',
  'cambriahotels\\.com',
  'woodspring\\.com',
  'bestwestern\\.com',
  'bestwestern\\.co\\.',
  'worldhotels\\.com',
  'surestay\\.com',
  'radissonhotels\\.com',
  'radisson\\.com',
  'parkplaza\\.com',
  'parkinn\\.com',
  'all\\.accor\\.com',
  'accor\\.com',
  'accorhotels\\.com',
  'fairmont\\.com',
  'sofitel\\.com',
  'novotel\\.com',
  'swissotel\\.com',
  'movenpick\\.com',
  'raffles\\.com',
  'sonesta\\.com',
  'redlion\\.com',
  'rlhco\\.com',
  'omnihotels\\.com',
  'loewshotels\\.com',
  'druryhotels\\.com',
  'fourseasons\\.com',
  'synxis\\.com',
  'be\\.synxis\\.com',
  'ihotelier\\.com',
  'windsurfercrs\\.com',
  'mews\\.li',
  'stayntouch\\.com',
  'safara\\.com',
  'reztrip\\.com',
  'sabre\\.com',
  'travelclick\\.com',
  'cloudbeds\\.com',
  'bookassist\\.com',
  'siteminder\\.com',
  'reservations\\.'
].join('|');

export const VANITY_HOTEL_BRANDS: VanityHotelBrandDef[] = [
  {
    id: 'vanity_universal',
    brandName: 'Universal Brand Hotel',
    domainPattern: CHAIN_PATTERNS,
    isUniversal: true
  },
  {
    id: 'vanity_marriott',
    brandName: 'Marriott International',
    domainPattern: 'marriott\\.com|marriott\\.co\\.|ritzcarlton\\.com|editionhotels\\.com|bulgarihotels\\.com'
  },
  {
    id: 'vanity_hilton',
    brandName: 'Hilton Worldwide',
    domainPattern: 'hilton\\.com|hilton\\.co\\.|doubletree\\.com|hamptoninn\\.com|embassysuites\\.com|homewoodsuites\\.com|waldorfastoria\\.com|conradhotels\\.com'
  },
  {
    id: 'vanity_ihg',
    brandName: 'IHG Hotels & Resorts',
    domainPattern: 'ihg\\.com|holidayinn\\.com|hiexpress\\.com|crowneplaza\\.com|intercontinental\\.com|hotelindigo\\.com|kimptonhotels\\.com|staybridge\\.com|candlewoodsuites\\.com'
  },
  {
    id: 'vanity_hyatt',
    brandName: 'Hyatt Hotels',
    domainPattern: 'hyatt\\.com|hyatt\\.co\\.|andaz\\.com|thompsonhotels\\.com|alilahotels\\.com|miravalresorts\\.com'
  },
  {
    id: 'vanity_wyndham',
    brandName: 'Wyndham Hotels & Resorts',
    domainPattern: 'wyndhamhotels\\.com|wyndham\\.com|lq\\.com|ramada\\.com|daysinn\\.com|super8\\.com|travelodge\\.com|hojo\\.com'
  },
  {
    id: 'vanity_choice',
    brandName: 'Choice Hotels',
    domainPattern: 'choicehotels\\.com|radissonhotelsamericas\\.com|countryinns\\.com|cambriahotels\\.com|woodspring\\.com'
  },
  {
    id: 'vanity_bestwestern',
    brandName: 'Best Western (BWH)',
    domainPattern: 'bestwestern\\.com|bestwestern\\.co\\.|worldhotels\\.com|surestay\\.com'
  },
  {
    id: 'vanity_radisson',
    brandName: 'Radisson Hotel Group',
    domainPattern: 'radissonhotels\\.com|radisson\\.com|parkplaza\\.com|parkinn\\.com'
  },
  {
    id: 'vanity_accor',
    brandName: 'Accor Hotels',
    domainPattern: 'all\\.accor\\.com|accor\\.com|accorhotels\\.com|fairmont\\.com|sofitel\\.com|novotel\\.com|swissotel\\.com|movenpick\\.com|raffles\\.com'
  },
  {
    id: 'vanity_sonesta',
    brandName: 'Sonesta International',
    domainPattern: 'sonesta\\.com|redlion\\.com|rlhco\\.com'
  },
  {
    id: 'vanity_omni',
    brandName: 'Omni Hotels & Resorts',
    domainPattern: 'omnihotels\\.com'
  },
  {
    id: 'vanity_loews',
    brandName: 'Loews Hotels',
    domainPattern: 'loewshotels\\.com'
  },
  {
    id: 'vanity_drury',
    brandName: 'Drury Hotels',
    domainPattern: 'druryhotels\\.com'
  },
  {
    id: 'vanity_fourseasons',
    brandName: 'Four Seasons',
    domainPattern: 'fourseasons\\.com'
  }
];

function escapeSingleQuotedJs(str: string): string {
  return str.replace(/\\/g, '\\\\').replace(/'/g, "\\'");
}

export function buildVanityListenerScript(
  brandName: string,
  domainPattern: string,
  isUniversal: boolean
): string {
  const safeBrand = escapeSingleQuotedJs(brandName);
  const safePattern = escapeSingleQuotedJs(domainPattern);
  const universalFlag = isUniversal ? 'true' : 'false';

  return `<script>
(function() {
  if (window.__gtmObsVanityBookingInit) return;
  window.__gtmObsVanityBookingInit = true;

  var BRAND_NAME = '${safeBrand}';
  var BRAND_URL_RE = new RegExp('(${safePattern})', 'i');
  var IS_UNIVERSAL = ${universalFlag};
  var UNIVERSAL_PATH_RE = /\\/(book|book-now|booking|reserve|reservation|reservations|availability|check-availability|rooms\\/book)\\b/i;
  var WIDGET_ATTR_RE = /(booking|book-bar|bookbar|book-widget|reservation|res-widget|availability|rate-search|hotel-search|ibe-widget|check-in|checkin|synxis|ihotelier|windsurfer)/i;
  var DATE_GUEST_INPUT_RE = /(checkin|check-in|check_in|arrival|checkout|check-out|check_out|departure|nights|adults|guests|hotelcode|propertycode|chaincode)/i;
  var EXCLUDED_RE = /\\b(table|dining|restaurant|menu|brunch|breakfast|lunch|dinner|cocktail\\s*bar|wine\\s*bar|rooftop\\s*bar|pool\\s*bar|lounge|spa|massage|facial|salon|wellness|wedding|bride|bridal|event|events|meeting|meetings|conference|banquet|catering|rfp|proposal|group\\s*sales|golf|tee\\s*time|cabana|day\\s*pass|pool\\s*pass|tour|excursion|shuttle|airport|parking|valet|gift\\s*card|career|careers|job|jobs|newsletter|subscribe|contact\\s*us|directions|privacy|terms|policy|cancel|modify|manage\\s*booking)\\b/i;
  var NON_ROOM_FORM_RE = /(wedding|rfp|newsletter|subscribe|contact|dining|restaurant|spa|meeting|banquet|catering)/i;
  var BOOKING_CTA_RE = /\\b(book\\s*now|book\\s+(?:a\\s+|your\\s+)?(?:room|rooms|stay|suite|suites|villa|hotel|online|direct|today|here|this\\s+offer|offer|package|rate|rates)|^book$|check\\s*(?:availability|rates|dates|prices|rooms)|rates?\\s*(?:&|and)\\s*availability|view\\s*(?:rates|rooms|availability)|see\\s*(?:rates|availability)|get\\s*rates|search\\s*(?:rates|rooms|availability|dates)|reserve\\s*now|reserve\\s+(?:a\\s+|your\\s+)?(?:room|rooms|stay|suite|online|direct|today|here)|^reserve$|make\\s+(?:a\\s+)?reservation|^reservations?$|find\\s+(?:a\\s+)?(?:room|rooms|rates|availability)|select\\s*(?:dates|room|rooms)|stay\\s*with\\s*us)\\b/i;
  var WIDGET_SUBMIT_TEXT_RE = /^(search|go|submit|continue|check|apply|view\\s*rooms|find\\s*rooms|book|reserve)$/i;
  var lastPushTs = 0;

  function normalizeText(str) {
    if (!str) return '';
    return String(str).replace(/\\s+/g, ' ').replace(/^\\s+|\\s+$/g, '');
  }

  function safeAttr(el, name) {
    if (!el || typeof el.getAttribute !== 'function') return '';
    return el.getAttribute(name) || '';
  }

  function getElMeta(el) {
    if (!el) return '';
    var id = el.id || '';
    var cls = typeof el.className === 'string' ? el.className : '';
    var action = safeAttr(el, 'action');
    var name = safeAttr(el, 'name');
    return normalizeText(id + ' ' + cls + ' ' + action + ' ' + name);
  }

  function matchesBrandUrl(url) {
    if (!url) return false;
    var u = String(url);
    if (u.indexOf('javascript:') === 0 || u === '#') return false;
    if (BRAND_URL_RE.test(u)) return true;
    if (IS_UNIVERSAL && UNIVERSAL_PATH_RE.test(u)) return true;
    return false;
  }

  function findAncestor(startEl, predicateFn, maxDepth) {
    var cur = startEl;
    var depth = 0;
    var limit = maxDepth || 8;
    while (cur && depth < limit) {
      if (predicateFn(cur)) return cur;
      cur = cur.parentElement;
      depth++;
    }
    return null;
  }

  function formHasDateOrGuestInputs(formEl) {
    if (!formEl || typeof formEl.querySelectorAll !== 'function') return false;
    var fields = formEl.querySelectorAll('input, select');
    for (var i = 0; i < fields.length; i++) {
      var meta = getElMeta(fields[i]) + ' ' + safeAttr(fields[i], 'placeholder') + ' ' + safeAttr(fields[i], 'aria-label');
      if (DATE_GUEST_INPUT_RE.test(meta)) return true;
    }
    return false;
  }

  function isBookingWidgetEl(el) {
    var hit = findAncestor(el, function(node) {
      var meta = getElMeta(node);
      if (WIDGET_ATTR_RE.test(meta) && !NON_ROOM_FORM_RE.test(meta)) return true;
      if (node.tagName === 'FORM' && !NON_ROOM_FORM_RE.test(meta) && formHasDateOrGuestInputs(node)) return true;
      return false;
    }, 6);
    return !!hit;
  }

  function detectPlacement(el) {
    var inWidget = isBookingWidgetEl(el);
    var cur = el;
    var depth = 0;
    while (cur && depth < 10) {
      var tag = cur.tagName ? cur.tagName.toUpperCase() : '';
      var meta = getElMeta(cur).toLowerCase();
      if (tag === 'HEADER' || tag === 'NAV' || meta.indexOf('header') > -1 || meta.indexOf('navbar') > -1 || meta.indexOf('top-bar') > -1 || meta.indexOf('topbar') > -1) {
        return inWidget ? 'header_widget' : 'header';
      }
      if (tag === 'FOOTER' || meta.indexOf('footer') > -1) {
        return 'footer';
      }
      if (meta.indexOf('hero') > -1 || meta.indexOf('banner') > -1 || meta.indexOf('slider') > -1) {
        return inWidget ? 'hero_widget' : 'hero';
      }
      cur = cur.parentElement;
      depth++;
    }
    return inWidget ? 'booking_widget' : 'page_body';
  }

  function getInteractiveTarget(startEl) {
    var direct = findAncestor(startEl, function(node) {
      if (!node || !node.tagName) return false;
      var t = node.tagName.toUpperCase();
      if (t === 'A' || t === 'BUTTON') return true;
      if (t === 'INPUT') {
        var it = (safeAttr(node, 'type') || '').toLowerCase();
        if (it === 'submit' || it === 'button') return true;
      }
      if (safeAttr(node, 'role').toLowerCase() === 'button') return true;
      return false;
    }, 6);
    if (direct) return direct;
    return findAncestor(startEl, function(node) {
      var meta = getElMeta(node);
      return /(book|reserve|availab)/i.test(meta);
    }, 3);
  }

  function extractCtaText(el) {
    if (!el) return '';
    var txt = el.innerText || el.textContent || el.value || safeAttr(el, 'aria-label') || safeAttr(el, 'title') || safeAttr(el, 'data-label') || '';
    txt = normalizeText(txt);
    if (!txt) {
      txt = normalizeText(safeAttr(el, 'aria-label') || safeAttr(el, 'title') || safeAttr(el, 'data-label') || '');
    }
    return txt;
  }

  function extractTargetUrl(el) {
    if (!el) return '';
    var u = el.href || safeAttr(el, 'href') || safeAttr(el, 'data-href') || safeAttr(el, 'data-url') || safeAttr(el, 'data-booking-url') || '';
    if (!u) {
      var form = findAncestor(el, function(n) { return n.tagName && n.tagName.toUpperCase() === 'FORM'; }, 5);
      if (form) u = safeAttr(form, 'action') || '';
    }
    return normalizeText(u);
  }

  function matchesBookingCtaText(text, inWidget) {
    if (!text || text.length > 65) return false;
    if (BOOKING_CTA_RE.test(text)) return true;
    if (inWidget && WIDGET_SUBMIT_TEXT_RE.test(text)) return true;
    return false;
  }

  function pushBookingEntrance(source, url, text, el) {
    var now = new Date().getTime();
    if (now - lastPushTs < 1500) return;
    lastPushTs = now;
    window.dataLayer = window.dataLayer || [];
    window.dataLayer.push({
      event: 'booking_entrance',
      hotel_brand: BRAND_NAME,
      booking_trigger_source: source,
      booking_placement: detectPlacement(el),
      booking_cta_text: normalizeText(text).slice(0, 80),
      booking_destination_url: normalizeText(url).slice(0, 300)
    });
  }

  document.addEventListener('click', function(e) {
    try {
      if (!e || !e.target) return;
      var target = getInteractiveTarget(e.target);
      if (!target) return;

      var url = extractTargetUrl(target);
      var text = extractCtaText(target);
      var meta = getElMeta(target);

      if (matchesBrandUrl(url)) {
        pushBookingEntrance('brand_url', url, text || meta, target);
        return;
      }

      if (EXCLUDED_RE.test(text) || EXCLUDED_RE.test(url)) return;

      var inWidget = isBookingWidgetEl(target);
      if (matchesBookingCtaText(text, inWidget)) {
        pushBookingEntrance(inWidget ? 'booking_widget_button' : 'booking_button_text', url, text, target);
      }
    } catch (err) {}
  }, true);

  document.addEventListener('submit', function(e) {
    try {
      if (!e || !e.target || !e.target.tagName || e.target.tagName.toUpperCase() !== 'FORM') return;
      var form = e.target;
      var action = normalizeText(safeAttr(form, 'action') || '');
      var meta = getElMeta(form);

      if (matchesBrandUrl(action)) {
        pushBookingEntrance('brand_url', action, 'form_submit', form);
        return;
      }

      if (NON_ROOM_FORM_RE.test(action) || NON_ROOM_FORM_RE.test(meta)) return;

      if (isBookingWidgetEl(form)) {
        pushBookingEntrance('booking_widget_form', action, 'form_submit', form);
      }
    } catch (err) {}
  }, true);
})();
</script>`;
}

export function getVanityHotelTemplate(
  moduleId: string,
  config: { pagePath?: string } = {}
): { variables: any[]; triggers: any[]; tags: any[] } | null {
  const brand = VANITY_HOTEL_BRANDS.find((item) => item.id === moduleId) || null;
  if (!brand) return null;

  const dlvNames = [
    { varName: 'DLV - hotel_brand', key: 'hotel_brand' },
    { varName: 'DLV - booking_trigger_source', key: 'booking_trigger_source' },
    { varName: 'DLV - booking_placement', key: 'booking_placement' },
    { varName: 'DLV - booking_cta_text', key: 'booking_cta_text' },
    { varName: 'DLV - booking_destination_url', key: 'booking_destination_url' }
  ];

  const variables = dlvNames.map((item) => ({
    name: item.varName,
    type: 'v',
    parameter: [
      { type: 'integer', key: 'dataLayerVersion', value: '2' },
      { type: 'boolean', key: 'setDefaultValue', value: 'false' },
      { type: 'template', key: 'name', value: item.key }
    ]
  }));

  const pageViewTriggerId = 'dummy_vanity_pageview';
  const customEventTriggerId = 'dummy_vanity_booking_entrance';

  const customEventTrigger: any = {
    name: config.pagePath ? 'ce_booking_entrance_path' : 'ce_booking_entrance',
    type: 'customEvent',
    customEventFilter: [
      {
        type: 'equals',
        parameter: [
          { type: 'template', key: 'arg0', value: '{{_event}}' },
          { type: 'template', key: 'arg1', value: 'booking_entrance' }
        ]
      }
    ],
    triggerId: customEventTriggerId
  };

  if (config.pagePath) {
    customEventTrigger.filter = [
      {
        type: 'contains',
        parameter: [
          { type: 'template', key: 'arg0', value: '{{Page Path}}' },
          { type: 'template', key: 'arg1', value: config.pagePath }
        ]
      }
    ];
  }

  const triggers = [
    {
      name: 'page_view_all',
      type: 'pageview',
      triggerId: pageViewTriggerId
    },
    customEventTrigger
  ];

  const listenerScript = buildVanityListenerScript(
    brand.brandName,
    brand.domainPattern,
    Boolean(brand.isUniversal)
  );

  const tags = [
    {
      name: 'cHTML - Vanity Booking Entrance - ' + brand.brandName,
      type: 'html',
      parameter: [
        { type: 'template', key: 'html', value: listenerScript }
      ],
      firingTriggerId: [pageViewTriggerId]
    },
    {
      name: 'GA4 - Event - booking_entrance (' + brand.brandName + ')',
      type: 'gaawe',
      parameter: [
        {
          type: 'list',
          key: 'eventSettingsTable',
          list: [
            {
              type: 'map',
              map: [
                { type: 'template', key: 'parameter', value: 'hotel_brand' },
                { type: 'template', key: 'parameterValue', value: '{{DLV - hotel_brand}}' }
              ]
            },
            {
              type: 'map',
              map: [
                { type: 'template', key: 'parameter', value: 'booking_trigger_source' },
                { type: 'template', key: 'parameterValue', value: '{{DLV - booking_trigger_source}}' }
              ]
            },
            {
              type: 'map',
              map: [
                { type: 'template', key: 'parameter', value: 'booking_placement' },
                { type: 'template', key: 'parameterValue', value: '{{DLV - booking_placement}}' }
              ]
            },
            {
              type: 'map',
              map: [
                { type: 'template', key: 'parameter', value: 'booking_cta_text' },
                { type: 'template', key: 'parameterValue', value: '{{DLV - booking_cta_text}}' }
              ]
            },
            {
              type: 'map',
              map: [
                { type: 'template', key: 'parameter', value: 'booking_destination_url' },
                { type: 'template', key: 'parameterValue', value: '{{DLV - booking_destination_url}}' }
              ]
            }
          ]
        },
        { type: 'boolean', key: 'enhancedUserId', value: 'false' },
        { type: 'template', key: 'eventName', value: 'booking_entrance' },
        { type: 'template', key: 'measurementIdOverride', value: '{{MEASUREMENT_ID_OVERRIDE}}' }
      ],
      firingTriggerId: [customEventTriggerId]
    }
  ];

  return { variables, triggers, tags };
}
