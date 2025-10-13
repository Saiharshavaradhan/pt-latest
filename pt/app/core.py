from abc import ABC, abstractmethod
from typing import Dict, List, Tuple
import subprocess, json, csv, os, re, tempfile, shutil, time
from pathlib import Path
import urllib.request
import xml.etree.ElementTree as ET
from urllib.parse import urlparse
from google import genai
from app.config import GEMINI_API_KEY
from app.core import GEMINI_API_KEY
import logging, uuid, os
import pandas as pd
from statistics import mean, median
from urllib.parse import urlparse


# Simple logging setup
logging.basicConfig(
    level=logging.DEBUG,
    format='%(levelname)s: %(message)s'
)
logger = logging.getLogger(__name__)

# -----------------------------
# Utilities
# -----------------------------
def sanitize_filename(text: str) -> str:
    return re.sub(r'[^a-zA-Z0-9._-]', '_', text)

def is_url_reachable(url: str, timeout: int = 5) -> bool:
    try:
        req = urllib.request.Request(url, method="HEAD")
        with urllib.request.urlopen(req, timeout=timeout):
            return True
    except Exception:
        return False

# -----------------------------
# Abstract Performance Tool
# -----------------------------
class PerformanceTool(ABC):
    @abstractmethod
    def run(self, url: str) -> Dict:
        pass

# -----------------------------
# Lighthouse Service
# -----------------------------
class LighthouseService(PerformanceTool):
    def run(self, url: str, lighthouse_config: dict = None) -> dict:
        """
        Run Lighthouse using Node.js wrapper and return structured results.
        Allows passing full Lighthouse config dynamically.
        """
        # Run Node.js script with optional config
        data, logs = self.run_lighthouse_with_node(url, lighthouse_config)

        if not data:
            return {"error": f"Lighthouse run failed for {url}"}

        categories = data.get("categories", {})
        audits = data.get("audits", {})

        return {
            "scores": {
                "performance": categories.get("performance", {}).get("score"),
                "accessibility": categories.get("accessibility", {}).get("score"),
                "best-practices": categories.get("best-practices", {}).get("score"),
                "seo": categories.get("seo", {}).get("score"),
                "pwa": categories.get("pwa", {}).get("score"),
            },
            "core_web_vitals": {
                "fcp": audits.get("first-contentful-paint", {}).get("numericValue"),
                "lcp": audits.get("largest-contentful-paint", {}).get("numericValue"),
                "cls": audits.get("cumulative-layout-shift", {}).get("numericValue"),
                "tbt": audits.get("total-blocking-time", {}).get("numericValue"),
                "speed_index": audits.get("speed-index", {}).get("numericValue"),
                "tti": audits.get("interactive", {}).get("numericValue"),
            },
            "network": {
                "requests": audits.get("network-requests", {}).get("details", {}).get("items", []),
                "resource_summary": audits.get("resource-summary", {}).get("details", {}).get("items", []),
            },
            "logs": logs
        }

    def run_lighthouse_with_node(self, url: str, config: dict = None):
        """
        Run Lighthouse via Node.js and return parsed JSON.
        Config can contain any Lighthouse options like throttling, formFactor, screenEmulation, etc.
        """
        try:
            project_root = Path(__file__).resolve().parent.parent
            node_script = str(project_root / "lighthouse" / "runLightHouse.js")
            # node_script = r"C:\Users\saiharshavaradhan.j\perf-test\pt\lighthouse\runLighthouse.js"

            if not os.path.exists(node_script):
                error_msg = f"Node script not found at: {node_script}"
                print(error_msg)
                return None, error_msg

            cmd = ["node", node_script, url]
            if config:
                cmd.append(json.dumps(config))  

            result = subprocess.run(
                cmd,
                capture_output=True,
                text=True,
                encoding="utf-8",
                check=True
            )

            logs = result.stdout + "\n" + result.stderr
            print("Lighthouse stdout+stderr:\n" + logs[:1000])  #
            if not result.stdout.strip():
                error_msg = f"No output from Node script. STDERR: {result.stderr}"
                print(error_msg)
                return None, error_msg

            return json.loads(result.stdout), logs

        except subprocess.CalledProcessError as e:
            error_msg = f"Lighthouse execution failed: {e.stderr}"
            print("Node script error:", error_msg)
            return None, error_msg
        except json.JSONDecodeError as e:
            error_msg = f"JSON parsing error: {e}"
            print(error_msg)
            print("Output was:", result.stdout[:500])
            return None, error_msg
        except Exception as e:
            error_msg = f"Lighthouse execution failed: {str(e)}"
            print("Lighthouse error:", error_msg)
            return None, error_msg


