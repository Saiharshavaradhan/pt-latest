import React, { useState, useRef } from "react";
import { addRun, getRun, editRun, getAllRuns } from "../../services/runService.js";
import { runPerformanceAnalysis } from "../../services/performanceService.js";
import TestRuns from "../TestRuns";

export default function JMeterTool({
  loading,
  setLoading,
  setCurrResults,
  goToMonitor,
  activeRunNumber,
  setActiveRunNumber,
}) {
  const [config, setConfig] = useState({
    no_of_users: 10,
    test_duration: 60,
    loop_count: 1,
    ramp_up: 10,
  });
  const [testMetadata, setTestMetadata] = useState({
    testName: "",
    project: "",
    module: "",
    version: "",
    buildNumber: "",
    environment: "Dev"
  });
  const [url, setUrl] = useState("");
  const [uploadedUrls, setUploadedUrls] = useState([]);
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

    if (!testMetadata.testName.trim()) {
      alert("Please enter a Test Name/ID (required).");
      return;
    }

    if (!testMetadata.project.trim()) {
      alert("Please enter a Project/Application name (required).");
      return;
    }

    // Uniqueness check for Test Name/ID
    try {
      const testName = String(testMetadata.testName).trim();
      const localIdxRaw = localStorage.getItem('runNumberIndex');
      const localIdx = localIdxRaw ? JSON.parse(localIdxRaw) : {};
      if (localIdx[testName]) {
        alert("This Test Name/ID already exists. Please enter a new name.");
        return;
      }
      const all = await getAllRuns();
      const runs = Array.isArray(all) ? all : all?.runs || [];
      const exists = runs.some(r => {
        const candidates = [r?.testMetadata?.testName, r?.testName, r?.testRunNumber, r?.test_run_number, r?.runNumber, r?.run_no]
          .filter(Boolean).map(String);
        return candidates.includes(testName);
      });
      if (exists) {
        alert("This Test Name/ID already exists. Please enter a new name.");
        return;
      }
    } catch {}

    if (urlsToRun.length === 0) {
      alert("Please enter at least one URL or upload URLs.");
      return;
    }

    // Validate JMeter config
    const isPositiveInt = (v) => Number.isFinite(Number(v)) && Number(v) > 0;
    const errors = [];
    if (!isPositiveInt(config.no_of_users)) errors.push("Enter No. of Users");
    if (!isPositiveInt(config.loop_count)) errors.push("Enter Loop Count");
    if (!isPositiveInt(config.test_duration)) errors.push("Enter Test Duration (seconds)");
    if (!isPositiveInt(config.ramp_up)) errors.push("Enter Ramp up (seconds)");

    if (errors.length > 0) {
      alert("Please fill the required fields before running:\n\n" + errors.join("\n"));
      return;
    }

    console.log("Starting JMeter test with:", { testName: testMetadata.testName, urls: urlsToRun, config });

    const estimatedDurationSeconds = config.test_duration * urlsToRun.length;
    setClientStartedAt(new Date().toISOString());
    setClientEstimateSeconds(estimatedDurationSeconds);

    const runRecord = {
      timestamp: new Date().toISOString(),
      reports: urlsToRun.map((u) => ({ url: u, status: "running" })),
      test_options: ["JMeter"],
      logs: {},
      ai_insights: {},
      overall_summary: null,
      status: "running",
      estimatedDurationSeconds,
      testRunNumber: String(testMetadata.testName).trim(),
      testMetadata: testMetadata,
    };

    try {
      setLoading(true);
      const savedRun = await addRun(runRecord);
      console.log("Run created:", savedRun);
      
      try {
        const raw = localStorage.getItem('runNumberIndex');
        const index = raw ? JSON.parse(raw) : {};
        index[String(testMetadata.testName).trim()] = savedRun?.run_id || savedRun?._id;
        localStorage.setItem('runNumberIndex', JSON.stringify(index));
      } catch {}

      // Build config for performance service
      const perfConfig = {
        selectedTools: ['jmeter'],
        generalConfig: {
          targetUrl: urlsToRun[0], // Use first URL as target
        },
        toolSpecificConfig: {
          jmeter: config
        }
      };

      // Run performance analysis using the service
      const data = await runPerformanceAnalysis(perfConfig);
      
      setCurrResults(data);
      setActiveRunNumber && setActiveRunNumber(String(testMetadata.testName).trim());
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
      console.error("Error during JMeter test run:", error);
      await editRun(runRecord.run_id, {
        ...runRecord,
        status: "failed",
        completedAt: new Date().toISOString(),
        response: { message: error.message },
      });
      alert(`Failed to start JMeter test: ${error.message}`);
    } finally {
      setLoading(false);
      console.log("JMeter test process finished.");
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

  return (
    <div className="p-6">
      <div className="mb-6">
        <h2 className="text-2xl font-bold text-gray-800 mb-2">JMeter Load Testing</h2>
        <p className="text-gray-600">Configure and run Apache JMeter load tests</p>
      </div>

      {/* Test Metadata Section */}
      <div className="w-full mb-6 p-4 border rounded-md bg-blue-50 shadow-sm">
        <h3 className="font-semibold mb-4 text-blue-800">Test Information</h3>
        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Test Name / ID<span className="text-red-600"> *</span></label>
            <input
              type="text"
              value={testMetadata.testName}
              onChange={(e) => setTestMetadata({...testMetadata, testName: e.target.value})}
              placeholder="e.g., Login Performance Test"
              className="w-full p-2 border border-gray-300 rounded-lg"
              required
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Project / Application<span className="text-red-600"> *</span></label>
            <input
              type="text"
              value={testMetadata.project}
              onChange={(e) => setTestMetadata({...testMetadata, project: e.target.value})}
              placeholder="e.g., E-commerce Platform"
              className="w-full p-2 border border-gray-300 rounded-lg"
              required
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Module / API Endpoint</label>
            <input
              type="text"
              value={testMetadata.module}
              onChange={(e) => setTestMetadata({...testMetadata, module: e.target.value})}
              placeholder="e.g., /login, /checkout, /search"
              className="w-full p-2 border border-gray-300 rounded-lg"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Version</label>
            <input
              type="text"
              value={testMetadata.version}
              onChange={(e) => setTestMetadata({...testMetadata, version: e.target.value})}
              placeholder="e.g., v1, v2, 2.1.0"
              className="w-full p-2 border border-gray-300 rounded-lg"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Build Number / Commit Hash</label>
            <input
              type="text"
              value={testMetadata.buildNumber}
              onChange={(e) => setTestMetadata({...testMetadata, buildNumber: e.target.value})}
              placeholder="e.g., 12345, abc123def"
              className="w-full p-2 border border-gray-300 rounded-lg"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Environment</label>
            <select
              value={testMetadata.environment}
              onChange={(e) => setTestMetadata({...testMetadata, environment: e.target.value})}
              className="w-full p-2 border border-gray-300 rounded-lg"
            >
              <option value="Dev">Development</option>
              <option value="QA">QA</option>
              <option value="Staging">Staging</option>
              <option value="Prod">Production</option>
            </select>
          </div>
        </div>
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


      {/* JMeter Configuration */}
      <div className="w-full mt-6 p-4 border rounded-md bg-gray-50 shadow-sm">
        <h3 className="font-semibold mb-4">JMeter Configuration</h3>
        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">No. of Users</label>
            <input
              type="number"
              value={config.no_of_users}
              onChange={(e) => setConfig({...config, no_of_users: parseInt(e.target.value) || 0})}
              className="w-full p-2 border border-gray-300 rounded-lg"
              min="1"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Test Duration (seconds)</label>
            <input
              type="number"
              value={config.test_duration}
              onChange={(e) => setConfig({...config, test_duration: parseInt(e.target.value) || 0})}
              className="w-full p-2 border border-gray-300 rounded-lg"
              min="1"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Loop Count</label>
            <input
              type="number"
              value={config.loop_count}
              onChange={(e) => setConfig({...config, loop_count: parseInt(e.target.value) || 0})}
              className="w-full p-2 border border-gray-300 rounded-lg"
              min="1"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Ramp up (seconds)</label>
            <input
              type="number"
              value={config.ramp_up}
              onChange={(e) => setConfig({...config, ramp_up: parseInt(e.target.value) || 0})}
              className="w-full p-2 border border-gray-300 rounded-lg"
              min="1"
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
        {loading ? 'Running JMeter Test…' : 'Run JMeter Test'}
      </button>

      {/* Recent Runs Section */}
      <TestRuns 
        running={loading} 
        currentUrl={url} 
        currentTools={["JMeter"]} 
        clientStartedAt={clientStartedAt} 
        clientEstimateSeconds={clientEstimateSeconds} 
        goToMonitor={goToMonitor} 
      />
    </div>
  );
}
