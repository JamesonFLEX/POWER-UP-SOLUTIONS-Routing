// Power Up CRM illustrations: one inline SVG sprite (no icon CDN, no web fonts), drawn in the routing app's blues.
(function () {
  const T = '<rect width="48" height="48" rx="13" fill="url(#crmTile)"/><circle cx="40" cy="6" r="16" fill="#00c8ff" opacity=".28"/><path d="M0 34c12-6 30-6 48 2v-2C30 26 12 27 0 32z" fill="#fff" opacity=".07"/>';
  const HOT = '<rect width="48" height="48" rx="13" fill="url(#crmHot)"/><circle cx="40" cy="6" r="16" fill="#ffd27a" opacity=".3"/>';
  const house = (roof, wall, door) => `<path d="M10 26 24 13l14 13" fill="none" stroke="${roof}" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/><path d="M14 24v12a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V24L24 15z" fill="${wall}"/><rect x="21" y="29" width="6" height="9" rx="1.2" fill="${door}"/>`;
  const badge = (fill, mark) => `<circle cx="36" cy="14" r="7.5" fill="${fill}" stroke="#fff" stroke-width="1.6"/>${mark}`;
  const S = {
    // stages
    'stage-new': T + house('#fff', '#fff', '#155eef') + badge('#37ca37', '<path d="M36 10.5v7M32.5 14h7" stroke="#fff" stroke-width="2.4" stroke-linecap="round"/>'),
    'stage-follow': T + '<path d="M16 12c1.4-.9 3.3-.5 4.1 1l1.9 3.4c.7 1.2.4 2.7-.7 3.5l-1.5 1.1c1.2 2.5 3.2 4.5 5.7 5.7l1.1-1.5c.8-1.1 2.3-1.4 3.5-.7l3.4 1.9c1.5.8 1.9 2.7 1 4.1l-1.1 1.7c-1 1.4-2.7 2-4.3 1.6-8-2.4-15.6-10-18-18-.4-1.6.2-3.3 1.6-4.3z" fill="#fff"/><path d="M29 9a10 10 0 0 1 9 9" stroke="#7fe8ff" stroke-width="2.6" fill="none" stroke-linecap="round"/><path d="M38.8 13.4 38 18.2l-4.6-1.5" stroke="#7fe8ff" stroke-width="2.6" fill="none" stroke-linecap="round" stroke-linejoin="round"/>',
    'stage-appt': T + '<rect x="10" y="13" width="28" height="25" rx="4.5" fill="#fff"/><path d="M10 17.5a4.5 4.5 0 0 1 4.5-4.5h19a4.5 4.5 0 0 1 4.5 4.5V21H10z" fill="#00b5f0"/><path d="M17 10v6M31 10v6" stroke="#fff" stroke-width="2.8" stroke-linecap="round"/><path d="m18 29 4 4 8-8" stroke="#155eef" stroke-width="3.2" fill="none" stroke-linecap="round" stroke-linejoin="round"/>',
    'stage-proposal': T + '<path d="M15 9h13l8 8v20a2.5 2.5 0 0 1-2.5 2.5h-18A2.5 2.5 0 0 1 13 37V11.5A2.5 2.5 0 0 1 15 9z" fill="#fff"/><path d="M28 9v8h8z" fill="#bcd3ff"/><circle cx="20.5" cy="21" r="4.2" fill="url(#crmSun)"/><path d="M17 29h15M17 33.5h10" stroke="#155eef" stroke-width="2.4" stroke-linecap="round"/>',
    'stage-sold': T + '<circle cx="35" cy="11" r="5" fill="url(#crmSun)"/><path d="M8 32 14 18h22l-6 14z" fill="#0b2a6b" stroke="#fff" stroke-width="2" stroke-linejoin="round"/><path d="M11 25h22M21.5 18l-4.2 14M29.5 18l-4.2 14" stroke="#7fdcff" stroke-width="1.5"/><path d="M20 32v5M14 37.5h12" stroke="#fff" stroke-width="2.6" stroke-linecap="round"/><circle cx="37" cy="34" r="7.5" fill="#37ca37" stroke="#fff" stroke-width="1.6"/><path d="m33.6 34 2.4 2.4 4.4-4.6" stroke="#fff" stroke-width="2.4" fill="none" stroke-linecap="round" stroke-linejoin="round"/>',
    'stage-lost': '<rect width="48" height="48" rx="13" fill="url(#crmMute)"/>' + house('#e4ebf7', '#e4ebf7', '#8ea3c7') + badge('#475467', '<path d="m33.4 11.4 5.2 5.2M38.6 11.4l-5.2 5.2" stroke="#fff" stroke-width="2.4" stroke-linecap="round"/>'),
    // project phases
    'phase-contract': T + '<path d="M13 10h15l6 6v21a2.5 2.5 0 0 1-2.5 2.5h-16A2.5 2.5 0 0 1 13 37z" fill="#fff"/><path d="M17 19h12M17 23.5h9" stroke="#bcd3ff" stroke-width="2.2" stroke-linecap="round"/><path d="M16.5 32c2-3 3 1 5-1s2.4-3.2 4.4-1" stroke="#155eef" stroke-width="2.2" fill="none" stroke-linecap="round"/><path d="m29 34 9.5-9.5 3.2 3.2L32.2 37.2 28 38z" fill="#00c8ff" stroke="#fff" stroke-width="1.6" stroke-linejoin="round"/>',
    'phase-precon': T + '<rect x="12" y="12" width="24" height="27" rx="4" fill="#fff"/><rect x="18" y="9" width="12" height="6" rx="2.5" fill="#00b5f0" stroke="#fff" stroke-width="1.4"/><circle cx="24" cy="27" r="7" fill="none" stroke="#155eef" stroke-width="2.6"/><path d="m21 27 2.2 2.2 4-4.2" stroke="#155eef" stroke-width="2.6" fill="none" stroke-linecap="round" stroke-linejoin="round"/>',
    'phase-install': T + '<path d="M7 28 24 13l17 15" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/><path d="M12 26v11a2 2 0 0 0 2 2h20a2 2 0 0 0 2-2V26L24 16z" fill="#fff"/><path d="m16 25 8-7 8 7z" fill="#0b2a6b"/><path d="M20 22.5h8M24 18v7" stroke="#7fdcff" stroke-width="1.3"/><rect x="21" y="30" width="6" height="9" rx="1.2" fill="#155eef"/><circle cx="36" cy="12" r="4.5" fill="url(#crmSun)"/>',
    'phase-close': T + '<circle cx="24" cy="24" r="13" fill="#fff" opacity=".16"/><path d="M26.5 8 15 26h8.5l-3 14 12.5-19h-8.6z" fill="url(#crmSun)" stroke="#fff" stroke-width="1.8" stroke-linejoin="round"/>',
    // follow-up buckets
    'due-late': HOT + '<circle cx="24" cy="26" r="12" fill="#fff"/><path d="M24 19v7l4.5 3" stroke="#b42318" stroke-width="2.8" fill="none" stroke-linecap="round" stroke-linejoin="round"/><path d="M11 15l5-4.5M37 15l-5-4.5" stroke="#fff" stroke-width="3" stroke-linecap="round"/><path d="m17 38-2 3M31 38l2 3" stroke="#fff" stroke-width="2.6" stroke-linecap="round"/>',
    'due-today': T + '<circle cx="24" cy="24" r="8" fill="url(#crmSun)"/><path d="M24 8v4M24 36v4M8 24h4M36 24h4M12.7 12.7l2.8 2.8M32.5 32.5l2.8 2.8M12.7 35.3l2.8-2.8M32.5 15.5l2.8-2.8" stroke="#ffe08a" stroke-width="2.6" stroke-linecap="round"/>',
    'due-week': T + '<rect x="10" y="13" width="28" height="25" rx="4.5" fill="#fff"/><path d="M10 17.5a4.5 4.5 0 0 1 4.5-4.5h19a4.5 4.5 0 0 1 4.5 4.5V21H10z" fill="#00b5f0"/><path d="M17 10v6M31 10v6" stroke="#fff" stroke-width="2.8" stroke-linecap="round"/><path d="M20 26h8l-5 9" stroke="#155eef" stroke-width="3" fill="none" stroke-linecap="round" stroke-linejoin="round"/>',
    'due-none': T + '<rect x="10" y="13" width="28" height="25" rx="4.5" fill="#fff"/><path d="M10 17.5a4.5 4.5 0 0 1 4.5-4.5h19a4.5 4.5 0 0 1 4.5 4.5V21H10z" fill="#9db7e8"/><path d="M17 10v6M31 10v6" stroke="#fff" stroke-width="2.8" stroke-linecap="round"/><path d="M21 27a3 3 0 1 1 4.2 2.8c-.8.4-1.2 1-1.2 1.8" stroke="#155eef" stroke-width="2.6" fill="none" stroke-linecap="round"/><circle cx="24" cy="35" r="1.6" fill="#155eef"/>',
    // tabs
    'tab-pipeline': T + '<path d="M9 13h30l-10 12v9l-10 5V25z" fill="#fff"/><circle cx="17" cy="17" r="2" fill="#00b5f0"/><circle cx="24" cy="17" r="2" fill="#37ca37"/><circle cx="31" cy="17" r="2" fill="#00b5f0"/><path d="M22 28h4" stroke="#155eef" stroke-width="2.4" stroke-linecap="round"/>',
    'tab-follow': T + '<path d="M24 10a9 9 0 0 1 9 9v6l3 5H12l3-5v-6a9 9 0 0 1 9-9z" fill="#fff"/><path d="M20.5 33.5a3.5 3.5 0 0 0 7 0" fill="#fff"/><circle cx="35" cy="13" r="6.5" fill="#37ca37" stroke="#fff" stroke-width="1.6"/><path d="M35 10v3.4l2.2 1.4" stroke="#fff" stroke-width="2" fill="none" stroke-linecap="round"/>',
    'tab-all': T + '<circle cx="19" cy="18" r="5.5" fill="#fff"/><path d="M9 36c0-6 4.5-10 10-10s10 4 10 10z" fill="#fff"/><circle cx="32" cy="17" r="4.5" fill="#7fe8ff"/><path d="M27.5 26.6c1.3-.7 2.8-1.1 4.5-1.1 4.7 0 8 3.5 8 9.5h-9" fill="#7fe8ff"/>'
  };
  const I = {
    plus: '<path d="M12 5v14M5 12h14" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"/>',
    phone: '<path d="M7.4 3.6c.8-.5 1.9-.3 2.4.6l1.2 2.1c.4.7.2 1.6-.4 2.1l-.9.7c.8 1.6 2 2.8 3.6 3.6l.7-.9c.5-.7 1.4-.9 2.1-.4l2.1 1.2c.9.5 1.1 1.6.6 2.4l-.7 1.1c-.6.9-1.7 1.3-2.7 1-4.9-1.5-8.9-5.5-10.4-10.4-.3-1 .1-2.1 1-2.7z" fill="currentColor"/>',
    left: '<path d="m14.5 5.5-6.5 6.5 6.5 6.5" fill="none" stroke="currentColor" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round"/>',
    right: '<path d="m9.5 5.5 6.5 6.5-6.5 6.5" fill="none" stroke="currentColor" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round"/>',
    search: '<circle cx="10.5" cy="10.5" r="6" fill="none" stroke="currentColor" stroke-width="2.4"/><path d="m15 15 5 5" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/>',
    close: '<path d="m6.5 6.5 11 11M17.5 6.5l-11 11" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"/>',
    download: '<path d="M12 4v11m0 0-4.5-4.5M12 15l4.5-4.5" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/><path d="M5 19.5h14" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"/>'
  };
  const defs = '<defs><clipPath id="crmClip"><rect width="48" height="48" rx="13"/></clipPath>'
    + '<linearGradient id="crmTile" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#00b5f0"/><stop offset=".3" stop-color="#079ced"/><stop offset=".62" stop-color="#1072ee"/><stop offset="1" stop-color="#155eef"/></linearGradient>'
    + '<linearGradient id="crmHot" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#d4440c"/><stop offset=".45" stop-color="#c4320a"/><stop offset="1" stop-color="#a51a13"/></linearGradient>'
    + '<linearGradient id="crmMute" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#8ea3c7"/><stop offset=".55" stop-color="#6d82a8"/><stop offset="1" stop-color="#55698f"/></linearGradient>'
    + '<radialGradient id="crmSun" cx=".4" cy=".35" r=".7"><stop offset="0" stop-color="#fff3c4"/><stop offset=".45" stop-color="#ffcf4a"/><stop offset="1" stop-color="#f79009"/></radialGradient>'
    + '</defs>';
  const sprite = '<svg class="crm-sprite" aria-hidden="true" focusable="false" width="0" height="0" style="position:absolute">' + defs
    + Object.entries(S).map(([k, v]) => `<symbol id="crm-a-${k}" viewBox="0 0 48 48"><g clip-path="url(#crmClip)">${v}</g></symbol>`).join('')
    + Object.entries(I).map(([k, v]) => `<symbol id="crm-i-${k}" viewBox="0 0 24 24">${v}</symbol>`).join('') + '</svg>';
  const art = (name, cls = '') => S[name] ? `<span class="crm-art ${cls}" aria-hidden="true"><svg viewBox="0 0 48 48" focusable="false"><use href="#crm-a-${name}"/></svg></span>` : '';
  const icon = name => I[name] ? `<svg class="crm-ico" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><use href="#crm-i-${name}"/></svg>` : '';
  // Hero scene: three layers that move at different speeds (parallax). Purely decorative.
  const hero = '<svg class="crm-scene" viewBox="0 0 400 140" preserveAspectRatio="xMidYMax slice" aria-hidden="true" focusable="false">'
    + '<defs><linearGradient id="crmSky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#050505"/><stop offset=".45" stop-color="#06121f"/><stop offset=".8" stop-color="#0b2a49"/><stop offset="1" stop-color="#103a5c"/></linearGradient>'
    + '<radialGradient id="crmGlow" cx=".85" cy=".1" r=".6"><stop offset="0" stop-color="#00c8ff" stop-opacity=".55"/><stop offset=".4" stop-color="#00c8ff" stop-opacity=".18"/><stop offset="1" stop-color="#00c8ff" stop-opacity="0"/></radialGradient></defs>'
    + '<rect width="400" height="140" fill="url(#crmSky)"/>'
    + '<g class="crm-l1"><rect width="400" height="140" fill="url(#crmGlow)"/><circle cx="60" cy="22" r="1.2" fill="#9fe9ff"/><circle cx="130" cy="14" r="1" fill="#9fe9ff"/><circle cx="220" cy="30" r="1.1" fill="#9fe9ff"/><circle cx="300" cy="18" r=".9" fill="#9fe9ff"/><circle cx="355" cy="52" r="10" fill="url(#crmSun)" opacity=".9"/></g>'
    + '<g class="crm-l2"><path d="M0 104c40-14 80-18 120-10s86 6 130-6 100-12 150 2v50H0z" fill="#0c2340"/>'
    + '<path d="M40 100v-16l14-10 14 10v16zM150 98v-14l12-9 12 9v14zM262 96v-15l13-10 13 10v15z" fill="#12385e"/></g>'
    + '<g class="crm-l3"><path d="M0 120c60-12 130-14 200-6s140 6 200-4v30H0z" fill="#153f68"/>'
    + '<g><path d="M88 118V96l22-16 22 16v22z" fill="#1c4f80"/><path d="m94 95 16-11 16 11z" fill="#0b2a6b" stroke="#7fdcff" stroke-width="1"/><path d="M101 89.5h18M110 84v11" stroke="#7fdcff" stroke-width=".9"/><rect x="104" y="104" width="7" height="8" rx="1" fill="#ffd27a"/></g>'
    + '<g><path d="M270 120V100l18-13 18 13v20z" fill="#1c4f80"/><path d="m275 99 13-9 13 9z" fill="#0b2a6b" stroke="#7fdcff" stroke-width="1"/><rect x="284" y="107" width="6" height="7" rx="1" fill="#ffd27a"/></g></g>'
    + '<path d="M0 132c90-14 170-16 250-8s110 6 150 0v16H0z" fill="#f4f6f9"/></svg>';
  globalThis.PowerUpCRMArt = { sprite, art, icon, hero };
})();
