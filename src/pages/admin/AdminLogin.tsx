import { useState, type FormEvent } from "react";
import { Navigate, useNavigate } from "react-router-dom";
import {
  LockKeyhole,
  Mail,
  ShoppingBasket,
} from "lucide-react";

import { loginUser, logoutUser } from "../../services/authService";
import { setAuthToken } from "../../services/api";
import { useAuth } from "../../context/AuthContext";

const AdminLogin = () => {
  const navigate = useNavigate();

  const {
    login,
    user,
    isAuthenticated,
    loading: authLoading,
    logout,
  } = useAuth();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const role = user?.role?.toUpperCase().replace("ROLE_", "");

  if (
    !authLoading &&
    isAuthenticated &&
    (role === "ADMIN" || role === "DEMO_ADMIN")
  ) {
    return <Navigate to="/admin" replace />;
  }

  const handleSubmit = async (
    event: FormEvent<HTMLFormElement>
  ) => {
    event.preventDefault();

    setError("");
    setLoading(true);

    try {
      const response = await loginUser({
        email: email.trim(),
        password,
      });

      const responseRole = response.role
        ?.toUpperCase()
        .replace("ROLE_", "");

      if (!["ADMIN", "DEMO_ADMIN"].includes(responseRole)) {
        setAuthToken(null);
        localStorage.removeItem("daybasket_user");
        logout();

        setError("Access denied. An administrator account is required.");
        return;
      }

      setAuthToken(response.token);
      login(response);

      navigate("/admin", { replace: true });
    } catch (err: unknown) {
      logoutUser();
      localStorage.removeItem("daybasket_user");

      const message =
        typeof err === "object" &&
        err !== null &&
        "response" in err
          ? (
              err as {
                response?: {
                  data?: {
                    message?: string;
                  };
                };
              }
            ).response?.data?.message
          : undefined;

      setError(
        message || "Login failed. Please check your credentials."
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-slate-100 px-4">
      <div className="w-full max-w-md rounded-2xl bg-white p-8 shadow-xl">
        <div className="mb-7 text-center">
          <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-emerald-600 text-white">
            <ShoppingBasket size={28} />
          </div>

          <h1 className="text-2xl font-bold text-slate-900">
            DayBasket Admin
          </h1>

          <p className="mt-2 text-sm text-slate-500">
            Sign in to explore the administration portal
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-5">
          <div>
            <label
              htmlFor="admin-email"
              className="mb-2 block text-sm font-medium text-slate-700"
            >
              Email address
            </label>

            <div className="flex items-center rounded-lg border border-slate-300 px-3 focus-within:border-emerald-600">
              <Mail size={18} className="text-slate-400" />

              <input
                id="admin-email"
                type="email"
                autoComplete="username"
                required
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                placeholder="Enter administrator email"
                className="w-full border-0 px-3 py-3 outline-none"
              />
            </div>
          </div>

          <div>
            <label
              htmlFor="admin-password"
              className="mb-2 block text-sm font-medium text-slate-700"
            >
              Password
            </label>

            <div className="flex items-center rounded-lg border border-slate-300 px-3 focus-within:border-emerald-600">
              <LockKeyhole size={18} className="text-slate-400" />

              <input
                id="admin-password"
                type="password"
                autoComplete="current-password"
                required
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                placeholder="Enter password"
                className="w-full border-0 px-3 py-3 outline-none"
              />
            </div>
          </div>

          {error && (
            <p role="alert" className="rounded-lg bg-red-50 p-3 text-sm text-red-700">
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full rounded-lg bg-emerald-600 py-3 font-semibold text-white transition hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {loading ? "Signing in..." : "Sign in"}
          </button>
        </form>

        <p className="mt-6 text-center text-xs text-slate-400">
          DayBasket Administration Portal
        </p>
      </div>
    </div>
  );
};

export default AdminLogin;