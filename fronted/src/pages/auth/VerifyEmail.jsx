import { useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { CheckCircle2, MailCheck, ShieldAlert } from "lucide-react";
import axiosInstance from "../../services/Axios.js";

const VerifyEmail = () => {
  const [params] = useSearchParams();
  const token = params.get("token");
  const [status, setStatus] = useState(token ? "ready" : "error");
  const [message, setMessage] = useState(token ? "Confirm your email address to activate your account." : "Verification token is missing. Open the complete link from your email.");
  const verify = async () => {
    try {
      setStatus("loading");
      const { data } = await axiosInstance.post("/auth/verify-email", { token });
      setStatus("success");
      setMessage(data.message || "Email verified successfully. You can now log in.");
    } catch (error) {
      setStatus("error");
      setMessage(error.response?.data?.message || "Verification link is invalid or expired.");
    }
  };
  const Icon = status === "success" ? CheckCircle2 : status === "error" ? ShieldAlert : MailCheck;
  return <main className="flex min-h-screen items-center justify-center bg-slate-100 px-4 dark:bg-slate-950"><section className="w-full max-w-md rounded-3xl border border-slate-200 bg-white p-8 text-center shadow-xl dark:border-slate-800 dark:bg-slate-900"><span className={`mx-auto grid h-16 w-16 place-items-center rounded-2xl ${status === "success" ? "bg-emerald-50 text-emerald-600" : status === "error" ? "bg-red-50 text-red-600" : "bg-indigo-50 text-indigo-600"}`}><Icon size={30}/></span><h1 className="mt-5 text-2xl font-bold text-slate-900 dark:text-white">{status === "success" ? "Email verified" : status === "error" ? "Verification unavailable" : status === "loading" ? "Verifying email..." : "Verify your email"}</h1><p className="mt-3 text-sm leading-6 text-slate-500">{message}</p>{status === "ready"&&<button onClick={verify} className="mt-6 w-full rounded-xl bg-indigo-600 px-5 py-3 font-semibold text-white hover:bg-indigo-700">Verify email address</button>}{status === "loading"&&<div className="mx-auto mt-6 h-6 w-6 animate-spin rounded-full border-2 border-indigo-200 border-t-indigo-600"/>}{status === "success"&&<Link to="/login" className="mt-6 inline-flex rounded-xl bg-indigo-600 px-6 py-3 font-semibold text-white hover:bg-indigo-700">Go to login</Link>}{status === "error"&&<Link to="/login" className="mt-6 inline-flex rounded-xl border px-6 py-3 font-semibold">Back to login</Link>}</section></main>;
};

export default VerifyEmail;
