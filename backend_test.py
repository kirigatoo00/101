import requests
import sys
import json
import time
import socket
import ssl
from datetime import datetime
from typing import Dict, List

class SMIApiTester:
    def __init__(self, base_url="http://localhost:8001", test_external=False):
        self.base_url = base_url
        if test_external:
            self.base_url = "https://smi-sniper-v44.preview.emergentagent.com"
        self.api_url = f"{self.base_url}/api"
        self.ws_url = self.base_url.replace("https://", "wss://").replace("http://", "ws://")
        self.tests_run = 0
        self.tests_passed = 0
        self.failed_tests = []

    def log_test_result(self, test_name: str, success: bool, details: str = ""):
        """Log test result and track statistics"""
        self.tests_run += 1
        if success:
            self.tests_passed += 1
            print(f"✅ {test_name}: PASS {details}")
        else:
            print(f"❌ {test_name}: FAIL {details}")
            self.failed_tests.append({"test": test_name, "details": details})

    def run_api_test(self, test_name: str, method: str, endpoint: str, expected_status: int = 200, 
                     timeout: int = 10, data: Dict = None, headers: Dict = None) -> Dict:
        """Run a single API test"""
        url = f"{self.api_url}/{endpoint.lstrip('/')}"
        default_headers = {'Content-Type': 'application/json'}
        if headers:
            default_headers.update(headers)
        
        try:
            if method.upper() == 'GET':
                response = requests.get(url, headers=default_headers, timeout=timeout)
            elif method.upper() == 'POST':
                response = requests.post(url, json=data, headers=default_headers, timeout=timeout)
            elif method.upper() == 'PUT':
                response = requests.put(url, json=data, headers=default_headers, timeout=timeout)
            else:
                raise ValueError(f"Unsupported method: {method}")
            
            success = response.status_code == expected_status
            details = f"Status: {response.status_code}"
            
            if success:
                try:
                    response_data = response.json()
                    details += f" | Response size: {len(str(response_data))}"
                    self.log_test_result(test_name, True, details)
                    return {"success": True, "data": response_data, "status": response.status_code}
                except:
                    self.log_test_result(test_name, True, details + " (Non-JSON response)")
                    return {"success": True, "data": response.text, "status": response.status_code}
            else:
                error_details = f"Expected {expected_status}, got {response.status_code}"
                try:
                    error_data = response.text[:200]
                    error_details += f" | Error: {error_data}"
                except:
                    pass
                self.log_test_result(test_name, False, error_details)
                return {"success": False, "status": response.status_code, "error": error_details}
                
        except requests.exceptions.Timeout:
            self.log_test_result(test_name, False, f"Timeout after {timeout}s")
            return {"success": False, "error": "Timeout"}
        except requests.exceptions.ConnectionError:
            self.log_test_result(test_name, False, "Connection failed")
            return {"success": False, "error": "Connection failed"}
        except Exception as e:
            self.log_test_result(test_name, False, f"Exception: {str(e)}")
            return {"success": False, "error": str(e)}

    def test_websocket_connection(self, endpoint: str, test_name: str, timeout: int = 10) -> bool:
        """Test WebSocket connection using socket approach"""
        try:
            host = self.base_url.replace("https://", "").replace("http://", "")
            port = 443 if "https" in self.base_url else 80
            
            sock = socket.create_connection((host, port), timeout=5)
            if "https" in self.base_url:
                context = ssl.create_default_context()
                sock = context.wrap_socket(sock, server_hostname=host)
            
            # Send HTTP upgrade request for WebSocket
            request = f"GET {endpoint} HTTP/1.1\r\n"
            request += f"Host: {host}\r\n"
            request += "Upgrade: websocket\r\n"
            request += "Connection: Upgrade\r\n"
            request += "Sec-WebSocket-Key: dGhlIHNhbXBsZSBub25jZQ==\r\n"
            request += "Sec-WebSocket-Version: 13\r\n\r\n"
            
            sock.send(request.encode())
            response = sock.recv(1024).decode()
            
            if "101 Switching Protocols" in response:
                self.log_test_result(test_name, True, "Connection upgrade successful")
                return True
            else:
                self.log_test_result(test_name, False, f"Unexpected response: {response[:100]}")
                return False
                
        except Exception as e:
            self.log_test_result(test_name, False, f"Connection failed: {str(e)}")
            return False
        finally:
            try:
                sock.close()
            except:
                pass

    def validate_leaderboard_entry(self, entry: Dict, test_name: str) -> bool:
        """Validate a leaderboard entry has all required V4.4 fields"""
        required_fields = [
            'symbol', 'status', 'rank', 'win_rate', 'profit_factor', 'total_pl',
            'sparkline', 'sparkline_source', 'window_results', 'live_deviation',
            'trend_adjustment', 'base_reliability', 'reliability_score'
        ]
        
        missing_fields = []
        for field in required_fields:
            if field not in entry:
                missing_fields.append(field)
        
        if missing_fields:
            self.log_test_result(test_name, False, f"Missing fields: {missing_fields}")
            return False
        
        # Validate specific field types
        validation_errors = []
        
        if not isinstance(entry.get('sparkline'), list):
            validation_errors.append("sparkline should be a list")
            
        if entry.get('sparkline_source') not in ['live', 'backtest', 'none']:
            validation_errors.append("sparkline_source should be 'live', 'backtest', or 'none'")
            
        if not isinstance(entry.get('window_results'), list):
            validation_errors.append("window_results should be a list")
            
        if not isinstance(entry.get('live_deviation'), (int, float)):
            validation_errors.append("live_deviation should be a number")
            
        if validation_errors:
            self.log_test_result(test_name, False, f"Validation errors: {validation_errors}")
            return False
            
        self.log_test_result(test_name, True, f"Entry for {entry.get('symbol')} has all required fields")
        return True

    def test_v46_war_room_apis(self):
        """Test V4.6 War Room specific APIs with Final Shield features"""
        print("\n🏛️ Testing V4.6 War Room APIs (Final Shield)...")
        
        # Test 1: War Room Main API
        result = self.run_api_test("War Room Main API", "GET", "/war-room", timeout=15)
        if result["success"]:
            data = result.get("data", {})
            required_fields = ['elite_assets', 'monitoring_assets', 'btc_regime', 'sentiment_gate', 'killswitch', 'pending_overrides', 'risk_config', 'journal_stats', 'account']
            missing = [f for f in required_fields if f not in data]
            if missing:
                self.log_test_result("War Room Fields V4.6", False, f"Missing fields: {missing}")
            else:
                self.log_test_result("War Room Fields V4.6", True, f"All required fields present")
                elite_count = len(data.get('elite_assets', []))
                monitoring_count = len(data.get('monitoring_assets', []))
                pending_count = len(data.get('pending_overrides', []))
                print(f"   Elite Assets: {elite_count}")
                print(f"   Monitoring Assets: {monitoring_count}")
                print(f"   Pending Overrides: {pending_count}")
        
        # Test 2: V4.6 Daily Drawdown Kill-Switch API
        result = self.run_api_test("Kill-Switch API", "GET", "/war-room/killswitch", timeout=15)
        if result["success"]:
            data = result.get("data", {})
            required_fields = ['locked', 'current_loss_24h', 'loss_pct', 'remaining_budget', 'threshold_pct']
            missing = [f for f in required_fields if f not in data]
            if missing:
                self.log_test_result("Kill-Switch Fields", False, f"Missing fields: {missing}")
            else:
                self.log_test_result("Kill-Switch Fields", True, f"All required fields present")
                print(f"   Kill-Switch Locked: {data.get('locked', False)}")
                print(f"   Daily Loss: {data.get('loss_pct', 0):.2f}% / {data.get('threshold_pct', 3)}%")
        
        # Test 3: V4.6 Smart Override API
        result = self.run_api_test("Smart Override API", "GET", "/war-room/overrides", timeout=15)
        if result["success"]:
            data = result.get("data", {})
            required_fields = ['pending', 'override_config']
            missing = [f for f in required_fields if f not in data]
            if missing:
                self.log_test_result("Override API Fields", False, f"Missing fields: {missing}")
            else:
                self.log_test_result("Override API Fields", True, f"All required fields present")
                config = data.get('override_config', {})
                min_conf = config.get('min_confidence', 0)
                risk_pct = config.get('override_risk_pct', 0)
                print(f"   Min Confidence: {min_conf}")
                print(f"   Override Risk: {risk_pct}%")
                if min_conf == 8.5 and risk_pct == 0.5:
                    self.log_test_result("Override Config V4.6", True, "Config matches V4.6 specs (8.5 conf, 0.5% risk)")
                else:
                    self.log_test_result("Override Config V4.6", False, f"Config mismatch - expected 8.5 conf & 0.5% risk")
        
        # Test 4: V4.6 Execution Journal API  
        result = self.run_api_test("Execution Journal API", "GET", "/war-room/journal", timeout=15)
        if result["success"]:
            data = result.get("data", {})
            required_fields = ['entries', 'analytics']
            missing = [f for f in required_fields if f not in data]
            if missing:
                self.log_test_result("Journal API Fields", False, f"Missing fields: {missing}")
            else:
                self.log_test_result("Journal API Fields", True, f"All required fields present")
                analytics = data.get('analytics', {})
                period_30d = analytics.get('period_30d', {})
                exec_rate = analytics.get('execution_rate_30d', 0)
                print(f"   30-day Execution Rate: {exec_rate}%")
                print(f"   Journal Entries: {len(data.get('entries', []))}")
        
        # Test 5: Smart Override POST with non-existent symbol (should return 404)
        result = self.run_api_test("Override Non-Existent Symbol", "POST", "/war-room/override", 
                                 expected_status=404, 
                                 data={"symbol": "NONEXISTENT", "confirmation": "CONFIRM_OVERRIDE"})
        
        # Test 6: Smart Override POST with invalid confirmation (should return 400)
        result = self.run_api_test("Override Invalid Confirmation", "POST", "/war-room/override", 
                                 expected_status=400, 
                                 data={"symbol": "BTCUSDT", "confirmation": "INVALID"})
    
    def test_atr_adaptive_features(self):
        """Test ATR-Adaptive Stop Loss functionality"""
        print("\n📊 Testing ATR-Adaptive Stop Loss...")
        
        # Check if any open positions use ATR-based stops
        result = self.run_api_test("Paper Positions API", "GET", "/paper-trading/positions")
        if result["success"]:
            positions = result.get("data", {}).get("positions", [])
            atr_stops_found = False
            
            for pos in positions:
                if "atr" in str(pos.get("stop_loss_type", "")).lower():
                    atr_stops_found = True
                    self.log_test_result("ATR Stop Loss Found", True, f"Position {pos.get('symbol')} uses ATR stops")
                    break
            
            if not atr_stops_found and len(positions) > 0:
                self.log_test_result("ATR Stop Loss", False, "No ATR-based stops found in active positions")
            elif len(positions) == 0:
                self.log_test_result("ATR Stop Loss", True, "No active positions to check (acceptable)")
        
        # Test risk config shows ATR multiplier
        result = self.run_api_test("Risk Config Check", "GET", "/war-room")
        if result["success"]:
            risk_config = result.get("data", {}).get("risk_config", {})
            atr_mult = risk_config.get("atr_multiplier") or risk_config.get("sl_atr_multiplier")
            if atr_mult == 2.0:
                self.log_test_result("ATR Multiplier Config", True, f"ATR multiplier set to 2.0x as per V4.6")
            else:
                self.log_test_result("ATR Multiplier Config", False, f"ATR multiplier not found or incorrect: {atr_mult}")

    def run_comprehensive_tests(self):
        """Run all SMI V4.6 War Room tests"""
        print("=" * 60)
        print("🎯 SMI V4.6 Final Shield API Test Suite")
        print("=" * 60)
        
        # Test 1: API Root Status
        print("\n🔍 Testing API Status...")
        result = self.run_api_test("API Root Status", "GET", "/")
        if result["success"]:
            data = result.get("data", {})
            if isinstance(data, dict) and "version" in data:
                print(f"   API Version: {data.get('version', 'Unknown')}")
            if "status" in data:
                print(f"   API Status: {data.get('status', 'Unknown')}")
        
        # Test V4.6 War Room APIs
        self.test_v46_war_room_apis()
        
        # Test ATR-Adaptive Features
        self.test_atr_adaptive_features()
        
        # Test 2: Strategy Leaderboard
        print("\n🏆 Testing Strategy Leaderboard...")
        result = self.run_api_test("Strategy Leaderboard", "GET", "/analytics/strategy-leaderboard")
        if result["success"]:
            data = result.get("data", {})
            leaderboard = data.get("leaderboard", [])
            
            if len(leaderboard) >= 5:
                self.log_test_result("Leaderboard Asset Count", True, f"Found {len(leaderboard)} assets (expected ≥5)")
                
                # Test each entry for required fields
                for i, entry in enumerate(leaderboard[:5]):  # Test first 5 entries
                    self.validate_leaderboard_entry(entry, f"Leaderboard Entry {i+1} ({entry.get('symbol', 'Unknown')})")
                    
                # Test for PENDING entries
                pending_entries = [e for e in leaderboard if e.get('status') == 'PENDING']
                if pending_entries:
                    print(f"   Found {len(pending_entries)} PENDING entries")
                    for entry in pending_entries[:2]:  # Test first 2 PENDING entries
                        self.validate_leaderboard_entry(entry, f"PENDING Entry ({entry.get('symbol')})")
                        
            else:
                self.log_test_result("Leaderboard Asset Count", False, f"Found only {len(leaderboard)} assets (expected ≥5)")
        
        # Test 3: WebSocket Endpoints (skip for localhost testing)
        print("\n🔌 Testing WebSocket Connections...")
        if "localhost" not in self.base_url:
            # Test WebSocket endpoints using simple socket approach
            def test_ws_endpoint(path, name):
                return self.test_websocket_connection(path, f"WebSocket {name}")
            
            # Test both WebSocket endpoints
            test_ws_endpoint("/ws/optimization", "Optimization")
            test_ws_endpoint("/ws/signals", "Signals")
        else:
            print("   Skipping WebSocket tests for localhost (testing API endpoints only)")
            self.log_test_result("WebSocket Tests", True, "Skipped for localhost testing")
        
        # Test 4: Additional API Endpoints
        print("\n🔧 Testing Additional Endpoints...")
        
        # Test market data endpoints with corrected paths for localhost
        if "localhost" in self.base_url:
            endpoints_to_test = [
                ("Market Overview", "GET", "/market/overview"),
                ("Paper Trading Account", "GET", "/paper-trading/account"),
                ("Analytics Filters", "GET", "/analytics/filters-status"),
                ("ML Status", "GET", "/bot/ml/status"),
                ("Optimization Progress", "GET", "/analytics/optimization-progress"),
            ]
        else:
            endpoints_to_test = [
                ("Market Data", "GET", "/market-data"),
                ("Fear & Greed", "GET", "/fear-greed"),
                ("Paper Trading Status", "GET", "/paper-trading/account"),
                ("Analytics Filters", "GET", "/analytics/filters-status"),
                ("ML Status", "GET", "/bot/ml/status"),
                ("Optimization Progress", "GET", "/analytics/optimization-progress"),
            ]
        
        for name, method, endpoint in endpoints_to_test:
            try:
                self.run_api_test(name, method, endpoint, timeout=15)
            except Exception as e:
                self.log_test_result(name, False, f"Test execution failed: {str(e)}")

    def print_summary(self):
        """Print test summary"""
        print("\n" + "=" * 60)
        print("📊 TEST SUMMARY")
        print("=" * 60)
        print(f"Total Tests Run: {self.tests_run}")
        print(f"Tests Passed: {self.tests_passed}")
        print(f"Tests Failed: {len(self.failed_tests)}")
        print(f"Success Rate: {(self.tests_passed/self.tests_run*100):.1f}%" if self.tests_run > 0 else "No tests run")
        
        if self.failed_tests:
            print("\n❌ FAILED TESTS:")
            for failed in self.failed_tests:
                print(f"   • {failed['test']}: {failed['details']}")
        
        print(f"\n🎯 SMI V4.6 Final Shield API Tests Complete")
        return self.tests_passed == self.tests_run

def main():
    """Main test runner"""
    # Test against external URL as specified in requirements
    tester = SMIApiTester(test_external=True)
    
    try:
        tester.run_comprehensive_tests()
        success = tester.print_summary()
        return 0 if success else 1
        
    except KeyboardInterrupt:
        print("\n⚠️  Tests interrupted by user")
        return 1
    except Exception as e:
        print(f"\n💥 Test suite failed with error: {str(e)}")
        return 1

if __name__ == "__main__":
    sys.exit(main())