import React, { useState } from "react";
import MapView from "./MapView";
import SearchAndFilter from "./SearchAndFilter";

function App() {
  const [selectedService, setSelectedService] = useState(null);
  const [filter, setFilter] = useState({ query: "", category: "" });

  return (
    <div>
      <SearchAndFilter
        onServiceSelect={setSelectedService}
        onFilterChange={setFilter}
      />
      <MapView filter={filter} selectedService={selectedService} />
    </div>
  );
}

export default App;