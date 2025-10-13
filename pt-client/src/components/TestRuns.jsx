import React, { useEffect, useMemo, useRef, useState } from "react";
import { getAllRuns, editRun } from "../services/runService.js";
import { stopTests } from "../services/performanceService.js";

export default function TestRuns({ running = false, currentUrl = "", currentTools = [], clientStartedAt = null, clientEstimateSeconds = null, goToMonitor }) {
  const [runs, setRuns] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [tick, setTick] = useState(0);
  const hasFetchedOnce = useRef(false);
  const [showAll, setShowAll] = useState(false);

  useEffect(() => {
    const t = setInterval(() => setTick((v) => v + 1), 1000);
    return () => clearInterval(t);
  }, []);

  useEffect(() => {
    let isMounted = true;
    let intervalId;

    const fetchRuns = async () => {
      if (!hasFetchedOnce.current) setLoading(true);
      setError("");
      try {
        const data = await getAllRuns();
        const incoming = Array.isArray(data) ? data : data?.runs || [];
        // Avoid unnecessary re-renders if data hasn't changed
        const currentStr = JSON.stringify(runs);
        const incomingStr = JSON.stringify(incoming);
        if (incomingStr !== currentStr && isMounted) setRuns(incoming);
      } catch (e) {
        if (isMounted) setError(e.message || "Failed to load runs");
      } finally {
        if (isMounted) {
          setLoading(false);
          hasFetchedOnce.current = true;
        }
      }
    };

    const startPolling = () => {
      // Faster when something is running, slower otherwise
      const hasRunning = runs.some(r => r.status === "running");
      const intervalMs = hasRunning ? 5000 : 30000;
      intervalId = setInterval(fetchRuns, intervalMs);
    };

    fetchRuns();
    startPolling();

    return () => {
      isMounted = false;
      if (intervalId) clearInterval(intervalId);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const totals = useMemo(() => {
    const total = runs.length;
    const running = runs.filter(r => r.status === "running").length;
    return { total, running };
  }, [runs]);

  const sortedRuns = useMemo(() => {
    const arr = [...runs];
    arr.sort((a, b) => new Date(b.timestamp || b.createdAt || 0) - new Date(a.timestamp || a.createdAt || 0));
    return arr;
  }, [runs]);

  const hasBackendRunning = useMemo(() => {
    return sortedRuns.some(r => r.status === "running");
  }, [sortedRuns]);

  const runningCard = (
    <div className="border rounded-lg p-4 bg-white flex items-center justify-between">
      <div className="flex items-center gap-3">
        <span className="inline-flex items-center text-xs px-2 py-1 rounded-full bg-blue-100 text-blue-700">
          running
        </span>
        <div>
          <div className="text-sm font-medium text-gray-800">{currentTools.length ? currentTools.join(", ") : "New Run"}</div>
          <div className="text-xs text-gray-500 truncate max-w-[50vw]">{currentUrl}</div>
        </div>
      </div>
      <div className="w-40">
        <div className="h-1 w-full bg-gray-200 rounded overflow-hidden">
          {/* Immediate blue bar with percent using client-side start */}
          <div className="h-full bg-blue-500" style={{ width: `${(() => {
            if (!clientStartedAt || !clientEstimateSeconds) return 10;
            const started = new Date(clientStartedAt).getTime();
            const elapsed = Math.max(0, Math.floor((Date.now() - started) / 1000));
            const pct = Math.min(100, Math.round((elapsed / clientEstimateSeconds) * 100));
            return Math.max(5, pct);
          })()}%` }}></div>
        </div>
        {clientStartedAt && clientEstimateSeconds && (
          <div className="mt-1 text-[10px] text-gray-500">
            {(() => {
              const started = new Date(clientStartedAt).getTime();
              const elapsed = Math.max(0, Math.floor((Date.now() - started) / 1000));
              const pct = Math.min(100, Math.round((elapsed / clientEstimateSeconds) * 100));
              return `${pct}%`;
            })()}
          </div>
        )}
      </div>
    </div>
  );

  const estimateFallbackSeconds = (run) => {
    let sec = 0;
    const tools = run?.test_options || [];
    if (tools.includes("K6")) sec += 180;
    if (tools.includes("Locust")) sec += 60;
    if (tools.includes("JMeter")) sec += 60;
    if (tools.includes("Lighthouse")) sec += 30;
    return Math.max(30, sec || 60);
  };

  const renderProgress = (run) => {
    if (run.status !== "running") return null;

    // If backend provides timing, use it; else, if this is the current client-started run, use client timing.
    const hasBackendTiming = Boolean(run.estimatedDurationSeconds);

    let pct, elapsedSec, est;
    if (hasBackendTiming) {
      const startedAt = new Date(run.timestamp || run.createdAt || Date.now()).getTime();
      const now = Date.now();
      elapsedSec = Math.max(0, Math.floor((now - startedAt) / 1000));
      est = Number(run.estimatedDurationSeconds);
      pct = Math.min(100, Math.round((elapsedSec / est) * 100));
    } else if (clientStartedAt && clientEstimateSeconds && currentUrl) {
      const started = new Date(clientStartedAt).getTime();
      elapsedSec = Math.max(0, Math.floor((Date.now() - started) / 1000));
      est = clientEstimateSeconds;
      pct = Math.min(100, Math.round((elapsedSec / est) * 100));
    } else {
      // fallback
      const startedAt = new Date(run.timestamp || run.createdAt || Date.now()).getTime();
      const now = Date.now();
      elapsedSec = Math.max(0, Math.floor((now - startedAt) / 1000));
      est = estimateFallbackSeconds(run);
      pct = Math.min(100, Math.round((elapsedSec / est) * 100));
    }

    // Avoid flipping to completed locally; wait for backend to mark it.
    const displayPct = Math.min(99, pct);

    return (
      <div className="w-40 sm:w-56">
        <div className="h-1.5 w-full bg-gray-200 rounded overflow-hidden">
          <div className={`h-full bg-blue-500`} style={{ width: `${displayPct}%` }} />
        </div>
        <div className="mt-1 text-[10px] text-gray-500">
          {displayPct}% 
          <span className="ml-1 text-gray-400">
            ({Math.floor(elapsedSec / 60)}:{(elapsedSec % 60).toString().padStart(2, '0')} / {Math.floor(est / 60)}:{(est % 60).toString().padStart(2, '0')})
          </span>
        </div>
      </div>
    );
  };


  const [stopping, setStopping] = useState(false);
  const stopAll = async () => {
    if (stopping) return;
    setStopping(true);
    try {
      await stopTests();
    } catch {}

    const idsToCancel = runs
      .filter((r) => r.status === "running" && (r.run_id || r._id))
      .map((r) => r.run_id || r._id);

    // Optimistic UI update: mark all running as cancelled immediately
    setRuns((prev) =>
      prev.map((r) =>
        r.status === "running"
          ? { ...r, status: "cancelled", completedAt: new Date().toISOString() }
          : r
      )
    );

    // Persist best-effort
    try {
      await Promise.allSettled(
        idsToCancel.map((id) =>
          editRun(id, {
            status: "cancelled",
            completedAt: new Date().toISOString(),
          })
        )
      );
    } catch {}

    // Pull latest
    try {
      const data = await getAllRuns();
      const incoming = Array.isArray(data) ? data : data?.runs || [];
      setRuns(incoming);
    } catch {}
    setStopping(false);
  };

  return (
    <div className="w-full mt-6">
      <div className="flex items-center justify-between mb-3">
        <div>
          <h3 className="text-lg font-semibold">Test Runs</h3>
          {totals.running > 0 && (
            <div className="text-sm text-blue-600 font-medium mt-1">
              🔄 {totals.running} test(s) currently running
            </div>
          )}
        </div>
        <div className="flex items-center gap-2 text-xs">
          <span className="px-2 py-1 rounded bg-gray-100 text-gray-700">{totals.total} total runs</span>
          {totals.running > 0 && (
            <span className="px-2 py-1 rounded bg-blue-100 text-blue-700 animate-pulse">{totals.running} running</span>
          )}
          {totals.completed > 0 && (
            <span className="px-2 py-1 rounded bg-green-100 text-green-700">{totals.completed} completed</span>
          )}
          {totals.failed > 0 && (
            <span className="px-2 py-1 rounded bg-red-100 text-red-700">{totals.failed} failed</span>
          )}
          <button onClick={stopAll} disabled={stopping} className={`px-2 py-1 rounded text-white ${stopping ? 'bg-red-400 cursor-not-allowed' : 'bg-red-600 hover:bg-red-700'}`}>Stop All</button>
        </div>
      </div>

      {loading && <div className="text-sm text-gray-500">Loading runs…</div>}
      {error && <div className="text-sm text-red-600">{error}</div>}

      <div className="space-y-3">
        {running && !hasBackendRunning && clientStartedAt && runningCard}
        {(showAll ? sortedRuns : sortedRuns.slice(0, 5)).map((run) => (
          <div key={run.run_id || run._id}
               className="border rounded-lg p-4 bg-white flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="flex items-center gap-2">
                <span className={`inline-flex items-center text-xs px-2 py-1 rounded-full ${
                  run.status === "running" ? "bg-blue-100 text-blue-700" :
                  run.status === "completed" ? "bg-green-100 text-green-700" :
                  run.status === "failed" ? "bg-red-100 text-red-700" :
                  run.status === "cancelled" ? "bg-yellow-100 text-yellow-700" :
                  "bg-gray-100 text-gray-700"
                }`}>
                  {run.status === "running" && <span className="w-2 h-2 bg-blue-500 rounded-full animate-pulse mr-1"></span>}
                  {run.status === "completed" && <span className="mr-1">✅</span>}
                  {run.status === "failed" && <span className="mr-1">❌</span>}
                  {run.status === "cancelled" && <span className="mr-1">⏹️</span>}
                  {run.status || "unknown"}
                </span>
                {run.status === "running" && (
                  <div className="text-xs text-blue-600 font-medium">
                    🔄 Running...
                  </div>
                )}
              </div>
              <div>
                <div className="text-sm font-medium text-gray-800">{run.test_options?.join(", ") || "Run"}</div>
                <div className="text-xs text-gray-600 space-y-1">
                  {run.testMetadata?.testName && (
                    <div className="font-medium text-blue-700">📝 {run.testMetadata.testName}</div>
                  )}
                  {run.testRunNumber && (
                    <div className="text-gray-500">🆔 Run ID: <code className="bg-gray-100 px-1 rounded">{run.testRunNumber}</code></div>
                  )}
                  {run.run_id && (
                    <div className="text-gray-500">🔗 DB ID: <code className="bg-gray-100 px-1 rounded">{run.run_id}</code></div>
                  )}
                  <div className="text-gray-500">⏰ {new Date(run.timestamp || run.createdAt || Date.now()).toLocaleString()}</div>
                </div>
              </div>
            </div>
            <div className="flex items-center gap-2 text-xs">
              {renderProgress(run)}
              {run.status === "running" && (
                <div className="flex items-center gap-2">
                  <div className="text-blue-600 font-medium">
                    ⚡ Active
                  </div>
                  <div className="text-gray-500">
                    {(() => {
                      const startedAt = new Date(run.timestamp || run.createdAt || Date.now()).getTime();
                      const elapsed = Math.floor((Date.now() - startedAt) / 1000);
                      const minutes = Math.floor(elapsed / 60);
                      const seconds = elapsed % 60;
                      return `${minutes}:${seconds.toString().padStart(2, '0')}`;
                    })()}
                  </div>
                  <div className="text-xs text-gray-400">
                    {(() => {
                      const tools = run?.test_options || [];
                      const toolNames = tools.join(', ');
                      return toolNames ? `(${toolNames})` : '';
                    })()}
                  </div>
                </div>
              )}
              {run.response?.summary && (
                <span className="px-2 py-1 rounded bg-gray-100 text-gray-700">{run.response.summary}</span>
              )}
              {run.reports?.[0]?.jmeter?.metrics && (
                <span className="px-2 py-1 rounded bg-gray-100 text-gray-700">avg: {run.reports[0].jmeter.metrics.averageResponseTime} ms</span>
              )}
            </div>
          </div>
        ))}
        {runs.length === 0 && !loading && !error && (
          <div className="text-sm text-gray-500">No runs yet.</div>
        )}
        {!showAll && sortedRuns.length > 5 && (
          <div className="pt-2">
            <button
              onClick={() => setShowAll(true)}
              className="w-full text-center text-sm px-3 py-2 rounded bg-gray-100 text-gray-700 hover:bg-gray-200"
            >
              Show more
            </button>
          </div>
        )}
        {showAll && sortedRuns.length > 5 && (
          <div className="pt-2">
            <button
              onClick={() => setShowAll(false)}
              className="w-full text-center text-sm px-3 py-2 rounded bg-gray-100 text-gray-700 hover:bg-gray-200"
            >
              Show less
            </button>
          </div>
        )}
      </div>
    </div>
  );
}


