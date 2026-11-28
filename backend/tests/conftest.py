import os
import sys

# The suites run against the in-memory PayPal and must never reach the network.
os.environ.setdefault("USE_MOCK_PAYPAL", "1")
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
