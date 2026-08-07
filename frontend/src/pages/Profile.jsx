import { useEffect, useState } from "react";
import api from "../services/api";

function Profile() {
  const [profile, setProfile] = useState(null);

  useEffect(() => {
    const fetchProfile = async () => {
      try {
        const token = localStorage.getItem("access");

        const response = await api.get("accounts/profile/", {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        });

        setProfile(response.data.user_details);
      } catch (error) {
        console.log(error);
        alert("Failed to load profile");
      }
    };

    fetchProfile();
  }, []);

  if (!profile) {
    return <h3 className="text-center mt-5">Loading...</h3>;
  }

  return (
    <div className="container mt-5">
      <div className="card shadow p-4">
        <h2 className="text-center mb-4">My Profile</h2>

        <p><strong>Username:</strong> {profile.username}</p>
        <p><strong>Email:</strong> {profile.email}</p>
        <p><strong>Phone:</strong> {profile.phone_number}</p>
        <p><strong>Language:</strong> {profile.language_preference}</p>
        <p><strong>Address:</strong> {profile.address}</p>
        <p><strong>City:</strong> {profile.city}</p>
        <p><strong>State:</strong> {profile.state}</p>
        <p><strong>Pincode:</strong> {profile.pincode}</p>
      </div>
    </div>
  );
}

export default Profile;