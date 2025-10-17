import tempfile
import subprocess
import csv
import json
import re
import shutil
from statistics import mean, median
from urllib.parse import urlparse
from pathlib import Path
from typing import Dict, Tuple, Any, Union
from app.models.url_models import HTTPMethod, APIRequest, WebRequest
import xml.sax.saxutils as saxutils

class JMeterService:
    def __init__(self, JMETER_PATH: str = r"C:\apache-jmeter-5.6.3\bin\jmeter.bat"):
        self.temp_dirs = []
        self.JMETER_PATH = JMETER_PATH
        print(f"JMeterService initialized. Path: {self.JMETER_PATH}")

    def __del__(self):
        self.cleanup()

    def _create_temp_dir(self) -> Path:
        tmp = Path(tempfile.mkdtemp(prefix="jmeter_"))
        self.temp_dirs.append(tmp)
        return tmp

    def cleanup(self):
        """Remove temporary directories created during test runs"""
        for td in self.temp_dirs:
            shutil.rmtree(td, ignore_errors=True)
        self.temp_dirs = []
        
    def _substitute_path_parameters(self, endpoint: str, params: Dict[str, Any]) -> str:
        """Substitutes {param_name} in the endpoint with values from the params dict."""
        if not params:
            return endpoint
        
        result_endpoint = endpoint
        for key, value in params.items():
            placeholder = "{" + key + "}"
            # Ensure value is converted to string for substitution
            result_endpoint = result_endpoint.replace(placeholder, str(value))
            
        return result_endpoint
    
    # --- JMeter JTL Parsing (Included for completeness) ---

    def _parse_jtl(self, jtl_content: str) -> Dict:
        """
        Convert JTL CSV into a detailed dict with summary statistics.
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
        bytes_received = [int(s["bytes"]) for s in samples if s.get("bytes", "").isdigit()]

        success_count = sum(1 for s in samples if s.get("success", "").lower() == "true")
        fail_count = len(samples) - success_count
        
        # Helper to safely get mean/median
        def safe_stat(data, func):
            return round(func(data), 2) if data else 0
        
        # Calculate approximate throughput (RPS = Requests Per Second)
        # Assumes the test duration is available and accurate
        first_time = float(samples[0].get("timeStamp", 0)) / 1000
        last_time = float(samples[-1].get("timeStamp", 0)) / 1000
        duration_sec = last_time - first_time if last_time > first_time else 1 
        throughput_rps = round(len(samples) / duration_sec, 2)
        
        # Build summary
        summary = {
            "total_requests": len(samples),
            "success_count": success_count,
            "failure_count": fail_count,
            "error_rate_%": round((fail_count / len(samples)) * 100, 2) if len(samples) > 0 else 0,
            "throughput_rps": throughput_rps, # Added for completeness
            "avg_response_time_ms": safe_stat(elapsed, mean),
            "median_response_time_ms": safe_stat(elapsed, median),
            "min_response_time_ms": min(elapsed) if elapsed else 0,
            "max_response_time_ms": max(elapsed) if elapsed else 0,
            "avg_latency_ms": safe_stat(latency, mean),
            "avg_connect_time_ms": safe_stat(connect, mean),
            "avg_bytes_received": safe_stat(bytes_received, mean),
        }

        return {"summary": summary, "samples": samples}

    # 🚀 REFACTORED RUN METHOD 🚀
    def run(self, test_payload: Union['APIRequest', 'WebRequest'], user_config: Dict) -> Tuple[Dict, str]:
        """
        Runs a JMeter test, dynamically building the JMX based on the payload type (API or Web).
        """
        
        print("\n[JMeterService] Starting test configuration...")
        
        # --- 1. Configuration Extraction ---
        no_of_users = user_config.get("no_of_users", 1)
        test_duration = user_config.get("test_duration", 60)
        loop_count = user_config.get("loop_count", 1)
        ramp_up = user_config.get("ramp_up", 1)
        
        # --- 2. Dynamic Payload Handling and URL Construction ---
        
        headers = getattr(test_payload, 'headers', {}) or {}
        method = getattr(test_payload, 'method', HTTPMethod.GET)
        request_body = None
        query_parameters = None
        jmx_path = "/"
        base_url = "" # Initialize
        
        if isinstance(test_payload, APIRequest):
            print("[JMeterService] Payload Type: API Request")
            # API Request Logic
            base_url = test_payload.base_url
            request_body = test_payload.request_body
            query_parameters = test_payload.query_parameters
            
            dynamic_path = self._substitute_path_parameters(
                test_payload.endpoint, 
                test_payload.path_parameters or {}
            )
            parsed_base = urlparse(base_url)
            
            base_path = parsed_base.path.rstrip('/')
            endpoint_path = dynamic_path.lstrip('/')
            jmx_path = f"{base_path}/{endpoint_path}" if base_path or endpoint_path else "/"
            
        elif isinstance(test_payload, WebRequest):
            print("[JMeterService] Payload Type: Web Request")
            # Web Request Logic
            base_url = test_payload.base_url
            
            parsed_url_components = urlparse(base_url)
            jmx_path = parsed_url_components.path
            
            # For WebRequest, query parameters are part of the path/query string
            if parsed_url_components.query:
                jmx_path += f"?{parsed_url_components.query}"
            
        else:
            raise TypeError(f"Unsupported test_payload type: {type(test_payload)}")

        # Final URL Component Parsing (uses the determined base_url)
        parsed_base = urlparse(base_url)
        protocol = parsed_base.scheme or "http"
        domain = parsed_base.hostname or "localhost"
        
        port = parsed_base.port
        if port and ((protocol == "http" and port == 80) or (protocol == "https" and port == 443)):
            port = ""
        port = str(port) if port else ""
        
        print(f"[JMeterService] Target: {protocol}://{domain}:{port}{jmx_path}")
        
        # --- 3. JMeter Setup and JMX Component Generation ---

        # Verify JMeter 
        try:
            print("[JMeterService] Verifying JMeter installation...")
            subprocess.run([self.JMETER_PATH, "-v"], capture_output=True, text=True, check=True)
        except Exception as e:
            raise RuntimeError(f"JMeter not found or not accessible at {self.JMETER_PATH}. Check path/permissions.") from e

        tmp_dir = self._create_temp_dir()
        jmx_file = tmp_dir / "test_plan.jmx"
        result_file = tmp_dir / "results.jtl"
        log_file = tmp_dir / "jmeter.log"
        print(f"[JMeterService] Using temp directory: {tmp_dir}")

        # HTTP Header Manager element XML
        header_manager_xml = ""
        if headers:
            header_elements = "\n".join([
                f"""<elementProp name="{name}" elementType="Header">
    <stringProp name="Header.name">{name}</stringProp>
    <stringProp name="Header.value">{saxutils.escape(value)}</stringProp>
