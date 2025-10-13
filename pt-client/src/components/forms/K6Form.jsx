import React from "react";

export default function K6Form({ config, setConfig }) {
  const handleChange = (e) => {
    setConfig({ ...config, [e.target.name]: e.target.value });
  };

  return (
    <div className="space-y-2">
      <input
        type="number"
        name="virtualUsers"
        placeholder="Virtual Users"
        value={config.virtualUsers || ""}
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
