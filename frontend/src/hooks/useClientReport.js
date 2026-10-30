import { useCallback, useEffect, useState } from "react";
import { useParams } from "react-router-dom";
import api from "../api/axiosInstance";

const getLoggedUser = () => {
  try {
    return JSON.parse(
      sessionStorage.getItem("user") || "{}"
    );
  } catch {
    return {};
  }
};

const useClientReport = ({
  year: suppliedYear,
  month: suppliedMonth,
  autoLoad = true,
} = {}) => {
  const { clientId: routeClientId } = useParams();

  const loggedUser = getLoggedUser();

  const clientId =
    routeClientId || loggedUser.clientId;

  const now = new Date();

  const year =
    suppliedYear || String(now.getFullYear());

  const month =
    suppliedMonth || String(now.getMonth() + 1);

  const [data, setData] = useState(null);
  const [isLoading, setIsLoading] =
    useState(false);

  const [error, setError] = useState("");

  const loadReport = useCallback(async () => {
    if (!clientId) {
      setError("Client ID is not available");
      setData(null);
      return;
    }

    try {
      setIsLoading(true);
      setError("");

      const response = await api.get(
        `/cts/clients/${clientId}/dashboard`,
        {
          params: {
            year,
            month,
          },
        }
      );

      setData(response.data);
    } catch (requestError) {
      console.error(
        "Failed to load client report:",
        requestError
      );

      setData(null);

      setError(
        requestError.response?.data?.message ||
          "Failed to load client information"
      );
    } finally {
      setIsLoading(false);
    }
  }, [clientId, year, month]);

  useEffect(() => {
    if (autoLoad) {
      loadReport();
    }
  }, [autoLoad, loadReport]);

  return {
    clientId,
    year,
    month,
    data,
    client: data?.client || null,
    summary: data?.summary || null,
    dailyData: data?.dailyData || [],
    topKeywords: data?.topKeywords || [],
    keywordTrend:
      data?.keywordTrend || {
        series: [],
        data: [],
      },
    isLoading,
    error,
    loadReport,
  };
};

export default useClientReport;