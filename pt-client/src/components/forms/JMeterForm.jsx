import React from "react";

export default function JMeterForm({ config, setConfig }) {
  const handleChange = (e) => {
    setConfig({ ...config, [e.target.name]: e.target.value });
  };

  return (
    <div className="space-y-2">
      <input
        type="number"
        name="users"
        placeholder="No. of Users"
        value={config.users || ""}
        onChange={handleChange}
        className="border p-2 w-full rounded"
      />
      <input
        type="number"
        name="loopCount"
        placeholder="Loop Count"
        value={config.loopCount || ""}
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
      <input
        type="number"
        name="rampUp"
        placeholder="ramp up"
        value={config.rampUp || ""}
        onChange={handleChange}
        className="border p-2 w-full rounded"
      />
    </div>
  );
}
