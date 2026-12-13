// Central configuration for API and other constants
export const BASE_URL = "https://crmadmin.whysocial.in";
// export const LOCAL_BASE_URL = "http://localhost:5001";

// API Endpoints
export const API_ENDPOINTS = {
  ADMIN_USERS: `${BASE_URL}/api/admin-users`,
  UPDATE_ADMIN: (id) => `${BASE_URL}/api/admin-users/update/${id}`,
  SERVICE_TYPES: `${BASE_URL}/api/get-service-types`,
  SERVICE_TYPE_BY_ID: (id) => `${BASE_URL}/api/get-service-type/${id}`,
  ADD_SERVICE_TYPE: `${BASE_URL}/api/add-service-type`,
  UPDATE_SERVICE_TYPE: (id) => `${BASE_URL}/api/update-service-type/${id}`,
  DELETE_SERVICE_TYPE: (id) => `${BASE_URL}/api/delete-service-type/${id}`,
};

export const DEFAULT_SERVICE_TYPES = [
  "AMC / Technology Support",
  "Custom Web Application",
  "E-commerce Development",
  "Mobile App Development",
  "Other Technology Requirement",
  "SEO / AEO / GEO",
  "UI/UX Design",
  "Website Development",
];

export const GOOGLE_CLIENT_ID = "774870383912-a71ldaj2fqmposgjcp66fqvebp3ae57f.apps.googleusercontent.com"; // Replace with actual Client ID

export const ACQUISITIONS_API =
  "https://anandpohankar.com/invoicing/psmpl/apis/acquisitions.php?api_key=343d6b76fe297d2f5cabbccc0436148e57d3c234eb7514b1";

export const DEFAULT_ACQUISITION_SOURCES = [
  "Bark",
  "eParivartan",
  "Google",
  "Instagram Ad",
  "Leadzo",
  "LinkedIn",
  "Organic",
  "Referral - Current Client",
  "Request",
  "Selyst",
];

export default {
  BASE_URL,
  API_ENDPOINTS,
};
