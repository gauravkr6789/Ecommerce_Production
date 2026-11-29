import { useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../../hooks/auth/useAuth.js";

const GoogleCallback = () => {
  const navigate = useNavigate();
  const { googleLogin } = useAuth();

  useEffect(() => {
    const params = new URLSearchParams(window.location.hash.replace(/^#/, ""));
    const token = params.get("token");
    if (!token) { navigate("/login", { replace: true }); return; }
    window.history.replaceState({}, document.title, window.location.pathname);
    googleLogin(token)
      .then((user) => navigate(user.role === "admin" ? "/admin" : user.role === "delivery" ? "/delivery" : "/", { replace: true }))
      .catch(() => navigate("/login", { replace: true }));
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return <div className="flex min-h-screen items-center justify-center bg-slate-50 text-sm text-slate-600 dark:bg-slate-950 dark:text-slate-300">Signing you in securely...</div>;
};

export default GoogleCallback;
