"""
API Endpoints Test Suite with Sample Data
Tests all CRUD operations on MongoDB-backed endpoints
"""
import requests
import json
from datetime import datetime, timedelta
import time
from typing import Dict, Any

# Configuration
API_BASE = "http://localhost:8000"
HEADERS = {"Content-Type": "application/json"}

# Color codes for terminal output
GREEN = '\033[92m'
RED = '\033[91m'
BLUE = '\033[94m'
YELLOW = '\033[93m'
RESET = '\033[0m'

class APITester:
    def __init__(self):
        self.test_results = []
        self.created_ids = {
            "projects": [],
            "environments": [],
            "configurations": [],
            "test_runs": [],
            "baselines": [],
            "scripts": []
        }
    
    def log(self, message, status="info"):
        colors = {"success": GREEN, "error": RED, "info": BLUE, "warning": YELLOW}
        color = colors.get(status, RESET)
        print(f"{color}{message}{RESET}")
    
    def test_endpoint(self, name: str, method: str, url: str, data: Dict = None, expected_status: int = 200):
        """Test a single endpoint"""
        try:
            if method == "GET":
                response = requests.get(url, headers=HEADERS)
            elif method == "POST":
                response = requests.post(url, headers=HEADERS, json=data)
            elif method == "PUT":
                response = requests.put(url, headers=HEADERS, json=data)
            elif method == "PATCH":
                response = requests.patch(url, headers=HEADERS, json=data)
            elif method == "DELETE":
                response = requests.delete(url, headers=HEADERS)
            
            success = response.status_code == expected_status
            status = "success" if success else "error"
            
            self.log(f"  [{method}] {name}: {response.status_code}", status)
            
            result = {
                "name": name,
                "method": method,
                "status_code": response.status_code,
                "success": success,
                "response": response.json() if response.text else None
            }
            self.test_results.append(result)
            
            return result
        except Exception as e:
            self.log(f"  [{method}] {name}: ERROR - {str(e)}", "error")
            self.test_results.append({"name": name, "success": False, "error": str(e)})
            return None
    
    def test_health(self):
        """Test health endpoint"""
        self.log("\n🏥 Testing Health Endpoint", "info")
        self.log("=" * 60)
        result = self.test_endpoint("Health Check", "GET", f"{API_BASE}/health")
        if result and result.get("response"):
            db_status = result["response"].get("database", {}).get("status")
            if db_status == "healthy":
                self.log(f"  Database Status: {db_status}", "success")
            else:
                self.log(f"  Database Status: {db_status}", "error")
    
    def create_sample_projects(self):
        """Create sample projects"""
        self.log("\n📁 Creating Sample Projects", "info")
        self.log("=" * 60)
        
        projects = [
            {
                "project_name": "E-Commerce Platform",
                "description": "Main e-commerce application performance testing",
                "owner": "Platform Team",
                "tags": ["production", "critical", "api"]
            },
            {
                "project_name": "Mobile Backend API",
                "description": "REST API for mobile applications",
                "owner": "Mobile Team",
                "tags": ["mobile", "api", "backend"]
            },
            {
                "project_name": "Payment Gateway",
                "description": "Payment processing service",
                "owner": "FinTech Team",
                "tags": ["payment", "security", "critical"]
            }
        ]
        
        for project in projects:
            result = self.test_endpoint(
                f"Create Project: {project['project_name']}", 
                "POST", 
                f"{API_BASE}/api/v1/projects",
                project
            )
            if result and result.get("response"):
                project_id = result["response"].get("id")
                if project_id:
                    self.created_ids["projects"].append(project_id)
        
        time.sleep(0.5)
    
    def create_sample_environments(self):
        """Create sample environments"""
        self.log("\n🌍 Creating Sample Environments", "info")
        self.log("=" * 60)
        
        environments = [
            {
                "name": "development",
                "base_url": "http://localhost:3000",
                "description": "Local development environment",
                "variables": {"DEBUG": "true", "LOG_LEVEL": "debug"},
                "headers": {"X-Environment": "dev"}
            },
            {
                "name": "staging",
                "base_url": "https://staging.example.com",
                "description": "Staging environment for QA",
                "variables": {"DEBUG": "false", "LOG_LEVEL": "info"},
                "headers": {"X-Environment": "staging"}
            },
            {
                "name": "production",
                "base_url": "https://api.example.com",
                "description": "Production environment",
                "variables": {"DEBUG": "false", "LOG_LEVEL": "error"},
                "headers": {"X-Environment": "production"}
            }
        ]
        
        for env in environments:
            result = self.test_endpoint(
                f"Create Environment: {env['name']}", 
                "POST", 
                f"{API_BASE}/api/v1/environments",
                env
            )
            if result and result.get("response"):
                env_id = result["response"].get("id")
                if env_id:
                    self.created_ids["environments"].append(env_id)
        
        time.sleep(0.5)
    
    def create_sample_test_runs(self):
        """Create sample test runs"""
        self.log("\n🏃 Creating Sample Test Runs", "info")
        self.log("=" * 60)
        
        tools = ["lighthouse", "locust", "k6", "jmeter"]
        statuses = ["completed", "running", "failed", "completed"]
        
        for i, tool in enumerate(tools):
            run_data = {
                "run_id": f"test-run-{tool}-{int(time.time())}-{i}",
                "timestamp": (datetime.utcnow() - timedelta(hours=i)).isoformat() + "Z",
                "test_options": [tool],
                "status": statuses[i],
                "completedAt": datetime.utcnow().isoformat() + "Z" if statuses[i] == "completed" else None
            }
            
            result = self.test_endpoint(
                f"Create Test Run: {tool}", 
                "POST", 
                f"{API_BASE}/api/runs",
                run_data
            )
            if result and result.get("response"):
                run_id = result["response"].get("run_id")
                if run_id:
                    self.created_ids["test_runs"].append(run_id)
        
        time.sleep(0.5)
    
    def create_sample_configurations(self):
        """Create sample test configurations"""
        self.log("\n⚙️  Creating Sample Test Configurations", "info")
        self.log("=" * 60)
        
        if not self.created_ids["projects"] or not self.created_ids["environments"]:
            self.log("  Skipping - need projects and environments first", "warning")
            return
        
        configurations = [
            {
                "config_name": "API Load Test - Staging",
                "project_id": self.created_ids["projects"][0],
                "environment_id": self.created_ids["environments"][1],
                "tool": "locust",
                "scenario_type": "load",
                "target_url": "https://staging.example.com/api",
                "protocol": "HTTPS",
                "load_config": {
                    "concurrent_users": 500,
                    "ramp_up_time": 300,
                    "duration": 1800,
                    "spawn_rate": 10
                },
                "sla_config": {
                    "expected_status_codes": [200, 201],
                    "max_response_time": 1500,
                    "error_tolerance_percent": 1.0
                },
                "description": "Standard load test for API endpoints"
            },
            {
                "config_name": "Frontend Performance - Production",
                "project_id": self.created_ids["projects"][0],
                "environment_id": self.created_ids["environments"][2],
                "tool": "lighthouse",
                "scenario_type": "smoke",
                "target_url": "https://example.com",
                "protocol": "HTTPS",
                "load_config": {
                    "concurrent_users": 1
                },
                "description": "Lighthouse performance audit"
            }
        ]
        
        for config in configurations:
            result = self.test_endpoint(
                f"Create Configuration: {config['config_name']}", 
                "POST", 
                f"{API_BASE}/api/v1/configurations",
                config
            )
            if result and result.get("response"):
                config_id = result["response"].get("id")
                if config_id:
                    self.created_ids["configurations"].append(config_id)
        
        time.sleep(0.5)
    
    def create_sample_baselines(self):
        """Create sample baselines"""
        self.log("\n📊 Creating Sample Baselines", "info")
        self.log("=" * 60)
        
        if not self.created_ids["projects"] or not self.created_ids["test_runs"]:
            self.log("  Skipping - need projects and test runs first", "warning")
            return
        
        baselines = [
            {
                "baseline_name": "v1.0.0_production_baseline",
                "project_id": self.created_ids["projects"][0],
                "test_run_id": self.created_ids["test_runs"][0] if self.created_ids["test_runs"] else "dummy",
                "version": "v1.0.0",
                "environment": "production",
                "metrics": {
                    "avg_response_time": 245.5,
                    "p95_response_time": 450.2,
                    "error_rate": 0.5,
                    "throughput": 1000
                },
                "sla_thresholds": {
                    "max_response_time": 500,
                    "max_error_rate": 1.0
                },
                "approved_by": "QA Manager",
                "description": "Production baseline for v1.0.0 release"
            }
        ]
        
        for baseline in baselines:
            result = self.test_endpoint(
                f"Create Baseline: {baseline['baseline_name']}", 
                "POST", 
                f"{API_BASE}/api/v1/baselines",
                baseline
            )
            if result and result.get("response"):
                baseline_id = result["response"].get("id")
                if baseline_id:
                    self.created_ids["baselines"].append(baseline_id)
        
        time.sleep(0.5)
    
    def create_sample_scripts(self):
        """Create sample test scripts"""
        self.log("\n📝 Creating Sample Test Scripts", "info")
        self.log("=" * 60)
        
        scripts = [
            {
                "script_name": "api_load_test.py",
                "tool": "locust",
                "script_content": """from locust import HttpUser, task, between

class APIUser(HttpUser):
    wait_time = between(1, 3)
    
    @task
    def get_users(self):
        self.client.get("/api/users")
    
    @task(3)
    def get_products(self):
        self.client.get("/api/products")
""",
                "version": "1.0.0",
                "description": "Basic API load test script",
                "author": "Performance Team",
                "tags": ["locust", "api", "load-test"]
            },
            {
                "script_name": "checkout_flow.js",
                "tool": "k6",
                "script_content": """import http from 'k6/http';
import { check, sleep } from 'k6';

export default function() {
    let res = http.get('https://api.example.com/products');
    check(res, { 'status is 200': (r) => r.status === 200 });
    sleep(1);
}
""",
                "version": "1.0.0",
                "description": "E-commerce checkout flow test",
                "author": "E-commerce Team",
                "tags": ["k6", "checkout", "e2e"]
            }
        ]
        
        for script in scripts:
            result = self.test_endpoint(
                f"Create Script: {script['script_name']}", 
                "POST", 
                f"{API_BASE}/api/v1/scripts",
                script
            )
            if result and result.get("response"):
                script_id = result["response"].get("id")
                if script_id:
                    self.created_ids["scripts"].append(script_id)
        
        time.sleep(0.5)
    
    def test_read_operations(self):
        """Test all READ operations"""
        self.log("\n📖 Testing READ Operations", "info")
        self.log("=" * 60)
        
        # Get all projects
        self.test_endpoint("Get All Projects", "GET", f"{API_BASE}/api/v1/projects")
        
        # Get specific project
        if self.created_ids["projects"]:
            project_id = self.created_ids["projects"][0]
            self.test_endpoint("Get Project by ID", "GET", f"{API_BASE}/api/v1/projects/{project_id}")
        
        # Get all environments
        self.test_endpoint("Get All Environments", "GET", f"{API_BASE}/api/v1/environments")
        
        # Get all test runs
        self.test_endpoint("Get All Test Runs", "GET", f"{API_BASE}/api/runs")
        
        # Get specific test run
        if self.created_ids["test_runs"]:
            run_id = self.created_ids["test_runs"][0]
            self.test_endpoint("Get Test Run by ID", "GET", f"{API_BASE}/api/runs/{run_id}")
        
        # Get test run statistics
        self.test_endpoint("Get Test Run Statistics", "GET", f"{API_BASE}/api/runs/statistics")
        
        # Get all configurations
        self.test_endpoint("Get All Configurations", "GET", f"{API_BASE}/api/v1/configurations")
        
        # Get all baselines
        self.test_endpoint("Get All Baselines", "GET", f"{API_BASE}/api/v1/baselines")
        
        # Get all scripts
        self.test_endpoint("Get All Scripts", "GET", f"{API_BASE}/api/v1/scripts")
        
        time.sleep(0.5)
    
    def test_update_operations(self):
        """Test all UPDATE operations"""
        self.log("\n✏️  Testing UPDATE Operations", "info")
        self.log("=" * 60)
        
        # Update project
        if self.created_ids["projects"]:
            project_id = self.created_ids["projects"][0]
            update_data = {"description": "Updated description for testing"}
            self.test_endpoint(
                "Update Project", 
                "PUT", 
                f"{API_BASE}/api/v1/projects/{project_id}",
                update_data
            )
        
        # Update environment
        if self.created_ids["environments"]:
            env_id = self.created_ids["environments"][0]
            update_data = {"description": "Updated environment description"}
            self.test_endpoint(
                "Update Environment", 
                "PUT", 
                f"{API_BASE}/api/v1/environments/{env_id}",
                update_data
            )
        
        # Update test run
        if self.created_ids["test_runs"]:
            run_id = self.created_ids["test_runs"][0]
            update_data = {"status": "completed", "overall_summary": "Test completed successfully"}
            self.test_endpoint(
                "Update Test Run (PATCH)", 
                "PATCH", 
                f"{API_BASE}/api/runs/{run_id}",
                update_data
            )
        
        # Update configuration
        if self.created_ids["configurations"]:
            config_id = self.created_ids["configurations"][0]
            update_data = {"description": "Updated configuration"}
            self.test_endpoint(
                "Update Configuration", 
                "PUT", 
                f"{API_BASE}/api/v1/configurations/{config_id}",
                update_data
            )
        
        time.sleep(0.5)
    
    def test_delete_operations(self):
        """Test DELETE operations"""
        self.log("\n🗑️  Testing DELETE Operations", "info")
        self.log("=" * 60)
        
        # Delete a test run
        if len(self.created_ids["test_runs"]) > 1:
            run_id = self.created_ids["test_runs"].pop()
            self.test_endpoint("Delete Test Run", "DELETE", f"{API_BASE}/api/runs/{run_id}")
        
        # Delete a script
        if self.created_ids["scripts"]:
            script_id = self.created_ids["scripts"].pop()
            self.test_endpoint("Delete Script", "DELETE", f"{API_BASE}/api/v1/scripts/{script_id}")
        
        # Delete a configuration
        if self.created_ids["configurations"]:
            config_id = self.created_ids["configurations"].pop()
            self.test_endpoint("Delete Configuration", "DELETE", f"{API_BASE}/api/v1/configurations/{config_id}")
        
        time.sleep(0.5)
    
    def test_filter_operations(self):
        """Test filtering and query parameters"""
        self.log("\n🔍 Testing Filter & Query Operations", "info")
        self.log("=" * 60)
        
        # Filter projects by active status
        self.test_endpoint(
            "Get Active Projects", 
            "GET", 
            f"{API_BASE}/api/v1/projects?is_active=true"
        )
        
        # Filter test runs by status
        self.test_endpoint(
            "Get Completed Runs", 
            "GET", 
            f"{API_BASE}/api/runs?status=completed"
        )
        
        # Filter test runs by tool
        self.test_endpoint(
            "Get Lighthouse Runs", 
            "GET", 
            f"{API_BASE}/api/runs?tool=lighthouse"
        )
        
        # Pagination test
        self.test_endpoint(
            "Get Projects with Pagination", 
            "GET", 
            f"{API_BASE}/api/v1/projects?skip=0&limit=5"
        )
        
        time.sleep(0.5)
    
    def print_summary(self):
        """Print test summary"""
        self.log("\n" + "=" * 60, "info")
        self.log("📊 TEST SUMMARY", "info")
        self.log("=" * 60, "info")
        
        total_tests = len(self.test_results)
        passed = sum(1 for t in self.test_results if t.get("success"))
        failed = total_tests - passed
        
        self.log(f"\nTotal Tests: {total_tests}")
        self.log(f"Passed: {passed}", "success")
        self.log(f"Failed: {failed}", "error" if failed > 0 else "success")
        self.log(f"Success Rate: {(passed/total_tests*100):.1f}%", "success" if failed == 0 else "warning")
        
        self.log("\n📦 Created Sample Data:", "info")
        for resource, ids in self.created_ids.items():
            if ids:
                self.log(f"  {resource}: {len(ids)} items")
        
        if failed > 0:
            self.log("\n❌ Failed Tests:", "error")
            for test in self.test_results:
                if not test.get("success"):
                    self.log(f"  - {test['name']}", "error")
        
        self.log("\n" + "=" * 60, "info")
        
        if failed == 0:
            self.log("✅ ALL TESTS PASSED - MongoDB Integration Working!", "success")
        else:
            self.log(f"⚠️  {failed} tests failed - Check API and MongoDB connection", "warning")
        
        self.log("=" * 60 + "\n", "info")
    
    def run_all_tests(self):
        """Run complete test suite"""
        self.log("\n" + "=" * 60)
        self.log("🚀 API ENDPOINTS TEST SUITE")
        self.log("=" * 60)
        self.log(f"API Base URL: {API_BASE}")
        self.log(f"Started at: {datetime.now().strftime('%Y-%m-%d %H:%M:%S')}")
        self.log("=" * 60)
        
        # Health check
        self.test_health()
        
        # Create sample data
        self.create_sample_projects()
        self.create_sample_environments()
        self.create_sample_test_runs()
        self.create_sample_configurations()
        self.create_sample_baselines()
        self.create_sample_scripts()
        
        # Test CRUD operations
        self.test_read_operations()
        self.test_update_operations()
        self.test_filter_operations()
        self.test_delete_operations()
        
        # Print summary
        self.print_summary()
        
        return self.test_results

def main():
    """Main execution"""
    try:
        tester = APITester()
        results = tester.run_all_tests()
        
        # Optionally save results to file
        with open('test_results.json', 'w') as f:
            json.dump(results, f, indent=2)
        
        print(f"\n💾 Full results saved to: test_results.json")
        
    except KeyboardInterrupt:
        print("\n\n⚠️  Test interrupted by user")
    except Exception as e:
        print(f"\n\n❌ Test suite failed: {str(e)}")
        import traceback
        traceback.print_exc()

if __name__ == "__main__":
    main()

