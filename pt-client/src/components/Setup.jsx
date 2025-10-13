import React, { useState, useRef } from "react";
import ToolCardsTab from "./ToolCardsTab";
import JMeterForm from "./forms/JMeterForm";
import K6Form from "./forms/K6Form";
import LocustForm from "./forms/LocustForm";
import LighthouseForm from "./forms/LighthouseForm";
import { addRun, getRun, editRun, getAllRuns } from "../services/runService.js";
import { runPerformanceAnalysis } from "../services/performanceService.js";
import TestRuns from "./TestRuns";
export default function Setup({
  selectedTools,
  setSelectedTools,
  loading,
  setLoading,
  setCurrResults,
  goToMonitor,
  activeRunNumber,
  setActiveRunNumber,
}) {
  const [configs, setConfigs] = useState({});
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
      // Fallback: inject UMD build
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


  const toggleTool = (title) => {
    setSelectedTools((prev) =>
      prev.includes(title) ? prev.filter((t) => t !== title) : [...prev, title]
    );
  };

  const updateConfig = (tool, config) => {
    setConfigs((prev) => ({ ...prev, [tool]: config }));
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
      // Check local cache first
      const localIdxRaw = localStorage.getItem('runNumberIndex');
      const localIdx = localIdxRaw ? JSON.parse(localIdxRaw) : {};
      if (localIdx[number]) {
        alert("This Test Run Number already exists. Please enter a new number.");
        return;
      }
      // Check backend runs list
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

    // Validate configs for selected tools
    const isPositiveInt = (v) => Number.isFinite(Number(v)) && Number(v) > 0;
    const errors = [];
    if (selectedTools.includes("JMeter")) {
      const c = configs?.JMeter || {};
      const users = c.no_of_users ?? c.users;
      const loops = c.loop_count ?? c.loopCount;
      const duration = c.test_duration ?? c.duration;
      const ramp = c.ramp_up ?? c.rampUp;
      if (!isPositiveInt(users)) errors.push("JMeter: Enter No. of Users");
      if (!isPositiveInt(loops)) errors.push("JMeter: Enter Loop Count");
      if (!isPositiveInt(duration)) errors.push("JMeter: Enter Test Duration (seconds)");
      if (!isPositiveInt(ramp)) errors.push("JMeter: Enter Ramp up (seconds)");
    }
    if (selectedTools.includes("Locust")) {
      const c = configs?.Locust || {};
      if (!isPositiveInt(c.users)) errors.push("Locust: Enter Number of Users");
      if (!isPositiveInt(c.spawnRate)) errors.push("Locust: Enter Spawn Rate (users/sec)");
      if (!isPositiveInt(c.duration)) errors.push("Locust: Enter Test Duration (seconds)");
    }
    if (selectedTools.includes("K6")) {
      const c = configs?.K6 || {};
      if (!isPositiveInt(c.virtualUsers)) errors.push("K6: Enter Virtual Users");
      if (!isPositiveInt(c.duration)) errors.push("K6: Enter Test Duration (seconds)");
    }
    if (selectedTools.includes("Lighthouse")) {
      const c = configs?.Lighthouse || {};
      if (!c.device || c.device === "none") errors.push("Lighthouse: Choose Desktop or Mobile");
    }

    if (selectedTools.length === 0) {
      errors.push("Select at least one tool to run");
    }

    if (errors.length > 0) {
      alert("Please fill the required fields before running:\n\n" + errors.join("\n"));
      return;
    }

    console.log("Starting tests with:", { testRunNumber, urls: urlsToRun, selectedTools, configs });

    // Estimate duration per URL by tools selected
    const estimateForTools = () => {
      let seconds = 0;
      if (selectedTools.includes("K6")) {
        const d = Number(configs?.K6?.duration || 180); // seconds
        seconds += d;
      }
      if (selectedTools.includes("Locust")) {
        const d = Number(configs?.Locust?.duration || 60);
        seconds += d;
      }
      if (selectedTools.includes("JMeter")) {
        const d = Number(configs?.JMeter?.test_duration || configs?.JMeter?.duration || 60);
        seconds += d;
      }
      if (selectedTools.includes("Lighthouse")) {
        seconds += 30; // rough default
      }
      return Math.max(10, seconds || 60); // lower bound
    };
    const estimatedPerUrl = estimateForTools();
    const estimatedDurationSeconds = estimatedPerUrl * urlsToRun.length;

    // set client-side meta for early progress display
    setClientStartedAt(new Date().toISOString());
    setClientEstimateSeconds(estimatedDurationSeconds);

    // 1️⃣ Create a run record to send to backend
    const runRecord = {
      timestamp: new Date().toISOString(),
      reports: urlsToRun.map((u) => ({ url: u, status: "running" })),
      test_options: selectedTools,
      logs: {},
      ai_insights: {},
      overall_summary: null,
      status: "running",
      estimatedDurationSeconds,
      testRunNumber: String(testRunNumber).trim(),
    };

    try {
      setLoading(true);

      // 2️⃣ Add run via backend service
      const savedRun = await addRun(runRecord);
      console.log("Run created:", savedRun);
      // cache run_id by run number for quick lookup later
      try {
        const raw = localStorage.getItem('runNumberIndex');
        const index = raw ? JSON.parse(raw) : {};
        index[String(testRunNumber).trim()] = savedRun?.run_id || savedRun?._id;
        localStorage.setItem('runNumberIndex', JSON.stringify(index));
      } catch {}

      // 3️⃣ Build config for performance service
      const perfConfig = {
        selectedTools: selectedTools.map(t => t.toLowerCase()),
        generalConfig: {
          targetUrl: urlsToRun[0], // Use first URL as target
        },
        toolSpecificConfig: configs || {}
      };

      // 4️⃣ Run performance analysis using the service
      const data = await runPerformanceAnalysis(perfConfig);
      setCurrResults(data);
      setActiveRunNumber && setActiveRunNumber(String(testRunNumber).trim());
      console.log("API response:", data);

      // 4️⃣ Update run with completed status and API results
      const updatedRun = {
        ...runRecord,
        status: "completed",
        completedAt: new Date().toISOString(),
        response: data.results,
      };

      const editResponse = await editRun(savedRun.run_id, updatedRun);
      console.log("Run updated successfully:", editResponse);
    } catch (error) {
      console.error("Error during test run:", error);

      // 5️⃣ Update run with failed status
      await editRun(runRecord.run_id, {
        ...runRecord,
        status: "failed",
        completedAt: new Date().toISOString(),
        response: { message: error.message },
      });

      alert(`Failed to start tests: ${error.message}`);
    } finally {
      setLoading(false);
      console.log("Run process finished.");
    }
  };

  const formMap = {
    JMeter: (
      <JMeterForm
        config={configs.JMeter || {}}
        setConfig={(c) => updateConfig("JMeter", c)}
      />
    ),
    K6: (
      <K6Form
        config={configs.K6 || {}}
        setConfig={(c) => updateConfig("K6", c)}
      />
    ),
    Locust: (
      <LocustForm
        config={configs.Locust || {}}
        setConfig={(c) => updateConfig("Locust", c)}
      />
    ),
    Lighthouse: (
      <LighthouseForm
        config={configs.Lighthouse || {}}
        setConfig={(c) => updateConfig("Lighthouse", c)}
      />
    ),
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

  return (
    <div className="p-6 ">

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

      {/* URL input just below upload */}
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

      {/* Mandatory Test Run Number */}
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

      {/* Tool selection cards move below inputs */}
      <ToolCardsTab selectedTools={selectedTools} toggleTool={toggleTool} />

      {selectedTools.length > 0 && (
        <div className="w-full mt-6 space-y-6">
          {selectedTools.map((tool) => (
            <div
              key={tool}
              className="w-full p-4 border rounded-md bg-gray-50 shadow-sm"
            >
              <h3 className="font-semibold mb-2">{tool} Config</h3>
              {formMap[tool]}
            </div>
          ))}

          {/* Run Tests Button (only when tools selected) */}
          <button
            onClick={handleRun}
            className={`mt-2 w-full px-6 py-2 rounded shadow text-white ${loading ? 'bg-blue-400 cursor-not-allowed' : 'bg-blue-600 hover:bg-blue-700 active:scale-[0.98]'} transition`}
            disabled={loading}
          >
            {loading ? 'Running…' : 'Run Tests'}
          </button>
        </div>
      )}

      {/* Recent Runs Section */}
      <TestRuns running={loading} currentUrl={url} currentTools={selectedTools} clientStartedAt={clientStartedAt} clientEstimateSeconds={clientEstimateSeconds} goToMonitor={goToMonitor} />
    </div>
  );
}
