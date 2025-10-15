import os
import json
import uuid
import subprocess
import logging
from typing import Dict, Union, List, Any

# Configure logger for production use
logger = logging.getLogger(__name__)
logger.setLevel(logging.INFO) 
if not logger.handlers:
    ch = logging.StreamHandler()
    formatter = logging.Formatter('%(asctime)s - %(name)s - %(levelname)s - %(message)s')
    ch.setFormatter(formatter)
    logger.addHandler(ch)

# Environment variable for K6 path
K6_PATH_ENV_VAR = "K6_PATH"

class K6Service:
    """
    A service class to orchestrate K6 load tests by generating a K6 script 
    and executing it via a subprocess call to the K6 executable.
    """
    def __init__(self, k6_path: str = None):
        """
        Initializes the K6Service, setting the path to the K6 executable.
        It prioritizes: 1) explicit argument, 2) environment variable, 3) default 'k6' command.

        :param k6_path: Optional, explicit path to the K6 executable.
        """
        if k6_path is None:
            env_path = os.getenv(K6_PATH_ENV_VAR)
            if env_path:
                self.k6_path = env_path
            else:
                self.k6_path = "k6"
                logger.warning(
                    f"K6 path not provided and environment variable '{K6_PATH_ENV_VAR}' is not set. "
                    "Falling back to system command 'k6'."
                )
        else:
            self.k6_path = k6_path

        logger.info(f"K6Service initialized. K6 executable path set to: {self.k6_path}")
        
        if self.k6_path != "k6" and not os.path.exists(self.k6_path):
             logger.warning(f"Configured K6 path '{self.k6_path}' does not appear to exist.")


    def run(self, url: str, vus=50, duration='3m', stages: Union[List[Dict[str, Any]], None]=None, thresholds: Union[Dict[str, Any], None]=None) -> tuple[Dict, str]:
        """
        Executes a K6 test against the given URL with specified parameters.
        """
        logger.info(f"Starting K6 test for URL: {url} with vus={vus}, duration={duration}")

        options_parts = [f"vus: {vus}"]
        
        if stages and len(stages) > 0:
            stages_str = json.dumps(stages)
            options_parts.append(f"stages: {stages_str}")
        else:
            options_parts.append(f"duration: '{duration}'")
        
        if thresholds:
            thresholds_str = json.dumps(thresholds) 
            options_parts.append(f"thresholds: {thresholds_str}")

        options_str = ",\n".join(options_parts)

        # Generate the K6 Javascript test script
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
            logger.info(f"Running K6 subprocess, summary_file={summary_file}")
            
            result = subprocess.run(
                [self.k6_path, "run", f"--summary-export={summary_file}", "-"],
                input=script,
                text=True,
                capture_output=True,
                check=True
            )

            logs = result.stdout + "\n" + result.stderr
            logger.info(f"K6 test completed successfully.")

            if not os.path.exists(summary_file):
                logger.error(f"K6 did not produce summary file: {summary_file}")
                return {}, logs

            with open(summary_file, "r", encoding="utf-8") as f:
                stats = json.load(f)
            logger.info(f"K6 summary.json loaded successfully")

            metrics_raw = stats.get("metrics", {})
            metrics = {
                "vus": metrics_raw.get("vus", {}).get("max", 0),
                "http_reqs": metrics_raw.get("http_reqs", {}).get("count", 0),
                "http_req_duration": metrics_raw.get("http_req_duration", {}).get("avg", 0),
                "http_errors": metrics_raw.get("http_req_failed", {}).get("count", 0), 
                "throughput_rps": metrics_raw.get("http_reqs", {}).get("rate", 0),
            }

            logger.info(f"K6 metrics parsed: {metrics}")
            return metrics, logs

        except subprocess.CalledProcessError as e:
            error_logs = e.stdout + "\n" + e.stderr
            logger.error(f"K6 subprocess failed: {error_logs}")
            return {"error": f"K6 subprocess failed: {e.returncode}"}, error_logs

        except FileNotFoundError:
            error_msg = f"K6 executable not found at '{self.k6_path}'. Please ensure k6 is installed or the path is correct."
            logger.error(error_msg)
            return {"error": error_msg}, logs
            
        except Exception as e:
            logger.exception("Unexpected exception in K6Service run method")
            return {"error": str(e)}, logs

        finally:
            if os.path.exists(summary_file):
                try:
                    os.remove(summary_file)
                    logger.info(f"Removed temporary summary file: {summary_file}")
                except Exception as e:
                    logger.warning(f"Failed to remove {summary_file}: {e}")