</elementProp>""" for name, value in headers.items()])
            header_manager_xml = f"""
<HeaderManager guiclass="HeaderPanel" testclass="HeaderManager" testname="HTTP Header Manager" enabled="true">
    <collectionProp name="HeaderManager.headers">{header_elements}</collectionProp>
</HeaderManager>
<hashTree/>
"""

        # Query Parameters XML
        query_arguments_xml = ""
        if isinstance(test_payload, APIRequest) and query_parameters:
            query_elements = "\n".join([
                f"""<elementProp name="{name}" elementType="HTTPArgument">
    <boolProp name="HTTPArgument.always_encode">true</boolProp>
    <stringProp name="Argument.name">{name}</stringProp>
    <stringProp name="Argument.value">{saxutils.escape(str(value))}</stringProp>
    <stringProp name="Argument.metadata">=</stringProp>
</elementProp>""" for name, value in query_parameters.items()])
            query_arguments_xml = f"""
<elementProp name="HTTPsampler.Arguments" elementType="Arguments" guiclass="HTTPArgumentsPanel" testclass="Arguments" testname="Query Parameters" enabled="true">
    <collectionProp name="Arguments.arguments">{query_elements}</collectionProp>
</elementProp>
<boolProp name="HTTPSampler.auto_redirects">true</boolProp>
"""
            
        # Request Body/Post Data XML
        request_body_xml = ""
        is_data_method = method in [HTTPMethod.POST, HTTPMethod.PUT, HTTPMethod.PATCH]
        
        if is_data_method and request_body is not None:
            try:
                body_content = json.dumps(request_body)
            except TypeError:
                body_content = str(request_body)

            # 🛠️ FIX APPLIED HERE: XML Escape the body content to prevent JMX parsing errors
            escaped_body_content = saxutils.escape(body_content) 

            request_body_xml = f"""
