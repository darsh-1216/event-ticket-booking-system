01. Project Initialization
Prompt:

Set up a complete MERN Event Ticket Booking System project. Create separate frontend and backend directories. Initialize the backend using Node.js and Express and the frontend using React with Vite. Configure the required dependencies, scripts and folder structure. Keep the architecture modular and scalable.

Implementation: MERN project initialized with separate frontend and backend applications.
02. MongoDB Configuration
Prompt:

Configure MongoDB Atlas as the permanent database for the application. Set up the database connection using environment variables. Ensure the backend connects successfully and that no application data is stored in an in-memory database. Keep database credentials secure.

Implementation: MongoDB Atlas connection and backend configuration added.
03. Backend Testing Infrastructure
Prompt:

Set up the backend testing infrastructure. Configure the test runner, testing utilities and scripts required for testing Express routes, middleware and backend modules. Make sure the setup supports isolated and repeatable tests.

Implementation: Backend testing infrastructure configured.
04. Backend Code Quality
Prompt:

Configure backend linting, formatting and test scripts. Add the necessary ESLint and Prettier configuration. Ensure that the project follows consistent coding standards.

Implementation: Backend quality tools and scripts configured.
05. Core Error Handling and Clock Utilities – Tests
Prompt:

Write failing tests for the core error-handling utilities and clock abstraction. Cover application errors, unexpected errors, consistent error responses and predictable time-related behavior. Keep the tests deterministic and confirm they fail before implementation.

Implementation: Failing tests added.
06. Core Error Handling and Clock Utilities – Implementation
Prompt:

Implement centralized error handling, a reusable clock utility and test database helpers. Ensure consistent error responses and make time-dependent functionality testable. Make all previously written tests pass.

Implementation: Core utilities and test DB helpers implemented.
07. User Model and Registration – Tests
Prompt:

Write failing tests for the User model and registration endpoint. Cover required fields, email validation, duplicate email handling, password security and registration responses. Ensure passwords are never exposed in API responses.

Implementation: Registration and User model tests added.
08. User Registration and Admin Seed
Prompt:

Implement the User model and registration endpoint. Add schema validation, secure password hashing and unique email handling. Implement a controlled admin seed mechanism using environment variables. Ensure sensitive information is never committed.

Implementation: User model, registration endpoint and admin seed implemented.
09. User Login – Tests
Prompt:

Write failing tests for the user login endpoint. Cover valid credentials, incorrect passwords, unknown users, invalid input and successful authentication responses. Ensure authentication errors do not expose sensitive account information.

Implementation: Login endpoint tests added.
10. JWT Authentication – Tests
Prompt:

Write failing tests for JWT authentication and role-based authorization middleware. Cover missing, invalid and expired tokens, authenticated requests and admin-only access. Ensure unauthorized users cannot access protected routes.

Implementation: JWT and authorization tests added.
11. JWT Authentication – Implementation
Prompt:

Implement JWT-based authentication and role authorization middleware. Validate tokens, attach authenticated user information to requests and restrict administrator routes. Store JWT configuration securely in environment variables.

Implementation: JWT authentication and role authorization implemented.
12. Authentication Refactoring
Prompt:

Refactor the authentication module to remove duplicated email validation and response-building logic. Extract reusable helpers without changing existing API behavior. Run the authentication test suite after refactoring.

Implementation: Shared authentication helpers extracted.
13. Event Creation – Tests
Prompt:

Write failing tests for event creation and unique event codes. Cover required fields, validation, duplicate event codes and admin-only authorization. Verify appropriate API responses and error handling.

Implementation: Event creation tests added.
14. Event Model and Admin Event Creation
Prompt:

Implement the Event model and administrator event creation endpoint. Add schema validation and enforce unique event codes. Protect the endpoint using JWT authentication and admin-role authorization.

Implementation: Event model and admin event creation implemented.
15. Upcoming Events Listing – Tests
Prompt:

Write failing tests for the upcoming events listing endpoint. Cover upcoming and past events, empty results, sorting and response structure. Use the clock utility for deterministic date testing.

Implementation: Upcoming events listing tests added.
16. Event Search and Filtering
Prompt:

Implement upcoming event search and filtering. Support the required query parameters, validate filters and allow multiple filters to work together. Ensure only upcoming events are returned.

Implementation: Event search and filtering implemented.
17. Event Search and Filtering – Tests
Prompt:

