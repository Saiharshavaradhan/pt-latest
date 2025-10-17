from fastapi import APIRouter, Request, Form
from fastapi.responses import HTMLResponse, JSONResponse, StreamingResponse
from fastapi.templating import Jinja2Templates
import asyncio
from pathlib import Path
import asyncio, time, os
import json, markdown, math
import uuid
import datetime
from app.models.url_models import AnalyzeRequest, RunTestRequest
from app.config import GEMINI_API_KEY, JMETER_PATH, K6_PATH
from app.tool_services.k6_service import K6Service
from app.core import (
    LighthouseService, 
    JMeterService, 
    # K6Service, 
    LocustService,
    ReportService, 
    AIInsightService, 
    GeminiAIClient
)
from app.database.connection import get_database
from app.database.repositories.test_run_repository import TestRunRepository

router = APIRouter()
BASE_DIR = Path(__file__).resolve().parent.parent
templates = Jinja2Templates(directory=str(BASE_DIR / "templates"))
LOG_FILE = BASE_DIR / "live_log.log"

# Try to initialize Lighthouse service, fallback to None if not available
try:
    lh_service = LighthouseService()
    # Test if Lighthouse dependencies are available
    test_result = lh_service.run_lighthouse_with_node("https://example.com")
    if test_result[0] is None:
        print("⚠️ Lighthouse dependencies not available")
        lh_service = None
    else:
        print("✅ Lighthouse service initialized successfully")
except Exception as e:
    print(f"⚠️ Lighthouse not available: {e}")
    lh_service = None
#
# Try to initialize JMeter service, fallback to None if not available
try:
    jm_service = JMeterService(JMETER_PATH)
    # Test if JMeter is actually available
    import subprocess
    subprocess.run([JMETER_PATH, "-v"], capture_output=True, text=True, check=True)
    print("✅ JMeter service initialized successfully")
except Exception as e:
    print(f"⚠️ JMeter not available: {e}")
    jm_service = None

# Try to initialize K6 service
try:
    k6_service = K6Service(K6_PATH)
    print("✅ K6 service initialized successfully")
except Exception as e:
    print(f"⚠️ K6 not available: {e}")
    k6_service = None

locust_service = LocustService()
report_service = ReportService()
# Initialize Gemini client only if API key is available
try:
    gemini_client = GeminiAIClient()
    ai_service = AIInsightService(gemini_client)
except Exception as e:
    print(f"Warning: Gemini AI client not available: {e}")
    gemini_client = None
    ai_service = None

# Utility: Write logs for each request (overwrite per request)
def write_log(message: str, level: str = "info"):
    import datetime
    timestamp = datetime.datetime.now().strftime("%H:%M:%S")
    
    # Format the log message with emoji indicators
    if level == "error":
        formatted_message = f"❌ {message}"
    elif level == "warn":
        formatted_message = f"⚠️ {message}"
    elif level == "success":
        formatted_message = f"✅ {message}"
    else:
        formatted_message = f"ℹ️ {message}"
    
    with open(LOG_FILE, "a", encoding="utf-8") as f:
        f.write(formatted_message + "\n")
        f.flush()
        os.fsync(f.fileno())



# SSE generator: monitor the log file
async def log_streamer():
    import datetime
    with open(LOG_FILE, "r", encoding="utf-8") as f:
        f.seek(0, os.SEEK_END)  # move to end
        while True:
            line = f.readline()
            if line:
                # Parse log line and create structured data
                log_data = {
                    "timestamp": datetime.datetime.now().strftime("%H:%M:%S"),
                    "level": "info",  # Default level
                    "message": line.strip()
                }
                
                # Try to detect log level from message
                if "❌" in line or "ERROR" in line.upper() or "FAILED" in line.upper():
                    log_data["level"] = "error"
                elif "⚠️" in line or "WARN" in line.upper() or "WARNING" in line.upper():
                    log_data["level"] = "warn"
                elif "✅" in line or "SUCCESS" in line.upper() or "COMPLETED" in line.upper():
                    log_data["level"] = "info"
                
                yield f"data: {json.dumps(log_data)}\n\n"
            else:
                await asyncio.sleep(0.5)  # non-blocking sleep

