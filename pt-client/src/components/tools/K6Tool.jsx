import React, { useState, useRef } from "react";
import { addRun, getRun, editRun, getAllRuns } from "../../services/runService.js";
import { runPerformanceAnalysis } from "../../services/performanceService.js";
import TestRuns from "../TestRuns";

export default function K6Tool({
  loading,
  setLoading,
  setCurrResults,
  goToMonitor,
  activeRunNumber,
  setActiveRunNumber,
}) {
  const [config, setConfig] = useState({
    vus: 10,
    duration: "30s",
    stages: [{ duration: "10s", target: 10 }],
    thresholds: {
      http_req_duration: ["p(95)<500"],
      http_req_failed: ["rate<0.1"]
    }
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

    // Validate K6 config
    const isPositiveInt = (v) => Number.isFinite(Number(v)) && Number(v) > 0;
    const errors = [];
    if (!isPositiveInt(config.vus)) errors.push("Enter Virtual Users (VUs)");
    if (!config.duration.trim()) errors.push("Enter Duration");

    if (errors.length > 0) {
      alert("Please fill the required fields before running:\n\n" + errors.join("\n"));
      return;
    }

    console.log("Starting K6 test with:", { testRunNumber, urls: urlsToRun, config });

    // Parse duration to estimate seconds
    const durationMatch = config.duration.match(/(\d+)([smh])/);
    let estimatedDurationSeconds = 30; // default
    if (durationMatch) {
      const value = parseInt(durationMatch[1]);
      const unit = durationMatch[2];
      if (unit === 's') estimatedDurationSeconds = value;
      else if (unit === 'm') estimatedDurationSeconds = value * 60;
      else if (unit === 'h') estimatedDurationSeconds = value * 3600;
    }
    estimatedDurationSeconds *= urlsToRun.length;

    setClientStartedAt(new Date().toISOString());
    setClientEstimateSeconds(estimatedDurationSeconds);

    const runRecord = {
      timestamp: new Date().toISOString(),
      reports: urlsToRun.map((u) => ({ url: u, status: "running" })),
      test_options: ["K6"],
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
        selectedTools: ['k6'],
        generalConfig: {
          targetUrl: urlsToRun[0], // Use first URL as target
        },
        toolSpecificConfig: {
          k6: config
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
      console.error("Error during K6 test run:", error);
      await editRun(runRecord.run_id, {
        ...runRecord,
        status: "failed",
        completedAt: new Date().toISOString(),
        response: { message: error.message },
      });
      alert(`Failed to start K6 test: ${error.message}`);
    } finally {
      setLoading(false);
      console.log("K6 test process finished.");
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

  const addStage = () => {
    setConfig(prev => ({
      ...prev,
      stages: [...prev.stages, { duration: "10s", target: 10 }]
    }));
  };

  const updateStage = (index, field, value) => {
    setConfig(prev => ({
      ...prev,
      stages: prev.stages.map((stage, i) => 
        i === index ? { ...stage, [field]: value } : stage
      )
    }));
  };

  const removeStage = (index) => {
    setConfig(prev => ({
      ...prev,
      stages: prev.stages.filter((_, i) => i !== index)
    }));
  };

  return (
    <div className="p-6">
      <div className="mb-6">
        <h2 className="text-2xl font-bold text-gray-800 mb-2">K6 Load Testing</h2>
        <p className="text-gray-600">Configure and run K6 performance tests with advanced scenarios</p>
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

      {/* K6 Configuration */}
      <div className="w-full mt-6 p-4 border rounded-md bg-gray-50 shadow-sm">
        <h3 className="font-semibold mb-4">K6 Configuration</h3>
        
        {/* Basic Settings */}
        <div className="grid grid-cols-2 gap-4 mb-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Virtual Users (VUs)</label>
            <input
              type="number"
              value={config.vus}
              onChange={(e) => setConfig({...config, vus: parseInt(e.target.value) || 0})}
              className="w-full p-2 border border-gray-300 rounded-lg"
              min="1"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Duration</label>
            <input
              type="text"
              value={config.duration}
              onChange={(e) => setConfig({...config, duration: e.target.value})}
              className="w-full p-2 border border-gray-300 rounded-lg"
              placeholder="30s, 5m, 1h"
            />
          </div>
        </div>

        {/* Stages */}
        <div className="mb-4">
          <div className="flex items-center justify-between mb-2">
            <label className="text-sm font-medium text-gray-700">Load Test Stages</label>
            <button
              type="button"
              onClick={addStage}
              className="px-3 py-1 text-sm bg-green-600 text-white rounded hover:bg-green-700"
            >
              Add Stage
            </button>
          </div>
          <div className="space-y-2">
            {config.stages.map((stage, index) => (
              <div key={index} className="flex items-center gap-2 p-2 bg-white rounded border">
                <input
                  type="text"
                  value={stage.duration}
                  onChange={(e) => updateStage(index, 'duration', e.target.value)}
                  placeholder="Duration (e.g., 10s)"
                  className="flex-1 p-2 border border-gray-300 rounded"
                />
                <input
                  type="number"
                  value={stage.target}
                  onChange={(e) => updateStage(index, 'target', parseInt(e.target.value) || 0)}
                  placeholder="Target VUs"
                  className="flex-1 p-2 border border-gray-300 rounded"
                />
                <button
                  type="button"
                  onClick={() => removeStage(index)}
                  className="px-2 py-1 text-sm bg-red-600 text-white rounded hover:bg-red-700"
                >
                  Remove
                </button>
              </div>
            ))}
          </div>
        </div>

        {/* Thresholds */}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">Performance Thresholds</label>
          <div className="space-y-2">
            <div className="flex items-center gap-2">
              <label className="text-sm text-gray-600">HTTP Request Duration (95th percentile):</label>
              <input
                type="text"
                value={config.thresholds.http_req_duration[0]}
                onChange={(e) => setConfig({
                  ...config,
                  thresholds: {
                    ...config.thresholds,
                    http_req_duration: [e.target.value]
                  }
                })}
                className="flex-1 p-2 border border-gray-300 rounded"
                placeholder="p(95)<500"
              />
            </div>
            <div className="flex items-center gap-2">
              <label className="text-sm text-gray-600">HTTP Request Failed Rate:</label>
              <input
                type="text"
                value={config.thresholds.http_req_failed[0]}
                onChange={(e) => setConfig({
                  ...config,
                  thresholds: {
                    ...config.thresholds,
                    http_req_failed: [e.target.value]
                  }
                })}
                className="flex-1 p-2 border border-gray-300 rounded"
                placeholder="rate<0.1"
              />
            </div>
          </div>
        </div>
      </div>

      {/* Run Test Button */}
      <button
        onClick={handleRun}
        className={`mt-6 w-full px-6 py-3 rounded shadow text-white ${loading ? 'bg-blue-400 cursor-not-allowed' : 'bg-blue-600 hover:bg-blue-700 active:scale-[0.98]'} transition`}
        disabled={loading}
      >
        {loading ? 'Running K6 Test…' : 'Run K6 Test'}
      </button>

      {/* Recent Runs Section */}
      <TestRuns 
        running={loading} 
        currentUrl={url} 
        currentTools={["K6"]} 
        clientStartedAt={clientStartedAt} 
        clientEstimateSeconds={clientEstimateSeconds} 
        goToMonitor={goToMonitor} 
      />
    </div>
  );
}




