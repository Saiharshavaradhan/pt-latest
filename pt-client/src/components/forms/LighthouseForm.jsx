import React from "react";

export default function LighthouseForm({ config, setConfig }) {
  const handleChange = (e) => {
    setConfig({ device: e.target.value });
  };

  return (
    <div className="space-y-2">
      <select
        value={config.device || "none"}
        onChange={handleChange}
        className="border p-2 w-full rounded"
      >
        <option value="none">Select device (Desktop or Mobile)</option>
        <option value="desktop">Desktop</option>
        <option value="mobile">Mobile</option>
      </select>
    </div>
  );
}
