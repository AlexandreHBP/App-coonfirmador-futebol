/**
 * Instância única do Axios. A versão da API NÃO fica aqui: cada service
 * informa o seu caminho (ex.: '/v1/groups'). O token vem do localStorage.
 */
import axios from "axios";

export const TOKEN_KEY = "token";
export const USER_KEY = "user";
export const UNAUTHORIZED_EVENT = "auth:unauthorized";

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || "/api",
  headers: { "Content-Type": "application/json" },
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem(TOKEN_KEY);
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401 && localStorage.getItem(TOKEN_KEY)) {
      localStorage.removeItem(TOKEN_KEY);
      localStorage.removeItem(USER_KEY);
      // Quem decide o redirecionamento é o React (AuthProvider/PrivateRoute).
      window.dispatchEvent(new Event(UNAUTHORIZED_EVENT));
    }
    return Promise.reject(error);
  },
);

export default api;