Add tests for event searching and filtering. Cover matching events, non-matching results, combined filters, invalid query parameters and correct response handling.

Implementation: Search and filtering tests added.
18. Upcoming Events Pagination
Prompt:

Implement pagination for the upcoming events listing. Support page numbers and page sizes with appropriate defaults and validation. Return pagination metadata and ensure search and filters continue working correctly.

Implementation: Pagination implemented.
19. Event Update – Tests
Prompt:

Write failing tests for administrator event updates. Cover successful updates, invalid data, missing events and unauthorized access. Ensure omitted fields remain unchanged.

Implementation: Event update tests added.
20. Admin Event Update Endpoint
Prompt:

Implement the administrator event update endpoint. Validate incoming data, restrict access to administrators and update only permitted fields. Preserve existing event information when fields are omitted.

Implementation: Admin event update endpoint implemented.
21. Event Deletion – Tests
Prompt:

Write failing tests for event deletion and the confirmed booking protection rule. Verify that events with confirmed bookings cannot be deleted and that unauthorized users cannot perform deletion.

Implementation: Event deletion tests added.
22. Booking Model and Event Deletion Protection
Prompt:

Implement the Booking model and event deletion protection. Establish relationships between users, events and bookings. Prevent deletion when confirmed bookings exist and maintain consistent application data.

Implementation: Booking model and deletion protection implemented.
23. Adding Seats – Tests
Prompt:

Write failing tests for adding seats to an event. Cover valid seat additions, invalid quantities, missing events and administrator authorization. Ensure existing booking information is preserved.

Implementation: Add-seats tests added.
24. Atomic Admin Add-Seats Endpoint
Prompt:

Implement an administrator-only endpoint for adding seats to an event. Make inventory updates atomic to prevent inconsistent seat counts during concurrent requests. Validate quantities and event state.

Implementation: Atomic add-seats endpoint implemented.
25. Ticket Booking and Concurrency – Tests
Prompt:

Write failing tests for ticket booking and concurrency safety. Cover valid bookings, insufficient availability, duplicate operations and simultaneous booking attempts. Ensure tickets cannot be oversold.

Implementation: Booking and concurrency tests added.
26. Atomic Ticket Booking
Prompt:

Implement atomic ticket booking with price snapshots and rollback behavior. Ensure inventory is reserved safely under concurrent requests. Store the booking price at the time of purchase. If an operation fails, roll back partial changes.

Implementation: Atomic booking, price snapshot and rollback implemented.
27. Current User Bookings – Tests
Prompt:

Write failing tests for GET /api/bookings/me. Verify that authenticated users can retrieve only their own bookings. Cover empty results, unauthorized requests and response structure.

Implementation: Current-user bookings tests added.
28. Current User Bookings Endpoint
Prompt:

Implement GET /api/bookings/me. Use the authenticated user's identity to retrieve bookings. Return the necessary booking and event information while maintaining user data privacy.

Implementation: Current-user bookings endpoint implemented.
29. Booking Cancellation – Tests
Prompt:

Write failing tests for booking cancellation and concurrency. Cover valid cancellation, repeated cancellation, unauthorized access and simultaneous cancellation attempts. Verify that seats are restored exactly once.

Implementation: Cancellation tests added.
30. Atomic Booking Cancellation
Prompt:

Implement atomic booking cancellation and seat refund functionality. Update booking status and restore event inventory exactly once. Prevent duplicate or concurrent cancellation operations from corrupting inventory.

Implementation: Atomic cancellation and seat refund implemented.
31. Frontend Testing Configuration
Prompt:

Configure frontend Vitest, React testing utilities, ESLint and Prettier. Add the required npm scripts and environment-variable support. Ensure frontend tests can run independently.

Implementation: Frontend testing and quality infrastructure configured.
32. API Client and AuthContext – Tests
Prompt:

Write failing tests for the frontend Axios API client and AuthContext. Cover API configuration, authentication state, login and registration actions, token handling and error states. Mock network requests for deterministic tests.

Implementation: API client and AuthContext tests added.

33. Axios API Client and AuthContext – Implementation
Prompt:

Implement a reusable Axios API client and centralized AuthContext. Configure API requests, authentication state management, login and registration actions, token handling and error management. Ensure components can access authentication information through a shared context.

Implementation: Axios API client and AuthContext implemented.

34. Login and Register Pages – Tests
Prompt:

