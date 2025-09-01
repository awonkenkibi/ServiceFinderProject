import React, { useEffect, useState } from "react";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import axios from "axios";

let map;
let markersGroup;
let firestationsLayer; // For firestation GeoJSON layer

function MapView({ filter, selectedService }) {
  const [services, setServices,] = useState([]);

  // Initialize map once
  useEffect(() => {
    if (!map) {
      map = L.map("map").setView([-33.9249, 18.4241], 12);

      L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
        attribution: "&copy; OpenStreetMap contributors",
      }).addTo(map);

      markersGroup = L.featureGroup().addTo(map);
    }
  }, []);

  // Fetch services from backend
  useEffect(() => {
    axios
      .get("http://localhost:5000/services/search", {
        params: { q: filter.query, category: filter.category },
      })
      .then((res) => setServices(res.data))
      .catch((err) => console.error(err));
  }, [filter]);

  // Load firestations from local public folder
  useEffect(() => {
    fetch("/firestation.geojson") // public folder path
      .then((res) => res.json())
      .then((data) => {
        // Remove previous layer if exists
        if (firestationsLayer) {
          map.removeLayer(firestationsLayer);
        }

        firestationsLayer = L.geoJSON(data, {
          pointToLayer: (feature, latlng) =>
            L.marker(latlng, {
              icon: L.icon({
                iconUrl:
                  "https://cdn-icons-png.flaticon.com/512/69/69524.png", // 🔥 fire icon
                iconSize: [25, 25],
              }),
            }).bindPopup(`<b>Fire Station</b><br>${feature.properties.SITENAME}`),
        }).addTo(map);
      })
      .catch((err) => console.error("Error loading firestations:", err));
  }, []);

  // Render service markers
  useEffect(() => {
    if (!map) return;

    markersGroup.clearLayers();

    services.forEach((service) => {
      if (service.lat && service.lng) {
        L.marker([service.lat, service.lng])
          .addTo(markersGroup)
          .bindPopup(`<b>${service.name}</b><br>${service.category}`);
      }
    });

    if (markersGroup.getLayers().length > 0) {
      map.fitBounds(markersGroup.getBounds(), { padding: [50, 50] });
    }

    if (selectedService && selectedService.lat && selectedService.lng) {
      map.setView([selectedService.lat, selectedService.lng], 14);
      L.popup()
        .setLatLng([selectedService.lat, selectedService.lng])
        .setContent(
          `<b>${selectedService.name}</b><br>${selectedService.category}`
        )
        .openOn(map);
    }
  }, [services, selectedService]);

  return <div id="map" style={{ height: "500px", width: "100%" }}></div>;
}

export default MapView;
