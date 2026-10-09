import { useEffect, useMemo, useState } from "react";
import api from "../api/axiosInstance";
import "../css/googleMapping.css";

const normalizeText = (value) => {
  return String(value || "").toLowerCase().trim();
};

const formatAddress = (address) => {
  if (!address) return "-";

  const parts = [
    ...(address.addressLines || []),
    address.locality,
    address.administrativeArea,
    address.postalCode,
  ].filter(Boolean);

  return parts.join(", ");
};

const getLocationPhone = (location) => {
  const phoneNumbers = location.phoneNumbers || {};

  const phones = [
    phoneNumbers.primaryPhone,
    ...(phoneNumbers.additionalPhones || []),
  ].filter(Boolean);

  return phones.join(", ");
};

const GoogleMapping = () => {
  const [clients, setClients] = useState([]);
  const [accounts, setAccounts] = useState([]);
  const [locations, setLocations] = useState([]);

  const [selectedAccount, setSelectedAccount] = useState("");
  const [selectedClientId, setSelectedClientId] = useState("");
  const [selectedLocationName, setSelectedLocationName] = useState("");

  const [clientSearch, setClientSearch] = useState("");
  const [locationSearch, setLocationSearch] = useState("");
  const [locationPage, setLocationPage] = useState(1);
  const [locationPageSize, setLocationPageSize] = useState(25);

  const [syncYear, setSyncYear] = useState("2026");
  const [syncMonth, setSyncMonth] = useState("6");

  const [message, setMessage] = useState("");
  const [syncResult, setSyncResult] = useState(null);
  const [keywordSyncResult, setKeywordSyncResult] = useState(null);
  const [isSyncingFullReport, setIsSyncingFullReport] = useState(false);
  const [isLoadingLocations, setIsLoadingLocations] = useState(false);
  const [isConnectingGoogle, setIsConnectingGoogle] = useState(false);

  useEffect(() => {
    loadClients();
  }, []);

  useEffect(() => {
    setLocationPage(1);
  }, [locationSearch, locationPageSize, selectedAccount]);

  const loadClients = async () => {
    try {
      const res = await api.get("/cts/clients");
      setClients(res.data.clients || []);
    } catch (error) {
      setMessage("Failed to load clients");
    }
  };

  const connectGoogle = async () => {
  let googleWindow = null;

  try {
    setIsConnectingGoogle(true);
    setMessage("");

    // Open the tab immediately so the browser
    // does not block it as a popup.
    googleWindow = window.open(
      "",
      "_blank"
    );

    const res =
      await api.get(
        "/google/connect"
      );

    const googleAuthUrl =
      res.data?.url;

    if (!googleAuthUrl) {
      if (googleWindow) {
        googleWindow.close();
      }

      setMessage(
        "Google authorization URL was not received"
      );

      return;
    }

    googleWindow.location.href =
      googleAuthUrl;

    setMessage(
      "Google authorization opened in a new tab."
    );
  } catch (error) {
    if (googleWindow) {
      googleWindow.close();
    }

    setMessage(
      error.response?.data?.message ||
        "Failed to start Google connection"
    );
  } finally {
    setIsConnectingGoogle(false);
  }
};

  const loadAccounts = async () => {
    try {
      setMessage("");
      const res = await api.get("/google/accounts");
      setAccounts(res.data.accounts || []);
    } catch (error) {
      setMessage(error.response?.data?.message || "Failed to fetch accounts");
    }
  };

  const loadLocations = async () => {
    if (!selectedAccount) {
      setMessage("Select a Google account first");
      return;
    }

    try {
      setIsLoadingLocations(true);
      setMessage("Fetching Google locations. Please wait...");
      setLocations([]);
      setSelectedLocationName("");
      setLocationSearch("");
      setLocationPage(1);

      const res = await api.get("/google/locations", {
        params: {
          accountName: selectedAccount,
        },
      });

      const fetchedLocations = res.data.locations || [];

      setLocations(fetchedLocations);

      if (fetchedLocations.length === 0) {
        setMessage("No locations found for this account. Try another account.");
      } else {
        setMessage(`Fetched ${fetchedLocations.length} Google locations.`);
      }
    } catch (error) {
      setMessage(error.response?.data?.message || "Failed to fetch locations");
    } finally {
      setIsLoadingLocations(false);
    }
  };

  const selectedLocation = useMemo(() => {
    return locations.find((item) => item.name === selectedLocationName);
  }, [locations, selectedLocationName]);

  const filteredClients = useMemo(() => {
    const search = normalizeText(clientSearch);

    if (!search) return clients;

    return clients.filter((client) => {
      const searchableText = normalizeText(
        [
          client.clientId,
          client.businessName,
          client.clientName,
          client.clientPhone,
          client.businessLocation,
          client.googleBusinessTitle,
        ].join(" ")
      );

      return searchableText.includes(search);
    });
  }, [clients, clientSearch]);

  const filteredLocations = useMemo(() => {
    const search = normalizeText(locationSearch);

    if (!search) return locations;

    return locations.filter((location) => {
      const address = formatAddress(location.storefrontAddress);
      const phone = getLocationPhone(location);

      const searchableText = normalizeText(
        [
          location.title,
          location.name,
          location.storeCode,
          address,
          phone,
          location.websiteUri,
        ].join(" ")
      );

      return searchableText.includes(search);
    });
  }, [locations, locationSearch]);

  const locationTotalPages = Math.max(
    1,
    Math.ceil(filteredLocations.length / Number(locationPageSize || 25))
  );

  const paginatedLocations = useMemo(() => {
    const pageSize = Number(locationPageSize || 25);
    const startIndex = (locationPage - 1) * pageSize;

    return filteredLocations.slice(startIndex, startIndex + pageSize);
  }, [filteredLocations, locationPage, locationPageSize]);

  const mappedClients = clients.filter((client) => client.apiConnected);

  const mapLocation = async () => {
    if (!selectedClientId || !selectedAccount || !selectedLocationName) {
      setMessage("Select client, account, and Google location");
      return;
    }

    try {
      setMessage("");

      const res = await api.put(
        `/cts/clients/${selectedClientId}/map-google`,
        {
          googleAccountName: selectedAccount,
          googleLocationName: selectedLocationName,
          googleBusinessTitle: selectedLocation?.title || "",
        }
      );

      setMessage(res.data.message);
      loadClients();
    } catch (error) {
      setMessage(error.response?.data?.message || "Mapping failed");
    }
  };

  const syncPerformance = async () => {
    const client = clients.find((item) => item.clientId === selectedClientId);

    if (!client) {
      setMessage("Select a client first");
      return;
    }

    if (!client.googleLocationId) {
      setMessage("This client is not mapped yet");
      return;
    }

    try {
      setMessage("");
      setSyncResult(null);

      const res = await api.get("/google/performance", {
        params: {
          locationId: client.googleLocationId,
          year: syncYear,
          month: syncMonth,
        },
      });

      setSyncResult(res.data);
      setMessage("Performance synced and saved successfully");
    } catch (error) {
      setMessage(error.response?.data?.message || "Sync failed");
    }
  };

  const syncKeywords = async () => {
    const client = clients.find((item) => item.clientId === selectedClientId);

    if (!client) {
      setMessage("Select a client first");
      return;
    }

    if (!client.googleLocationId) {
      setMessage("This client is not mapped yet");
      return;
    }

    try {
      setMessage("");
      setKeywordSyncResult(null);

      const res = await api.get("/google/keywords-trend", {
        params: {
          locationId: client.googleLocationId,
          year: syncYear,
          month: syncMonth,
          months: 6,
        },
      });

      setKeywordSyncResult(res.data);
      setMessage("Keyword trend synced and saved successfully");
    } catch (error) {
      setMessage(error.response?.data?.message || "Keyword sync failed");
    }
  };

  const syncFullReport = async () => {
    const client = clients.find((item) => item.clientId === selectedClientId);

    if (!client) {
      setMessage("Select a client first");
      return;
    }

    if (!client.googleLocationId) {
      setMessage("This client is not mapped yet");
      return;
    }

    try {
      setIsSyncingFullReport(true);
      setMessage("Syncing full report, please wait...");
      setSyncResult(null);
      setKeywordSyncResult(null);

      const performanceResponse = await api.get("/google/performance", {
        params: {
          locationId: client.googleLocationId,
          year: syncYear,
          month: syncMonth,
        },
      });

      const keywordResponse = await api.get("/google/keywords-trend", {
        params: {
          locationId: client.googleLocationId,
          year: syncYear,
          month: syncMonth,
          months: 6,
        },
      });

      setSyncResult(performanceResponse.data);
      setKeywordSyncResult(keywordResponse.data);

      setMessage("Full report synced successfully");
    } catch (error) {
      setMessage(
        error.response?.data?.message ||
          "Full report sync failed. Check backend terminal for exact error."
      );
    } finally {
      setIsSyncingFullReport(false);
    }
  };

  return (
    <div className="google-mapping-page">
      <h1>Google Location Mapping Page</h1>
      <p>Map Google Business Profile locations to CTS clients and sync data.</p>

      {message && <div className="info-box">{message}</div>}

      <div className="content-card">
        <h2>Step 1: Connect & Fetch Google Accounts</h2>

<div
  style={{
    display: "flex",
    gap: "10px",
    flexWrap: "wrap",
    marginBottom: "15px",
  }}
>
  <button
    type="button"
    className="small-btn"
    onClick={connectGoogle}
    disabled={isConnectingGoogle}
  >
    {isConnectingGoogle
      ? "Opening Google..."
      : "Connect / Reconnect Google Account"}
  </button>

  <button
    type="button"
    className="small-btn"
    onClick={loadAccounts}
  >
    Fetch Google Accounts
  </button>
</div>

        {accounts.length > 0 && (
          <select
            className="full-input"
            value={selectedAccount}
            onChange={(e) => {
              setSelectedAccount(e.target.value);
              setLocations([]);
              setSelectedLocationName("");
              setLocationSearch("");
              setLocationPage(1);
            }}
          >
            <option value="">Select Google Account</option>

            {accounts.map((account) => (
              <option key={account.name} value={account.name}>
                {account.accountName || account.name} - {account.type}
              </option>
            ))}
          </select>
        )}

        {selectedAccount && (
          <button
            className="small-btn"
            onClick={loadLocations}
            disabled={isLoadingLocations}
          >
            {isLoadingLocations ? "Fetching Locations..." : "Fetch Locations"}
          </button>
        )}

        {locations.length > 0 && (
          <p className="small-muted">
            Total fetched locations: <b>{locations.length}</b>
          </p>
        )}
      </div>

      <div className="content-card">
        <h2>Step 2: Map Location to CTS Client</h2>

        <div className="form-grid">
          <div>
            <label>Search CTS Client</label>
            <input
              type="text"
              placeholder="Search CTS client by business, phone, client ID..."
              value={clientSearch}
              onChange={(e) => setClientSearch(e.target.value)}
            />
          </div>

          <div>
            <label>Select CTS Client</label>
            <select
              value={selectedClientId}
              onChange={(e) => setSelectedClientId(e.target.value)}
            >
              <option value="">Select CTS Client</option>

              {filteredClients.map((client) => (
                <option key={client.clientId} value={client.clientId}>
                  {client.clientId} - {client.businessName}
                </option>
              ))}
            </select>
          </div>

          <button type="button" onClick={mapLocation}>
            Save Mapping
          </button>
        </div>

        {locations.length > 0 && (
          <div className="mapping-search-box">
            <h3>Search Google Location</h3>

            <div className="mapping-search-grid">
              <input
                type="text"
                placeholder="Search by business name, address, store code, phone, location ID..."
                value={locationSearch}
                onChange={(e) => setLocationSearch(e.target.value)}
              />

              <select
                value={locationPageSize}
                onChange={(e) => setLocationPageSize(Number(e.target.value))}
              >
                <option value={25}>25 rows</option>
                <option value={50}>50 rows</option>
                <option value={100}>100 rows</option>
              </select>

              <button
                type="button"
                className="mini-btn"
                onClick={() => {
                  setLocationSearch("");
                  setLocationPage(1);
                }}
              >
                Clear Search
              </button>
            </div>

            <p className="small-muted">
              Showing {paginatedLocations.length} of {filteredLocations.length}{" "}
              matched Google locations. Total fetched: {locations.length}
            </p>

            <div className="table-wrapper">
              <table>
                <thead>
                  <tr>
                    <th>Select</th>
                    <th>Business Name</th>
                    <th>Location ID</th>
                    <th>Store Code</th>
                    <th>Address</th>
                    <th>Phone</th>
                  </tr>
                </thead>

                <tbody>
                  {paginatedLocations.map((location) => {
                    const isSelected = selectedLocationName === location.name;

                    return (
                      <tr
                        key={location.name}
                        className={isSelected ? "selected-row" : ""}
                      >
                        <td>
                          <button
                            type="button"
                            className={
                              isSelected ? "mini-btn success" : "mini-btn"
                            }
                            onClick={() => setSelectedLocationName(location.name)}
                          >
                            {isSelected ? "Selected" : "Select"}
                          </button>
                        </td>

                        <td>
                          <b>{location.title || "-"}</b>
                        </td>

                        <td>{location.name || "-"}</td>

                        <td>{location.storeCode || "-"}</td>

                        <td>{formatAddress(location.storefrontAddress)}</td>

                        <td>{getLocationPhone(location) || "-"}</td>
                      </tr>
                    );
                  })}

                  {filteredLocations.length === 0 && (
                    <tr>
                      <td colSpan="6">No matching Google location found.</td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>

            <div className="pagination-bar">
              <button
                type="button"
                className="mini-btn"
                disabled={locationPage <= 1}
                onClick={() =>
                  setLocationPage((prev) => Math.max(1, prev - 1))
                }
              >
                Previous
              </button>

              <span>
                Page {locationPage} of {locationTotalPages}
              </span>

              <button
                type="button"
                className="mini-btn"
                disabled={locationPage >= locationTotalPages}
                onClick={() =>
                  setLocationPage((prev) =>
                    Math.min(locationTotalPages, prev + 1)
                  )
                }
              >
                Next
              </button>
            </div>
          </div>
        )}

        {selectedLocation && (
          <div className="location-preview">
            <h3>Selected Google Location</h3>
            <p>
              <b>Name:</b> {selectedLocation.title}
            </p>
            <p>
              <b>Location:</b> {selectedLocation.name}
            </p>
            <p>
              <b>Store Code:</b> {selectedLocation.storeCode || "-"}
            </p>
            <p>
              <b>Address:</b>{" "}
              {formatAddress(selectedLocation.storefrontAddress)}
            </p>
            <p>
              <b>Phone:</b> {getLocationPhone(selectedLocation) || "-"}
            </p>
          </div>
        )}
      </div>

      <div className="content-card">
        <h2>Step 3: Sync Performance</h2>

        <div className="form-grid">
          <select
            value={selectedClientId}
            onChange={(e) => setSelectedClientId(e.target.value)}
          >
            <option value="">Select Mapped Client</option>

            {mappedClients.map((client) => (
              <option key={client.clientId} value={client.clientId}>
                {client.clientId} - {client.businessName}
              </option>
            ))}
          </select>

          <input
            type="number"
            placeholder="Year"
            value={syncYear}
            onChange={(e) => setSyncYear(e.target.value)}
          />

          <input
            type="number"
            placeholder="Month"
            value={syncMonth}
            onChange={(e) => setSyncMonth(e.target.value)}
          />

          <button
            type="button"
            onClick={syncFullReport}
            disabled={isSyncingFullReport}
          >
            {isSyncingFullReport ? "Syncing..." : "Sync Full Report"}
          </button>

          <button type="button" onClick={syncPerformance}>
            Sync Performance Only
          </button>

          <button type="button" onClick={syncKeywords}>
            Sync Keywords Only
          </button>
        </div>

        {syncResult && (
          <div className="success-box">
            <h3>Sync Result</h3>
            <p>
              <b>Saved Days:</b> {syncResult.savedDays}
            </p>
            <p>
              <b>Total Views:</b> {syncResult.summary.totalViews}
            </p>
            <p>
              <b>Search Views:</b> {syncResult.summary.searchViews}
            </p>
            <p>
              <b>Maps Views:</b> {syncResult.summary.mapsViews}
            </p>
            <p>
              <b>Calls:</b> {syncResult.summary.callClicks}
            </p>
            <p>
              <b>Directions:</b> {syncResult.summary.directionRequests}
            </p>
          </div>
        )}

        {keywordSyncResult && (
          <div className="success-box">
            <h3>Keyword Sync Result</h3>
            <p>
              <b>Total Saved Keywords:</b>{" "}
              {keywordSyncResult.totalSavedKeywords}
            </p>

            <h4>Top Keywords</h4>

            <ul>
              {(keywordSyncResult.topKeywords || [])
                .slice(0, 10)
                .map((item) => (
                  <li key={item._id || item.keyword}>
                    {item.keyword} - {item.displayValue || item.impressions}
                  </li>
                ))}
            </ul>
          </div>
        )}
      </div>
    </div>
  );
};

export default GoogleMapping;