# -----------------------------
# JMeter Service
# -----------------------------

class JMeterService:
    def __init__(self, JMETER_PATH: str = r"C:\apache-jmeter-5.6.3\bin\jmeter.bat"):
        self.temp_dirs = []
        self.JMETER_PATH = JMETER_PATH

    def __del__(self):
        self.cleanup()

    def _create_temp_dir(self) -> Path:
        tmp = Path(tempfile.mkdtemp(prefix="jmeter_"))
        self.temp_dirs.append(tmp)
        return tmp

    def cleanup(self):
        """Remove temporary directories created during test runs"""
        import shutil
        for td in self.temp_dirs:
            shutil.rmtree(td, ignore_errors=True)
        self.temp_dirs = []

    def run(self, url, user_config: Dict) -> Tuple[Dict, str]:
        """
        Run JMeter test with given user config.

        Args:
            user_config (dict): {
                "no_of_users": int,
                "test_duration": int,
                "loop_count": int,
                "ramp_up": int,
                "url": str
            }

        Returns:
            Tuple[parsed_results, logs]
        """
        no_of_users = user_config.get("no_of_users", 1)
        test_duration = user_config.get("test_duration", 60)
        loop_count = user_config.get("loop_count", 1)
        ramp_up = user_config.get("ramp_up", 1)
        # url = user_config.get("url", "https://example.com/")

        parsed_url = urlparse(url)
        protocol = parsed_url.scheme or "http"
        domain = parsed_url.hostname or "localhost"
        path = parsed_url.path or "/"
        port = parsed_url.port or ""

        # verify jmeter
        try:
            subprocess.run([self.JMETER_PATH, "-v"], capture_output=True, text=True, check=True)
        except Exception as e:
            raise RuntimeError(f"JMeter not found or not accessible at {self.JMETER_PATH}. Please install JMeter or update the path in the configuration.") from e

        tmp_dir = self._create_temp_dir()
        jmx_file = tmp_dir / "test_plan.jmx"
        result_file = tmp_dir / "results.jtl"
        log_file = tmp_dir / "jmeter.log"

        # Minimal JMX with dynamic URL
        jmx_template = f"""
<jmeterTestPlan version="1.2" properties="5.0" jmeter="5.6.3">
  <hashTree>
    <TestPlan guiclass="TestPlanGui" testclass="TestPlan" testname="Dynamic Plan" enabled="true">
      <stringProp name="TestPlan.comments">Runtime generated JMX</stringProp>
    </TestPlan>
    <hashTree>
      <ThreadGroup guiclass="ThreadGroupGui" testclass="ThreadGroup" testname="Thread Group" enabled="true">
        <stringProp name="ThreadGroup.on_sample_error">continue</stringProp>
        <elementProp name="ThreadGroup.main_controller" elementType="LoopController" guiclass="LoopControlPanel" testclass="LoopController" testname="Loop Controller" enabled="true">
          <boolProp name="LoopController.continue_forever">false</boolProp>
          <stringProp name="LoopController.loops">{loop_count}</stringProp>
        </elementProp>
        <stringProp name="ThreadGroup.num_threads">{no_of_users}</stringProp>
        <stringProp name="ThreadGroup.ramp_time">{ramp_up}</stringProp>
        <longProp name="ThreadGroup.duration">{test_duration}</longProp>
        <boolProp name="ThreadGroup.scheduler">true</boolProp>
      </ThreadGroup>
      <hashTree>
        <HTTPSamplerProxy guiclass="HttpTestSampleGui" testclass="HTTPSamplerProxy" testname="HTTP Request" enabled="true">
          <stringProp name="HTTPSampler.domain">{domain}</stringProp>
          <stringProp name="HTTPSampler.port">{port}</stringProp>
          <stringProp name="HTTPSampler.protocol">{protocol}</stringProp>
          <stringProp name="HTTPSampler.path">{path}</stringProp>
          <stringProp name="HTTPSampler.method">GET</stringProp>
        </HTTPSamplerProxy>
        <hashTree/>
      </hashTree>
    </hashTree>
  </hashTree>
</jmeterTestPlan>
"""
        jmx_file.write_text(jmx_template)

        # run jmeter
        cmd = [
            self.JMETER_PATH,
            "-n",
            "-t", str(jmx_file),
            "-l", str(result_file),
            "-j", str(log_file)
        ]
        process = subprocess.run(cmd, capture_output=True, text=True)
        logs = log_file.read_text() if log_file.exists() else process.stderr
        raw_results = result_file.read_text() if result_file.exists() else process.stdout

        # parse results
        parsed = self._parse_jtl(raw_results)

        return parsed, logs

    def _parse_jtl(self, jtl_content: str) -> Dict:
        """
        Convert JTL CSV into a detailed dict with:
        - summary statistics
        - raw samples for further analysis
        """
        lines = jtl_content.strip().splitlines()
        if not lines:
            return {"summary": "No results", "samples": []}

        reader = csv.DictReader(lines)
        samples = list(reader)
        if not samples:
            return {"summary": "Empty JTL", "samples": []}

        # Extract numeric fields safely
        elapsed = [int(s["elapsed"]) for s in samples if s.get("elapsed", "").isdigit()]
        latency = [int(s["Latency"]) for s in samples if s.get("Latency", "").isdigit()]
        connect = [int(s["Connect"]) for s in samples if s.get("Connect", "").isdigit()]
        bytes_sent = [int(s["sentBytes"]) for s in samples if s.get("sentBytes", "").isdigit()]
        bytes_received = [int(s["bytes"]) for s in samples if s.get("bytes", "").isdigit()]

        success_count = sum(1 for s in samples if s.get("success", "").lower() == "true")
        fail_count = len(samples) - success_count

        # Build summary
        summary = {
            "total_requests": len(samples),
            "success_count": success_count,
            "failure_count": fail_count,
            "error_rate_%": round((fail_count / len(samples)) * 100, 2),

            # response times
            "avg_response_time_ms": round(mean(elapsed), 2) if elapsed else 0,
            "median_response_time_ms": round(median(elapsed), 2) if elapsed else 0,
            "min_response_time_ms": min(elapsed) if elapsed else 0,
            "max_response_time_ms": max(elapsed) if elapsed else 0,

            # latency/connect
            "avg_latency_ms": round(mean(latency), 2) if latency else 0,
            "avg_connect_time_ms": round(mean(connect), 2) if connect else 0,

            # throughput (approx = total requests / test duration)
            "throughput_rps": round(len(samples) / (max(int(s["timeStamp"]) for s in samples) - 
                                                    min(int(s["timeStamp"]) for s in samples)) * 1000, 2) 
                              if len(samples) > 1 else (1 / elapsed[0]) if elapsed else 0,

            # network usage
            "avg_bytes_received": round(mean(bytes_received), 2) if bytes_received else 0,
            "avg_bytes_sent": round(mean(bytes_sent), 2) if bytes_sent else 0,
        }

        # Return both summary + detailed samples
        return {
            "summary": summary,
            "samples": samples
        }