def sanitize(obj):
    if isinstance(obj, dict):
        return {k: sanitize(v) for k, v in obj.items()}
    elif isinstance(obj, list):
        return [sanitize(v) for v in obj]
    elif isinstance(obj, float):
        if math.isnan(obj) or math.isinf(obj):
            return None
        return obj
    else:
        return obj


@router.get("/", response_class=HTMLResponse)
def form_page(request: Request):
    return templates.TemplateResponse("index.html", {"request": request})


@router.post("/analyze")
async def analyze_urls(
    request: AnalyzeRequest = None,
):
    # ensure clean start
    try:
        with open(LOG_FILE, "w", encoding="utf-8") as f:
            f.write("")
    except Exception:
        pass

    urls = request.urls
    test_options = [option.lower() for option in request.test_options]
    config = {key.lower(): value for key, value in request.config.items()}

    print(f"[DEBUG] Received URLs: {urls}, Test Options: {test_options}, Config: {config}")

    reports = []
    # Optional: retain the most recent tool logs for backward compatibility
    lh_logs = jm_logs = k6_logs = locust_logs = None

    for url in urls:
        write_log(f"Starting analysis for: {url}")

        lh_metrics = jm_metrics = k6_metrics = locust_metrics = locust_stats = None
        # reset per-url logs
        per_url_logs = {"lighthouse": None, "jmeter": None, "k6": None, "locust": None}

        for test_option in test_options:
            if test_option not in ["lighthouse", "jmeter", "k6", "locust"]:
                return JSONResponse(
                    {"error": "Please select at least one test option: Lighthouse, JMeter, K6, Locust, or Both"},
                    status_code=400
                )
            
            if "lighthouse" in test_option:
                write_log("Running Lighthouse test...", "info")
                if lh_service is None:
                    error_msg = "❌ Lighthouse service is not available. Please ensure Chrome browser is installed and Lighthouse dependencies are properly set up."
                    write_log(error_msg)
                    per_url_logs["lighthouse"] = error_msg
                    print("Lighthouse service not available")
                else:
                    try:
                        lighthouse_config = config.get("lighthouse", {})
                        lh_config = {
                            "formFactor": lighthouse_config.get("device", "desktop"),
                            "throttling": lighthouse_config.get("throttling", "4g"),
                            "categories": lighthouse_config.get("categories", ["performance", "accessibility", "best-practices", "seo"]),
                            "viewport": lighthouse_config.get("viewport", {"width": 1920, "height": 1080})
                        }
                        lh_result = lh_service.run(url, lighthouse_config=lh_config)
                        lh_metrics = {key : value for key, value in lh_result.items() if key != "logs"}
                        lh_logs = lh_result.get("logs", "")
                        per_url_logs["lighthouse"] = lh_logs
                        write_log("📜 Lighthouse logs:\n" + (lh_logs or ""))
                    except Exception as e:
                        error_msg = f"❌ Lighthouse execution failed: {str(e)}"
                        write_log(error_msg)
                        per_url_logs["lighthouse"] = error_msg
                        print(f"Lighthouse error: {e}")
                
            
            if "jmeter" in test_option:
                write_log("Running JMeter test...", "info")
                if jm_service is None:
                    error_msg = "❌ JMeter service is not available. Please install JMeter and update the path in the configuration."
                    write_log(error_msg)
                    per_url_logs["jmeter"] = error_msg
                    print("JMeter service not available")
                else:
                    try:
                        jmeter_config = config.get("jmeter", {})

                        jm_config_mapped = {
                            "no_of_users": int(jmeter_config.get("no_of_users") or jmeter_config.get("users", config.get("numusers", 10))),
                            "loop_count": int(jmeter_config.get("loop_count") or jmeter_config.get("loopCount", config.get("iterationsperuser", 1))),
                            "test_duration": int(jmeter_config.get("test_duration") or jmeter_config.get("duration", config.get("testduration", 60))),
                            "ramp_up": int(jmeter_config.get("ramp_up") or jmeter_config.get("rampUp", config.get("rampuptime", 10))),
                        }

                        jm_metrics, jm_logs = jm_service.run(url, jm_config_mapped)
                        per_url_logs["jmeter"] = jm_logs
                        write_log("📜 JMeter logs:\n" + (jm_logs or ""))
                    except RuntimeError as e:
                        error_msg = f"❌ JMeter execution failed: {str(e)}"
                        write_log(error_msg)
                        per_url_logs["jmeter"] = error_msg
                        print(f"JMeter error: {e}")
                    except Exception as e:
                        error_msg = f"❌ JMeter execution failed: {str(e)}"
                        write_log(error_msg)
                        per_url_logs["jmeter"] = error_msg
                        print(f"JMeter error: {e}")

            
            if "k6" in test_option:
                write_log("Running K6 test...", "info")
                try:
                    k6_config = config.get("k6", {})
                    if k6_config:  # config exists, use it
                        k6_metrics, k6_logs = k6_service.run(
                            url, 
                            vus=int(k6_config.get("vus", k6_config.get("virtualUsers", config.get("numusers", 50)))),
                            duration=k6_config.get("duration", f"{config.get('testduration', 30)}s"),
                            stages=k6_config.get("stages", [{"duration": "10s", "target": 10}]),
                            thresholds=k6_config.get("thresholds", {
                                "http_req_duration": ["p(95)<500"],
                                "http_req_failed": ["rate<0.1"]
                            })
                        )
                    else:  # config missing, use defaults
                        k6_metrics, k6_logs = k6_service.run(url)
                    per_url_logs["k6"] = k6_logs
                    write_log("📜 K6 logs:\n" + (k6_logs or ""))
                except Exception as e:
                    error_msg = f"❌ K6 execution failed: {str(e)}"
                    write_log(error_msg)
                    per_url_logs["k6"] = error_msg
                    print(f"K6 error: {e}")


            if "locust" in test_option:
                write_log("Running Locust test...", "info")
                try:
                    locust_config = config.get("locust", {})
                    if locust_config:
                        users = int(locust_config.get("no_of_users", locust_config.get("users", config.get("numusers", 50))))
                        spawn_rate = int(locust_config.get("spawn_rate", locust_config.get("spawnRate", 10)))
                        run_time = f'{locust_config.get("test_duration", locust_config.get("duration", config.get("testduration", 60)))}s'
                        

                        locust_result, locust_logs = locust_service.run(
                            url, 
                            users=users,
                            spawn_rate=spawn_rate,
                            run_time=run_time
                        )
                    else:
                        locust_result, locust_logs = locust_service.run(url)

                    write_log("📜 Locust logs:\n" + (locust_logs or ""))
                    per_url_logs["locust"] = locust_logs

                    if "html_report" in locust_result:
                        locust_metrics, locust_stats = {"html_report": locust_result["html_report"]}, locust_result.get("csv_stats", None)
                    else:
                        locust_metrics = locust_result
                except Exception as e:
                    error_msg = f"❌ Locust execution failed: {str(e)}"
                    write_log(error_msg)
                    per_url_logs["locust"] = error_msg
                    print(f"Locust error: {e}") 

        # Build report with per-URL logs
        report = {
            "url": url,
            "lighthouse": lh_metrics or {},
            "jmeter": jm_metrics or {},
            "k6": k6_metrics or {},
            "locust": sanitize(locust_stats) or {},
            "logs": {k: v for k, v in per_url_logs.items() if v},
        }
        
        # Log test completion
        write_log("Test execution completed successfully", "success")

        # AI Insights for this URL
        write_log("🤖 Generating AI insights...")
        ai_insights = {}
        if ai_service:
            for test_option in test_options:
                if report.get(test_option):
                    res = ai_service.get_insights(report[test_option])
                    ai_insights[test_option] = res.get("insights") if isinstance(res, dict) else None
                else:
                    ai_insights[test_option] = None
            overall_summary = ai_service.get_insights(report)
            ai_insights["overall_summary"] = overall_summary.get("insights") if isinstance(overall_summary, dict) else None
        else:
            write_log("⚠️ AI service not available - skipping AI insights")
            for test_option in test_options:
                ai_insights[test_option] = "AI service not available"
            ai_insights["overall_summary"] = "AI service not available"
        report["ai_insights"] = ai_insights

        write_log("✅ AI Insights generated successfully.")
        write_log("🎯 Analysis complete!\n")

        reports.append(report)

    # Create run record and save to MongoDB
    run_id = str(uuid.uuid4())
    run_record = {
        "run_id": run_id,
        "timestamp": datetime.datetime.utcnow().isoformat() + "Z",
        "reports": reports,
        "test_options": test_options,
        "urls": urls,
        "logs": {
            "lighthouse": lh_logs if 'lh_logs' in locals() else None,
            "jmeter": jm_logs if 'jm_logs' in locals() else None,
            "k6": k6_logs if 'k6_logs' in locals() else None,
            "locust": locust_logs if 'locust_logs' in locals() else None
        },
        "ai_insights": reports[0].get("ai_insights", {}) if reports else {},
        "overall_summary": reports[0].get("ai_insights", {}).get("overall_summary") if reports else None,
        "status": "completed",
        "completedAt": datetime.datetime.utcnow().isoformat() + "Z"
    }
    
    # Save run to MongoDB
    try:
        db = get_database()
        repo = TestRunRepository(db)
        
        # Determine tool from test_options
        tool = "unknown"
        if test_options:
            for opt in test_options:
                opt_lower = str(opt).lower()
                if 'jmeter' in opt_lower:
                    tool = "jmeter"
                    break
                elif 'locust' in opt_lower:
                    tool = "locust"
                    break
                elif 'k6' in opt_lower:
                    tool = "k6"
                    break
                elif 'lighthouse' in opt_lower:
                    tool = "lighthouse"
                    break
        
        # Create MongoDB document
        mongo_run = {
            "run_id": run_id,
            "test_name": run_id,
            "tool": tool,
            "status": "completed",
            "reports": reports,
            "test_options": test_options,
            "logs": run_record["logs"],
            "ai_insights": run_record.get("ai_insights", {}),
            "overall_summary": run_record.get("overall_summary"),
            "response": {"urls": urls},
            "completed_at": datetime.datetime.utcnow(),
            "created_at": datetime.datetime.utcnow()
        }
        
        # Save to MongoDB (async)
        inserted_id = await repo.create(mongo_run)
        
        write_log(f"✅ Run saved to MongoDB with ID: {run_id} ({inserted_id})")
    except Exception as e:
        write_log(f"⚠️ Failed to save run to MongoDB: {str(e)}", "warn")
        print(f"Error saving run: {e}")

    return JSONResponse(
        {
            "message": "Tests completed successfully",
            "run_id": run_id,
            "results": {
                "reports": reports,
                "test_options": test_options,
                # Keep last logs for backward compatibility
                "logs": {
                    "lighthouse": lh_logs if 'lh_logs' in locals() else None,
                    "jmeter": jm_logs if 'jm_logs' in locals() else None,
                    "k6": k6_logs if 'k6_logs' in locals() else None,
                    "locust": locust_logs if 'locust_logs' in locals() else None
                }
            }}
    )


