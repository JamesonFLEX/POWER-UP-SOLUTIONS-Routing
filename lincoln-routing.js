(() => {
  'use strict';
  const isoDate = value => {
    if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return '';
    const t = new Date(value + 'T00:00:00Z');
    return Number.isFinite(t.getTime()) && t.toISOString().slice(0, 10) === value ? value : '';
  };
  const safeHttps = value => {
    if (typeof value !== 'string') return '';
    try {
      const url = new URL(value);
      return url.protocol === 'https:' && !url.username && !url.password ? url.href : '';
    } catch { return ''; }
  };
  const officialLincolnUrl = value => {
    const valid = safeHttps(value);
    if (!valid) return '';
    const url = new URL(valid);
    if (/^(www\.)?lincolnca\.gov$/i.test(url.hostname) ||
        (/\.accela\.com$/i.test(url.hostname) && /\/lincolnca(?:\/|$)/i.test(url.pathname))) return valid;
    return '';
  };
  const clean = (value, cap = 400) => typeof value === 'string' ? value.replace(/[\u0000-\u001f\u007f]/g,' ').trim().slice(0,cap) : '';
  const finite = value => {
    if (value === null || value === undefined || value === '' || typeof value === 'boolean') return null;
    const n = Number(value);
    return Number.isFinite(n) ? n : null;
  };
  const positive = value => {
    const n = finite(value);
    return n !== null && n > 0 ? n : null;
  };
  const addressKey = address => address.toLowerCase().replace(/[.,]/g,'').replace(/\s+/g,' ').trim()
    .replace(/\b(street|road|avenue|court|drive|lane|circle|way|place|terrace|boulevard|parkway)$/,m => ({street:'st',road:'rd',avenue:'ave',court:'ct',drive:'dr',lane:'ln',circle:'cir',way:'way',place:'pl',terrace:'ter',boulevard:'blvd',parkway:'pkwy'})[m]);
  function permitFor(home, permitSource) {
    const source = officialLincolnUrl(home.permit_source_url);
    const note = clean(home.permit_source_note);
    const checked = isoDate(home.permit_checked);
    const raw = Array.isArray(home.permit_records) ? home.permit_records : [];
    const records = raw.filter(r => r && clean(r.permit_number,100)).map(r => ({
      permit_number: clean(r.permit_number,100),
      type: clean(r.type,100),
      subtype: clean(r.subtype,120),
      applied: isoDate(r.applied),
      record_date: isoDate(r.record_date),
      status: clean(r.status,100),
      url: officialLincolnUrl(r.url)
    }));
    const checkedOfficial = home.permit_verified === true && !!source && !!checked;
    // Permit records support a permit alert, not a claim that panels were installed.
    const found = checkedOfficial && home.permit_status === 'found' && records.length > 0;
    // A blank portal response, incomplete window or address mismatch cannot be a negative.
    const none = checkedOfficial && home.permit_status === 'none' && raw.length === 0 &&
      home.permit_lookup_complete === true && !!note;
    return {
      permit_status: found ? 'found' : none ? 'none' : 'review',
      permit_checked: found || none ? checked : '',
      permit_records: found ? records : [],
      permit_source_url: source || officialLincolnUrl(permitSource),
      permit_source_note: note || (found ? 'Official City of Lincoln solar permit record matched.' :
        'No verified result from a complete City of Lincoln solar-permit lookup. Presence or absence is unknown.')
    };
  }
  function normHome(home,data) {
    if (!home || typeof home !== 'object') return null;
    const address = clean(home.address,180), zip = String(home.zip ?? '').trim(), sold = isoDate(home.sold);
    const city = clean(home.city,30).toLowerCase(), type = clean(home.property_type,120);
    const source = safeHttps(home.sale_source_url || home.saleSourceUrl);
    if (!address || !/^\d{5}$/.test(zip) || !sold || sold < data.windowStart || sold > data.windowEnd ||
        city !== 'lincoln' || home.city_boundary_verified !== true || !source ||
        /\b(condo(?:minium)?s?|apartment|duplex|triplex|multi[ -]?family|timeshare|vacant land|townhouse|townhome|manufactured|mobile home)\b/i.test(type)) return null;
    let lat = finite(home.latitude), lon = finite(home.longitude);
    // A coarse guard rejects swapped or clearly out-of-area coordinates; it is NOT a city-boundary check.
    if (lat === null || lon === null || lat < 38.71 || lat > 39.14 || lon < -121.57 || lon > -120.95) lat = lon = null;
    const status = permitFor(home, data.permitSource);
    return {
      city:'Lincoln', market:'lincoln', address, zip, sold,
      record_key:'lincoln|'+addressKey(address)+'|'+zip,
      price:positive(home.price), latitude:lat, longitude:lon,
      apn:clean(home.apn,50), property_type:type || 'Detached home (sale source)',
      characteristics_source:clean(home.characteristics_source),
      bedrooms:finite(home.bedrooms), bathrooms:finite(home.bathrooms),
      year_built:positive(home.year_built), living_sqft:positive(home.living_sqft), lot_sqft:positive(home.lot_sqft),
      official_match:home.official_match===true, solar_eligible:home.solar_eligible!==false,
      sale_source_url:source, sale_secondary_url:safeHttps(home.sale_secondary_url), sale_source_note:clean(home.sale_source_note),
      city_boundary_verified:true, ...status
    };
  }
  function linearMiles(a,b) {
    const dlat = (a.latitude-b.latitude)*69;
    const dlon = (a.longitude-b.longitude)*69*Math.cos((a.latitude+b.latitude)*Math.PI/360);
    return Math.hypot(dlat,dlon);
  }
  function compactRoutes(stops) {
    const noCoords=stops.filter(s=>s.latitude===null).sort((a,b)=>a.address.localeCompare(b.address));
    const streets=new Map(), clusters=[], routes=[];
    for (const s of stops.filter(s=>s.latitude!==null)) {
      const addr=addressKey(s.address), m=addr.match(/^(\d+)\s+(.+)$/);
      const key=m?m[2]:addr, list=streets.get(key)||[];
      list.push({stop:s,num:m?+m[1]:0});streets.set(key,list);
    }
    for (const list of streets.values()) {
      list.sort((a,b)=>a.num-b.num||a.stop.address.localeCompare(b.stop.address));
      let cur=[];
      for (const entry of list) {
        const prev=cur.at(-1);
        if (prev&&(cur.length>=20||entry.num-prev.num>84||linearMiles(prev.stop,entry.stop)>0.18)) {
          clusters.push(cur.map(x=>x.stop));cur=[];
        }
        cur.push(entry);
      }
      if(cur.length)clusters.push(cur.map(x=>x.stop));
    }
    clusters.sort((a,b)=>b[0].latitude-a[0].latitude||a[0].longitude-b[0].longitude||a[0].address.localeCompare(b[0].address));
    const make=(items,manual)=>({day:routes.length+1,market:'lincoln',stops:items,parts:[],manual,
      start_note:manual?'Addresses without verified route coordinates':'Nearby same-street stops stay together when possible; Google Maps supplies actual driving directions'});
    while(clusters.length) {
      const block=clusters.shift();
      while(clusters.length&&block.length<20) {
        const last=block.at(-1);
        let best=-1,closest=Infinity,reverse=false;
        for(let i=0;i<clusters.length;i++){
          const next=clusters[i];
          if(next.length+block.length>20)continue;
          const near=linearMiles(last,next[0]),far=linearMiles(last,next.at(-1));
          if(Math.min(near,far)<closest){best=i;closest=Math.min(near,far);reverse=far<near;}
        }
        if(best<0||closest>2.5)break;
        const next=clusters.splice(best,1)[0];
        block.push(...(reverse?next.reverse():next));
      }
      routes.push(make(block,false));
    }
    for(let i=0;i<noCoords.length;i+=20)routes.push(make(noCoords.slice(i,i+20),true));
    return routes;
  }
  function prepare(input) {
    const real=input&&typeof input==='object'?input:{};
    const data={
      windowStart:isoDate(real.windowStart),
      windowEnd:isoDate(real.windowEnd),
      coverage:clean(real.coverage,2000),
      permitSource:officialLincolnUrl(real.permitSource) || 'https://aca-prod.accela.com/lincolnca/default.aspx'
    };
    const rows=Array.isArray(real.homes)?real.homes:[];
    const unique=new Map();
    let excluded=0, duplicates=0;
    if (data.windowStart && data.windowEnd && data.windowStart<=data.windowEnd) {
      for(const row of rows){
        const item=normHome(row,data);
        if(!item){excluded++;continue;}
        const old=unique.get(item.record_key);
        if(old)duplicates++;
        if(!old||item.sold>old.sold||(item.sold===old.sold&&old.permit_status==='review'&&item.permit_status==='found'))unique.set(item.record_key,item);
      }
    } else { excluded=rows.length; }
    const homes=[...unique.values()], routes=compactRoutes(homes);
    const totals={found:0,none:0,review:0,unmapped:0};
    for(const h of homes){totals[h.permit_status]++; if(h.latitude===null)totals.unmapped++;}
    return {...data,homes,routes,excluded,duplicates,totals};
  }
  globalThis.LincolnRouting={prepare,officialLincolnUrl,safeHttps};
})();