# -----------------------------
# K6 Service (no files)
# -----------------------------

class K6Service:
    def run(self, url: str, vus=50, duration='3m', stages=None, thresholds=None) -> tuple[Dict, str]:

        logger.info(f"⚡ Starting K6 test for URL: {url} with vus={vus}, duration={duration}")

        # Build options object
        options_parts = [f"vus: {vus}"]
        
        if stages and len(stages) > 0:
            # Use stages instead of duration
            stages_str = json.dumps(stages)
            options_parts.append(f"stages: {stages_str}")
        else:
            options_parts.append(f"duration: '{duration}'")
        
        if thresholds:
            thresholds_str = json.dumps(thresholds)
            options_parts.append(f"thresholds: {thresholds_str}")

        options_str = ",\n                ".join(options_parts)

        script = f"""
            import http from 'k6/http';
            import {{ check, sleep }} from 'k6';

            export let options = {{
                {options_str}
            }};

            export default function () {{
                let res = http.get('{url}');
                check(res, {{
                    'status is 200': (r) => r.status === 200,
                }});
                sleep(1);
            }}
        """

        summary_file = f"summary_{uuid.uuid4()}.json"
        logs = ""
        metrics = {}

        try:
            logger.debug(f"💻 Running K6 subprocess, summary_file={summary_file}")
            result = subprocess.run(
                [r"C:\k6\k6-v0.51.0-windows-amd64\k6.exe", "run", f"--summary-export={summary_file}", "-"],
                input=script,
                text=True,
                capture_output=True,
                check=True
            )

            logs = result.stdout + "\n" + result.stderr
            logger.debug(f"📜 K6 stdout+stderr: {logs[:1000]}")  # first 1000 chars

            if not os.path.exists(summary_file):
                logger.error(f"❌ K6 did not produce summary file: {summary_file}")
                return {}, logs

            with open(summary_file, "r", encoding="utf-8") as f:
                stats = json.load(f)
            logger.debug(f"📊 K6 summary.json loaded successfully")

            metrics_raw = stats.get("metrics", {})
            metrics = {
                "vus": metrics_raw.get("vus", {}).get("max", 0),
                "http_reqs": metrics_raw.get("http_reqs", {}).get("count", 0),
                "http_req_duration": metrics_raw.get("http_req_duration", {}).get("avg", 0),
                "http_errors": metrics_raw.get("http_req_failed", {}).get("count", 0),
                "throughput_rps": metrics_raw.get("http_reqs", {}).get("rate", 0),
            }

            logger.info(f"✅ K6 metrics parsed: {metrics}")
            return metrics, logs

        except subprocess.CalledProcessError as e:
            logger.error(f"❌ K6 subprocess failed: {e.stderr}")
            return {"error": f"K6 subprocess failed"}, logs

        except Exception as e:
            logger.exception("❌ Unexpected exception in K6Service")
            return {"error": str(e)}, logs

        finally:
            if os.path.exists(summary_file):
                try:
                    os.remove(summary_file)
                    logger.debug(f"🗑 Removed temporary summary file: {summary_file}")
                except Exception as e:
                    logger.warning(f"⚠ Failed to remove {summary_file}: {e}")


