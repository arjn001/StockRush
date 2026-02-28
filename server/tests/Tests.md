The three layers:
- adapters.test.js — Tests that raw API responses are normalized into the correct data shape.
- services.test.js — Tests that the caching layer returns cached data on hit and fetches/stores on miss.
- markets.test.js — Tests that Express endpoints return correct status codes and response bodies.

  How to run them effectively:

  # Run all tests
  cd server && npx jest

  # Run one file at a time
  npx jest (the specific file).test.js