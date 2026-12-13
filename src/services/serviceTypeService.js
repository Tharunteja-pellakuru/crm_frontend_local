import { API_ENDPOINTS } from "../constants/config";
import { getAuthHeaders } from "../utils/auth";

const parseResponse = async (res, fallbackMessage) => {
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.message || fallbackMessage);
  }
  return data;
};

export const fetchServiceTypes = async () => {
  const res = await fetch(API_ENDPOINTS.SERVICE_TYPES, {
    headers: getAuthHeaders(),
  });
  const data = await parseResponse(res, "Failed to fetch service types");
  return Array.isArray(data.service_types) ? data.service_types : [];
};

export const fetchServiceTypeById = async (id) => {
  const res = await fetch(API_ENDPOINTS.SERVICE_TYPE_BY_ID(id), {
    headers: getAuthHeaders(),
  });
  const data = await parseResponse(res, "Failed to fetch service type");
  return data.service_type;
};

export const createServiceType = async (serviceName) => {
  const res = await fetch(API_ENDPOINTS.ADD_SERVICE_TYPE, {
    method: "POST",
    headers: getAuthHeaders(),
    body: JSON.stringify({ service_name: serviceName }),
  });
  const data = await parseResponse(res, "Failed to create service type");
  return data.service_type;
};

export const updateServiceType = async (id, serviceName) => {
  const res = await fetch(API_ENDPOINTS.UPDATE_SERVICE_TYPE(id), {
    method: "PUT",
    headers: getAuthHeaders(),
    body: JSON.stringify({ service_name: serviceName }),
  });
  const data = await parseResponse(res, "Failed to update service type");
  return data.service_type;
};

export const deleteServiceType = async (id) => {
  const res = await fetch(API_ENDPOINTS.DELETE_SERVICE_TYPE(id), {
    method: "DELETE",
    headers: getAuthHeaders(),
  });
  return parseResponse(res, "Failed to delete service type");
};
