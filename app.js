let userLat = null;
let userLng = null;
let map;
let markers = [];

/* ================= LOCATION ================= */
function getUserLocation() {
  if (!navigator.geolocation) return alert("Geolocation not supported");
  navigator.geolocation.getCurrentPosition(
    pos => {
      userLat = pos.coords.latitude;
      userLng = pos.coords.longitude;
      alert("Your location captured ✅");
    },
    () => alert("Location permission denied")
  );
}

/* ================= REGISTER DONOR ================= */
function registerDonor() {
  const nameEl = document.getElementById("name");
  const phoneEl = document.getElementById("phone");
  const bloodEl = document.getElementById("blood");

  if (!nameEl || !phoneEl || !bloodEl) return;

  const name = nameEl.value.trim();
  const phone = phoneEl.value.trim();
  const blood = bloodEl.value;

  if (!name || !phone || !blood || userLat === null) {
    return alert("Fill all fields & capture location");
  }

  const donorRef = db.ref("donors").push();
  donorRef.set({
    name,
    phone,
    blood,
    lat: userLat,
    lng: userLng
  }).then(() => {
    alert("Donor Registered Successfully ✅");
    if (document.querySelector("form")) document.querySelector("form").reset();
  });
}

/* ================= HELPER: DISTANCE IN KM ================= */
function getDistance(lat1, lng1, lat2, lng2) {
  const R = 6371; // Earth radius in km
  const dLat = (lat2 - lat1) * Math.PI / 180;
  const dLng = (lng2 - lng1) * Math.PI / 180;
  const a = Math.sin(dLat / 2) ** 2 +
            Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) *
            Math.sin(dLng / 2) ** 2;
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return (R * c).toFixed(2);
}

/* ================= FIND DONORS + REALTIME MAP ================= */
function findDonors() {
  const list = document.getElementById("donorList");
  const bloodEl = document.getElementById("searchBlood");
  if (!list || !bloodEl) return; // exit if elements not on page

  const blood = bloodEl.value;
  list.innerHTML = "";

  if (!userLat || !userLng) {
    alert("Please click 'Use My Location' first");
    return;
  }

  // Initialize map only once
  const mapDiv = document.getElementById("map");
  if (!map) {
    map = L.map('map').setView([userLat, userLng], 7);
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '© OpenStreetMap contributors'
    }).addTo(map);

    // User marker
    L.marker([userLat, userLng]).addTo(map).bindPopup("You are here").openPopup();
  }

  // Remove old markers
  markers.forEach(m => map.removeLayer(m));
  markers = [];

  // Realtime listener
  db.ref("donors").on("value", snapshot => {
    list.innerHTML = "";
    markers.forEach(m => map.removeLayer(m));
    markers = [];

    snapshot.forEach(child => {
      const d = child.val();
      if (d.blood === blood) {
        const dist = getDistance(userLat, userLng, d.lat, d.lng);

        // Donor list
        const li = document.createElement("li");
        li.innerHTML = `<b>${d.name}</b> | ${d.phone} | ${d.blood} | ${dist} km`;
        list.appendChild(li);

        // Marker
        const marker = L.marker([d.lat, d.lng])
          .addTo(map)
          .bindPopup(`<b>${d.name}</b><br>${d.blood}<br>${dist} km away`);
        markers.push(marker);
      }
    });

    // Fit map bounds if markers exist
    if (markers.length > 0) {
      const group = new L.featureGroup(markers);
      map.fitBounds(group.getBounds().pad(0.5));
    }
  });
}
