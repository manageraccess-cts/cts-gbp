import { useEffect, useState } from "react";
import { useParams, useSearchParams } from "react-router-dom";
import api from "../api/axiosInstance";

export const MONTHS = [
  { value: "1", label: "January" },
  { value: "2", label: "February" },
  { value: "3", label: "March" },
  { value: "4", label: "April" },
  { value: "5", label: "May" },
  { value: "6", label: "June" },
  { value: "7", label: "July" },
  { value: "8", label: "August" },
  { value: "9", label: "September" },
  { value: "10", label: "October" },
  { value: "11", label: "November" },
  { value: "12", label: "December" },
];

export const formatNumber = (value) => {
  return Number(value || 0).toLocaleString("en-IN");
};

export const getMonthLabel = (monthValue) => {
  return MONTHS.find((item) => item.value === String(monthValue))?.label || monthValue;
};

export const formatDate = (value) => {
  if (!value) return "-";

  return new Date(value).toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
};

const useClientReportData = () => {
  const { clientId: routeClientId } = useParams();
  const loggedUser = JSON.parse(sessionStorage.getItem("user")|| "{}");
  const clientId = routeClientId || loggedUser.clientId;

  const [searchParams, setSearchParams] = useSearchParams();

  const [year, setYear] = useState(searchParams.get("year") || "2026");
  const [month, setMonth] = useState(searchParams.get("month") || "6");

  const [data, setData] = useState(null);
  const [message, setMessage] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [isDownloading, setIsDownloading] = useState(false);

  const loadDashboard = async () => {
    try {
      setIsLoading(true);
      setMessage("");

      const res = await api.get(`/cts/clients/${clientId}/dashboard`, {
        params: {
          year,
          month,
        },
      });

      setData(res.data);
      setSearchParams({ year, month });
    } catch (error) {
      setData(null);
      setMessage(error.response?.data?.message || "Failed to load data");
    } finally {
      setIsLoading(false);
    }
  };

  const downloadPdf = async () => {
    try {
      setIsDownloading(true);
      setMessage("");

      const res = await api.get(`/cts/clients/${clientId}/report-pdf`, {
        params: {
          year,
          month,
        },
        responseType: "blob",
      });

      const url = window.URL.createObjectURL(new Blob([res.data]));
      const link = document.createElement("a");

      link.href = url;
      link.setAttribute(
        "download",
        `${clientId}-${year}-${month}-gbp-report.pdf`
      );

      document.body.appendChild(link);
      link.click();
      link.remove();

      window.URL.revokeObjectURL(url);
    } catch (error) {
      setMessage(
        error.response?.data?.message || "Failed to download PDF report"
      );
    } finally {
      setIsDownloading(false);
    }
  };

  useEffect(() => {
    if (clientId) {
      loadDashboard();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return {
    clientId,
    year,
    setYear,
    month,
    setMonth,
    data,
    client: data?.client || null,
    summary: data?.summary || null,
    dailyData: data?.dailyData || [],
    topKeywords: data?.topKeywords || [],
    keywordTrend: data?.keywordTrend || { series: [], data: [] },
    message,
    isLoading,
    isDownloading,
    loadDashboard,
    downloadPdf,
  };
};

export default useClientReportData;