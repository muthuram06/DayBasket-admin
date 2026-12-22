import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";

import type { AuthResponse, User } from "../types";
import { logoutUser } from "../services/authService";

const IDLE_TIMEOUT = 15 * 60 * 1000;
const CHECK_INTERVAL = 10 * 1000;

const LAST_ACTIVITY_KEY = "daybasket_last_activity";
const OFFLINE_SINCE_KEY = "daybasket_offline_since";
const TOKEN_KEY = "daybasket_token";
const USER_KEY = "daybasket_user";

interface AuthContextType {
  user: User | null;
  isAuthenticated: boolean;
  loading: boolean;
  login: (data: AuthResponse) => void;
  logout: () => void;
}

const AuthContext = createContext<AuthContextType | undefined>(
  undefined
);

const normalizeRole = (role?: string) =>
  role?.toUpperCase().replace("ROLE_", "");

const isAllowedAdminRole = (role?: string) =>
  ["ADMIN", "DEMO_ADMIN"].includes(normalizeRole(role) ?? "");

const clearSessionStorage = () => {
  logoutUser();
  localStorage.removeItem(USER_KEY);
  localStorage.removeItem(LAST_ACTIVITY_KEY);
  localStorage.removeItem(OFFLINE_SINCE_KEY);
};

export const AuthProvider = ({
  children,
}: {
  children: ReactNode;
}) => {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  const lastActivityWrite = useRef(0);

  const logout = useCallback(() => {
    clearSessionStorage();
    setUser(null);
  }, []);

  // Restore and validate the existing session.
  useEffect(() => {
    const token = localStorage.getItem(TOKEN_KEY);
    const savedUser = localStorage.getItem(USER_KEY);
    const now = Date.now();

    if (!token || !savedUser) {
      clearSessionStorage();
      setLoading(false);
      return;
    }

    try {
      const parsedUser = JSON.parse(savedUser) as User;

      const lastActivity = Number(
        localStorage.getItem(LAST_ACTIVITY_KEY) || 0
      );

      const offlineSince = Number(
        localStorage.getItem(OFFLINE_SINCE_KEY) || 0
      );

      const sessionExpired =
        !lastActivity ||
        now - lastActivity >= IDLE_TIMEOUT;

      const offlineExpired =
        offlineSince > 0 &&
        now - offlineSince >= IDLE_TIMEOUT;

      if (
        !parsedUser.userId ||
        !parsedUser.email ||
        !isAllowedAdminRole(parsedUser.role) ||
        sessionExpired ||
        offlineExpired
      ) {
        clearSessionStorage();
      } else {
        if (!navigator.onLine && !offlineSince) {
          localStorage.setItem(
            OFFLINE_SINCE_KEY,
            String(now)
          );
        }

        if (navigator.onLine) {
          localStorage.removeItem(OFFLINE_SINCE_KEY);
        }

        setUser(parsedUser);
        lastActivityWrite.current = now;
      }
    } catch {
      clearSessionStorage();
    }

    setLoading(false);
  }, []);

  // Monitor inactivity, offline duration and multiple tabs.
  useEffect(() => {
    if (!user) return;

    const checkSession = () => {
      const lastActivity = Number(
        localStorage.getItem(LAST_ACTIVITY_KEY) || 0
      );

      const offlineSince = Number(
        localStorage.getItem(OFFLINE_SINCE_KEY) || 0
      );

      const now = Date.now();

      if (
        !lastActivity ||
        now - lastActivity >= IDLE_TIMEOUT ||
        (offlineSince > 0 &&
          now - offlineSince >= IDLE_TIMEOUT)
      ) {
        logout();
      }
    };

    const handleActivity = () => {
      if (!localStorage.getItem(TOKEN_KEY)) return;

      const now = Date.now();

      const lastActivity = Number(
        localStorage.getItem(LAST_ACTIVITY_KEY) || 0
      );

      const offlineSince = Number(
        localStorage.getItem(OFFLINE_SINCE_KEY) || 0
      );

      // Never revive an already expired session.
      if (
        !lastActivity ||
        now - lastActivity >= IDLE_TIMEOUT ||
        (offlineSince > 0 &&
          now - offlineSince >= IDLE_TIMEOUT)
      ) {
        logout();
        return;
      }

      if (now - lastActivityWrite.current >= 5000) {
        localStorage.setItem(
          LAST_ACTIVITY_KEY,
          String(now)
        );

        lastActivityWrite.current = now;
      }
    };

    const handleOffline = () => {
      if (!localStorage.getItem(OFFLINE_SINCE_KEY)) {
        localStorage.setItem(
          OFFLINE_SINCE_KEY,
          String(Date.now())
        );
      }
    };

    const handleOnline = () => {
      const offlineSince = Number(
        localStorage.getItem(OFFLINE_SINCE_KEY) || 0
      );

      if (
        offlineSince > 0 &&
        Date.now() - offlineSince >= IDLE_TIMEOUT
      ) {
        logout();
        return;
      }

      localStorage.removeItem(OFFLINE_SINCE_KEY);
      checkSession();
    };

    const handleStorage = (event: StorageEvent) => {
      if (
        event.key === TOKEN_KEY ||
        event.key === USER_KEY
      ) {
        if (
          !localStorage.getItem(TOKEN_KEY) ||
          !localStorage.getItem(USER_KEY)
        ) {
          setUser(null);
        }
      }

      if (
        event.key === LAST_ACTIVITY_KEY ||
        event.key === OFFLINE_SINCE_KEY
      ) {
        checkSession();
      }
    };

    if (!navigator.onLine) {
      handleOffline();
    }

    const activityEvents = [
      "mousedown",
      "mousemove",
      "keydown",
      "touchstart",
      "scroll",
      "click",
    ];

    activityEvents.forEach((event) => {
      window.addEventListener(event, handleActivity);
    });

    window.addEventListener("offline", handleOffline);
    window.addEventListener("online", handleOnline);
    window.addEventListener("storage", handleStorage);

    const interval = window.setInterval(
      checkSession,
      CHECK_INTERVAL
    );

    return () => {
      activityEvents.forEach((event) => {
        window.removeEventListener(event, handleActivity);
      });

      window.removeEventListener("offline", handleOffline);
      window.removeEventListener("online", handleOnline);
      window.removeEventListener("storage", handleStorage);

      window.clearInterval(interval);
    };
  }, [user, logout]);

  // Save the authenticated user.
  const login = (data: AuthResponse) => {
    if (!isAllowedAdminRole(data.role)) {
      throw new Error("Administrator access required");
    }

    const userData: User = {
      userId: data.userId,
      fullName: data.fullName,
      email: data.email,
      role: data.role,
    };

    const now = Date.now();

    localStorage.setItem(
      LAST_ACTIVITY_KEY,
      String(now)
    );

    localStorage.removeItem(OFFLINE_SINCE_KEY);

    lastActivityWrite.current = now;

    setUser(userData);

    localStorage.setItem(
      USER_KEY,
      JSON.stringify(userData)
    );
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        isAuthenticated: !!user,
        loading,
        login,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);

  if (!context) {
    throw new Error("useAuth must be used within AuthProvider");
  }

  return context;
};