import { MONTHS } from "../../hooks/useClientReportData";
import "../../css/clientPortalPages.css";

const ClientReportFilter = ({
  title = "Select Report Month",
  description = "Choose month and year to view report data.",
  month,
  setMonth,
  year,
  setYear,
  onLoad,
  isLoading,
}) => {
  return (
    <div className="client-filter-card">
      <div>
        <h2>{title}</h2>
        <p>{description}</p>
      </div>

      <div className="client-filter-controls">
        <select value={month} onChange={(e) => setMonth(e.target.value)}>
          {MONTHS.map((item) => (
            <option key={item.value} value={item.value}>
              {item.label}
            </option>
          ))}
        </select>

        <input
          type="number"
          value={year}
          onChange={(e) => setYear(e.target.value)}
          placeholder="Year"
        />

        <button type="button" onClick={onLoad} disabled={isLoading}>
          {isLoading ? "Loading..." : "Load"}
        </button>
      </div>
    </div>
  );
};

export default ClientReportFilter;