# -----------------------------
# Locust Service (no files)
# -----------------------------

class LocustService:
    def __init__(self):
        project_root = Path(__file__).resolve().parent.parent
        self.locustfile = str(project_root / "app" / "locustfile.py")
        logger.info(f"LocustService initialized with locustfile: {self.locustfile}")

    def run(
        self,
        url: str,
        users: int = 50,
        spawn_rate: int = 10,
        run_time: str = "1m"
    ) -> Dict:
        """
        Run Locust headless and return HTML + CSV metrics.

        Args:
            url (str): Target host to test.
            users (int): Number of concurrent users (default=50).
            spawn_rate (int): User spawn rate per second (default=10).
            run_time (str): Duration of the test (default="1m").
        """
        start_time = time.time()
        logger.info(f"Starting Locust test for with URL={url} and users={users}, spawn_rate={spawn_rate}, run_time={run_time}")

        out_file = f"locust_report_{uuid.uuid4()}.html"
        csv_prefix = f"locust_results_{uuid.uuid4()}"
        logger.debug(f"Output HTML file: {out_file}")
        logger.debug(f"CSV prefix: {csv_prefix}")

        try:
            # Build command with provided or default arguments
            cmd = [
                "locust",
                "-f", self.locustfile,
                "--headless",
                "-u", str(users),
                "-r", str(spawn_rate),
                "--run-time", run_time,
                "--host", url,
                f"--html={out_file}",
                f"--csv={csv_prefix}"
            ]
            logger.debug(f"Running Locust command: {' '.join(cmd)}")

            result = subprocess.run(cmd, capture_output=True, text=True, check=True)
            logs = result.stdout + "\n" + result.stderr
            logger.debug(f"Locust subprocess finished. stdout/stderr (first 500 chars):\n{logs[:500]}")

            if not os.path.exists(out_file):
                logger.error(f"Locust did not generate HTML report: {out_file} missing")
                return {"error": "Locust did not generate HTML report"}

            with open(out_file, "r", encoding="utf-8") as f:
                html_content = f.read()
            logger.debug(f"HTML report size: {len(html_content)} bytes")

            stats_file = f"{csv_prefix}_stats.csv"
            if os.path.exists(stats_file):
                df_stats = pd.read_csv(stats_file)
                stats_dict = df_stats.to_dict(orient="records")
                logger.debug(f"Parsed stats CSV rows: {len(stats_dict)}")
            else:
                stats_dict = []
                logger.warning(f"Stats CSV not found: {stats_file}")

            elapsed = time.time() - start_time
            logger.info(f"Locust test completed in {elapsed:.2f} seconds")

            return {
                "html_report": html_content,
                "csv_stats": stats_dict
            }, logs

        except subprocess.CalledProcessError as e:
            logger.error(f"Locust subprocess failed with error:\n{e.stderr}")
            return {"error": f"Locust failed: {e.stderr}"}
        except Exception as e:
            logger.exception("Unexpected error in LocustService")
            return {"error": str(e)}

        finally:
            # Cleanup generated files
            for file_path in [
                out_file,
                f"{csv_prefix}_stats.csv",
                f"{csv_prefix}_failures.csv",
                f"{csv_prefix}_stats_history.csv",
                f"{csv_prefix}_exceptions.csv",
            ]:
                if os.path.exists(file_path):
                    try:
                        os.remove(file_path)
                        logger.debug(f"Removed {file_path}")
                    except Exception as e:
                        logger.warning(f"Failed to remove {file_path}: {e}")


