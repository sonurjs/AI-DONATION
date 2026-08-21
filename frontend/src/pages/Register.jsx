import { useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { FaEye, FaEyeSlash } from "react-icons/fa";
import api from "../services/api";

function Register() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const role = searchParams.get("role") === "ngo" ? "ngo" : "donor";

  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [toast, setToast] = useState({ show: false, message: "", type: "success" });

  const triggerToast = (message, type = "success") => {
    setToast({ show: true, message, type });
    setTimeout(() => setToast(prev => ({ ...prev, show: false })), 4000);
  };

  const [formData, setFormData] = useState({
    name: "",
    email: "",
    phone_number: "",
    password: "",
    confirm_password: "",
    language_preference: "English",
    address: "",
    city: "",
    state: "",
    pincode: "",
    ngo_name: "",
    description: "",
    registration_no: "",
    email_id: "",
    phone_no: "",
    website_link: "",
    language: "English",
  });

  const handleChange = (e) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value,
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (formData.password !== formData.confirm_password) {
      triggerToast("Passwords do not match.", "error");
      return;
    }

    setLoading(true);

    try {
      if (role === "ngo") {
        await api.post("ngos/register/", {
          username: formData.email_id,
          email: formData.email_id,
          password: formData.password,
          confirm_password: formData.confirm_password,
          ngo_name: formData.ngo_name,
          description: formData.description,
          registration_number: formData.registration_no,
          phone_number: formData.phone_no,
          website_link: formData.website_link,
          address: formData.address,
          state: formData.state,
          city: formData.city,
          pincode: formData.pincode,
          language: formData.language,
        });

        triggerToast("NGO registered successfully. Your account is pending approval.");
        setTimeout(() => navigate("/login?role=ngo"), 1500);
      } else {
        await api.post("accounts/register/", {
          username: formData.email,
          email: formData.email,
          password: formData.password,
          confirm_password: formData.confirm_password,
          phone_number: formData.phone_number,
          language_preference: formData.language_preference,
          address: formData.address,
          city: formData.city,
          state: formData.state,
          pincode: formData.pincode,
        });

        triggerToast("Registration Successful!");
        setTimeout(() => navigate("/login?role=donor"), 1500);
      }
    } catch (err) {
      const errors = err.response?.data;
      const firstError = errors ? Object.values(errors)[0] : null;
      triggerToast(Array.isArray(firstError) ? firstError[0] : err.response?.data?.message || "Registration Failed", "error");
    }

    setLoading(false);
  };

  const title = role === "ngo" ? "Create NGO Account" : "Create Donor Account";
  const subtitle =
    role === "ngo"
      ? "Register your NGO and wait for admin approval"
      : "Join us and start making a difference today";

  return (
    <div className="min-h-screen bg-linear-to-br from-[#1b263b] via-[#22324b] to-[#415a77] px-4 py-10 text-white">
      <div className="mx-auto w-full max-w-4xl">
        <div className="rounded-[1.75rem] border border-white/10 bg-white p-8 text-slate-900 shadow-2xl shadow-black/30">
          <h1 className="text-center text-3xl font-extrabold text-[#1b263b]">{title}</h1>
          <p className="mb-8 mt-2 text-center text-sm text-slate-500">{subtitle}</p>

          <form onSubmit={handleSubmit} className="space-y-6">
            {role === "donor" ? (
              <>
                <div className="grid gap-4 md:grid-cols-2">
                  <Field label="Full Name *" name="name" value={formData.name} onChange={handleChange} placeholder="Enter your full name" />
                  <Field label="Email Address *" name="email" type="email" value={formData.email} onChange={handleChange} placeholder="Enter your email" />
                  <Field label="Phone Number *" name="phone_number" value={formData.phone_number} onChange={handleChange} placeholder="10 digit number" />
                  <Field label="Language Preference" name="language_preference" value={formData.language_preference} onChange={handleChange} placeholder="English" />
                </div>

                <div>
                  <label className="mb-2 block font-medium text-slate-700">Address *</label>
                  <textarea
                    name="address"
                    rows="3"
                    value={formData.address}
                    onChange={handleChange}
                    placeholder="Enter your full address"
                    className="w-full rounded-xl border border-gray-300 px-4 py-3 outline-none transition focus:border-[#1b263b] focus:ring-4 focus:ring-[#1b263b]/10"
                  />
                </div>

                <div className="grid gap-4 md:grid-cols-3">
                  <Field label="City *" name="city" value={formData.city} onChange={handleChange} placeholder="City" />
                  <Field label="State *" name="state" value={formData.state} onChange={handleChange} placeholder="State" />
                  <Field label="Pincode *" name="pincode" value={formData.pincode} onChange={handleChange} placeholder="6 digit pincode" />
                </div>
              </>
            ) : (
              <>
                <div className="grid gap-4 md:grid-cols-2">
                  <Field label="NGO Name *" name="ngo_name" value={formData.ngo_name} onChange={handleChange} placeholder="Enter NGO name" />
                  <Field label="Registration No *" name="registration_no" value={formData.registration_no} onChange={handleChange} placeholder="Registration number" />
                  <Field label="Email Address *" name="email_id" type="email" value={formData.email_id} onChange={handleChange} placeholder="Enter NGO email" />
                  <Field label="Phone Number *" name="phone_no" value={formData.phone_no} onChange={handleChange} placeholder="10 digit number" />
                  <Field label="Website Link" name="website_link" value={formData.website_link} onChange={handleChange} placeholder="https://..." />
                  <Field label="Language" name="language" value={formData.language} onChange={handleChange} placeholder="English" />
                </div>

                <div>
                  <label className="mb-2 block font-medium text-slate-700">Description *</label>
                  <textarea
                    name="description"
                    rows="3"
                    value={formData.description}
                    onChange={handleChange}
                    placeholder="Describe the NGO mission"
                    className="w-full rounded-xl border border-gray-300 px-4 py-3 outline-none transition focus:border-[#1b263b] focus:ring-4 focus:ring-[#1b263b]/10"
                  />
                </div>

                <div>
                  <label className="mb-2 block font-medium text-slate-700">Address *</label>
                  <textarea
                    name="address"
                    rows="3"
                    value={formData.address}
                    onChange={handleChange}
                    placeholder="Enter address"
                    className="w-full rounded-xl border border-gray-300 px-4 py-3 outline-none transition focus:border-[#1b263b] focus:ring-4 focus:ring-[#1b263b]/10"
                  />
                </div>

                <div className="grid gap-4 md:grid-cols-3">
                  <Field label="City *" name="city" value={formData.city} onChange={handleChange} placeholder="City" />
                  <Field label="State *" name="state" value={formData.state} onChange={handleChange} placeholder="State" />
                  <Field label="Pincode *" name="pincode" value={formData.pincode} onChange={handleChange} placeholder="6 digit pincode" />
                </div>
              </>
            )}

            <div className="grid gap-4 md:grid-cols-2">
              <div>
                <label className="mb-2 block font-medium text-slate-700">Password *</label>
                <div className="relative">
                  <input
                    type={showPassword ? "text" : "password"}
                    name="password"
                    value={formData.password}
                    onChange={handleChange}
                    placeholder="Enter password"
                    className="w-full rounded-xl border border-gray-300 px-4 py-3 pr-12 outline-none transition focus:border-[#1b263b] focus:ring-4 focus:ring-[#1b263b]/10"
                  />
                  <button type="button" onClick={() => setShowPassword(!showPassword)} className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-500">
                    {showPassword ? <FaEyeSlash /> : <FaEye />}
                  </button>
                </div>
              </div>

              <div>
                <label className="mb-2 block font-medium text-slate-700">Confirm Password *</label>
                <div className="relative">
                  <input
                    type={showConfirmPassword ? "text" : "password"}
                    name="confirm_password"
                    value={formData.confirm_password}
                    onChange={handleChange}
                    placeholder="Confirm password"
                    className="w-full rounded-xl border border-gray-300 px-4 py-3 pr-12 outline-none transition focus:border-[#1b263b] focus:ring-4 focus:ring-[#1b263b]/10"
                  />
                  <button type="button" onClick={() => setShowConfirmPassword(!showConfirmPassword)} className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-500">
                    {showConfirmPassword ? <FaEyeSlash /> : <FaEye />}
                  </button>
                </div>
              </div>
            </div>

            <button
              type="submit"
              className="w-full rounded-xl bg-[#1b263b] py-3 font-semibold text-white shadow-lg transition hover:bg-[#415a77]"
            >
              {loading ? "Creating Account..." : role === "ngo" ? "Register NGO →" : "Create Account →"}
            </button>
          </form>

          <div className="mt-6 text-center text-sm text-gray-600">
            Already have an account?{" "}
            <Link to={role === "ngo" ? "/login?role=ngo" : "/login?role=donor"} className="font-semibold text-[#1b263b] hover:underline">
              Login here
            </Link>
          </div>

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

function Field({ label, name, value, onChange, placeholder, type = "text" }) {
  return (
    <div>
      <label className="mb-2 block font-medium text-slate-700">{label}</label>
      <input
        type={type}
        name={name}
        value={value}
        onChange={onChange}
        placeholder={placeholder}
        className="w-full rounded-xl border border-gray-300 px-4 py-3 outline-none transition focus:border-[#1b263b] focus:ring-4 focus:ring-[#1b263b]/10"
      />
    </div>
  );
}

export default Register;