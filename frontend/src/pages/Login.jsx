import { useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { FaEye, FaEyeSlash } from "react-icons/fa";
import api from "../services/api";

function Login() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const roleParam = searchParams.get("role");
  const role = roleParam === "ngo" ? "ngo" : (roleParam === "admin" ? "admin" : "donor");

  const [showPassword, setShowPassword] = useState(false);
  const [formData, setFormData] = useState({
    email: "",
    password: "",
  });
  const [loading, setLoading] = useState(false);
  const [toast, setToast] = useState({ show: false, message: "", type: "success" });

  const triggerToast = (message, type = "success") => {
    setToast({ show: true, message, type });
    setTimeout(() => setToast(prev => ({ ...prev, show: false })), 4000);
  };

  const handleChange = (e) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value,
    });
  };

  const handleSubmit = async (e) => {
    if (e) e.preventDefault();
    setLoading(true);

    try {
      const response = await api.post("accounts/login/", {
        username: formData.email,
        password: formData.password,
        user_type: role.toUpperCase(),
      });

      completeLoginWithData(response.data);
    } catch (err) {
      triggerToast(err.response?.data?.message || err.response?.data?.error || "Invalid credentials", "error");
    }

    setLoading(false);
  };

  const completeLoginWithData = (data) => {
    localStorage.setItem("user_type", (data.user_type || role).toLowerCase());
    localStorage.setItem(
      "user_name",
      data.name || data.username || data.ngo_name || ""
    );
    localStorage.setItem("token", data.access || "");
    localStorage.setItem("refresh", data.refresh || "");

    const userType = (data.user_type || role).toLowerCase();
    if (userType === "ngo") {
      navigate("/ngo-dashboard");
    } else if (userType === "admin") {
      navigate("/admin-dashboard");
    } else {
      navigate("/dashboard");
    }
  };

  const registerLink = role === "ngo" ? "/register?role=ngo" : "/register?role=donor";

  return (
    <div className="min-h-screen bg-linear-to-br from-[#1b263b] via-[#22324b] to-[#415a77] flex items-center justify-center relative overflow-hidden px-4">
      <div className="absolute -top-20 -left-20 h-72 w-72 rounded-full bg-[#e2b96f]/10 blur-3xl" />
      <div className="absolute bottom-0 right-0 h-96 w-96 rounded-full bg-white/10 blur-3xl" />

      <div className="relative w-full max-w-lg">
        <div className="rounded-[1.75rem] border border-white/10 bg-white p-8 shadow-2xl shadow-black/30">
            <>
              <h1 className="text-center text-3xl font-extrabold text-[#1b263b]">
                {role === "ngo" ? "NGO Login" : (role === "admin" ? "Admin Login" : "Donor Login")}
              </h1>
              <p className="mb-8 mt-2 text-center text-sm text-slate-500">
                {role === "ngo"
                  ? "Welcome back! Login to your NGO account"
                  : (role === "admin"
                      ? "System administrator credentials required"
                      : "Welcome back! Login to your donor account")}
              </p>

              <form onSubmit={handleSubmit} className="space-y-5">
                <div>
                  <label className="mb-2 block font-medium text-slate-700">
                    Email Address
                  </label>
                  <input
                    type="email"
                    name="email"
                    value={formData.email}
                    onChange={handleChange}
                    placeholder={role === "ngo" ? "Enter NGO email" : (role === "admin" ? "Enter admin email" : "Enter your email")}
                    required
                    className="w-full rounded-xl border border-gray-300 px-4 py-3 outline-none transition focus:border-[#1b263b] focus:ring-4 focus:ring-[#1b263b]/10"
                  />
                </div>

                <div>
                  <label className="mb-2 block font-medium text-slate-700">
                    Password
                  </label>
                  <div className="relative">
                    <input
                      type={showPassword ? "text" : "password"}
                      name="password"
                      value={formData.password}
                      onChange={handleChange}
                      placeholder="Enter your password"
                      required
                      className="w-full rounded-xl border border-gray-300 px-4 py-3 pr-12 outline-none transition focus:border-[#1b263b] focus:ring-4 focus:ring-[#1b263b]/10"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-500 hover:text-[#1b263b]"
                    >
                      {showPassword ? <FaEyeSlash /> : <FaEye />}
                    </button>
                  </div>
                </div>

                <button
                  type="submit"
                  className="w-full rounded-xl bg-[#1b263b] py-3 font-semibold text-white shadow-lg transition duration-300 hover:bg-[#415a77]"
                >
                  {loading ? "Signing In..." : "Login →"}
                </button>

                <div className="rounded-xl border border-dashed border-slate-300 bg-slate-50 p-4 text-sm text-slate-600">
                  {role === "ngo"
                    ? "New NGO? Create your account and wait for approval."
                    : (role === "admin"
                        ? "System admin portal. Account access is managed by developers."
                        : "New donor? Create your donor account to continue.")}
                </div>
              </form>

              {role !== "admin" && (
                <div className="mt-8 text-center text-sm text-gray-600">
                  Don&apos;t have an account?{" "}
                  <Link to={registerLink} className="font-semibold text-[#1b263b] hover:underline">
                    Register
                  </Link>
                </div>
              )}
            </>

          <div className="mt-4 text-center text-sm">
            <Link to="/" className="text-slate-500 hover:text-[#1b263b]">
              ← Back to Home
            </Link>
          </div>
        </div>
      </div>

      {/* Professional Toast Popup */}
      {toast.show && (
        <div className={`fixed bottom-6 right-6 px-5 py-3.5 rounded-2xl shadow-2xl z-50 flex items-center gap-2.5 border text-xs font-bold transition-all duration-300 animate-slideUp text-white ${
          toast.type === "error"
            ? "bg-rose-600 border-rose-500"
            : "bg-slate-900 border-slate-800"
        }`}>
          <span>{toast.type === "error" ? "❌" : "✨"}</span>
          <span>{toast.message}</span>
        </div>
      )}
    </div>
  );
}

export default Login;