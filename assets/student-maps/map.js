(() => {
  'use strict';
  const mapNode = document.getElementById('map');
  const count = document.getElementById('marker-count');
  const reset = document.getElementById('reset');
  const toggle = document.getElementById('toggle');
  const places = document.getElementById('places');
  const message = document.getElementById('message');

  function notify(text) {
    message.textContent = text;
    message.hidden = !text;
  }

  async function readJSON(path) {
    const response = await fetch(path);
    if (!response.ok) throw new Error('Map resource unavailable');
    return response.json();
  }

  function buildList(rows) {
    const totals = new Map();
    rows.forEach(row => totals.set(row.birthplace, (totals.get(row.birthplace) || 0) + 1));
    const list = places.querySelector('ul');
    for (const [label, total] of [...totals].sort((a, b) => b[1] - a[1])) {
      const item = document.createElement('li');
      const number = document.createElement('b');
      number.textContent = total + ' 人';
      item.append(label, number);
      list.append(item);
    }
    toggle.hidden = false;
    toggle.addEventListener('click', () => {
      const open = places.hidden;
      places.hidden = !open;
      mapNode.inert = open;
      reset.disabled = open;
      toggle.textContent = open ? '返回地图' : '地点统计';
      toggle.setAttribute('aria-expanded', String(open));
    });
    document.addEventListener('keydown', event => {
      if (event.key === 'Escape' && !places.hidden) toggle.click();
    });
  }

  // A local geographic layer remains visible behind missing or slow street tiles.
  async function regionalMap(map) {
    const features = await readJSON('/assets/student-maps/region.json');
    const pane = map.createPane('geography');
    pane.style.zIndex = '180';
    pane.style.pointerEvents = 'none';
    L.geoJSON(features, {
      pane: 'geography',
      interactive: false,
      attribution: '<a href="https://www.naturalearthdata.com/">Natural Earth</a>',
      style(feature) {
        const kind = feature.properties.kind;
        if (kind === 'river') return { color: '#95c8dc', weight: 1.3, fill: false };
        return { color: '#97c3ce', weight: 0.8, fillColor: kind === 'land' ? '#f4f3e8' : '#c8e1eb', fillOpacity: 1 };
      },
      pointToLayer(feature, coords) {
        const label = document.createElement('span');
        label.textContent = feature.properties.label;
        return L.marker(coords, {
          pane: 'geography', interactive: false, keyboard: false,
          icon: L.divIcon({ className: 'city', html: label, iconSize: [44, 16], iconAnchor: [2, 8] })
        });
      }
    }).addTo(map);
  }

  function addBasemaps(map) {
    let local = false;
    let detailed = false;
    function update() {
      notify(detailed ? '' : local ? '区域简图' : '底图加载中，可查看地点统计');
    }
    regionalMap(map).then(() => { local = true; update(); }).catch(() => {
      if (!detailed) notify('底图暂不可用，可查看地点统计');
    });
    function streets() {
      L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
        maxZoom: 18,
        attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
      }).on('tileload', () => {
        if (!detailed) { detailed = true; update(); }
      }).addTo(map);
    }
    if (!('IntersectionObserver' in window)) return streets();
    const observer = new IntersectionObserver(entries => {
      if (entries.some(entry => entry.isIntersecting)) {
        observer.disconnect();
        streets();
      }
    });
    observer.observe(mapNode);
  }

  function render(rows) {
    const embedded = window.self !== window.top;
    const map = L.map(mapNode, { scrollWheelZoom: !embedded, minZoom: 3, maxZoom: 18 });
    const markers = typeof L.markerClusterGroup === 'function'
      ? L.markerClusterGroup({ maxClusterRadius: 36, showCoverageOnHover: false })
      : L.featureGroup();
    const bounds = L.latLngBounds(rows.map(row => row.coordinates));
    function showAll() {
      map.closePopup();
      if (typeof markers.unspiderfy === 'function') markers.unspiderfy();
      map.fitBounds(bounds, { padding: [36, 48], maxZoom: 7, animate: false });
    }
    showAll();
    for (const row of rows) {
      const popup = document.createElement('div');
      const name = document.createElement('strong');
      name.textContent = row.name;
      popup.append(name, document.createElement('br'), row.birthplace);
      markers.addLayer(L.marker(row.coordinates, { alt: row.birthplace }).bindPopup(popup));
    }
    markers.addTo(map);
    reset.hidden = false;
    reset.addEventListener('click', showAll);
    if ('ResizeObserver' in window) {
      new ResizeObserver(() => {
        map.invalidateSize({ pan: false });
        showAll();
      }).observe(mapNode);
    }
    addBasemaps(map);
  }

  async function start() {
    let rows;
    try {
      rows = await readJSON('./students.json');
      if (!Array.isArray(rows) || !rows.length || !rows.every(row =>
        Array.isArray(row.coordinates) && row.coordinates.length === 2 &&
        row.coordinates.every(Number.isFinite) && Math.abs(row.coordinates[0]) <= 90 &&
        Math.abs(row.coordinates[1]) <= 180)) throw new Error('Invalid map data');
    } catch {
      count.textContent = '数据加载失败';
      reset.textContent = '重试';
      reset.hidden = false;
      reset.addEventListener('click', () => location.reload());
      return;
    }
    count.textContent = '共 ' + rows.length + ' 人';
    buildList(rows);
    try {
      render(rows);
    } catch {
      toggle.hidden = reset.hidden = true;
      places.hidden = false;
      mapNode.hidden = true;
    }
  }
  start();
})();