Write failing tests for Login and Register pages. Cover form rendering, required-field validation, invalid inputs, form submission, loading states, API errors and successful authentication. Use accessible form elements and mock API requests.

Implementation: Login and Register page tests added.
35. Login and Register Pages – Implementation
Prompt:

Implement LoginPage and RegisterPage with proper form validation. Connect both pages to AuthContext and the shared API client. Add loading indicators, success handling and error messages. Ensure the pages are responsive and accessible.

Implementation: LoginPage and RegisterPage implemented.

36. Protected Routes and Role-Based Navbar – Tests
Prompt:

Write failing tests for ProtectedRoute, AdminRoute and role-based Navbar functionality. Verify that unauthenticated users are redirected to login, regular users cannot access admin pages and navigation items change according to user roles.

Implementation: Route guard and Navbar tests added.
37. Protected Routes, Admin Routes and Responsive Navbar
Prompt:

Implement ProtectedRoute and AdminRoute components using the authentication context. Restrict administrator routes to authorized users. Create a responsive Navbar that displays navigation links according to authentication state and user role.

Implementation: ProtectedRoute, AdminRoute and responsive Navbar implemented.

38. Events Dashboard – Tests
Prompt:

Write failing tests for EventsDashboardPage. Cover loading states, successful event listing, empty results, API errors and pagination controls. Verify that event information is displayed correctly.

Implementation: EventsDashboardPage tests added.
39. Events Dashboard, EventCard and Skeletons
Prompt:

Implement EventsDashboardPage with a reusable EventCard component. Add loading skeletons, empty states, error banners and pagination controls. Create reusable currency and date formatting utilities. Connect the dashboard with the upcoming events API.

Implementation: EventsDashboardPage, EventCard and formatting utilities implemented.

40. Search and Filter UI – Tests
Prompt:

Write failing tests for the event search and filter interface. Cover search input, filter selection, combined filters, clearing filters and updating event results. Verify correct UI behavior during loading and API responses.

Implementation: Search and filter UI tests added.
41. EventFilters and Debounced Search
Prompt:

Implement a reusable EventFilters component with debounced event searching. Allow users to search events and apply available filters. Prevent unnecessary API calls through debouncing and ensure that changing or clearing filters refreshes results correctly.

Implementation: EventFilters and debounced search implemented.

42. Booking Modal – Tests
Prompt:

Write failing tests for booking button states and BookingModal. Cover opening and closing the modal, ticket quantity selection, seat availability, booking submission and success/error feedback. Prevent invalid booking attempts.

Implementation: BookingModal tests added.
43. BookingModal and Live Seat Availability
Prompt:

Implement BookingModal and connect it with the booking API. Display current seat availability and update the interface after successful bookings. Add loading states, validation, error handling and duplicate-submission protection.

Implementation: BookingModal and live seat availability updates implemented.

44. MyBookingsPage and Cancellation – Tests
Prompt:

Write failing tests for MyBookingsPage and the cancellation flow. Cover booking listing, empty states, loading states, cancellation confirmation, successful cancellation and API errors. Verify that users can only access their own bookings.

Implementation: MyBookingsPage and cancellation tests added.
45. MyBookingsPage and ConfirmDialog
Prompt:

Implement MyBookingsPage with a reusable ConfirmDialog component. Fetch and display authenticated users' bookings. Add a cancellation confirmation flow and connect it to the cancellation API. Refresh booking information after successful cancellation.

Implementation: MyBookingsPage, ConfirmDialog and cancellation flow implemented.

46. AdminEventsPage CRUD – Tests
Prompt:

Write failing tests for AdminEventsPage. Cover event creation validation, editing existing events, adding seats through the atomic add-seats endpoint and event deletion confirmation. Verify correct API interactions and error handling.

Implementation: AdminEventsPage CRUD and add-seats tests added.
47. AdminEventsPage CRUD and Add-Seats UI
Prompt:

Implement AdminEventsPage with complete event management functionality. Add event creation, editing, deletion and seat management. Include form validation, confirmation dialogs, loading states and success/error feedback. Connect all operations with the administrator APIs.

Implementation: AdminEventsPage CRUD and add-seats UI implemented.

48. Application Routing – Tests
Prompt:

Write failing tests for the application's routing and shared layout shell. Cover public routes, authenticated routes, administrator routes and fallback behavior. Verify correct rendering of shared layouts and route transitions.

Implementation: App routing and layout tests added.
49. Application Routing Shell and UI Polish
Prompt:

