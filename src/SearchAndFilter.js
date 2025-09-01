import React, { useState, useEffect } from "react";

function SearchAndFilter({ onServiceSelect, onFilterChange }) {
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("");
  const [services, setServices] = useState([]);
  const [debouncedQuery, setDebouncedQuery] = useState(query);

  // Debounce the search query
  useEffect(() => {
    const handler = setTimeout(() => setDebouncedQuery(query), 300);
    return () => clearTimeout(handler);
  }, [query]);

  // Fetch and combine GeoJSON data (services, libraries, firestations)
  useEffect(() => {
    Promise.all([
      fetch("http://localhost:5000/services.geojson")
        .then((res) => (res.ok ? res.json() : { type: "FeatureCollection", features: [] }))
        .catch(() => ({ type: "FeatureCollection", features: [] })),
      fetch("http://localhost:5000/libraries.geojson")
        .then((res) => (res.ok ? res.json() : { type: "FeatureCollection", features: [] }))
        .catch(() => ({ type: "FeatureCollection", features: [] })),
      fetch("http://localhost:5000/firestation.geojson") // Firestations from public folder
        .then((res) => (res.ok ? res.json() : { type: "FeatureCollection", features: [] }))
        .catch(() => ({ type: "FeatureCollection", features: [] })),
    ])
      .then(([servicesGeojson, librariesGeojson, firestationsGeojson]) => {
        // Combine all features
        const combinedFeatures = [
          ...servicesGeojson.features,
          ...librariesGeojson.features.map((feature) => ({
            ...feature,
            properties: {
              ...feature.properties,
              TYPE: 3, // Libraries
              NAME: feature.properties.NAME || feature.properties.name || "Unknown Library",
              ADR: feature.properties.ADR || feature.properties.ADDRESS || feature.properties.address || "",
            },
          })),
          ...firestationsGeojson.features.map((feature) => ({
            ...feature,
            properties: {
              ...feature.properties,
              TYPE: 6, // Firestation TYPE
              NAME: feature.properties.FIRE_STN_NAME || "Unknown Firestation",
              ADR: feature.properties.FIRE_STN_CLASS || "",
            },
          })),
        ];

        const combinedGeojson = { type: "FeatureCollection", features: combinedFeatures };

        // Filter features by query and category
        const filtered = combinedGeojson.features
          .filter((feature) => {
            const name = feature.properties.NAME || "";
            const address = feature.properties.ADR || "";
            const type = feature.properties.TYPE || "";

            // Define categories
            const isClinic = (type === 1 || type === 2) &&
                             (name.toUpperCase().includes("CLINIC") || name.toUpperCase().includes("SATELLITE")) &&
                             !name.toUpperCase().includes("CDC");
            const isCDC = (type === 1 || type === 2) && name.toUpperCase().includes("CDC");
            const isHospital = type === 4 || type === 5;
            const isLibrary = type === 3;
            const isFirestation = type === 6;

            const matchesQuery =
              !debouncedQuery ||
              name.toLowerCase().includes(debouncedQuery.toLowerCase()) ||
              address.toLowerCase().includes(debouncedQuery.toLowerCase());

            const matchesCategory =
              !category ||
              (category === "Clinic" && isClinic) ||
              (category === "CDC" && isCDC) ||
              (category === "Library" && isLibrary) ||
              (category === "Hospital" && isHospital) ||
              (category === "Firestation" && isFirestation);

            return matchesQuery && matchesCategory;
          })
          .map((feature) => {
            const cleanedName = (feature.properties.NAME || "").replace(
              /\s*(CLINIC|CDC|HOSPITAL|SATELLITE|YOUTH|MALE|PSYCHIATRIC|CARE CENTRE|CHILDREN'S|MENS HEALTH|TB|MATERNITY|MEDICAL CENTRE|LIBRARY|FIRE STATION|\(SATELLITE\))$/i,
              ""
            ).trim();

            return {
              id: feature.properties.OBJECTID || feature.id || Math.random().toString(36).substr(2, 9),
              NAME: cleanedName,
              TYPE: feature.properties.TYPE || "",
              ADR: feature.properties.ADR || "",
              lat: feature.geometry.coordinates[1],
              lng: feature.geometry.coordinates[0],
              category:
                feature.properties.TYPE === 3
                  ? "Library"
                  : feature.properties.TYPE === 4 || feature.properties.TYPE === 5
                  ? "Hospital"
                  : feature.properties.TYPE === 6
                  ? "Firestation"
                  : feature.properties.NAME.toUpperCase().includes("CDC")
                  ? "CDC"
                  : "Clinic",
            };
          });

        setServices(filtered);
      })
      .catch((err) => console.error("Error loading GeoJSON:", err));
  }, [debouncedQuery, category]);

  // Notify parent of filter changes
  useEffect(() => {
    onFilterChange({ query, category });
  }, [query, category, onFilterChange]);

  return (
    <div style={{ marginBottom: "10px" }}>
      <input
        type="text"
        placeholder="Search services..."
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        style={{ padding: "5px", marginRight: "10px" }}
      />
      <select
        value={category}
        onChange={(e) => setCategory(e.target.value)}
        style={{ padding: "5px" }}
      >
        <option value="">All Categories</option>
        <option value="Clinic">Clinic</option>
        <option value="CDC">Community Day Centre (CDC)</option>
        <option value="Library">Library</option>
        <option value="Hospital">Hospital</option>
        <option value="Firestation">Firestation</option>
      </select>
      <ul>
        {services.map((service) => (
          <li key={service.id}>
            <button
              onClick={() => onServiceSelect(service)}
              style={{ width: "100%", padding: "5px", margin: "2px 0" }}
            >
              {service.NAME} – {service.category}
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}

export default SearchAndFilter;
