import { useState, useEffect, useCallback } from "react";
import { DEFAULT_SERVICE_TYPES } from "../constants/config";
import { fetchServiceTypes } from "../services/serviceTypeService";

export const useServiceTypes = () => {
  const [serviceTypeRecords, setServiceTypeRecords] = useState([]);
  const [serviceTypes, setServiceTypes] = useState(DEFAULT_SERVICE_TYPES);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const loadServiceTypes = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const records = [...(await fetchServiceTypes())].sort((a, b) =>
        (a?.service_name || "").localeCompare(b?.service_name || "", undefined, { sensitivity: "base" })
      );
      setServiceTypeRecords(records);
      const names = records.map((r) => r.service_name).filter(Boolean);
      if (names.length > 0) {
        setServiceTypes(names);
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadServiceTypes();
  }, [loadServiceTypes]);

  return {
    serviceTypes,
    serviceTypeRecords,
    loading,
    error,
    refetch: loadServiceTypes,
  };
};

export default useServiceTypes;
