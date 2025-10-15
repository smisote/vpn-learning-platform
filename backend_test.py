import requests
import sys
import json
from datetime import datetime

class VPNLearningPlatformTester:
    def __init__(self, base_url="https://secure-ip-toolkit.preview.emergentagent.com"):
        self.base_url = base_url
        self.api_url = f"{base_url}/api"
        self.token = None
        self.user_id = None
        self.tests_run = 0
        self.tests_passed = 0
        self.test_results = []

    def log_test(self, name, success, details=""):
        """Log test result"""
        self.tests_run += 1
        if success:
            self.tests_passed += 1
            print(f"✅ {name} - PASSED")
        else:
            print(f"❌ {name} - FAILED: {details}")
        
        self.test_results.append({
            "test": name,
            "success": success,
            "details": details
        })

    def run_test(self, name, method, endpoint, expected_status, data=None, headers=None):
        """Run a single API test"""
        url = f"{self.api_url}/{endpoint}"
        test_headers = {'Content-Type': 'application/json'}
        
        if self.token:
            test_headers['Authorization'] = f'Bearer {self.token}'
        
        if headers:
            test_headers.update(headers)

        print(f"\n🔍 Testing {name}...")
        print(f"   URL: {url}")
        
        try:
            if method == 'GET':
                response = requests.get(url, headers=test_headers, timeout=10)
            elif method == 'POST':
                response = requests.post(url, json=data, headers=test_headers, timeout=10)
            elif method == 'PUT':
                response = requests.put(url, json=data, headers=test_headers, timeout=10)
            elif method == 'DELETE':
                response = requests.delete(url, headers=test_headers, timeout=10)

            print(f"   Status: {response.status_code}")
            
            success = response.status_code == expected_status
            details = ""
            
            if not success:
                details = f"Expected {expected_status}, got {response.status_code}"
                try:
                    error_data = response.json()
                    details += f" - {error_data.get('detail', 'No error details')}"
                except:
                    details += f" - Response: {response.text[:200]}"
            
            self.log_test(name, success, details)
            
            if success:
                try:
                    return True, response.json()
                except:
                    return True, {}
            else:
                return False, {}

        except requests.exceptions.RequestException as e:
            details = f"Request failed: {str(e)}"
            self.log_test(name, False, details)
            return False, {}

    def test_user_registration(self):
        """Test user registration"""
        timestamp = datetime.now().strftime('%H%M%S')
        test_user = {
            "username": f"testuser_{timestamp}",
            "email": f"test_{timestamp}@example.com",
            "password": "TestPass123!"
        }
        
        success, response = self.run_test(
            "User Registration",
            "POST",
            "auth/register",
            200,
            data=test_user
        )
        
        if success and 'token' in response:
            self.token = response['token']
            self.user_id = response.get('user', {}).get('id')
            return True, test_user
        return False, test_user

    def test_user_login(self, user_data):
        """Test user login"""
        login_data = {
            "username": user_data["username"],
            "password": user_data["password"]
        }
        
        success, response = self.run_test(
            "User Login",
            "POST",
            "auth/login",
            200,
            data=login_data
        )
        
        if success and 'token' in response:
            self.token = response['token']
            self.user_id = response.get('user', {}).get('id')
            return True
        return False

    def test_get_current_user(self):
        """Test get current user"""
        success, response = self.run_test(
            "Get Current User",
            "GET",
            "auth/me",
            200
        )
        return success

    def test_seed_tutorials(self):
        """Test seeding tutorials"""
        success, response = self.run_test(
            "Seed Tutorials",
            "POST",
            "admin/seed-tutorials",
            200
        )
        return success

    def test_seed_downloads(self):
        """Test seeding downloads"""
        success, response = self.run_test(
            "Seed Downloads",
            "POST",
            "admin/seed-downloads",
            200
        )
        return success

    def test_get_tutorials(self):
        """Test getting tutorials (free user)"""
        success, response = self.run_test(
            "Get Tutorials (Free User)",
            "GET",
            "tutorials",
            200
        )
        
        if success:
            tutorials = response if isinstance(response, list) else []
            free_tutorials = [t for t in tutorials if not t.get('is_premium', False)]
            premium_tutorials = [t for t in tutorials if t.get('is_premium', False)]
            
            print(f"   Found {len(free_tutorials)} free tutorials, {len(premium_tutorials)} premium tutorials")
            
            # Test accessing a premium tutorial (should fail)
            if premium_tutorials:
                premium_id = premium_tutorials[0]['id']
                self.run_test(
                    "Access Premium Tutorial (Free User)",
                    "GET",
                    f"tutorials/{premium_id}",
                    403
                )
        
        return success

    def test_subscription_status(self):
        """Test subscription status"""
        success, response = self.run_test(
            "Get Subscription Status",
            "GET",
            "subscription/status",
            200
        )
        return success

    def test_create_subscription(self):
        """Test creating subscription"""
        mock_paypal_id = f"PAYPAL_SUB_{datetime.now().strftime('%Y%m%d_%H%M%S')}"
        
        success, response = self.run_test(
            "Create Subscription",
            "POST",
            "subscription/create",
            200,
            data={"paypal_subscription_id": mock_paypal_id}
        )
        return success

    def test_premium_access(self):
        """Test premium access after subscription"""
        # Get tutorials again (should now include premium)
        success, response = self.run_test(
            "Get Tutorials (Premium User)",
            "GET",
            "tutorials",
            200
        )
        
        if success:
            tutorials = response if isinstance(response, list) else []
            premium_tutorials = [t for t in tutorials if t.get('is_premium', False)]
            
            # Test accessing a premium tutorial (should succeed)
            if premium_tutorials:
                premium_id = premium_tutorials[0]['id']
                self.run_test(
                    "Access Premium Tutorial (Premium User)",
                    "GET",
                    f"tutorials/{premium_id}",
                    200
                )
        
        return success

    def test_downloads_access(self):
        """Test downloads access (premium only)"""
        success, response = self.run_test(
            "Get Downloads (Premium User)",
            "GET",
            "downloads",
            200
        )
        return success

    def test_downloads_access_free_user(self):
        """Test downloads access with free user (should fail)"""
        # Create a new free user for this test
        timestamp = datetime.now().strftime('%H%M%S')
        free_user = {
            "username": f"freeuser_{timestamp}",
            "email": f"free_{timestamp}@example.com",
            "password": "FreePass123!"
        }
        
        # Register free user
        old_token = self.token
        success, response = self.run_test(
            "Register Free User for Downloads Test",
            "POST",
            "auth/register",
            200,
            data=free_user
        )
        
        if success and 'token' in response:
            self.token = response['token']
            
            # Try to access downloads (should fail)
            self.run_test(
                "Get Downloads (Free User - Should Fail)",
                "GET",
                "downloads",
                403
            )
            
            # Restore premium user token
            self.token = old_token
        
        return True

    def run_all_tests(self):
        """Run all tests in sequence"""
        print("🚀 Starting VPN Learning Platform API Tests")
        print("=" * 60)
        
        # Test user registration and login
        reg_success, user_data = self.test_user_registration()
        if not reg_success:
            print("❌ Registration failed, stopping tests")
            return self.generate_report()
        
        # Test login with the same user
        if not self.test_user_login(user_data):
            print("❌ Login failed, stopping tests")
            return self.generate_report()
        
        # Test authenticated endpoints
        self.test_get_current_user()
        
        # Seed data
        self.test_seed_tutorials()
        self.test_seed_downloads()
        
        # Test tutorials access (free user)
        self.test_get_tutorials()
        
        # Test subscription
        self.test_subscription_status()
        self.test_create_subscription()
        
        # Test premium access
        self.test_premium_access()
        self.test_downloads_access()
        
        # Test free user restrictions
        self.test_downloads_access_free_user()
        
        return self.generate_report()

    def generate_report(self):
        """Generate test report"""
        print("\n" + "=" * 60)
        print("📊 TEST SUMMARY")
        print("=" * 60)
        print(f"Tests Run: {self.tests_run}")
        print(f"Tests Passed: {self.tests_passed}")
        print(f"Tests Failed: {self.tests_run - self.tests_passed}")
        print(f"Success Rate: {(self.tests_passed/self.tests_run*100):.1f}%" if self.tests_run > 0 else "0%")
        
        failed_tests = [t for t in self.test_results if not t['success']]
        if failed_tests:
            print("\n❌ FAILED TESTS:")
            for test in failed_tests:
                print(f"   • {test['test']}: {test['details']}")
        
        return {
            "total_tests": self.tests_run,
            "passed_tests": self.tests_passed,
            "failed_tests": self.tests_run - self.tests_passed,
            "success_rate": (self.tests_passed/self.tests_run*100) if self.tests_run > 0 else 0,
            "failed_test_details": failed_tests
        }

def main():
    tester = VPNLearningPlatformTester()
    report = tester.run_all_tests()
    
    # Return appropriate exit code
    return 0 if report["failed_tests"] == 0 else 1

if __name__ == "__main__":
    sys.exit(main())