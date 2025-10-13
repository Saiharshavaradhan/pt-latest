import React, { useState, useRef } from "react";
import { addRun, getRun, editRun, getAllRuns } from "../../services/runService.js";
import { runPerformanceAnalysis } from "../../services/performanceService.js";
import TestRuns from "../TestRuns";

export default function LighthouseTool({
  loading,
  setLoading,
  setCurrResults,
  goToMonitor,
  activeRunNumber,
  setActiveRunNumber,
}) {
  const [config, setConfig] = useState({
    device: "desktop",
    throttling: "4g",
    categories: ["performance", "accessibility", "best-practices", "seo"],
    viewport: { width: 1920, height: 1080 },
  });
  const [url, setUrl] = useState("");
  const [uploadedUrls, setUploadedUrls] = useState([]);
  const [testRunNumber, setTestRunNumber] = useState("");
  const [clientStartedAt, setClientStartedAt] = useState(null);
  const [clientEstimateSeconds, setClientEstimateSeconds] = useState(null);
  const fileInputRef = useRef(null);

  const loadXLSX = async () => {
    try {
      const mod = await import(/* @vite-ignore */ "https://cdn.jsdelivr.net/npm/xlsx@0.18.5/dist/xlsx.mjs");
      return mod?.default ?? mod;
    } catch (err) {
      await new Promise((resolve, reject) => {
        const existing = document.querySelector('script[data-xlsx]');
        if (existing && window.XLSX) return resolve();
        const s = document.createElement('script');
        s.src = "https://cdn.jsdelivr.net/npm/xlsx@0.18.5/dist/xlsx.full.min.js";
        s.async = true;
        s.defer = true;
        s.dataset.xlsx = "true";
        s.onload = () => resolve();
        s.onerror = (e) => reject(new Error("Failed to load XLSX library"));
        document.head.appendChild(s);
      });
      if (!window.XLSX) throw new Error("XLSX not available after script load");
      return window.XLSX;
    }
  };

  const handleRun = async () => {
    const urlsToRun = Array.from(
      new Set([
        ...uploadedUrls.map((u) => (typeof u === "string" ? u : u.url)),
        url,
      ].filter(Boolean))
    );

    if (!String(testRunNumber).trim()) {
      alert("Please enter a Test Run Number (required).");
      return;
    }

    // Uniqueness check for Test Run Number
    try {
      const number = String(testRunNumber).trim();
      const localIdxRaw = localStorage.getItem('runNumberIndex');
      const localIdx = localIdxRaw ? JSON.parse(localIdxRaw) : {};
      if (localIdx[number]) {
        alert("This Test Run Number already exists. Please enter a new number.");
        return;
      }
      const all = await getAllRuns();
      const runs = Array.isArray(all) ? all : all?.runs || [];
      const exists = runs.some(r => {
        const candidates = [r?.testRunNumber, r?.test_run_number, r?.runNumber, r?.run_no]
          .filter(Boolean).map(String);
        return candidates.includes(number);
      });
      if (exists) {
        alert("This Test Run Number already exists. Please enter a new number.");
        return;
      }
    } catch {}

    if (urlsToRun.length === 0) {
      alert("Please enter at least one URL or upload URLs.");
      return;
    }

    // Validate Lighthouse config
    const errors = [];
    if (!config.device) errors.push("Select Device Type");
    if (!config.throttling) errors.push("Select Throttling");
    if (!config.categories || config.categories.length === 0) errors.push("Select at least one Category");

    if (errors.length > 0) {
      alert("Please fill the required fields before running:\n\n" + errors.join("\n"));
      return;
    }

    console.log("Starting Lighthouse test with:", { testRunNumber, urls: urlsToRun, config });

    const estimatedDurationSeconds = 30 * urlsToRun.length; // Lighthouse is typically faster
    setClientStartedAt(new Date().toISOString());
    setClientEstimateSeconds(estimatedDurationSeconds);

    const runRecord = {
      timestamp: new Date().toISOString(),
      reports: urlsToRun.map((u) => ({ url: u, status: "running" })),
      test_options: ["Lighthouse"],
      logs: {},
      ai_insights: {},
      overall_summary: null,
      status: "running",
      estimatedDurationSeconds,
      testRunNumber: String(testRunNumber).trim(),
    };

    try {
      setLoading(true);
      const savedRun = await addRun(runRecord);
      console.log("Run created:", savedRun);
      
      try {
        const raw = localStorage.getItem('runNumberIndex');
        const index = raw ? JSON.parse(raw) : {};
        index[String(testRunNumber).trim()] = savedRun?.run_id || savedRun?._id;
        localStorage.setItem('runNumberIndex', JSON.stringify(index));
      } catch {}

      // Build config for performance service
      const perfConfig = {
        selectedTools: ['lighthouse'],
        generalConfig: {
          targetUrl: urlsToRun[0], // Use first URL as target
        },
        toolSpecificConfig: {
          lighthouse: config
        }
      };

      // Run performance analysis using the service
      const data = await runPerformanceAnalysis(perfConfig);
      setCurrResults(data);
      setActiveRunNumber && setActiveRunNumber(String(testRunNumber).trim());
      console.log("API response:", data);

      const updatedRun = {
        ...runRecord,
        status: "completed",
        completedAt: new Date().toISOString(),
        response: data.results,
      };

      const editResponse = await editRun(savedRun.run_id, updatedRun);
      console.log("Run updated successfully:", editResponse);
    } catch (error) {
      console.error("Error during Lighthouse test run:", error);
      await editRun(runRecord.run_id, {
        ...runRecord,
        status: "failed",
        completedAt: new Date().toISOString(),
        response: { message: error.message },
      });
      alert(`Failed to start Lighthouse test: ${error.message}`);
    } finally {
      setLoading(false);
      console.log("Lighthouse test process finished.");
    }
  };

  const handleFileUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const name = file.name.toLowerCase();
    const isValidUrl = (s) => {
      try {
        const u = new URL(s);
        return u.protocol === 'http:' || u.protocol === 'https:';
      } catch { return false; }
    };
    try {
      if (name.endsWith(".csv")) {
        const text = await file.text();
        const lines = text.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
        const urls = lines
          .map((l) => l.split(",")[0].trim())
          .filter((v) => isValidUrl(v));
        setUploadedUrls((prev) => Array.from(new Set([...(prev || []), ...urls])));
      } else if (name.endsWith(".xlsx") || name.endsWith(".xls")) {
        const XLSX = await loadXLSX();
        const data = await file.arrayBuffer();
        const wb = XLSX.read(data, { type: "array" });
        const all = [];
        wb.SheetNames.forEach((sn) => {
          const sheet = wb.Sheets[sn];
          const json = XLSX.utils.sheet_to_json(sheet, { header: 1 });
          json.flat().forEach((cell) => {
            if (typeof cell === "string") {
              const v = cell.trim();
              if (isValidUrl(v)) all.push(v);
            }
          });
        });
        const urls = Array.from(new Set(all));
        setUploadedUrls((prev) => Array.from(new Set([...(prev || []), ...urls])));
      } else {
        alert("Please upload a CSV or Excel file.");
      }
    } catch (err) {
      console.error("Upload parse error", err);
      alert(`Failed to parse the file: ${err?.message || "Unknown error"}`);
    } finally {
      e.target.value = "";
    }
  };

  const removeUploaded = (u) => {
    setUploadedUrls((prev) => prev.filter((x) => x !== u));
  };

  const toggleCategory = (category) => {
    setConfig(prev => ({
      ...prev,
      categories: prev.categories.includes(category)
        ? prev.categories.filter(c => c !== category)
        : [...prev.categories, category]
    }));
  };

  return (
    <div className="p-6">
      <div className="mb-6">
        <h2 className="text-2xl font-bold text-gray-800 mb-2">Lighthouse Performance Testing</h2>
        <p className="text-gray-600">Configure and run Google Lighthouse web performance audits</p>
      </div>

      {/* Upload multiple URLs */}
      <div className="mt-6">
        <label className="text-sm font-medium text-gray-700">Upload URLs (CSV or Excel)</label>
        <div className="mt-2 flex items-center gap-3">
          <input
            ref={fileInputRef}
            type="file"
            accept=".csv,.xlsx,.xls"
            onChange={handleFileUpload}
            className="hidden"
          />
          <button
            type="button"
            onClick={() => fileInputRef.current && fileInputRef.current.click()}
            className="px-3 py-2 text-sm rounded bg-blue-600 text-white hover:bg-blue-700"
          >
            Choose File
          </button>
          {uploadedUrls.length > 0 && (
            <span className="text-xs text-gray-600">{uploadedUrls.length} URL(s) added</span>
          )}
        </div>
        {uploadedUrls.length > 0 && (
          <div className="mt-3 flex flex-wrap gap-2">
            {uploadedUrls.map((u) => (
              <span key={u} className="inline-flex items-center gap-2 px-2 py-1 rounded bg-gray-100 text-xs text-gray-700">
                {u}
                <button onClick={() => removeUploaded(u)} className="text-gray-500 hover:text-gray-800">✕</button>
              </span>
            ))}
          </div>
        )}
      </div>

      {/* URL input */}
      <input
        type="url"
        name="url"
        id="url"
        value={url}
        required={true}
        onChange={(e) => setUrl(e.target.value)}
        placeholder="Enter the URL"
        className="w-full p-2 px-3 my-6 border border-gray-300 rounded-lg"
      />

      {/* Test Run Number */}
      <div className="mt-2">
        <label htmlFor="testRunNumber" className="text-sm font-medium text-gray-700">Test Run Number<span className="text-red-600"> *</span></label>
        <input
          id="testRunNumber"
          type="text"
          value={testRunNumber}
          onChange={(e) => setTestRunNumber(e.target.value)}
          placeholder="Enter a unique test run number"
          className="w-full p-2 px-3 mt-2 border border-gray-300 rounded-lg"
          required
        />
      </div>

      {/* Lighthouse Configuration */}
      <div className="w-full mt-6 p-4 border rounded-md bg-gray-50 shadow-sm">
        <h3 className="font-semibold mb-4">Lighthouse Configuration</h3>
        
        {/* Device Type */}
        <div className="mb-4">
          <label className="block text-sm font-medium text-gray-700 mb-2">Device Type</label>
          <div className="flex gap-4">
            <label className="flex items-center">
              <input
                type="radio"
                name="device"
                value="desktop"
                checked={config.device === "desktop"}
                onChange={(e) => setConfig({...config, device: e.target.value})}
                className="mr-2"
              />
              Desktop
            </label>
            <label className="flex items-center">
              <input
                type="radio"
                name="device"
                value="mobile"
                checked={config.device === "mobile"}
                onChange={(e) => setConfig({...config, device: e.target.value})}
                className="mr-2"
              />
              Mobile
            </label>
          </div>
        </div>

        {/* Throttling */}
        <div className="mb-4">
          <label className="block text-sm font-medium text-gray-700 mb-2">Network Throttling</label>
          <select
            value={config.throttling}
            onChange={(e) => setConfig({...config, throttling: e.target.value})}
            className="w-full p-2 border border-gray-300 rounded-lg"
          >
            <option value="4g">4G</option>
            <option value="3g">3G</option>
            <option value="2g">2G</option>
            <option value="none">No Throttling</option>
          </select>
        </div>

        {/* Categories */}
        <div className="mb-4">
          <label className="block text-sm font-medium text-gray-700 mb-2">Audit Categories</label>
          <div className="grid grid-cols-2 gap-2">
            {[
              { key: "performance", label: "Performance" },
              { key: "accessibility", label: "Accessibility" },
              { key: "best-practices", label: "Best Practices" },
              { key: "seo", label: "SEO" }
            ].map(category => (
              <label key={category.key} className="flex items-center">
                <input
                  type="checkbox"
                  checked={config.categories.includes(category.key)}
                  onChange={() => toggleCategory(category.key)}
                  className="mr-2"
                />
                {category.label}
              </label>
            ))}
          </div>
        </div>

        {/* Viewport */}
        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Viewport Width</label>
            <input
              type="number"
              value={config.viewport.width}
              onChange={(e) => setConfig({...config, viewport: {...config.viewport, width: parseInt(e.target.value) || 1920}})}
              className="w-full p-2 border border-gray-300 rounded-lg"
              min="320"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Viewport Height</label>
            <input
              type="number"
              value={config.viewport.height}
              onChange={(e) => setConfig({...config, viewport: {...config.viewport, height: parseInt(e.target.value) || 1080}})}
              className="w-full p-2 border border-gray-300 rounded-lg"
              min="240"
            />
          </div>
        </div>
      </div>

      {/* Run Test Button */}
      <button
        onClick={handleRun}
        className={`mt-6 w-full px-6 py-3 rounded shadow text-white ${loading ? 'bg-blue-400 cursor-not-allowed' : 'bg-blue-600 hover:bg-blue-700 active:scale-[0.98]'} transition`}
        disabled={loading}
      >
        {loading ? 'Running Lighthouse Test…' : 'Run Lighthouse Test'}
      </button>

      {/* Recent Runs Section */}
      <TestRuns 
        running={loading} 
        currentUrl={url} 
        currentTools={["Lighthouse"]} 
        clientStartedAt={clientStartedAt} 
        clientEstimateSeconds={clientEstimateSeconds} 
        goToMonitor={goToMonitor} 
      />
    </div>
  );
}




