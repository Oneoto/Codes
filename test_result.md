#====================================================================================================
# START - Testing Protocol - DO NOT EDIT OR REMOVE THIS SECTION
#====================================================================================================

# THIS SECTION CONTAINS CRITICAL TESTING INSTRUCTIONS FOR BOTH AGENTS
# BOTH MAIN_AGENT AND TESTING_AGENT MUST PRESERVE THIS ENTIRE BLOCK

# Communication Protocol:
# If the `testing_agent` is available, main agent should delegate all testing tasks to it.
#
# You have access to a file called `test_result.md`. This file contains the complete testing state
# and history, and is the primary means of communication between main and the testing agent.
#
# Main and testing agents must follow this exact format to maintain testing data. 
# The testing data must be entered in yaml format Below is the data structure:
# 
## user_problem_statement: {problem_statement}
## backend:
##   - task: "Task name"
##     implemented: true
##     working: true  # or false or "NA"
##     file: "file_path.py"
##     stuck_count: 0
##     priority: "high"  # or "medium" or "low"
##     needs_retesting: false
##     status_history:
##         -working: true  # or false or "NA"
##         -agent: "main"  # or "testing" or "user"
##         -comment: "Detailed comment about status"
##
## frontend:
##   - task: "Task name"
##     implemented: true
##     working: true  # or false or "NA"
##     file: "file_path.js"
##     stuck_count: 0
##     priority: "high"  # or "medium" or "low"
##     needs_retesting: false
##     status_history:
##         -working: true  # or false or "NA"
##         -agent: "main"  # or "testing" or "user"
##         -comment: "Detailed comment about status"
##
## metadata:
##   created_by: "main_agent"
##   version: "1.0"
##   test_sequence: 0
##   run_ui: false
##
## test_plan:
##   current_focus:
##     - "Task name 1"
##     - "Task name 2"
##   stuck_tasks:
##     - "Task name with persistent issues"
##   test_all: false
##   test_priority: "high_first"  # or "sequential" or "stuck_first"
##
## agent_communication:
##     -agent: "main"  # or "testing" or "user"
##     -message: "Communication message between agents"

# Protocol Guidelines for Main agent
#
# 1. Update Test Result File Before Testing:
#    - Main agent must always update the `test_result.md` file before calling the testing agent
#    - Add implementation details to the status_history
#    - Set `needs_retesting` to true for tasks that need testing
#    - Update the `test_plan` section to guide testing priorities
#    - Add a message to `agent_communication` explaining what you've done
#
# 2. Incorporate User Feedback:
#    - When a user provides feedback that something is or isn't working, add this information to the relevant task's status_history
#    - Update the working status based on user feedback
#    - If a user reports an issue with a task that was marked as working, increment the stuck_count
#    - Whenever user reports issue in the app, if we have testing agent and task_result.md file so find the appropriate task for that and append in status_history of that task to contain the user concern and problem as well 
#
# 3. Track Stuck Tasks:
#    - Monitor which tasks have high stuck_count values or where you are fixing same issue again and again, analyze that when you read task_result.md
#    - For persistent issues, use websearch tool to find solutions
#    - Pay special attention to tasks in the stuck_tasks list
#    - When you fix an issue with a stuck task, don't reset the stuck_count until the testing agent confirms it's working
#
# 4. Provide Context to Testing Agent:
#    - When calling the testing agent, provide clear instructions about:
#      - Which tasks need testing (reference the test_plan)
#      - Any authentication details or configuration needed
#      - Specific test scenarios to focus on
#      - Any known issues or edge cases to verify
#
# 5. Call the testing agent with specific instructions referring to test_result.md
#
# IMPORTANT: Main agent must ALWAYS update test_result.md BEFORE calling the testing agent, as it relies on this file to understand what to test next.

#====================================================================================================
# END - Testing Protocol - DO NOT EDIT OR REMOVE THIS SECTION
#====================================================================================================



#====================================================================================================
# Testing Data - Main Agent and testing sub agent both should log testing data below this section
#====================================================================================================

user_problem_statement: |
  Build an enterprise-grade multi-step "Get Started" onboarding flow for the Procur B2B footwear
  marketplace: role selection (Manufacturer/Retailer), business info with GST + OTP verification,
  document upload / verification, and profile completion with a celebration screen. Data must persist
  to MongoDB via /api backend routes.