# ===========
from app.tool_services.jmeter_service import JMeterService as JMeterService2
from app.models.url_models import (
    HTTPMethod, ToolConfig, APIRequest, WebRequest, TestType)
from typing import Dict, Any, List, Union, Optional

jmeter_service_2 = JMeterService2()
@router.post("/run-test")
def run_test_endpoint(
    request: RunTestRequest
):
    """
    Orchestrates the test run by iterating through configurations 
    and dispatching jobs to the appropriate service (JMeterService).
    """
    print("--- Starting Test Orchestration ---")
    results = {"jmeter_results": []}

    if "jmeter" in request.selected_tools and request.test_config.jmeter:
        jmeter_config: ToolConfig = request.test_config.jmeter
        performance_config: Dict[str, Any] = jmeter_config.tool_config
        
        print(f"\nJMeter Performance Config: {performance_config}")
        
        # Iterate over each TestCase defined for JMeter
        for i, test_case in enumerate(jmeter_config.test_data):
            test_payload = test_case.test_payload
            
            payload_type = "API Request" if isinstance(test_payload, APIRequest) else "Web Request"
            print(f"\nRunning Test Case {i+1} ({payload_type}, Type: {test_case.test_type.value})...")
            
            try:
                # Dispatch the run command to the JMeterService
                parsed_results, logs = jmeter_service_2.run(
                    test_payload=test_payload,
                    user_config=performance_config
                )
                
                results["jmeter_results"].append({
                    "test_case_index": i,
                    "test_type": test_case.test_type.value,
                    "summary": parsed_results.get("summary"),
                    "status": "SUCCESS",
                    # Optionally include logs/samples here, but keeping it light for summary
                })
                print(f"Test Case {i+1} completed. RPS: {parsed_results['summary'].get('throughput_rps', 'N/A')}")
                
            except RuntimeError as e:
                # Handle JMeter specific errors (e.g., path not found)
                error_msg = str(e)
                results["jmeter_results"].append({
                    "test_case_index": i,
                    "test_type": test_case.test_type.value,
                    "status": "FAILED_RUNTIME",
                    "error": error_msg,
                })
                print(f"Test Case {i+1} FAILED_RUNTIME: {error_msg}")
            except Exception as e:
                # Handle other unexpected errors
                error_msg = f"An unexpected error occurred: {str(e)}"
                results["jmeter_results"].append({
                    "test_case_index": i,
                    "test_type": test_case.test_type.value,
                    "status": "FAILED_GENERIC",
                    "error": error_msg,
                })
                print(f"Test Case {i+1} FAILED_GENERIC: {error_msg}")

    return {"message": "Test run completed.", "detailed_results": results}

