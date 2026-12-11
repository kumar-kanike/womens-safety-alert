const API_URL = (import.meta.env.VITE_API_URL || (import.meta.env.DEV ? "http://localhost:5000/api" : "")).replace(/\/+$/, "");

// Get token from localStorage
const getToken = () => localStorage.getItem("token");

const apiRequest = async (endpoint, options = {}, includeAuth = false) => {
  if (!API_URL) {
    throw new Error("Backend API is not configured. Set VITE_API_URL to your deployed backend URL.");
  }

  const headers = {
    "Content-Type": "application/json",
    ...options.headers,
  };

  // Add authorization header if required
  if (includeAuth) {
    const token = getToken();
    if (token) {
      headers.Authorization = `Bearer ${token}`;
    }
  }

  let response;
  try {
    response = await fetch(`${API_URL}${endpoint}`, {
      ...options,
      headers,
    });
  } catch {
    throw new Error("Cannot reach the server. Check your internet connection.");
  }

  let data = {};
  try {
    data = await response.json();
  } catch {
    // Non-JSON body (e.g. a proxy error page); fall through to the generic message.
  }

  if (!response.ok) {
    // Handle unauthorized (401) by clearing token
    if (response.status === 401) {
      localStorage.removeItem("token");
      window.dispatchEvent(new CustomEvent("logout"));
    }
    throw new Error(data.message || data.errors?.[0]?.message || "Something went wrong");
  }

  return data;
};

export const registerUser = (userData) =>
  apiRequest("/auth/register", {
    method: "POST",
    body: JSON.stringify(userData),
  });

export const loginUser = (credentials) =>
  apiRequest("/auth/login", {
    method: "POST",
    body: JSON.stringify(credentials),
  });

// Authenticated endpoints
export const getCurrentUser = () =>
  apiRequest("/auth/me", {}, true);

export const getProfile = () =>
  apiRequest("/users/profile", {}, true);

export const updateProfile = (profileData) =>
  apiRequest("/users/profile", {
    method: "PATCH",
    body: JSON.stringify(profileData),
  }, true);

export const changePassword = (passwordData) =>
  apiRequest("/users/change-password", {
    method: "PATCH",
    body: JSON.stringify(passwordData),
  }, true);

export const deleteAccount = () =>
  apiRequest("/users/account", {
    method: "DELETE",
  }, true);

// Contacts endpoints
export const getContacts = () =>
  apiRequest("/contacts", {}, true);

export const addContact = (contactData) =>
  apiRequest("/contacts", {
    method: "POST",
    body: JSON.stringify(contactData),
  }, true);

export const updateContact = (contactId, contactData) =>
  apiRequest(`/contacts/${contactId}`, {
    method: "PATCH",
    body: JSON.stringify(contactData),
  }, true);

export const deleteContact = (contactId) =>
  apiRequest(`/contacts/${contactId}`, {
    method: "DELETE",
  }, true);

// Alerts endpoints
export const getAlerts = () =>
  apiRequest("/alerts", {}, true);

export const getAlert = (alertId) =>
  apiRequest(`/alerts/${alertId}`, {}, true);

export const createSOSAlert = (location) =>
  apiRequest("/alerts", {
    method: "POST",
    body: JSON.stringify(location),
  }, true);

export const cancelSOSAlert = (alertId) =>
  apiRequest(`/alerts/${alertId}/cancel`, {
    method: "PATCH",
  }, true);

export const resolveSOSAlert = (alertId) =>
  apiRequest(`/alerts/${alertId}/resolve`, {
    method: "PATCH",
  }, true);

export const getAlertNotifications = (alertId) =>
  apiRequest(`/alerts/${alertId}/notifications`, {}, true);

// Location endpoints
export const addLocationUpdate = (alertId, location) =>
  apiRequest(`/alerts/${alertId}/location`, {
    method: "POST",
    body: JSON.stringify(location),
  }, true);

export const getLocationHistory = (alertId) =>
  apiRequest(`/alerts/${alertId}/location`, {}, true);
