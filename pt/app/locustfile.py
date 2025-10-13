"""
Locust load testing script.

This script defines a basic user scenario that can be executed with Locust.
Execution parameters (users, spawn rate, runtime, target host) are controlled
externally (e.g., via LocustService or CLI arguments).
"""

from locust import HttpUser, task, between


class WebsiteUser(HttpUser):
    """
    Simulated website user.
    Defines behavior of a virtual user during the load test.
    """
    # No waiting between tasks (maximum load).
    wait_time = between(0, 0)

    @task(1)
    def load_homepage(self):
        """Request the homepage."""
        self.client.get("/")
