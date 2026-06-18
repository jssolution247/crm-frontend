import React, { useState } from "react";
import useUser from "../user/useUser";

const EditUserForm = ({ user, onClose }) => {
  const { updateUser } = useUser();

  const [formData, setFormData] = useState({
    username: user.username || "",
    name: user.name || "", // Add name field
    password: "",
    designation: user.designation || "", // Add designation field
    userGroup: user.userGroup || "user",
    phone: user.phone || "",
    loginStatus: user.loginStatus || "active",
    sipExtension: user.sipExtension || "",
    sipUsername: user.sipUsername || "",
    sipPassword: user.sipPassword || "",
  });

  const [errors, setErrors] = useState({});

  const validate = () => {
    const newErrors = {};
    if (formData.username.length < 3) {
      newErrors.username = "Username must be at least 3 characters";
    }
    if (!/^\d{7,}$/.test(formData.phone)) {
      newErrors.phone = "Phone number must be at least 7 digits";
    }
    return newErrors;
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    const validationErrors = validate();
    if (Object.keys(validationErrors).length > 0) {
      setErrors(validationErrors);
      return;
    }

    const updatedData = {
      username: formData.username,
      name: formData.name, // Include name in update
      designation: formData.designation, // Include designation in update
      userGroup: formData.userGroup,
      phone: formData.phone,
      loginStatus: formData.loginStatus,
      sipExtension: formData.sipExtension,
      sipUsername: formData.sipUsername,
      sipPassword: formData.sipPassword,
    };

    if (formData.password) {
      updatedData.password = formData.password;
    }

    updateUser(user.id, updatedData);
    onClose();
  };

  return (
    <form onSubmit={handleSubmit} className="p-3">
      <div className="mb-3">
        <label className="form-label">Username</label>
        <input
          name="username"
          className="form-control"
          value={formData.username}
          onChange={handleChange}
        />
        {errors.username && <div className="text-danger">{errors.username}</div>}
      </div>

      <div className="mb-3">
        <label className="form-label">Full Name</label>
        <input
          name="name"
          className="form-control"
          value={formData.name}
          onChange={handleChange}
          placeholder="Enter full name"
        />
      </div>

      <div className="mb-3">
        <label className="form-label">Designation</label>
        <input
          name="designation"
          className="form-control"
          value={formData.designation}
          onChange={handleChange}
          placeholder="Enter designation (e.g., Manager, Executive, etc.)"
        />
      </div>

      <div className="mb-3">
        <label className="form-label">Password (leave empty to keep current)</label>
        <input
          type="password"
          name="password"
          className="form-control"
          value={formData.password}
          onChange={handleChange}
        />
      </div>

      <div className="mb-3">
        <label className="form-label">User Group</label>
        <select
          name="userGroup"
          className="form-select"
          value={formData.userGroup}
          onChange={handleChange}
        >
          <option value="admin">Admin</option>
          <option value="teamleader">Team Leader</option>
          <option value="bdm">BDM</option>
          <option value="user">Regular User</option>
          <option value="telecaller-tl">Telecallers TL</option>
          <option value="customer-support">Customer Support</option>
          <option value="tech-team">Tech Team</option>
          <option value="hr">HR</option>
        </select>
      </div>

      <div className="mb-3">
        <label className="form-label">Phone</label>
        <input
          name="phone"
          className="form-control"
          value={formData.phone}
          onChange={handleChange}
        />
        {errors.phone && <div className="text-danger">{errors.phone}</div>}
      </div>

      <div className="mb-3">
        <label className="form-label">Login Status</label>
        <select
          name="loginStatus"
          className="form-select"
          value={formData.loginStatus}
          onChange={handleChange}
        >
          <option value="active">Active</option>
          <option value="inactive">Inactive</option>
        </select>
      </div>

      {/* Conditional SIP Credentials for allowed roles */}
      {['admin', 'teamleader', 'user', 'customer-support', 'hr', 'telecaller-tl'].includes(formData.userGroup) && (
        <div className="mb-3">
          <h6 className="border-bottom pb-2 mb-3 mt-2 text-primary">SIP Connection Credentials (Optional)</h6>
          <div className="row">
            <div className="col-md-4 mb-3">
              <label className="form-label">SIP Extension</label>
              <input
                type="text"
                name="sipExtension"
                className="form-control"
                value={formData.sipExtension}
                onChange={handleChange}
                placeholder="e.g. 701"
              />
            </div>
            <div className="col-md-4 mb-3">
              <label className="form-label">SIP Username</label>
              <input
                type="text"
                name="sipUsername"
                className="form-control"
                value={formData.sipUsername}
                onChange={handleChange}
                placeholder="e.g. 102597701"
              />
            </div>
            <div className="col-md-4 mb-3">
              <label className="form-label">SIP Password</label>
              <input
                type="text"
                name="sipPassword"
                className="form-control"
                value={formData.sipPassword}
                onChange={handleChange}
                placeholder="SIP Password"
              />
            </div>
          </div>
        </div>
      )}

      <div className="d-flex justify-content-end gap-2">
        <button
          type="button"
          className="btn btn-outline-secondary"
          onClick={onClose}
        >
          Cancel
        </button>
        <button type="submit" className="btn btn-primary">
          💾 Save Changes
        </button>
      </div>
    </form>
  );
};

export default EditUserForm;