<boolProp name="HTTPSampler.postBodyRaw">true</boolProp>
<elementProp name="HTTPsampler.Arguments" elementType="Arguments">
    <collectionProp name="Arguments.arguments">
        <elementProp name="" elementType="HTTPArgument">
            <boolProp name="HTTPArgument.always_encode">false</boolProp>
            <stringProp name="Argument.value">{escaped_body_content}</stringProp> 
            <stringProp name="Argument.metadata">=</stringProp>
        </elementProp>
    </collectionProp>
</elementProp>"""
            query_arguments_xml = "" # Clear query args if raw body is used

        # --- 4. JMX Template Assembly ---
        
        test_name = f"{method.value} Request to {base_url}"
        if isinstance(test_payload, APIRequest):
            test_name = f"{method.value} {test_payload.endpoint}"

        jmx_template = f"""
<jmeterTestPlan version="1.2" properties="5.0" jmeter="5.6.3">
    <hashTree>
    # ... [rest of the JMX template] ...
        <HTTPSamplerProxy guiclass="HttpTestSampleGui" testclass="HTTPSamplerProxy" testname="{test_name}" enabled="true">
            <stringProp name="HTTPSampler.domain">{domain}</stringProp>
            <stringProp name="HTTPSampler.port">{port}</stringProp>
            <stringProp name="HTTPSampler.protocol">{protocol}</stringProp>
            <stringProp name="HTTPSampler.path">{jmx_path}</stringProp>
            <stringProp name="HTTPSampler.method">{method.value}</stringProp>
            <boolProp name="HTTPSampler.use_keepalive">true</boolProp>
            
            {query_arguments_xml}
            {request_body_xml}
            
        </HTTPSamplerProxy>
    # ... [rest of the JMX template] ...
</jmeterTestPlan>
"""
        try:
            jmx_file.write_text(jmx_template)
            print(f"[JMeterService] JMX file successfully written to {jmx_file}")
        except Exception as e:
             raise RuntimeError(f"Failed to write JMX file. Error: {e}")

        # --- 5. Run JMeter and Parse Results ---
        
        cmd = [self.JMETER_PATH, "-n", "-t", str(jmx_file), "-l", str(result_file), "-j", str(log_file)]
        print(f"[JMeterService] Executing JMeter command: {' '.join(cmd)}")
        process = subprocess.run(cmd, capture_output=True, text=True)
        
        # Check if the process exited with an error code
        if process.returncode != 0:
            error_details = (log_file.read_text() if log_file.exists() else process.stderr)
            raise RuntimeError(
                f"JMeter process failed with exit code {process.returncode}. "
                f"Check log file for details: {log_file}\n"
                f"STDERR: {process.stderr}"
            )

        logs = log_file.read_text() if log_file.exists() else process.stderr
        raw_results = result_file.read_text() if result_file.exists() else process.stdout
        
        # Robust check for JTL file existence to prevent passing non-JTL strings to parser
        if not result_file.exists() or not raw_results.strip():
            print(f"[JMeterService] WARNING: JTL results file not created or empty: {result_file}")
            # If no JTL file is found, assume total failure and return an empty result dict
            return {"summary": {"total_requests": 0, "failure_count": no_of_users, "error_rate_%": 100, "throughput_rps": 0}, "samples": []}, logs

        print("[JMeterService] JTL file found. Parsing results...")
        parsed = self._parse_jtl(raw_results)

        return parsed, logs