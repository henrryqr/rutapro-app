(() => {
  'use strict';

  // ---------------------------------------------------------------------------
  // 1. PUNTOS INICIALES EN PUNO Y PERFILES DE VEHÍCULO
  // ---------------------------------------------------------------------------
  const DEFAULT_START = {
    id: 'IN',
    name: 'Punto de partida',
    address: 'Plaza de Armas de Puno (Jr. Lima / Jr. Puno)',
    lat: -15.84065,
    lng: -70.02793,
  };

  const PUNO_PLACES = [
    { name: 'Cafetería Pino',       address: 'Parque Pino (Jr. Lima Cdra. 6)',        lat: -15.83777, lng: -70.02802 },
    { name: 'Encomiendas Sur',      address: 'Terminal Terrestre Puno (Av. Bolívar)', lat: -15.84363, lng: -70.01699 },
    { name: 'Librería Altiplano',   address: 'UNA Puno (Av. Floral - Puerta Ppal.)',  lat: -15.82560, lng: -70.01680 },
    { name: 'Ferretería Laykakota', address: 'Mercado Laykakota (Av. El Ejército)',   lat: -15.84638, lng: -70.02071 },
    { name: 'Panadería Deustua',    address: 'Arco Deustua (Jr. Independencia)',      lat: -15.83459, lng: -70.02897 },
    { name: 'Farmacia Regional',    address: 'Hospital Núñez Butrón (Av. El Sol)',    lat: -15.84261, lng: -70.02191 },
    { name: 'Bodega Bellavista',    address: 'Mercado Bellavista (Jr. Lampa)',        lat: -15.83353, lng: -70.02334 },
    { name: 'Minimarket Incas',     address: 'Plaza Vea Puno (Av. Los Incas)',        lat: -15.83667, lng: -70.02547 },
    { name: 'Botica Central',       address: 'Mercado Central (Jr. Moquegua)',        lat: -15.83752, lng: -70.02661 },
    { name: 'Pollería El Estadio',  address: 'Estadio Torres Belón (Av. Bolívar)',    lat: -15.83691, lng: -70.02203 },
    { name: 'Restaurante Centro',   address: 'Jr. Deustua Cdra. 4 (Centro)',          lat: -15.83960, lng: -70.02940 },
    { name: 'Tienda La Torre',      address: 'Av. La Torre Cdra. 5 (Estación)',       lat: -15.83580, lng: -70.02680 },
    { name: 'Oficina El Sol',       address: 'Av. El Sol Cdra. 8 (Barrio Victoria)',  lat: -15.84140, lng: -70.02450 },
    { name: 'Bazar San Antonio',    address: 'Jr. Arequipa Cdra. 7 (San Antonio)',    lat: -15.84320, lng: -70.02620 },
    { name: 'Distribuidora Floral', address: 'Av. Floral Cdra. 4 (Bellavista)',       lat: -15.83050, lng: -70.02040 },
    { name: 'Veterinaria Porteño',  address: 'Jr. Tacna Cdra. 4 (Barrio Porteño)',    lat: -15.84420, lng: -70.02410 },
  ];

  const VEHICLE_PRESETS = {
    moto: { fuelRate: 0.035, speedKmh: 30 },
    auto: { fuelRate: 0.10,  speedKmh: 26 },
    van:  { fuelRate: 0.14,  speedKmh: 24 },
  };

  const MAP_STYLES = {
    liberty:  'https://tiles.openfreemap.org/styles/liberty',
    positron: 'https://tiles.openfreemap.org/styles/positron',
    dark:     'https://tiles.openfreemap.org/styles/dark',
  };

  const MAP_ATTRIBUTION =
    '&copy; <a href="https://openfreemap.org">OpenFreeMap</a> &copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>';

  const STORAGE_KEY = 'rutapro_user_state_v1';

  // ---------------------------------------------------------------------------
  // 2. ESTADO DE LA APLICACIÓN
  // ---------------------------------------------------------------------------
  const state = {
    start: { ...DEFAULT_START },
    orders: [],
    activeTab: 'best',      // 'best' | 'orders' | 'dispatch'
    selectedRoute: 'best',  // 'best' | 'fast' | 'orig'
    inspectingOrderIdx: -1,
    selectedAltIdx: 0,
    pickTarget: null,       // null | 'start' | 0..7
    returnToStart: true,
    compareFast: false,
    vehicle: 'moto',
    params: {
      currency: 'S/',
      fuelPrice: 4.80,
      fuelRate: 0.035,
      speedKmh: 30,
      serviceMin: 3,
      blockMeters: 120,
      maxShiftMin: 90,
    },
    distMatrixMeters: [],
    startToOrderRoutes: [],
    activeRouteGeo: null,
    fastRouteGeo: null,
    computedOrders: {
      orig: [1, 2, 3, 4, 5, 6, 7, 8],
      fast: [],
      best: [],
    },
    map: null,
    glLayer: null,
    markers: [],
    polylines: [],
    traversedLine: null,
    vehicleMarker: null,
    sim: {
      status: 'idle', // 'idle' | 'running' | 'paused'
      coords: [],
      cumMeters: [],
      totalMeters: 0,
      traveledMeters: 0,
      speedMult: 5,
      rafId: null,
      lastTs: 0,
    },
    requestSeq: 0,
    lastReverseTs: 0,
    searchAbort: null,
    searchTimer: null,
  };

  // ---------------------------------------------------------------------------
  // 3. UTILIDADES Y PERSISTENCIA LOCAL
  // ---------------------------------------------------------------------------
  function shuffle(arr) {
    const a = arr.slice();
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  }

  function saveStateLocally() {
    try {
      localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({
          start: state.start,
          orders: state.orders,
          vehicle: state.vehicle,
          returnToStart: state.returnToStart,
          params: state.params,
        })
      );
    } catch (_) {
      // Ignora si el navegador bloquea almacenamiento local
    }
  }

  function loadSavedState() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return false;
      const saved = JSON.parse(raw);
      if (!saved || !saved.start || !Array.isArray(saved.orders) || saved.orders.length !== 8) return false;
      state.start = saved.start;
      state.orders = saved.orders;
      if (saved.vehicle && VEHICLE_PRESETS[saved.vehicle]) state.vehicle = saved.vehicle;
      if (typeof saved.returnToStart === 'boolean') state.returnToStart = saved.returnToStart;
      if (saved.params) state.params = { ...state.params, ...saved.params };
      return true;
    } catch (_) {
      return false;
    }
  }

  function applyInputsFromState() {
    document.getElementById('chkReturnStart').checked = state.returnToStart;
    document.getElementById('inpCurrency').value = state.params.currency;
    document.getElementById('inpFuelPrice').value = state.params.fuelPrice;
    document.getElementById('inpFuelRate').value = state.params.fuelRate;
    document.getElementById('inpSpeed').value = state.params.speedKmh;
    document.getElementById('inpServiceMin').value = state.params.serviceMin;
    document.getElementById('inpMaxMin').value = state.params.maxShiftMin;
    document.querySelectorAll('.veh-btn').forEach(b => {
      b.classList.toggle('active', b.dataset.vehicle === state.vehicle);
    });
  }

  function haversineMeters(a, b) {
    const R = 6371000;
    const toRad = d => (d * Math.PI) / 180;
    const dLat = toRad(b[0] - a[0]);
    const dLng = toRad(b[1] - a[1]);
    const lat1 = toRad(a[0]);
    const lat2 = toRad(b[0]);
    const h = Math.sin(dLat / 2) ** 2 + Math.cos(lat1) * Math.cos(lat2) * Math.sin(dLng / 2) ** 2;
    return 2 * R * Math.asin(Math.sqrt(h));
  }

  function bearingDeg(a, b) {
    const toRad = d => (d * Math.PI) / 180;
    const toDeg = r => (r * 180) / Math.PI;
    const lat1 = toRad(a[0]);
    const lat2 = toRad(b[0]);
    const dLng = toRad(b[1] - a[1]);
    const y = Math.sin(dLng) * Math.cos(lat2);
    const x = Math.cos(lat1) * Math.sin(lat2) - Math.sin(lat1) * Math.cos(lat2) * Math.cos(dLng);
    return (toDeg(Math.atan2(y, x)) + 360) % 360;
  }

  function estimateStreetMeters(a, b) {
    const latM = Math.abs(a.lat - b.lat) * 111320;
    const avgLat = ((a.lat + b.lat) / 2) * (Math.PI / 180);
    const lngM = Math.abs(a.lng - b.lng) * 111320 * Math.cos(avgLat);
    return Math.round(latM + lngM);
  }

  function metersToMetrics(meters, stops = 0) {
    const km = meters / 1000;
    const blocks = Math.max(1, Math.round(meters / state.params.blockMeters));
    const fuelL = km * state.params.fuelRate;
    const fuelCost = fuelL * state.params.fuelPrice;
    const driveMin = (km / state.params.speedKmh) * 60;
    const totalMin = driveMin + stops * state.params.serviceMin;
    return { meters, km, blocks, fuelL, fuelCost, driveMin, totalMin };
  }

  function formatMoney(v) {
    return `${state.params.currency} ${v.toFixed(2)}`;
  }

  function buildGoogleMapsUrl(pts) {
    if (pts.length < 2) return '#';
    const origin = `${pts[0].lat.toFixed(6)},${pts[0].lng.toFixed(6)}`;
    const dest = `${pts[pts.length - 1].lat.toFixed(6)},${pts[pts.length - 1].lng.toFixed(6)}`;
    const waypoints = pts.slice(1, -1).map(p => `${p.lat.toFixed(6)},${p.lng.toFixed(6)}`).join('|');
    let url = `https://www.google.com/maps/dir/?api=1&origin=${encodeURIComponent(origin)}&destination=${encodeURIComponent(dest)}&travelmode=driving`;
    if (waypoints) url += `&waypoints=${encodeURIComponent(waypoints)}`;
    return url;
  }

  function showToast(msg, type = 'info', ms = 3800) {
    const wrap = document.getElementById('toastContainer');
    const div = document.createElement('div');
    div.className = `toast toast-${type}`;
    div.textContent = msg;
    wrap.appendChild(div);
    setTimeout(() => { if (div.parentNode) div.remove(); }, ms);
  }

  function setLoading(show, text = 'Calculando…') {
    const chip = document.getElementById('loadingChip');
    chip.textContent = text;
    chip.classList.toggle('hidden', !show);
  }

  // ---------------------------------------------------------------------------
  // 4. SERVICIOS DE CALLES Y BÚSQUEDA DE DIRECCIONES
  // ---------------------------------------------------------------------------
  async function fetchJsonSafe(url, { signal, timeoutMs = 9000 } = {}) {
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), timeoutMs);
    const onAbort = () => ctrl.abort();
    if (signal) {
      if (signal.aborted) { clearTimeout(timer); throw new DOMException('Aborted', 'AbortError'); }
      signal.addEventListener('abort', onAbort, { once: true });
    }
    try {
      const resp = await fetch(url, { signal: ctrl.signal, headers: { Accept: 'application/json' } });
      if (!resp.ok) throw new Error(`HTTP_${resp.status}`);
      return await resp.json();
    } finally {
      clearTimeout(timer);
      if (signal) signal.removeEventListener('abort', onAbort);
    }
  }

  async function fetchDistanceMatrix() {
    const pts = [state.start, ...state.orders];
    const n = pts.length;
    try {
      const coords = pts.map(p => `${p.lng.toFixed(6)},${p.lat.toFixed(6)}`).join(';');
      const data = await fetchJsonSafe(
        `https://router.project-osrm.org/table/v1/driving/${coords}?annotations=distance`
      );
      if (data.code === 'Ok' && Array.isArray(data.distances)) {
        return data.distances.map((row, i) =>
          row.map((val, j) => {
            if (i === j) return 0;
            return typeof val === 'number' && val > 0 ? Math.round(val) : estimateStreetMeters(pts[i], pts[j]);
          })
        );
      }
    } catch (_) {
      showToast('Sin conexión al mapa de calles: usando distancia aproximada por cuadras.', 'warn');
    }
    return Array.from({ length: n }, (_, i) =>
      Array.from({ length: n }, (_, j) => (i === j ? 0 : estimateStreetMeters(pts[i], pts[j])))
    );
  }

  function extractStreetSummary(leg) {
    if (!leg || !Array.isArray(leg.steps)) return 'Recorrido urbano';
    const names = [];
    for (const st of leg.steps) {
      const nm = (st.name || '').trim();
      if (nm && names[names.length - 1] !== nm) names.push(nm);
    }
    return names.length ? names.slice(0, 4).join(' → ') : 'Recorrido urbano';
  }

  async function fetchAlternativeRoutesToOrder(order) {
    const colors = ['#10b981', '#f59e0b', '#a78bfa'];
    const labels = ['Ruta más corta', 'Ruta alterna 1', 'Ruta alterna 2'];
    try {
      const url = `https://router.project-osrm.org/route/v1/driving/${state.start.lng.toFixed(6)},${state.start.lat.toFixed(6)};${order.lng.toFixed(6)},${order.lat.toFixed(6)}?overview=full&geometries=geojson&alternatives=3&steps=true`;
      const data = await fetchJsonSafe(url);
      if (data.code === 'Ok' && Array.isArray(data.routes) && data.routes.length) {
        return data.routes
          .slice(0, 3)
          .map(rt => ({
            meters: Math.round(rt.distance),
            summary: extractStreetSummary(rt.legs[0]),
            coords: rt.geometry.coordinates.map(([lng, lat]) => [lat, lng]),
          }))
          .sort((a, b) => a.meters - b.meters)
          .map((item, idx) => ({ ...item, tag: labels[idx] || `Alternativa ${idx + 1}`, color: colors[idx] || '#38bdf8' }));
      }
    } catch (_) {
      // fallback abajo
    }
    return [{
      tag: labels[0],
      color: colors[0],
      meters: estimateStreetMeters(state.start, order),
      summary: `Vía directa hacia ${order.address}`,
      coords: [[state.start.lat, state.start.lng], [state.start.lat, order.lng], [order.lat, order.lng]],
    }];
  }

  function extractLegCoords(leg, fromPt, toPt) {
    const coords = [];
    if (leg && Array.isArray(leg.steps)) {
      for (const st of leg.steps) {
        const pts = st?.geometry?.coordinates;
        if (!Array.isArray(pts)) continue;
        for (const pair of pts) {
          const lat = pair[1];
          const lng = pair[0];
          const prev = coords[coords.length - 1];
          if (!prev || prev[0] !== lat || prev[1] !== lng) {
            coords.push([lat, lng]);
          }
        }
      }
    }
    if (coords.length >= 2) return coords;
    return [[fromPt.lat, fromPt.lng], [toPt.lat, toPt.lng]];
  }

  async function fetchFullRouteGeometry(orderIndices) {
    const allPts = [state.start, ...state.orders];
    const seq = state.returnToStart ? [0, ...orderIndices, 0] : [0, ...orderIndices];
    const seqPts = seq.map(i => allPts[i]);

    try {
      const coordStr = seqPts.map(p => `${p.lng.toFixed(6)},${p.lat.toFixed(6)}`).join(';');
      const data = await fetchJsonSafe(
        `https://router.project-osrm.org/route/v1/driving/${coordStr}?overview=full&geometries=geojson&steps=true`
      );
      if (data.code === 'Ok' && data.routes?.[0]) {
        const rt = data.routes[0];
        return {
          coords: rt.geometry.coordinates.map(([lng, lat]) => [lat, lng]),
          legs: rt.legs.map((leg, idx) => ({
            fromIdx: seq[idx],
            toIdx: seq[idx + 1],
            meters: Math.round(leg.distance),
            summary: extractStreetSummary(leg),
            coords: extractLegCoords(leg, seqPts[idx], seqPts[idx + 1]),
          })),
        };
      }
    } catch (_) {
      // fallback abajo
    }

    const legs = [];
    for (let i = 0; i < seq.length - 1; i++) {
      legs.push({
        fromIdx: seq[i],
        toIdx: seq[i + 1],
        meters: state.distMatrixMeters[seq[i]][seq[i + 1]],
        summary: `${seqPts[i].address} → ${seqPts[i + 1].address}`,
        coords: [[seqPts[i].lat, seqPts[i].lng], [seqPts[i + 1].lat, seqPts[i + 1].lng]],
      });
    }
    return { coords: seqPts.map(p => [p.lat, p.lng]), legs };
  }

  async function searchAddresses(query, signal) {
    const center = state.map ? state.map.getCenter() : { lat: state.start.lat, lng: state.start.lng };
    const params = new URLSearchParams({
      q: query,
      limit: '6',
      lat: center.lat.toFixed(5),
      lon: center.lng.toFixed(5),
    });
    const data = await fetchJsonSafe(`https://photon.komoot.io/api/?${params.toString()}`, { signal });
    if (!data || !Array.isArray(data.features)) return [];
    return data.features.map(f => {
      const p = f.properties || {};
      const [lng, lat] = f.geometry.coordinates;
      const main = [p.name, p.street && p.street !== p.name ? `${p.street}${p.housenumber ? ' ' + p.housenumber : ''}` : null]
        .filter(Boolean)
        .join(', ') || p.city || 'Dirección';
      const sub = [p.district || p.suburb, p.city || p.town, p.country].filter(Boolean).join(', ');
      return { lat, lng, title: main, sub, label: sub ? `${main}, ${sub}` : main };
    });
  }

  async function reverseAddress(lat, lng) {
    const now = Date.now();
    const wait = Math.max(0, 1150 - (now - state.lastReverseTs));
    if (wait > 0) await new Promise(r => setTimeout(r, wait));
    state.lastReverseTs = Date.now();

    const params = new URLSearchParams({
      format: 'jsonv2',
      lat: lat.toFixed(6),
      lon: lng.toFixed(6),
      zoom: '18',
      addressdetails: '1',
      'accept-language': 'es',
    });
    const data = await fetchJsonSafe(`https://nominatim.openstreetmap.org/reverse?${params.toString()}`);
    const a = data.address || {};
    const road = a.road || a.pedestrian || a.neighbourhood;
    const num = a.house_number ? ` ${a.house_number}` : '';
    const area = a.city_district || a.suburb || a.city || a.town;
    if (road && area) return `${road}${num}, ${area}`;
    if (road) return `${road}${num}`;
    return data.display_name ? data.display_name.split(',').slice(0, 2).join(', ') : `${lat.toFixed(4)}, ${lng.toFixed(4)}`;
  }

  // ---------------------------------------------------------------------------
  // 5. MOTOR INTERNO DE OPTIMIZACIÓN (MISMA LÓGICA DE 3 FASES)
  // ---------------------------------------------------------------------------
  function routeTotalMeters(orderIndices) {
    const dm = state.distMatrixMeters;
    let total = dm[0][orderIndices[0]];
    for (let i = 0; i < orderIndices.length - 1; i++) total += dm[orderIndices[i]][orderIndices[i + 1]];
    if (state.returnToStart) total += dm[orderIndices[orderIndices.length - 1]][0];
    return total;
  }

  function routeObjectiveCost(orderIndices) {
    const m = metersToMetrics(routeTotalMeters(orderIndices), orderIndices.length);
    let cost = m.fuelCost + m.driveMin * 0.25;
    if (m.totalMin > state.params.maxShiftMin) cost += 10000 * (m.totalMin - state.params.maxShiftMin);
    return cost;
  }

  function evaluateSequence(orderIndices) {
    return metersToMetrics(routeTotalMeters(orderIndices), orderIndices.length);
  }

  // Solución inicial rápida (siempre al más cercano)
  function buildFastRoute() {
    const dm = state.distMatrixMeters;
    const remaining = [1, 2, 3, 4, 5, 6, 7, 8];
    const route = [];
    let current = 0;
    while (remaining.length) {
      let bestPos = 0;
      let bestDist = Infinity;
      for (let i = 0; i < remaining.length; i++) {
        if (dm[current][remaining[i]] < bestDist) {
          bestDist = dm[current][remaining[i]];
          bestPos = i;
        }
      }
      current = remaining.splice(bestPos, 1)[0];
      route.push(current);
    }
    return route;
  }

  function createRng(seed) {
    let s = seed >>> 0;
    return () => {
      s = (s + 0x6D2B79F5) >>> 0;
      let t = Math.imul(s ^ (s >>> 15), 1 | s);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function crossoverOrder(p1, p2, rng) {
    const n = p1.length;
    let i = Math.floor(rng() * n);
    let j = Math.floor(rng() * n);
    if (i > j) [i, j] = [j, i];
    const child = new Array(n).fill(null);
    const used = new Set();
    for (let k = i; k <= j; k++) { child[k] = p1[k]; used.add(p1[k]); }
    let pos = (j + 1) % n;
    for (let k = 0; k < n; k++) {
      if (!used.has(p2[k])) { child[pos] = p2[k]; pos = (pos + 1) % n; }
    }
    return child;
  }

  function invertSegment(route, rate, rng) {
    const copy = route.slice();
    if (rng() < rate) {
      let i = Math.floor(rng() * copy.length);
      let j = Math.floor(rng() * copy.length);
      if (i > j) [i, j] = [j, i];
      while (i < j) { [copy[i], copy[j]] = [copy[j], copy[i]]; i++; j--; }
    }
    return copy;
  }

  // Optimización evolutiva sembrada con la solución inicial + variantes
  function buildBestRoute(seedRoute, seed = 42) {
    const rng = createRng(seed);
    const popSize = 90;
    const generations = 180;
    const base = [1, 2, 3, 4, 5, 6, 7, 8];

    let population = [seedRoute.slice()];
    for (let v = 0; v < 12 && population.length < popSize; v++) {
      population.push(invertSegment(seedRoute, 1.0, rng));
    }
    while (population.length < popSize) {
      const ind = base.slice();
      for (let i = ind.length - 1; i > 0; i--) {
        const j = Math.floor(rng() * (i + 1));
        [ind[i], ind[j]] = [ind[j], ind[i]];
      }
      population.push(ind);
    }

    for (let g = 0; g < generations; g++) {
      const scored = population
        .map(ind => ({ ind, c: routeObjectiveCost(ind) }))
        .sort((a, b) => a.c - b.c);

      const nextPop = scored.slice(0, 4).map(s => s.ind.slice());
      while (nextPop.length < popSize) {
        const pick = () => {
          let best = scored[Math.floor(rng() * popSize)];
          for (let t = 0; t < 3; t++) {
            const cand = scored[Math.floor(rng() * popSize)];
            if (cand.c < best.c) best = cand;
          }
          return best.ind;
        };
        nextPop.push(invertSegment(crossoverOrder(pick(), pick(), rng), 0.25, rng));
      }
      population = nextPop;
    }

    return population.reduce((acc, ind) =>
      routeObjectiveCost(ind) < routeObjectiveCost(acc) ? ind : acc
    );
  }

  // ---------------------------------------------------------------------------
  // 6. GENERACIÓN DE EJEMPLO Y ORQUESTACIÓN
  // ---------------------------------------------------------------------------
  function loadDefaultExample(randomize = false) {
    state.start = { ...DEFAULT_START };
    const source = randomize ? shuffle(PUNO_PLACES).slice(0, 8) : PUNO_PLACES.slice(0, 8);
    state.orders = source.map((item, i) => ({
      id: `P${i + 1}`,
      name: item.name,
      address: item.address,
      lat: item.lat,
      lng: item.lng,
      delivered: false,
    }));
    state.inspectingOrderIdx = -1;
    state.startToOrderRoutes = new Array(8).fill(null);
    saveStateLocally();
  }

  function getRouteColor(key = state.selectedRoute) {
    if (key === 'orig') return '#f43f5e';
    if (key === 'fast') return '#f59e0b';
    return '#10b981';
  }

  function getRouteTitle(key = state.selectedRoute) {
    if (key === 'orig') return 'Orden de Llegada';
    if (key === 'fast') return 'Ruta Rápida';
    return 'Mejor Ruta (Recomendada)';
  }

  function getActiveOrder() {
    return state.computedOrders[state.selectedRoute] || state.computedOrders.best;
  }

  function isLegCompleted(leg) {
    if (!leg) return false;
    if (leg.toIdx === 0) return false;
    const ord = state.orders[leg.toIdx - 1];
    return Boolean(ord && ord.delivered);
  }

  function getRemainingRouteSummary() {
    const doneCount = state.orders.filter(o => o.delivered).length;
    const pendingOrders = state.orders.length - doneCount;
    const geo = state.activeRouteGeo;

    if (!geo || !Array.isArray(geo.legs) || !geo.legs.length) {
      const m = evaluateSequence(getActiveOrder());
      return {
        doneCount,
        pendingOrders,
        remainingLegs: [],
        remainingMeters: m.meters,
        remainingKm: m.km,
        remainingBlocks: m.blocks,
        remainingFuelL: m.fuelL,
        remainingFuelCost: m.fuelCost,
        remainingDriveMin: m.driveMin,
        remainingTotalMin: m.totalMin,
      };
    }

    const remainingLegs = geo.legs.filter(leg => !isLegCompleted(leg));
    const remainingMeters = remainingLegs.reduce((sum, leg) => sum + (leg.meters || 0), 0);
    const remainingStops = remainingLegs.filter(leg => leg.toIdx > 0).length;
    const m = metersToMetrics(remainingMeters, remainingStops);

    return {
      doneCount,
      pendingOrders,
      remainingLegs,
      remainingMeters,
      remainingKm: m.km,
      remainingBlocks: remainingMeters > 0 ? m.blocks : 0,
      remainingFuelL: m.fuelL,
      remainingFuelCost: m.fuelCost,
      remainingDriveMin: m.driveMin,
      remainingTotalMin: m.totalMin,
    };
  }

  function getRemainingPolylineCoords() {
    const rem = getRemainingRouteSummary();
    if (!rem.remainingLegs.length) return [];
    const out = [];
    for (const leg of rem.remainingLegs) {
      const pts = leg.coords || [];
      for (const p of pts) {
        const prev = out[out.length - 1];
        if (!prev || prev[0] !== p[0] || prev[1] !== p[1]) out.push(p);
      }
    }
    return out;
  }

  async function recomputeAll(seed = 42, refreshMatrix = true) {
    const seqId = ++state.requestSeq;
    stopSimulation();
    setLoading(true, 'Buscando tu mejor ruta…');

    if (refreshMatrix || !state.distMatrixMeters.length) {
      state.distMatrixMeters = await fetchDistanceMatrix();
      if (seqId !== state.requestSeq) return;
      state.startToOrderRoutes = new Array(state.orders.length).fill(null);
    }

    state.computedOrders.orig = [1, 2, 3, 4, 5, 6, 7, 8];
    state.computedOrders.fast = buildFastRoute();
    state.computedOrders.best = buildBestRoute(state.computedOrders.fast, seed);

    saveStateLocally();
    await refreshActiveGeometry(seqId);
  }

  async function refreshActiveGeometry(seqId = ++state.requestSeq) {
    setLoading(true, 'Trazando recorrido…');

    if (state.inspectingOrderIdx >= 0 && !state.startToOrderRoutes[state.inspectingOrderIdx]) {
      state.startToOrderRoutes[state.inspectingOrderIdx] = await fetchAlternativeRoutesToOrder(
        state.orders[state.inspectingOrderIdx]
      );
      if (seqId !== state.requestSeq) return;
    }

    state.activeRouteGeo = await fetchFullRouteGeometry(getActiveOrder());
    if (seqId !== state.requestSeq) return;

    if (state.compareFast && state.selectedRoute !== 'fast' && state.inspectingOrderIdx < 0) {
      state.fastRouteGeo = await fetchFullRouteGeometry(state.computedOrders.fast);
      if (seqId !== state.requestSeq) return;
    } else {
      state.fastRouteGeo = null;
    }

    setLoading(false);
    renderUI();
    renderMapLayers();
  }

  // ---------------------------------------------------------------------------
  // 7. RENDERIZADO DE INTERFAZ (LENGUAJE CLARO PARA CUALQUIER USUARIO)
  // ---------------------------------------------------------------------------
  function renderUI() {
    const mOrig = evaluateSequence(state.computedOrders.orig);
    const mFast = evaluateSequence(state.computedOrders.fast);
    const mBest = evaluateSequence(state.computedOrders.best);
    const mAct = evaluateSequence(getActiveOrder());

    const fuelSavedMoney = Math.max(0, mOrig.fuelCost - mBest.fuelCost);
    const fuelSavedL = Math.max(0, mOrig.fuelL - mBest.fuelL);
    const timeSavedMin = Math.max(0, mOrig.driveMin - mBest.driveMin);
    const kmSaved = Math.max(0, mOrig.km - mBest.km);
    const savePct = mOrig.meters > 0 ? ((1 - mBest.meters / mOrig.meters) * 100) : 0;
    const vsFastPct = mFast.meters > 0 ? ((1 - mBest.meters / mFast.meters) * 100) : 0;

    document.getElementById('recBadgeShort').textContent = savePct > 0.5 ? `-${savePct.toFixed(0)}% recorrido` : 'Ruta ideal';
    document.getElementById('recTitle').textContent = 'Tu mejor ruta está lista';
    document.getElementById('recSummary').textContent =
      vsFastPct > 0.5
        ? `Recorre ${mBest.km.toFixed(2)} km (${mBest.blocks} cuadras): ahorras ${savePct.toFixed(0)}% frente al orden de llegada y ${vsFastPct.toFixed(0)}% extra frente a la Ruta Rápida.`
        : `Recorre ${mBest.km.toFixed(2)} km (${mBest.blocks} cuadras) y reduce ${savePct.toFixed(0)}% tu recorrido frente al orden de llegada.`;

    document.getElementById('recSaveFuel').textContent = formatMoney(fuelSavedMoney);
    document.getElementById('recSaveLiters').textContent = `${fuelSavedL.toFixed(2)} L menos`;
    document.getElementById('recSaveTime').textContent = `${Math.round(timeSavedMin)} min`;
    document.getElementById('recSaveKm').textContent = `${kmSaved.toFixed(2)} km menos`;
    document.getElementById('recTotalDist').textContent = `${mBest.km.toFixed(2)} km`;
    document.getElementById('recTotalTime').textContent = `${Math.round(mBest.totalMin)} min · ${mBest.blocks} cd`;

    // Estado del viaje (tiempo de jornada y regreso)
    const okTime = mAct.totalMin <= state.params.maxShiftMin + 1e-6;
    const allOk = okTime;

    const statusEl = document.getElementById('tripChecksStatus');
    statusEl.textContent = allOk ? '✓ Todo listo para salir' : '⚠ Revisa tu jornada';
    statusEl.className = allOk ? 'status-ok' : 'status-warn';

    document.getElementById('tripChecksGrid').innerHTML = `
      <div class="check-pill ${okTime ? 'ok' : 'fail'}">
        <span>Tiempo</span><strong>${Math.round(mAct.totalMin)}/${state.params.maxShiftMin} min ${okTime ? '✓' : '✗'}</strong>
      </div>
      <div class="check-pill ok">
        <span>Regreso</span><strong>${state.returnToStart ? 'Al inicio ✓' : 'Solo ida ✓'}</strong>
      </div>
    `;

    // 3 opciones de recorrido en lenguaje sencillo
    const options = [
      {
        key: 'best',
        title: 'Mejor Ruta',
        desc: 'Menor distancia, gasolina y tiempo total',
        dot: 'dot-best',
        m: mBest,
        tag: '★ Recomendada',
        tagCls: 'rc-tag-win',
        isWinner: true,
      },
      {
        key: 'fast',
        title: 'Ruta Rápida',
        desc: 'Va siempre al pedido más cercano disponible',
        dot: 'dot-fast',
        m: mFast,
        tag: mOrig.meters > 0 ? `-${((1 - mFast.meters / mOrig.meters) * 100).toFixed(0)}% km` : 'Alternativa',
        tagCls: 'rc-tag-mid',
        isWinner: false,
      },
      {
        key: 'orig',
        title: 'Orden de Llegada',
        desc: 'Entrega tal como fueron ingresados tus pedidos',
        dot: 'dot-orig',
        m: mOrig,
        tag: 'Sin ordenar',
        tagCls: 'rc-tag-base',
        isWinner: false,
      },
    ];

    const wrap = document.getElementById('routeOptions');
    wrap.innerHTML = '';
    options.forEach(opt => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'route-card'
        + (opt.isWinner ? ' is-winner' : '')
        + (state.selectedRoute === opt.key && state.inspectingOrderIdx < 0 ? ' active' : '');

      btn.innerHTML = `
        <div class="rc-top">
          <div>
            <span class="rc-name"><span class="dot ${opt.dot}"></span>${opt.title}</span>
            <div class="rc-sub">${opt.desc}</div>
          </div>
          <span class="rc-tag ${opt.tagCls}">${opt.tag}</span>
        </div>
        <div class="rc-metrics">
          <div class="rc-stat"><span>Distancia</span><strong>${opt.m.km.toFixed(2)} km</strong></div>
          <div class="rc-stat"><span>Cuadras</span><strong>${opt.m.blocks} cd</strong></div>
          <div class="rc-stat"><span>Gasolina</span><strong>${formatMoney(opt.m.fuelCost)}</strong></div>
          <div class="rc-stat"><span>Tiempo</span><strong>${Math.round(opt.m.totalMin)} min</strong></div>
        </div>
      `;
      btn.addEventListener('click', () => {
        state.selectedRoute = opt.key;
        state.inspectingOrderIdx = -1;
        stopSimulation();
        refreshActiveGeometry();
      });
      wrap.appendChild(btn);
    });

    // Enlaces a Google Maps (solo paradas pendientes si ya hay check-ins)
    const allPts = [state.start, ...state.orders];
    const activeOrder = getActiveOrder();
    const pendingSeq = activeOrder.filter(idx => !state.orders[idx - 1]?.delivered);
    const navOrder = pendingSeq.length ? pendingSeq : activeOrder;
    const seqIdx = state.returnToStart ? [0, ...navOrder, 0] : [0, ...navOrder];
    const mapsUrl = buildGoogleMapsUrl(seqIdx.map(i => allPts[i]));
    document.getElementById('btnOpenGMaps').href = mapsUrl;
    document.getElementById('btnFooterGMaps').href = mapsUrl;

    // HUD del mapa (actualiza en vivo el tiempo y distancia restantes tras cada check-in)
    const hudDot = document.getElementById('hudDot');
    const rem = getRemainingRouteSummary();
    if (state.inspectingOrderIdx >= 0) {
      const ord = state.orders[state.inspectingOrderIdx];
      const alts = state.startToOrderRoutes[state.inspectingOrderIdx] || [];
      const sel = alts[state.selectedAltIdx];
      const mSel = sel ? metersToMetrics(sel.meters, 1) : metersToMetrics(state.distMatrixMeters[0][state.inspectingOrderIdx + 1], 1);
      hudDot.className = 'dot dot-alt';
      document.getElementById('hudRouteName').textContent = `Rutas hacia Pedido ${state.inspectingOrderIdx + 1} (${ord.name})`;
      document.getElementById('hudDist').textContent = `${mSel.km.toFixed(2)} km (${mSel.blocks} cdras)`;
      document.getElementById('hudFuel').textContent = `${mSel.fuelL.toFixed(3)} L (${formatMoney(mSel.fuelCost)})`;
      document.getElementById('hudTime').textContent = `${mSel.driveMin.toFixed(1)} min`;
    } else if (rem.doneCount > 0) {
      hudDot.className = `dot dot-${state.selectedRoute}`;
      document.getElementById('hudRouteName').textContent = `${getRouteTitle()} · ${rem.doneCount}/${state.orders.length}`;
      if (rem.remainingMeters <= 0) {
        document.getElementById('hudDist').textContent = '0.00 km (completado)';
        document.getElementById('hudFuel').textContent = '✓ Todo entregado';
        document.getElementById('hudTime').textContent = '0 min restantes';
      } else {
        document.getElementById('hudDist').textContent = `Quedan ${rem.remainingKm.toFixed(2)} km (${rem.remainingBlocks} cdras)`;
        document.getElementById('hudFuel').textContent = `${rem.remainingFuelL.toFixed(2)} L (${formatMoney(rem.remainingFuelCost)})`;
        document.getElementById('hudTime').textContent = `Quedan ${Math.round(rem.remainingTotalMin)} min`;
      }
    } else {
      hudDot.className = `dot dot-${state.selectedRoute}`;
      document.getElementById('hudRouteName').textContent = getRouteTitle();
      document.getElementById('hudDist').textContent = `${mAct.km.toFixed(2)} km (${mAct.blocks} cdras)`;
      document.getElementById('hudFuel').textContent = `${mAct.fuelL.toFixed(2)} L (${formatMoney(mAct.fuelCost)})`;
      document.getElementById('hudTime').textContent = `${Math.round(mAct.totalMin)} min total`;
    }

    renderOrdersTab(mAct);
    renderDispatchTab();
    renderOrderRoutesOverlay();
  }

  function renderOrdersTab(mAct) {
    document.getElementById('startAddressText').textContent = state.start.address;
    const list = document.getElementById('ordersList');
    list.innerHTML = '';

    const activeOrder = getActiveOrder();
    let sumBlocks = 0;
    let sumMeters = 0;

    state.orders.forEach((ord, idx) => {
      const mFromStart = metersToMetrics(state.distMatrixMeters[0][idx + 1], 1);
      const turn = activeOrder.indexOf(idx + 1) + 1;
      sumBlocks += mFromStart.blocks;
      sumMeters += mFromStart.meters;

      const row = document.createElement('div');
      row.className = 'order-row' + (state.inspectingOrderIdx === idx ? ' selected' : '');

      row.innerHTML = `
        <span class="order-badge">${idx + 1}</span>
        <button type="button" class="order-click" title="Ver rutas posibles desde tu punto de partida">
          <div class="order-title">${ord.name}</div>
          <div class="addr-muted">${ord.address}</div>
        </button>
        <div class="order-dist">
          <span class="pill-cdras">${mFromStart.blocks} cd</span>
          <small>${mFromStart.km.toFixed(2)} km · Parada #${turn}</small>
        </div>
        <button type="button" class="icon-mini" data-pick="${idx}" title="Cambiar ubicación en el mapa">📍</button>
      `;

      row.querySelector('.order-click').addEventListener('click', () => {
        state.inspectingOrderIdx = idx;
        state.selectedAltIdx = 0;
        stopSimulation();
        refreshActiveGeometry();
      });

      row.querySelector('[data-pick]').addEventListener('click', (e) => {
        e.stopPropagation();
        setPickMode(idx);
      });

      list.appendChild(row);
    });

    document.getElementById('ordersSumBar').innerHTML =
      `Uno por uno desde el inicio: <strong>${sumBlocks} cdras</strong> (${(sumMeters / 1000).toFixed(2)} km) · Ruta completa sugerida: <strong>${mAct.blocks} cdras</strong> (${mAct.km.toFixed(2)} km)`;
  }

  function renderOrderRoutesOverlay() {
    const box = document.getElementById('orderRoutesOverlay');
    if (state.inspectingOrderIdx < 0) {
      box.classList.add('hidden');
      return;
    }

    const ord = state.orders[state.inspectingOrderIdx];
    const alts = state.startToOrderRoutes[state.inspectingOrderIdx] || [];
    document.getElementById('oroTitle').textContent = `Rutas posibles hacia ${ord.name}`;
    document.getElementById('oroSubtitle').textContent = `Salida: ${state.start.address}`;
    document.getElementById('oroGMapsLink').href = buildGoogleMapsUrl([state.start, ord]);

    const list = document.getElementById('oroList');
    list.innerHTML = '';
    alts.forEach((alt, i) => {
      const m = metersToMetrics(alt.meters, 1);
      const item = document.createElement('div');
      item.className = 'oro-item' + (i === state.selectedAltIdx ? ' active' : '');
      item.innerHTML = `
        <div class="oro-item-top">
          <span><span class="dot" style="background:${alt.color}; margin-right:6px;"></span>${alt.tag}</span>
          <span>${m.blocks} cdras · ${m.km.toFixed(2)} km · ${formatMoney(m.fuelCost)}</span>
        </div>
        <div class="oro-item-path">${alt.summary}</div>
      `;
      item.addEventListener('click', () => {
        state.selectedAltIdx = i;
        renderUI();
        renderMapLayers();
      });
      list.appendChild(item);
    });
    box.classList.remove('hidden');
  }

  function renderDispatchTab() {
    const rem = getRemainingRouteSummary();
    document.getElementById('dispatchProgressText').textContent = `${rem.doneCount} de ${state.orders.length} entregados`;
    document.getElementById('dispatchProgressFill').style.width = `${(rem.doneCount / state.orders.length) * 100}%`;
    document.getElementById('dispatchRouteTitle').textContent = `Orden · ${getRouteTitle()}`;

    const remTimeEl = document.getElementById('dispatchRemainingTime');
    const remMetaEl = document.getElementById('dispatchRemainingMeta');
    if (rem.pendingOrders === 0 && !state.returnToStart) {
      remTimeEl.textContent = '0 min ✓';
      remMetaEl.textContent = '¡Todas las entregas listas!';
    } else if (rem.pendingOrders === 0 && state.returnToStart) {
      remTimeEl.textContent = `${Math.round(rem.remainingTotalMin)} min`;
      remMetaEl.textContent = `${rem.remainingKm.toFixed(2)} km · Solo regreso`;
    } else {
      remTimeEl.textContent = `${Math.round(rem.remainingTotalMin)} min`;
      remMetaEl.textContent = `${rem.remainingKm.toFixed(2)} km · ${rem.pendingOrders} ${rem.pendingOrders === 1 ? 'pendiente' : 'pendientes'}`;
    }

    const list = document.getElementById('itineraryList');
    list.innerHTML = '';
    const geo = state.activeRouteGeo;
    if (!geo || !geo.legs) return;

    const allPts = [state.start, ...state.orders];
    const now = new Date();
    let accRemMin = 0;

    geo.legs.forEach((leg, idx) => {
      const fromPt = allPts[leg.fromIdx];
      const toPt = allPts[leg.toIdx];
      const isReturn = leg.toIdx === 0;
      const ord = isReturn ? null : state.orders[leg.toIdx - 1];
      const done = Boolean(ord && ord.delivered);
      const m = metersToMetrics(leg.meters, 0);

      let etaStr = '--:--';
      let remMinAtStop = 0;
      if (!done) {
        accRemMin += m.driveMin;
        remMinAtStop = Math.max(1, Math.round(accRemMin));
        const etaDate = new Date(now.getTime() + accRemMin * 60000);
        etaStr = etaDate.toLocaleTimeString('es-PE', { hour: '2-digit', minute: '2-digit', hour12: false });
        if (!isReturn) accRemMin += state.params.serviceMin;
      }

      const card = document.createElement('div');
      card.className = 'itin-card'
        + (isReturn ? ' is-return' : '')
        + (done ? ' is-done' : '');

      const legMapsUrl = buildGoogleMapsUrl([fromPt, toPt]);
      const rightHtml = done
        ? `<span class="itin-done-badge">✓ Entregado</span><br/><span>${m.km.toFixed(2)} km</span>`
        : `<strong>En ~${remMinAtStop} min · ${etaStr}</strong><span>${m.km.toFixed(2)} km (${m.blocks} cd)</span><br/><a href="${legMapsUrl}" target="_blank" rel="noopener noreferrer">Maps ↗</a>`;

      card.innerHTML = `
        ${isReturn ? '<span></span>' : `<input type="checkbox" class="itin-check" ${done ? 'checked' : ''} aria-label="Marcar ${toPt.name} como entregado" />`}
        <span class="itin-step-num">${isReturn ? '↩' : idx + 1}</span>
        <div class="itin-main">
          <div class="itin-title">${isReturn ? 'Regreso al punto de partida' : toPt.name}</div>
          <div class="addr-muted">${toPt.address}</div>
          <div class="itin-streets">↳ ${leg.summary}</div>
        </div>
        <div class="itin-right">
          ${rightHtml}
        </div>
      `;

      if (!isReturn) {
        card.querySelector('.itin-check').addEventListener('change', (e) => {
          ord.delivered = e.target.checked;
          saveStateLocally();
          renderUI();
          renderMapLayers(false);
        });
      }

      list.appendChild(card);
    });

    const finishDate = new Date(now.getTime() + accRemMin * 60000);
    document.getElementById('dispatchEtaFinish').textContent = accRemMin <= 0
      ? '✓ Completado'
      : `Fin est. ${finishDate.toLocaleTimeString('es-PE', { hour: '2-digit', minute: '2-digit', hour12: false })}`;
  }

  // ---------------------------------------------------------------------------
  // 8. MAPA INTERACTIVO
  // ---------------------------------------------------------------------------
  function initMap() {
    const map = L.map('map', { zoomControl: false }).setView([state.start.lat, state.start.lng], 15);
    L.control.zoom({ position: 'bottomright' }).addTo(map);
    state.map = map;
    setMapStyle('liberty');

    map.on('click', (evt) => {
      if (state.pickTarget === null) return;
      const target = state.pickTarget;
      setPickMode(null);
      relocatePoint(target, evt.latlng.lat, evt.latlng.lng);
    });
  }

  function setMapStyle(styleKey = 'liberty') {
    const styleUrl = MAP_STYLES[styleKey] || MAP_STYLES.liberty;
    if (typeof L.maplibreGL === 'function') {
      if (!state.glLayer) {
        state.glLayer = L.maplibreGL({ style: styleUrl, attribution: MAP_ATTRIBUTION }).addTo(state.map);
      } else {
        const glMap = state.glLayer.getMaplibreMap();
        if (glMap) glMap.setStyle(styleUrl);
      }
    } else if (!state.glLayer) {
      state.glLayer = L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
        maxZoom: 19,
        attribution: MAP_ATTRIBUTION,
      }).addTo(state.map);
    }
  }

  function setPickMode(target) {
    state.pickTarget = target;
    document.getElementById('map').classList.toggle('picking-cursor', target !== null);
    const banner = document.getElementById('pickBanner');
    if (target === null) {
      banner.classList.add('hidden');
    } else {
      const label = target === 'start' ? 'tu punto de partida' : state.orders[target].name;
      document.getElementById('pickBannerText').textContent = `Toca cualquier calle del mapa para ubicar ${label}`;
      banner.classList.remove('hidden');
    }
  }

  async function relocatePoint(target, lat, lng, knownAddress = null) {
    const pt = target === 'start' ? state.start : state.orders[target];
    pt.lat = lat;
    pt.lng = lng;
    pt.address = knownAddress || `${lat.toFixed(5)}, ${lng.toFixed(5)}`;

    recomputeAll(42, true);

    if (!knownAddress) {
      try {
        const addr = await reverseAddress(lat, lng);
        if (pt.lat === lat && pt.lng === lng) {
          pt.address = addr;
          saveStateLocally();
          renderUI();
        }
      } catch (_) {
        // Mantiene coordenadas si no hay respuesta
      }
    }
  }

  function clearMapLayers() {
    state.markers.forEach(m => state.map.removeLayer(m));
    state.polylines.forEach(p => state.map.removeLayer(p));
    state.markers = [];
    state.polylines = [];
    if (state.traversedLine) { state.map.removeLayer(state.traversedLine); state.traversedLine = null; }
  }

  function renderMapLayers(shouldFit = true) {
    if (!state.map) return;
    clearMapLayers();

    const activeOrder = getActiveOrder();
    const accent = state.inspectingOrderIdx >= 0 ? '#38bdf8' : getRouteColor();

    if (state.inspectingOrderIdx >= 0) {
      const alts = state.startToOrderRoutes[state.inspectingOrderIdx] || [];
      alts.forEach((alt, i) => {
        if (i === state.selectedAltIdx) return;
        const pl = L.polyline(alt.coords, { color: alt.color, weight: 4, opacity: 0.55, dashArray: '8 7' }).addTo(state.map);
        state.polylines.push(pl);
      });
      const sel = alts[state.selectedAltIdx];
      if (sel) {
        const pl = L.polyline(sel.coords, { color: sel.color, weight: 6, opacity: 0.96 }).addTo(state.map);
        state.polylines.push(pl);
      }
    } else {
      if (state.compareFast && state.fastRouteGeo?.coords?.length) {
        const fastLine = L.polyline(state.fastRouteGeo.coords, {
          color: '#f59e0b',
          weight: 4,
          opacity: 0.65,
          dashArray: '7 7',
        }).addTo(state.map);
        state.polylines.push(fastLine);
      }
      if (state.activeRouteGeo?.legs?.length) {
        const remainingLegs = state.activeRouteGeo.legs.filter(leg => !isLegCompleted(leg));
        remainingLegs.forEach(leg => {
          if (!leg.coords || leg.coords.length < 2) return;
          const halo = L.polyline(leg.coords, { color: '#020617', weight: 9, opacity: 0.35 }).addTo(state.map);
          const mainLine = L.polyline(leg.coords, { color: accent, weight: 5.2, opacity: 0.95 }).addTo(state.map);
          state.polylines.push(halo, mainLine);
        });
      }
    }

    // Pin de partida (arrastrable)
    const startIcon = L.divIcon({
      className: '',
      html: `<div class="pin-marker pin-start">IN</div>`,
      iconSize: [34, 34],
      iconAnchor: [17, 17],
    });
    const startMarker = L.marker([state.start.lat, state.start.lng], { icon: startIcon, draggable: true, zIndexOffset: 300 })
      .bindPopup(`<strong>Punto de partida</strong><br>${state.start.address}`)
      .addTo(state.map);
    startMarker.on('dragend', () => {
      const p = startMarker.getLatLng();
      relocatePoint('start', p.lat, p.lng);
    });
    state.markers.push(startMarker);

    // Pines de los 8 pedidos (arrastrables)
    state.orders.forEach((ord, idx) => {
      const turn = activeOrder.indexOf(idx + 1) + 1;
      const isInspected = state.inspectingOrderIdx === idx;
      const badge = state.inspectingOrderIdx >= 0
        ? ''
        : `<span class="pin-step" style="background:${ord.delivered ? '#34d399' : accent}">${ord.delivered ? '✓' : turn}</span>`;

      const icon = L.divIcon({
        className: '',
        html: `<div class="pin-marker pin-order ${ord.delivered ? 'is-done' : ''}" style="border-color:${isInspected ? '#38bdf8' : accent}">P${idx + 1}${badge}</div>`,
        iconSize: [30, 30],
        iconAnchor: [15, 15],
      });

      const m = L.marker([ord.lat, ord.lng], { icon, draggable: true, zIndexOffset: isInspected ? 260 : 200 })
        .bindPopup(`<strong>${ord.name}</strong><br>${ord.address}<br>Parada #${turn}`)
        .addTo(state.map);
      m.on('dragend', () => {
        const p = m.getLatLng();
        relocatePoint(idx, p.lat, p.lng);
      });
      state.markers.push(m);
    });

    if (shouldFit) {
      const pts = [[state.start.lat, state.start.lng], ...state.orders.map(o => [o.lat, o.lng])];
      state.map.fitBounds(L.latLngBounds(pts).pad(0.15), { animate: false });
    }
  }

  // ---------------------------------------------------------------------------
  // 9. SIMULACIÓN DE VIAJE
  // ---------------------------------------------------------------------------
  function carHtml(deg) {
    return `
      <div class="car-wrap">
        <svg class="car-svg" style="transform: rotate(${deg.toFixed(1)}deg);" width="32" height="32" viewBox="0 0 36 36" fill="none">
          <rect x="9" y="4" width="18" height="28" rx="7" fill="#0f172a" stroke="#38bdf8" stroke-width="2.2"/>
          <rect x="12" y="9" width="12" height="7" rx="2.5" fill="#38bdf8"/>
          <circle cx="13" cy="6.5" r="1.4" fill="#fde047"/>
          <circle cx="23" cy="6.5" r="1.4" fill="#fde047"/>
        </svg>
      </div>
    `;
  }

  function updateVehicle(lat, lng, heading, traversed) {
    if (!state.vehicleMarker) {
      const icon = L.divIcon({ className: '', html: carHtml(heading), iconSize: [36, 36], iconAnchor: [18, 18] });
      state.vehicleMarker = L.marker([lat, lng], { icon, zIndexOffset: 600, interactive: false }).addTo(state.map);
    } else {
      state.vehicleMarker.setLatLng([lat, lng]);
      const svg = state.vehicleMarker.getElement()?.querySelector('.car-svg');
      if (svg) svg.style.transform = `rotate(${heading.toFixed(1)}deg)`;
    }

    if (traversed.length >= 2) {
      if (!state.traversedLine) {
        state.traversedLine = L.polyline(traversed, { color: '#38bdf8', weight: 5.5, opacity: 0.95 }).addTo(state.map);
      } else {
        state.traversedLine.setLatLngs(traversed);
      }
    }
  }

  function stopSimulation() {
    if (state.sim.rafId) cancelAnimationFrame(state.sim.rafId);
    state.sim.status = 'idle';
    state.sim.rafId = null;
    state.sim.traveledMeters = 0;
    if (state.vehicleMarker && state.map) { state.map.removeLayer(state.vehicleMarker); state.vehicleMarker = null; }
    if (state.traversedLine && state.map) { state.map.removeLayer(state.traversedLine); state.traversedLine = null; }
    document.getElementById('simHud').classList.add('hidden');
    document.getElementById('btnSimToggle').textContent = '▶ Simular viaje';
  }

  function startOrToggleSimulation() {
    if (state.sim.status === 'running') {
      if (state.sim.rafId) cancelAnimationFrame(state.sim.rafId);
      state.sim.status = 'paused';
      document.getElementById('btnSimPause').textContent = '▶ Reanudar';
      document.getElementById('btnSimToggle').textContent = '▶ Reanudar viaje';
      document.getElementById('simHudStatus').textContent = 'Simulación en pausa';
      return;
    }

    if (state.sim.status === 'paused') {
      state.sim.status = 'running';
      state.sim.lastTs = performance.now();
      document.getElementById('btnSimPause').textContent = '⏸ Pausar';
      document.getElementById('btnSimToggle').textContent = '⏸ Pausar viaje';
      document.getElementById('simHudStatus').textContent = 'En camino…';
      state.sim.rafId = requestAnimationFrame(simTick);
      return;
    }

    const coords = state.inspectingOrderIdx >= 0
      ? (state.startToOrderRoutes[state.inspectingOrderIdx]?.[state.selectedAltIdx]?.coords || [])
      : (getRemainingPolylineCoords().length >= 2 ? getRemainingPolylineCoords() : (state.activeRouteGeo?.coords || []));

    if (coords.length < 2) return;

    const cum = [0];
    for (let i = 1; i < coords.length; i++) cum.push(cum[i - 1] + haversineMeters(coords[i - 1], coords[i]));
    const totalM = cum[cum.length - 1];
    if (totalM <= 0) return;

    state.sim.coords = coords;
    state.sim.cumMeters = cum;
    state.sim.totalMeters = totalM;
    state.sim.traveledMeters = 0;
    state.sim.status = 'running';
    state.sim.lastTs = performance.now();

    document.getElementById('simHud').classList.remove('hidden');
    document.getElementById('btnSimPause').textContent = '⏸ Pausar';
    document.getElementById('btnSimToggle').textContent = '⏸ Pausar viaje';
    document.getElementById('simHudStatus').textContent = 'En camino…';
    state.sim.rafId = requestAnimationFrame(simTick);
  }

  function simTick(now) {
    if (state.sim.status !== 'running') return;
    const dt = Math.min(0.1, (now - state.sim.lastTs) / 1000);
    state.sim.lastTs = now;

    const baseMetersPerSec = (state.params.speedKmh * 1000) / 3600;
    state.sim.traveledMeters += baseMetersPerSec * state.sim.speedMult * dt;

    const { coords, cumMeters, totalMeters } = state.sim;
    if (state.sim.traveledMeters >= totalMeters) {
      const last = coords[coords.length - 1];
      updateVehicle(last[0], last[1], bearingDeg(coords[coords.length - 2], last), coords);
      document.getElementById('simHudFill').style.width = '100%';
      document.getElementById('simHudStatus').textContent = '✓ Recorrido finalizado';
      document.getElementById('simHudStats').textContent = '0.00 km restantes';
      state.sim.status = 'idle';
      document.getElementById('btnSimPause').textContent = '↻ Repetir';
      document.getElementById('btnSimToggle').textContent = '▶ Simular viaje';
      showToast('Recorrido simulado por completo.', 'ok', 2500);
      return;
    }

    let idx = 0;
    while (idx < cumMeters.length - 2 && cumMeters[idx + 1] < state.sim.traveledMeters) idx++;
    const segLen = Math.max(0.001, cumMeters[idx + 1] - cumMeters[idx]);
    const t = Math.min(1, Math.max(0, (state.sim.traveledMeters - cumMeters[idx]) / segLen));
    const lat = coords[idx][0] + (coords[idx + 1][0] - coords[idx][0]) * t;
    const lng = coords[idx][1] + (coords[idx + 1][1] - coords[idx][1]) * t;
    const heading = bearingDeg(coords[idx], coords[idx + 1]);
    const traversed = coords.slice(0, idx + 1);
    traversed.push([lat, lng]);

    updateVehicle(lat, lng, heading, traversed);

    const pct = (state.sim.traveledMeters / totalMeters) * 100;
    const remKm = Math.max(0, (totalMeters - state.sim.traveledMeters) / 1000);
    const remMin = (remKm / state.params.speedKmh) * 60;
    document.getElementById('simHudFill').style.width = `${pct.toFixed(1)}%`;
    document.getElementById('simHudStats').textContent = `${remKm.toFixed(2)} km restantes · ~${Math.ceil(remMin)} min`;
    state.sim.rafId = requestAnimationFrame(simTick);
  }

  // ---------------------------------------------------------------------------
  // 10. EVENTOS DE USUARIO
  // ---------------------------------------------------------------------------
  document.querySelectorAll('.nav-tab').forEach(tab => {
    tab.addEventListener('click', () => {
      state.activeTab = tab.dataset.tab;
      document.querySelectorAll('.nav-tab').forEach(t => {
        t.classList.toggle('active', t === tab);
        t.setAttribute('aria-selected', t === tab ? 'true' : 'false');
      });
      ['best', 'orders', 'dispatch'].forEach(id => {
        document.getElementById(`tab-${id}`).classList.toggle('hidden', id !== state.activeTab);
      });
    });
  });

  document.querySelectorAll('.veh-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      const key = btn.dataset.vehicle;
      const preset = VEHICLE_PRESETS[key];
      if (!preset) return;
      state.vehicle = key;
      state.params.fuelRate = preset.fuelRate;
      state.params.speedKmh = preset.speedKmh;
      applyInputsFromState();
      saveStateLocally();
      renderUI();
    });
  });

  document.querySelectorAll('.style-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('.style-btn').forEach(b => b.classList.toggle('active', b === btn));
      setMapStyle(btn.dataset.style);
    });
  });

  document.getElementById('chkReturnStart').addEventListener('change', e => {
    state.returnToStart = e.target.checked;
    recomputeAll(42, false);
  });

  document.getElementById('chkCompareFast').addEventListener('change', e => {
    state.compareFast = e.target.checked;
    refreshActiveGeometry();
  });

  document.getElementById('btnRecalc').addEventListener('click', () => {
    recomputeAll(Math.floor(Math.random() * 100000), false);
    showToast('Recorrido actualizado.', 'ok', 2000);
  });

  // Buscador de direcciones con debounce
  const inpSearch = document.getElementById('inpAddressSearch');
  const dropSearch = document.getElementById('searchDropdown');
  inpSearch.addEventListener('input', () => {
    clearTimeout(state.searchTimer);
    const q = inpSearch.value.trim();
    if (q.length < 3) {
      if (state.searchAbort) state.searchAbort.abort();
      dropSearch.classList.add('hidden');
      return;
    }
    state.searchTimer = setTimeout(async () => {
      if (state.searchAbort) state.searchAbort.abort();
      state.searchAbort = new AbortController();
      dropSearch.innerHTML = '<li class="ac-empty">Buscando direcciones…</li>';
      dropSearch.classList.remove('hidden');
      try {
        const items = await searchAddresses(q, state.searchAbort.signal);
        dropSearch.innerHTML = '';
        if (!items.length) {
          dropSearch.innerHTML = '<li class="ac-empty">No se encontraron resultados para esa dirección.</li>';
          return;
        }
        items.forEach(item => {
          const li = document.createElement('li');
          li.className = 'ac-item';
          li.innerHTML = `<span class="ac-title">${item.title}</span><span class="ac-sub">${item.sub}</span>`;
          li.addEventListener('mousedown', (e) => {
            e.preventDefault();
            const rawTarget = document.getElementById('selSearchTarget').value;
            const target = rawTarget === 'start' ? 'start' : parseInt(rawTarget, 10);
            inpSearch.value = '';
            dropSearch.classList.add('hidden');
            relocatePoint(target, item.lat, item.lng, item.label);
            showToast(`Dirección actualizada para ${rawTarget === 'start' ? 'el punto de partida' : `Pedido ${target + 1}`}.`, 'ok', 2400);
          });
          dropSearch.appendChild(li);
        });
      } catch (err) {
        if (err.name !== 'AbortError') {
          dropSearch.classList.add('hidden');
          showToast('No se pudo buscar la dirección. Verifica tu conexión.', 'warn');
        }
      }
    }, 380);
  });
  inpSearch.addEventListener('blur', () => setTimeout(() => dropSearch.classList.add('hidden'), 160));

  document.getElementById('btnMyLocation').addEventListener('click', () => {
    if (!navigator.geolocation) return showToast('Tu dispositivo no permite ubicación automática.', 'warn');
    showToast('Buscando tu ubicación actual…', 'info', 2200);
    navigator.geolocation.getCurrentPosition(
      pos => relocatePoint('start', pos.coords.latitude, pos.coords.longitude),
      () => showToast('No se pudo obtener tu ubicación.', 'warn'),
      { enableHighAccuracy: true, timeout: 8000 }
    );
  });

  document.getElementById('btnPickStart').addEventListener('click', () => setPickMode('start'));
  document.getElementById('btnCancelPick').addEventListener('click', () => setPickMode(null));
  document.getElementById('btnCloseOrderRoutes').addEventListener('click', () => {
    state.inspectingOrderIdx = -1;
    renderUI();
    renderMapLayers();
  });

  document.getElementById('btnNewOrders').addEventListener('click', () => {
    loadDefaultExample(true);
    recomputeAll(Math.floor(Math.random() * 100000), true);
  });

  document.getElementById('btnResetChecks').addEventListener('click', () => {
    state.orders.forEach(o => { o.delivered = false; });
    saveStateLocally();
    renderUI();
    renderMapLayers(false);
  });

  document.getElementById('btnCopySummary').addEventListener('click', async () => {
    const mAct = evaluateSequence(getActiveOrder());
    const allPts = [state.start, ...state.orders];
    const seq = state.returnToStart ? [0, ...getActiveOrder(), 0] : [0, ...getActiveOrder()];
    const lines = [
      `RutaPro — ${getRouteTitle()}`,
      `Distancia: ${mAct.km.toFixed(2)} km (${mAct.blocks} cuadras) | Gasolina: ${formatMoney(mAct.fuelCost)} | Tiempo: ${Math.round(mAct.totalMin)} min`,
      '',
      ...seq.map((i, idx) => idx === 0 ? `Salida: ${allPts[0].address}` : `${idx}. ${allPts[i].name} (${allPts[i].address})`),
    ];
    try {
      await navigator.clipboard.writeText(lines.join('\n'));
      showToast('Resumen copiado para compartir por WhatsApp.', 'ok', 2500);
    } catch (_) {
      showToast('No se pudo copiar automáticamente.', 'warn');
    }
  });

  document.getElementById('btnSimToggle').addEventListener('click', startOrToggleSimulation);
  document.getElementById('btnSimPause').addEventListener('click', startOrToggleSimulation);
  document.getElementById('btnSimStop').addEventListener('click', stopSimulation);
  document.getElementById('selSimSpeed').addEventListener('change', e => {
    state.sim.speedMult = Number(e.target.value) || 5;
  });

  function syncParams() {
    state.params.currency = (document.getElementById('inpCurrency').value || 'S/').trim();
    state.params.fuelPrice = Math.max(0.1, parseFloat(document.getElementById('inpFuelPrice').value) || 4.8);
    state.params.fuelRate = Math.max(0.01, parseFloat(document.getElementById('inpFuelRate').value) || 0.035);
    state.params.speedKmh = Math.max(10, parseFloat(document.getElementById('inpSpeed').value) || 30);
    state.params.serviceMin = Math.max(0, parseFloat(document.getElementById('inpServiceMin').value) || 3);
    state.params.maxShiftMin = Math.max(20, parseFloat(document.getElementById('inpMaxMin').value) || 90);
    saveStateLocally();
    renderUI();
  }

  ['inpCurrency', 'inpFuelPrice', 'inpFuelRate', 'inpSpeed', 'inpServiceMin', 'inpMaxMin'].forEach(id => {
    document.getElementById(id).addEventListener('input', syncParams);
  });

  window.addEventListener('resize', () => {
    if (state.map) state.map.invalidateSize();
  });

  // Tema claro / oscuro (sincroniza también el estilo del mapa)
  const THEME_KEY = 'rutapro_theme_v1';

  function syncMapStyleButtons(styleKey) {
    document.querySelectorAll('.style-btn').forEach(b => {
      b.classList.toggle('active', b.dataset.style === styleKey);
    });
  }

  function applyTheme(theme, syncMap = true) {
    document.documentElement.setAttribute('data-theme', theme);
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute('content', theme === 'dark' ? '#0e1424' : '#4f46e5');
    try { localStorage.setItem(THEME_KEY, theme); } catch (_) { /* sin almacenamiento */ }
    if (syncMap && state.map) {
      const styleKey = theme === 'dark' ? 'dark' : 'liberty';
      setMapStyle(styleKey);
      syncMapStyleButtons(styleKey);
    }
  }

  document.getElementById('btnTheme').addEventListener('click', () => {
    const next = document.documentElement.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
    applyTheme(next);
  });

  // Inicialización
  if (!loadSavedState()) {
    loadDefaultExample(false);
  }
  applyInputsFromState();
  initMap();
  (function initTheme() {
    let saved = null;
    try { saved = localStorage.getItem(THEME_KEY); } catch (_) { /* sin almacenamiento */ }
    const prefersDark = window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches;
    applyTheme(saved || (prefersDark ? 'dark' : 'light'), true);
  })();
  recomputeAll(42, true);
})();
