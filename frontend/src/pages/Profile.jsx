import { useEffect, useState } from "react";
import api from "../services/api";

function Profile() {
  const [profile, setProfile] = useState(null);
  const [form, setForm] = useState({
    email: "",
    phone_number: "",
    language_preference: "",
    address: "",
    city: "",
    state: "",
    pincode: "",
  });
  const [saving, setSaving] = useState(false);

  const fetchProfile = async () => {
    try {
      const token = localStorage.getItem("token");

      const response = await api.get("accounts/profile/", {
        headers: {
          Authorization: `Bearer ${token}`,
        },
        params: {
          user_type: (localStorage.getItem("user_type") || "donor").toUpperCase(),
        },
      });

      setProfile(response.data);
      setForm({
        email: response.data.email || "",
        phone_number: response.data.phone_number || "",
        language_preference: response.data.language_preference || "",
        address: response.data.address || "",
        city: response.data.city || "",
        state: response.data.state || "",
        pincode: response.data.pincode || "",
      });
    } catch (error) {
      console.log(error);
      alert("Failed to load profile");
    }
  };

  useEffect(() => {
    fetchProfile();
  }, []);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm((f) => ({ ...f, [name]: value }));
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      const token = localStorage.getItem("token");
      await api.put(
        "accounts/update-profile/",
        {
          email: form.email,
          phone_number: form.phone_number,
          language_preference: form.language_preference,
          address: form.address,
          city: form.city,
          state: form.state,
          pincode: form.pincode,
        },
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );

      await fetchProfile();
      alert("Profile updated successfully.");
    } catch (err) {
      console.error(err);
      alert("Failed to update profile.");
    } finally {
      setSaving(false);
    }
  };

  if (!profile) {
    return <h3 className="text-center mt-5">Loading...</h3>;
  }

  return (
    <div className="container mt-5">
      <div className="card shadow p-6 max-w-2xl mx-auto">
        <h2 className="text-center mb-4 text-2xl font-bold">My Profile</h2>

        <div className="grid grid-cols-1 gap-3">
          <div>
            <label className="block text-sm font-medium text-slate-700">Username</label>
            <div className="mt-1 text-slate-800">{profile.username}</div>
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700">Email</label>
            <input name="email" value={form.email} onChange={handleChange} className="w-full rounded-md border px-3 py-2" />
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700">Phone</label>
            <input name="phone_number" value={form.phone_number} onChange={handleChange} className="w-full rounded-md border px-3 py-2" />
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700">Language</label>
            <input name="language_preference" value={form.language_preference} onChange={handleChange} className="w-full rounded-md border px-3 py-2" />
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700">Address</label>
            <input name="address" value={form.address} onChange={handleChange} className="w-full rounded-md border px-3 py-2" />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-sm font-medium text-slate-700">City</label>
              <input name="city" value={form.city} onChange={handleChange} className="w-full rounded-md border px-3 py-2" />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700">State</label>
              <input name="state" value={form.state} onChange={handleChange} className="w-full rounded-md border px-3 py-2" />
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700">Pincode</label>
            <input name="pincode" value={form.pincode} onChange={handleChange} className="w-full rounded-md border px-3 py-2" />
          </div>

          <div className="flex items-center gap-3 mt-4">
            <button onClick={handleSave} className="rounded bg-[#1b263b] text-white px-4 py-2" disabled={saving}>
              {saving ? "Saving..." : "Save"}
            </button>
            <button onClick={fetchProfile} className="rounded border px-4 py-2">
              Refresh
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

export default Profile;