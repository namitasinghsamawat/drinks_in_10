import axios from "axios";

const API_URL = import.meta.env.VITE_API_URL || "http://localhost:5000";

const api = axios.create({
  baseURL: API_URL,
  headers: {
    "Content-Type": "application/json",
  },
});

// Add a request interceptor to automatically attach the token
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem("token");
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

// Add a response interceptor to handle errors globally
api.interceptors.response.use(
  (response) => {
    return response;
  },
  (error) => {
    if (error.response && error.response.status === 401) {
      localStorage.removeItem("token");
      const path = window.location.pathname;
      const authPages = ["/login", "/seller/login", "/register", "/seller/register"];
      if (!authPages.includes(path)) {
        const sellerArea = path.startsWith("/seller") || path.startsWith("/admin");
        window.location.href = sellerArea ? "/seller/login" : "/login";
      }
    }
    return Promise.reject(error);
  }
);

export default api;
