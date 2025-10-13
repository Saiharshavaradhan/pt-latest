import Setup from "./components/Setup";
import Monitor from "./components/Monitor";
import MonitorSimple from "./components/MonitorSimple";
import DashboardTest from "./components/DashboardTest";
import SimpleDashboard from "./components/SimpleDashboard";
import Dashboard from "./components/Dashboard";
import AIInsights from "./components/AIInsights";
import Logs from "./components/Logs";
import JMeterTool from "./components/tools/JMeterTool";
import LocustTool from "./components/tools/LocustTool";
import LighthouseTool from "./components/tools/LighthouseTool";
import K6Tool from "./components/tools/K6Tool";
import MultiToolOrchestrator from "./components/tools/MultiToolOrchestrator";

export const DEFAULT_TAB = "Perf Orchestrator";
export const TAB_OPTIONS = [
  { option: "Perf Orchestrator", component: MultiToolOrchestrator },
  { option: "Dashboard", component: Dashboard },
  { option: "JMeter", component: JMeterTool },
  { option: "Locust", component: LocustTool },
  { option: "Lighthouse", component: LighthouseTool },
  { option: "K6", component: K6Tool },
  { option: "Logs", component: Logs },
  { option: "AI Insights", component: AIInsights },
];
