(() => {
  'use strict';
  const points = window.addressPoints;
  if (!Array.isArray(points) || !points.length) return;
  const node = document.getElementById('map');
  const reset = document.getElementById('reset');
  const names = points.map(([name]) => name.split(',')[0].trim()).sort();
  document.getElementById('cities').textContent = names.join(' · ');
  if (!window.L) return;

  node.hidden = false;
  const map = L.map(node, { scrollWheelZoom: false, maxZoom: 18, trackResize: false });
  const markers = L.markerClusterGroup
    ? L.markerClusterGroup({ showCoverageOnHover: false, maxClusterRadius: 32 })
    : L.featureGroup();
  const bounds = L.latLngBounds(points.map(([, lat, lng]) => [lat, lng]));
  function showAll() {
    if (!node.clientWidth || !node.clientHeight) return;
    map.closePopup();
    map.invalidateSize({ pan: false, animate: false });
    map.fitBounds(bounds, {
      paddingTopLeft: [36, 48], paddingBottomRight: [36, 34], maxZoom: 6, animate: false
    });
  }
  showAll();
  points.forEach(([name, lat, lng]) => {
    const label = document.createElement('strong');
    label.textContent = name;
    L.marker([lat, lng], { title: name, alt: name }).bindPopup(label).addTo(markers);
  });
  markers.addTo(map);
  reset.hidden = false;
  reset.addEventListener('click', showAll);
  if (window.ResizeObserver) {
    new ResizeObserver(showAll).observe(node);
  } else {
    window.addEventListener('resize', showAll);
    showAll();
  }

  // Keep a local map below Leaflet's tile pane (200), including during partial tile failures.
  const pane = map.createPane('geography');
  pane.style.zIndex = '180';
  pane.style.pointerEvents = 'none';
  fetch('/assets/student-maps/region.json')
    .then(response => {
      if (!response.ok) throw new Error('Regional map unavailable');
      return response.json();
    })
    .then(data => {
      L.geoJSON(data, {
        pane: 'geography', interactive: false,
        attribution: '<a href="https://www.naturalearthdata.com/">Natural Earth</a>',
        filter: feature => feature.geometry.type !== 'Point',
        style(feature) {
          const kind = feature.properties.kind;
          if (kind === 'river') return { color: '#93bfd2', weight: 1.2, fill: false };
          return { color: '#97c3ce', weight: 0.8, fillColor: kind === 'land' ? '#f5f4e9' : '#c8e1eb', fillOpacity: 1 };
        }
      }).addTo(map);
    })
    .catch(() => { /* The city list, markers and street tiles work independently. */ });

  L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/World_Street_Map/MapServer/tile/{z}/{y}/{x}', {
    maxZoom: 18,
    attribution: 'Tiles &copy; <a href="https://server.arcgisonline.com/ArcGIS/rest/services/World_Street_Map/MapServer" title="Esri, DeLorme, NAVTEQ, USGS, Intermap, iPC, NRCAN, Esri Japan, METI, Esri China (Hong Kong), Esri (Thailand), TomTom, 2012">Esri and contributors</a>'
  }).addTo(map);
})();
