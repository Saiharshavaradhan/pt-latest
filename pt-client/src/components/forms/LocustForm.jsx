import React from "react";

export default function LocustForm({ config, setConfig }) {
  const handleChange = (e) => {
    setConfig({ ...config, [e.target.name]: e.target.value });
  };

  return (
    <div className="space-y-2">
      <input
        type="number"
        name="users"
        placeholder="Number of Users"
        value={config.users || ""}
        onChange={handleChange}
        className="border p-2 w-full rounded"
      />
      <input
        type="number"
        name="spawnRate"
        placeholder="Spawn Rate (users/sec)"
        value={config.spawnRate || ""}
        onChange={handleChange}
        className="border p-2 w-full rounded"
      />
      <input
        type="number"
        name="duration"
        placeholder="Test Duration (seconds)"
        value={config.duration || ""}
        onChange={handleChange}
        className="border p-2 w-full rounded"
      />
    </div>
  );
}