backend:
  - task: "Onboarding API (GET/POST /api/onboarding, /verify-gst, /send-otp, /verify-otp)"
    implemented: true
    working: true
    file: "/app/app/api/[[...path]]/route.js"
    stuck_count: 0
    priority: "high"
    needs_retesting: false
    status_history:
      - working: "NA"
        agent: "main"
        comment: |
          Implemented catch-all API with 4 sub-routes:
            POST /api/onboarding             -> upserts an onboarding document into MongoDB
                                                collection 'onboarding' (db from env DB_NAME).
                                                Uses generated UUID if id missing; returns { ok, id }.
            GET  /api/onboarding/:id         -> fetches saved doc by id.
            POST /api/onboarding/verify-gst  -> MOCKED GSTN check. Accepts any 15-char GST and
                                                returns businessName, address, state, city.
            POST /api/onboarding/send-otp    -> MOCKED. Always returns { ok, sent: true }.
            POST /api/onboarding/verify-otp  -> MOCKED. Accepts any 6-digit code.
          Note: GST/OTP flows are intentionally MOCKED — no real GSTN/SMS integration.
      - working: true
        agent: "testing"
        comment: |
          ✅ ALL BACKEND TESTS PASSED (9/9)
          
          Test Results:
          1. ✅ GET /api -> Health check returned { ok: true, service: 'procur-b2b', status: 'live' }
          2. ✅ POST /api/onboarding (create) -> Successfully created onboarding with UUID
          3. ✅ POST /api/onboarding (upsert) -> Successfully upserted with same id
          4. ✅ GET /api/onboarding/{id} -> Retrieved document with all fields (id, role, info, profile, createdAt, updatedAt)
          5. ✅ POST /api/onboarding/verify-gst (valid) -> Accepted 15-char GST, returned businessName, address, state, city
          6. ✅ POST /api/onboarding/verify-gst (invalid) -> Correctly rejected invalid GST with 400 status
          7. ✅ POST /api/onboarding/send-otp -> Returned { ok: true, sent: true } (mocked)
          8. ✅ POST /api/onboarding/verify-otp (valid) -> Accepted 6-digit OTP, returned { ok: true, verified: true }
          9. ✅ POST /api/onboarding/verify-otp (invalid) -> Correctly rejected 5-digit OTP with 400 status
          
          All endpoints working correctly. MongoDB persistence verified. Error handling validated.
          GST and OTP mocking working as expected.

frontend:
  - task: "4-step Get Started onboarding UI"
    implemented: true
    working: "NA"
    file: "/app/app/get-started/page.js"
    stuck_count: 0
    priority: "high"
    needs_retesting: false
    status_history:
      - working: "NA"
        agent: "main"
        comment: |
          Sticky glass header with logo + Back to Home + Login. Hero with trust badges + sticky
          progress bar. Step 1 role selection with animated checkmark. Step 2 uses react-hook-form
          + zod for validation, GST verify auto-populates address, OTP via shadcn InputOTP.
          Step 3 verification checklist + drag/drop uploads with per-file progress. Step 4 profile
          uploads + trade terms. Completion screen with confetti + onboarding checklist.
          Autosaves to localStorage and posts to /api/onboarding after every step.

metadata:
  created_by: "main_agent"
  version: "1.0"
  test_sequence: 2

test_plan:
  current_focus:
    - "Onboarding API (GET/POST /api/onboarding, /verify-gst, /send-otp, /verify-otp)"
  stuck_tasks: []
  test_all: false
  test_priority: "high_first"

agent_communication:
  - agent: "main"
    message: |
      Please test only the backend onboarding endpoints under /api/onboarding.
      1. POST /api/onboarding with a full payload (role=manufacturer, info={...}, profile={...})
         should return { ok: true, id, saved: true }.
      2. POST /api/onboarding again with the same id should upsert (not create duplicate).
      3. GET /api/onboarding/{id} should return the saved doc.
      4. POST /api/onboarding/verify-gst with a 15-char GST returns businessName + address.
         Fewer than 15 chars should return 400.
      5. POST /api/onboarding/send-otp returns { ok, sent: true }.
      6. POST /api/onboarding/verify-otp with otp='123456' returns { ok, verified: true }.
         With otp='12345' returns 400.
      The base URL is process.env.NEXT_PUBLIC_BASE_URL (external). DB name is process.env.DB_NAME.
      GST + OTP responses are intentionally MOCKED — do not expect real GSTN/SMS behavior.
  - agent: "testing"
    message: |
      ✅ Backend testing completed successfully. All 9 tests passed.
      
      Tested endpoints:
      - GET /api (health check)
      - POST /api/onboarding (create & upsert)
      - GET /api/onboarding/{id}
      - POST /api/onboarding/verify-gst (valid & invalid)
      - POST /api/onboarding/send-otp
      - POST /api/onboarding/verify-otp (valid & invalid)
      
      All endpoints are working correctly with proper error handling.
      MongoDB persistence verified. Mocked GST/OTP flows working as expected.
      
      No critical issues found. Backend is ready for production.