Integrate all application pages into a centralized routing structure. Configure public, protected and administrator routes. Add the project favicon and polish the overall interface. Ensure responsive layouts and preserve existing functionality.

Implementation: App routing shell, favicon and UI improvements implemented.

50. Shared Authentication Components Refactoring
Prompt:

Refactor the authentication pages to eliminate duplicated layout and alert components. Extract reusable AuthLayout and AlertBanner components. Update LoginPage and RegisterPage to use the shared components without changing their existing functionality.

Implementation: Shared AuthLayout and AlertBanner components extracted.

51. Security Middleware and E2E Tests
Prompt:

Write tests for security middleware and the complete end-to-end application flow. Cover security headers, NoSQL injection protection, authentication rate limiting and the main user journey. Ensure the tests are repeatable and isolated.

Implementation: Security middleware and E2E tests added.
52. Security Implementation
Prompt:

Integrate Helmet for HTTP security headers, NoSQL injection sanitization and authentication rate limiting. Configure the middleware in the appropriate order. Add end-to-end tests covering the application's major user flows and verify that security protections work correctly.

Implementation: Helmet, NoSQL sanitization, auth rate limiting and E2E tests implemented.

53. Test Coverage and Authentication Refactoring
Prompt:

Enforce a minimum 90% test coverage threshold across the project. Identify missing authentication test cases and improve coverage. Refactor and polish authentication middleware while preserving existing behavior. Ensure all configured coverage thresholds pass.

Implementation: 90% coverage thresholds enforced and authentication middleware polished.

54. JWT Secret Validation – Tests
Prompt:

Write a failing test for the missing JWT_SECRET configuration scenario. Verify that the application does not create users or perform authentication-dependent operations when the required JWT secret is missing. Ensure the application fails safely.

Implementation: Missing JWT_SECRET test added.
55. JWT Secret Validation – Implementation
Prompt:

Validate JWT_SECRET before server startup and before performing operations that depend on JWT signing. Fail fast with a clear configuration error when the secret is missing. Prevent partial user creation and ensure sensitive configuration remains outside source control.

Implementation: JWT_SECRET validation implemented.

56. Production CORS – Tests
Prompt:

Write tests for production CORS configuration. Cover requests from the deployed Vercel frontend, localhost development origin and preflight OPTIONS requests. Verify that allowed origins receive the correct Access-Control-Allow-Origin response.

Implementation: CORS and preflight tests added.
57. Production CORS Configuration
Prompt:

Update the Express CORS configuration to allow both the production Vercel frontend and local development origin. Ensure preflight requests work correctly and that only approved origins are allowed. Preserve credential handling and existing security behavior.

Implementation: Production Vercel and localhost origins added to CORS configuration.

58. API Base URL Normalization – Tests
Prompt:

Write unit tests for frontend API base URL normalization. Cover URLs with and without the /api prefix, trailing slashes and fallback configuration. Ensure the normalized URL contains exactly one API prefix.

Implementation: API base URL normalization tests added.
59. API Base URL Normalization – Fix
Prompt:

Fix the frontend VITE_API_URL handling so that the API base URL always includes the /api prefix exactly once. Handle trailing slashes and already-prefixed URLs correctly. Ensure compatibility with both local and production environments.

Implementation: VITE_API_URL normalization fixed.

60. Express Trust Proxy and SPA Rewrite – Tests
Prompt:

Add tests for the Express trust proxy configuration required by production deployment. Verify the expected proxy configuration and ensure frontend client-side routes can load directly through Vercel.

Implementation: Trust proxy test added.
61. Express Trust Proxy and Vercel SPA Rewrite
Prompt:

Configure Express trust proxy correctly for the production hosting environment. Add a Vercel SPA rewrite so routes such as /login and /register work when opened directly. Ensure API requests continue reaching the backend without being rewritten to the frontend.

Implementation: Express trust proxy and Vercel SPA rewrite configured.

62. Deployment Documentation
Prompt:

Update the main README.md with the live Render backend and Vercel frontend deployment URLs. Ensure the deployment links point to the correct production services and are clearly documented.

Implementation: Live deployment links added to README.
63. Final Documentation and AI Prompts
Prompt:

Prepare the project documentation for assessment. Update README.md with project information, setup instructions, architecture and deployment details. Add a test report and AI development prompts documentation. Ensure documentation accurately represents the implemented application.

Implementation: README, test report and prompts documentation added.