# -----------------------------
# Report Service
# -----------------------------
class ReportService:
    def create_report(self, url: str, lh_metrics: Dict, jm_metrics: Dict) -> Dict:
        return {
            "url": url,
            "lighthouse": lh_metrics or {"error": "Lighthouse test not selected or failed"},
            "jmeter": jm_metrics or {"error": "JMeter test not selected or failed"}
        }

# -----------------------------
# Gemini AI Client
# -----------------------------
class GeminiAIClient:
    def __init__(self, model: str = "gemini-2.5-flash"):
        if not GEMINI_API_KEY or GEMINI_API_KEY == "your_gemini_api_key_here":
            raise ValueError("GEMINI_API_KEY is not set or is using placeholder value")
        self.client = genai.Client(api_key=GEMINI_API_KEY)  # GEMINI_API_KEY from environment
        self.model = model

    def analyze_metrics(self, metrics: dict, prompt_template: str = None) -> str:
        if not prompt_template:
            prompt_template = (
                "You are an expert in web and API performance analysis. "
                "You will be given raw performance metrics:\n{metrics}\n\n"
                "Your tasks:\n"
                "1. Summarize the key performance trends (latency, throughput, error rate, resource usage).\n"
                "2. Identify anomalies, bottlenecks, or patterns (e.g., slow endpoints, high error ratios, unusual spikes).\n"
                "3. Provide root-cause hypotheses (why the issues may be happening).\n"
                "4. Recommend specific, practical improvements (e.g., caching, query optimization, scaling strategies).\n"
                "5. Highlight quick wins vs. long-term improvements.\n\n"
                "Format the response in sections: Insights, Root Causes, Recommendations, Next Steps."
            )

        prompt = prompt_template.format(metrics=json.dumps(metrics, indent=2))
        response = self.client.models.generate_content(
            model=self.model,
            contents=prompt
        )
        return response.text

# -----------------------------
# AI Insight Service
# -----------------------------
class AIInsightService:
    def __init__(self, ai_client):
        self.ai_client = ai_client

    def get_insights(self, report: dict) -> dict:
        try:
            analysis = self.ai_client.analyze_metrics(report)
            return {"insights": analysis}
        except Exception as e:
            return {"error": f"AI analysis failed: {e}"}


if __name__ == "__main__":
    lt = LighthouseService()
    lt.test_html("https://thinkpalm.com/")
