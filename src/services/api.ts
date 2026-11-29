import axios from "axios";

const api = axios.create({
  baseURL:
    import.meta.env.VITE_API_BASE_URL ||
    "http://localhost:8080/api",
  headers: {
    "Content-Type": "application/json",
  },
  timeout: 15000,
});

// Attach the latest token to every API request.
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem("daybasket_token");

    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    } else {
      delete config.headers.Authorization;
    }

    return config;
  },
  (error) => Promise.reject(error)
);

export const setAuthToken = (token: string | null) => {
  if (token) {
    localStorage.setItem("daybasket_token", token);
  } else {
    localStorage.removeItem("daybasket_token");
  }
};

// Do not automatically delete the token on every 401.
// Preserve it while diagnosing authentication failures.
api.interceptors.response.use(
  (response) => response,
  (error) => Promise.reject(error)
);

export default api;