# SSE endpoint for log streaming
@router.get("/logs/stream")
async def stream_logs():
    return StreamingResponse(
        log_streamer(), 
        media_type="text/event-stream",
        headers={
            "Cache-Control": "no-cache",
            "Connection": "keep-alive",
            "Access-Control-Allow-Origin": "*",
            "Access-Control-Allow-Headers": "Cache-Control"
        }
    )

@router.post("/stop")
async def stop_and_reset():
    """
    Lightweight stop/reset: clear live log file and return OK.
    Also marks any 'running' runs as 'cancelled' in MongoDB so UI reflects stop.
    """
    updated = 0
    try:
        # clear live log
        with open(LOG_FILE, "w", encoding="utf-8") as f:
            f.write("")

        # attempt to cancel running runs in MongoDB
        try:
            db = get_database()
            repo = TestRunRepository(db)
            
            # Update all running tests to cancelled (async)
            updated = await repo.update_many(
                {"status": "running"},
                {
                    "status": "cancelled",
                    "completed_at": datetime.datetime.utcnow()
                }
            )
        except Exception:
            # ignore DB issues; still respond stopped
            pass

        return JSONResponse({
            "status": "stopped",
            "message": "Logs cleared. Ready for fresh run.",
            "runsCancelled": updated
        })
    except Exception as e:
        return JSONResponse({"status": "error", "message": str(e)}, status_code=500)