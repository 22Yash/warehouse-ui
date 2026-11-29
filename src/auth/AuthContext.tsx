import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from "react";
import { useNavigate } from "react-router-dom";
import {
  apiGet,
  apiPost,
  registerUnauthorizedHandler,
} from "../api/client";
import type { LoginResponse, User } from "../types";
import {
  clearStoredToken,
  getStoredToken,
  setStoredToken,
} from "./tokenStorage";

interface AuthContextValue {
  user: User | null;
  loading: boolean;
  login: (username: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState<boolean>(() => Boolean(getStoredToken()));
  const navigate = useNavigate();

  useEffect(() => {
    registerUnauthorizedHandler(() => {
      clearStoredToken();
      setUser(null);
      navigate("/login", { replace: true });
    });
    return () => registerUnauthorizedHandler(null);
  }, [navigate]);

  useEffect(() => {
    const token = getStoredToken();
    if (!token) {
      setLoading(false);
      return;
    }

    const controller = new AbortController();
    apiGet<User>("/api/auth/me/", { signal: controller.signal })
      .then((me) => {
        setUser(me);
      })
      .catch(() => {
        if (!controller.signal.aborted) {
          setUser(null);
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      });

    return () => controller.abort();
  }, []);

  const login = useCallback(async (username: string, password: string) => {
    const data = await apiPost<LoginResponse>(
      "/api/auth/login/",
      { username, password },
      { skipAuth: true }
    );
    setStoredToken(data.token);
    setUser(data.user);
  }, []);

  const logout = useCallback(async () => {
    try {
      if (getStoredToken()) {
        await apiPost<void>("/api/auth/logout/");
      }
    } catch {
      // Clear local session even if server logout call fails.
    } finally {
      clearStoredToken();
      setUser(null);
      navigate("/login", { replace: true });
    }
  }, [navigate]);

  return (
    <AuthContext.Provider value={{ user, loading, login, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error("useAuth must be used inside AuthProvider.");
  }
  return ctx;
}
