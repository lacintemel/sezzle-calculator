# AI development prompts

## Initial implementation

```text
Build a complete full-stack calculator application based on the following requirements. This is a technical interview assignment, so prioritize correctness, simplicity, clean code, maintainability, and testability. Keep the implementation within a realistic 2–4 hour development scope.

## 1. Technology Stack

- Frontend: React with TypeScript.
- Backend: Go (Golang) microservice with a REST API.

## 2. Calculator Operations

Implement the following operations:

- Addition
- Subtraction
- Multiplication
- Division

Also implement the optional operations specified in the assignment:

- Exponentiation
- Square Root
- Percentage

All arithmetic calculations must be performed by the backend. The frontend must consume the backend REST API to retrieve and display results.

## 3. Frontend Requirements

- Create a clean, intuitive calculator interface using React and TypeScript.
- Allow users to enter numeric values, select an operation, and display calculation results.
- Implement input validation and user-friendly error handling.
- Handle invalid inputs, backend errors, and failed API requests.
- Ensure responsive design with basic mobile support.
- Organize components, API communication, and application logic in a clean and maintainable structure.
- Write unit tests covering key frontend functionality, including user interactions, result display, input validation, and error handling.

## 4. Backend Requirements

- Implement a REST API using Go.
- Expose endpoints for the supported calculator operations.
- Accept calculation requests and return responses in JSON format.
- Validate incoming request data.
- Handle edge cases, including division by zero, square roots of negative numbers, invalid operations, missing inputs, and invalid numeric values.
- Return appropriate HTTP status codes and understandable JSON error messages.
- Separate HTTP request handling, arithmetic logic, and validation to ensure maintainability and testability.
- Write unit tests covering arithmetic operations, input validation, edge cases, and API responses.

## 5. Code Quality and Testing

- Follow idiomatic React, TypeScript, and Go practices.
- Use meaningful names for variables, functions, components, and files.
- Avoid unnecessary dependencies, abstractions, and overengineering.
- Maintain a clear frontend and backend directory structure.
- Ensure that frontend and backend unit tests pass.
- Generate test coverage reports for both the frontend and backend.
- Verify that the frontend communicates correctly with the backend.

## 6. Docker Deployment

Implement the optional Docker deployment requirement:

- Provide the necessary Dockerfile configuration for the frontend and backend.
- Provide a simple way to start both services together using Docker.

## 7. Documentation

Create a comprehensive README.md file containing:

- Project overview.
- Technologies used.
- Project directory structure.
- Prerequisites and setup instructions.
- Instructions for running the frontend and backend locally.
- Instructions for running the application using Docker.
- API endpoint documentation.
- Example REST API requests and JSON responses.
- Instructions for running frontend and backend unit tests.
- Instructions for generating test coverage reports.
- Design decisions and their rationale.
- Any assumptions made during implementation.

Document the behavior of the percentage operation and any other implementation assumptions clearly.

## 8. Git Repository and Deliverables

- Prepare the project as a Git repository containing the complete frontend and backend source code.
- Include an appropriate .gitignore file.
- Include README.md, unit tests, coverage reports, and Docker configuration.
- Include a PROMPTS.md file documenting the actual AI prompts used during development.
- Push the completed solution to GitHub, GitLab, or another Git hosting platform if authorized access is available.
- Provide the repository link for evaluation. If repository access is unavailable, provide the exact commands required to publish it.

## 9. Final Verification

Before completing the assignment:

- Verify that all seven calculator operations work correctly.
- Verify frontend and backend integration.
- Verify input validation and error handling.
- Verify responsive design.
- Run all unit tests and generate coverage reports.
- Verify Docker deployment.
- Ensure that the README accurately reflects the implemented application.
- Report any failed checks or incomplete requirements honestly.

Do not add features outside the assignment requirements. Prioritize a working, well-tested, documented, and maintainable solution over unnecessary complexity.



Implement the complete application, not just a development plan or example code.
```

## Review, regression tests and QA

```text
Act as a senior software engineer and QA engineer. Review and thoroughly test the existing full-stack calculator application built with React, TypeScript, and Go.

The application is a technical interview assignment. Prioritize correctness, maintainability, meaningful test coverage, and simplicity. Do not introduce unrelated features, unnecessary dependencies, or overengineered solutions.

First, inspect the existing codebase, architecture, API contract, README, and existing tests. Base all changes on the actual implementation and original assignment requirements.

## 1. Backend Unit Tests

Create or improve Go unit tests for all implemented arithmetic operations:

- Addition
- Subtraction
- Multiplication
- Division
- Exponentiation
- Square Root
- Percentage

Cover applicable cases for each operation:

- Positive numbers
- Negative numbers
- Zero values
- Decimal numbers
- Mixed positive and negative numbers
- Very small and very large numbers
- Floating-point precision
- Numerical overflow and underflow
- Non-finite calculation results
- Division by zero
- Zero divided by zero
- Square root of a negative number
- Square root of zero
- Exponentiation with negative and zero exponents
- Undefined exponentiation cases
- Percentage calculations according to the documented percentage definition

Use table-driven tests where appropriate. Test arithmetic logic independently of HTTP handlers.

Use appropriate floating-point comparisons instead of relying on exact equality when numerical precision makes exact comparisons unsuitable.

## 2. REST API Tests

Test the existing Go REST API using appropriate HTTP testing utilities.

Verify:

- Correct results for every supported operation.
- Correct HTTP status codes.
- Correct JSON response structure.
- Consistent JSON error responses.
- Appropriate Content-Type headers.
- Valid integer and decimal inputs.
- Missing required operands.
- Empty request bodies.
- Malformed JSON.
- Invalid data types.
- Null values.
- Unsupported operations.
- Division by zero.
- Invalid square root inputs.
- Non-finite calculation results.
- Unsupported HTTP methods.
- Requests to nonexistent endpoints.
- CORS configuration, if applicable.

Verify that invalid requests do not crash the backend or return misleading successful responses.

Ensure API behavior matches the documented API contract.

## 3. Frontend Unit and Component Tests

Create or improve React and TypeScript tests covering:

- Initial component rendering.
- Numeric input handling.
- Decimal and negative number input.
- Operation selection.
- Calculation submission.
- Correct result display.
- Input validation.
- Empty and invalid input handling.
- Correct handling of zero as a valid operand.
- Division-by-zero errors.
- Square root input requirements.
- Correct rendering of backend validation errors.
- Loading state, if implemented.
- Network failures.
- Backend unavailability.
- Unexpected API responses.
- Performing another calculation after a failed calculation.

Mock backend requests where appropriate.

Test observable user behavior instead of unnecessarily testing internal implementation details.

## 4. Frontend API Client Tests

Verify that the frontend:

- Sends requests to the correct backend endpoint.
- Uses the correct HTTP method.
- Sends the correct JSON request body.
- Sends appropriate request headers.
- Correctly processes successful responses.
- Correctly processes unsuccessful HTTP responses.
- Handles network errors.
- Handles malformed or unexpected responses.
- Displays understandable error messages.

Ensure that arithmetic calculations are performed by the backend rather than duplicated in the frontend.

## 5. Full-Stack Integration Tests

Run the frontend and backend together and verify the complete application workflow.

For every implemented arithmetic operation:

1. Enter valid input through the frontend.
2. Submit the calculation.
3. Verify that the frontend sends the expected API request.
4. Verify that the backend calculates and returns the correct result.
5. Verify that the frontend displays the result correctly.

Also verify:

- Frontend and backend validation consistency.
- API error propagation to the frontend.
- Recovery after invalid input.
- Backend connection failures.
- Consecutive calculations.
- Decimal and negative number calculations.

Use existing testing tools where possible. A documented integration smoke test is acceptable if introducing an additional end-to-end testing framework would unnecessarily increase project complexity.

## 6. Responsive Design and Usability Checks

Verify the application on desktop and mobile screen sizes.

Check:

- No horizontal overflow.
- Readable input fields and results.
- Accessible and usable controls.
- Visible error messages.
- Proper alignment and spacing.
- Basic keyboard navigation.
- Appropriate form labels.
- Layout stability when long results or error messages are displayed.

Fix any significant usability or responsive design issues.

## 7. Static Analysis and Build Verification

Verify that:

- The TypeScript project passes type checking.
- The frontend builds successfully.
- Existing linting checks pass, if configured.
- The Go backend builds successfully.
- Go source formatting is correct.
- Go vet checks pass.
- There are no unnecessary dependencies or unused code.
- No test-only configuration breaks normal application execution.

## 8. Test Coverage Reports

Run all frontend and backend tests and generate actual coverage reports.

For the frontend:

- Report statement coverage.
- Report branch coverage.
- Report function coverage.
- Report line coverage.

For the backend:

- Generate a Go coverage report.
- Report overall statement coverage.
- Identify uncovered arithmetic, validation, and HTTP handler logic.

Prioritize meaningful coverage of critical functionality rather than artificially maximizing coverage percentages.

Do not fabricate test results or coverage numbers.

## 9. Docker Verification (If Implemented)

If Docker deployment is included in the project, verify that:

- Docker images build successfully.
- Both services start correctly.
- The frontend can communicate with the backend.
- Calculator operations work in the containerized environment.
- The documented Docker commands are correct.

If Docker is not implemented, do not introduce it solely for testing.

## 10. Regression Testing and Fixes

If any test fails:

- Identify the root cause.
- Fix the underlying implementation issue.
- Add or update a regression test.
- Rerun the related tests.
- Rerun the complete test suite after all fixes.

Do not weaken test assertions, remove meaningful tests, or change expected results merely to make the tests pass.

Preserve the original assignment scope and documented behavior. Explain any necessary changes to existing assumptions or API behavior.

## 11. Final Test Report

Provide a clear report containing:

- Tests implemented.
- Tests executed.
- Number of passed, failed, and skipped tests.
- Actual frontend and backend coverage results.
- Bugs identified and fixed.
- Remaining limitations or risks.
- Requirements verified.
- Checks that could not be performed and why.
- Exact commands required to reproduce the results.

Update the README with accurate testing instructions and coverage report locations.

Document this testing prompt in PROMPTS.md as part of the actual AI-assisted development process.

Do not simply describe the tests. Implement and execute them. Never claim that a test, build, or deployment succeeded unless it was actually executed and verified.
```

## Decimal precision, expressions, CI and accessibility

```text
Review the existing full-stack calculator application and resolve the following identified shortcomings. Preserve the existing architecture, technology stack, UI design, and working functionality. Do not introduce unrelated features or unnecessary architectural complexity.
- Replace inappropriate float64 usage with a suitable arbitrary-precision decimal arithmetic solution where necessary.
- Ensure accurate decimal calculations without floating-point artifacts.
- Ensure numerical precision is preserved throughout backend calculations, API serialization, and frontend result handling.
- Define and document rounding and precision policies for division and advanced mathematical operations.
- Handle large numbers, very small numbers, negative values, and decimal inputs correctly.
- Add regression tests covering:
  - 0.1 + 0.2 = 0.3
  - 0.3 - 0.1 = 0.2
  - 0.1 * 0.2 = 0.02
  - Repeating decimal division
  - Large and small numerical values
  - Division by zero
  - Invalid numerical inputs
- Configure ESLint for the existing React frontend if it is not already configured.
- Add a dedicated npm run lint script to package.json.
- Follow the conventions of the existing JavaScript or TypeScript codebase.
- Resolve existing linting errors and warnings without changing application behavior.
- Ensure linting can run independently from the build process.
- Implement a lightweight GitHub Actions workflow.
- Automatically trigger the workflow on pushes and pull requests.
- Include the following validation steps:
  - Frontend dependency installation
  - Backend dependency installation
  - Frontend linting
  - Frontend unit tests
  - Backend unit tests
  - Frontend production build
  - Backend build validation
- Ensure the workflow fails when any required validation fails.
- Use dependency caching where appropriate.
- Do not introduce cloud infrastructure, deployment services, or unnecessary secrets. Only configure automated deployment if an existing deployment target is available.
- Review and improve the existing responsive design without unnecessarily redesigning the interface.
- Ensure the calculator works correctly on mobile, tablet, and desktop screen sizes.
- Verify touch interactions, button sizes, spacing, display readability, and layout overflow.
- Add automated browser tests using mobile viewport and touch emulation.
- Cover representative viewport widths, including 320px, 375px, 390px, 768px, and desktop sizes.
- Prepare a manual testing checklist for real iOS and Android devices.
- Clearly distinguish emulated mobile tests from actual physical-device testing.
- Do not claim physical-device testing was performed unless it was actually executed.
- Review the application against relevant WCAG 2.2 AA accessibility requirements.
- Use semantic HTML elements and appropriate accessible names.
- Add ARIA attributes only where necessary.
- Ensure all calculator operations are accessible through keyboard navigation.
- Ensure visible focus indicators and logical focus order.
- Make calculation results and error messages accessible to screen readers through appropriate live regions.
- Verify sufficient color contrast.
- Add automated accessibility tests using axe-core or an equivalent tool.
- Prepare a manual screen reader testing checklist for VoiceOver and NVDA.
- Do not claim manual screen reader tests were performed unless they were actually executed.
Review and improve calculator input handling for the following scenarios:
- Multiple decimal separators within a single number.
- Consecutive arithmetic operators.
- Leading zeros.
- Negative numbers and unary minus.
- Empty input.
- Incomplete mathematical expressions.
- Repeated equals button presses.
- Backspace and delete behavior.
- Clear and reset operations.
- Entering a new number after a calculation.
- Continuing a calculation using the previous result.
- Invalid keyboard input.
- Pasted input containing invalid characters.
- Extremely long numerical inputs.
- Recovery after calculation errors.
- Division by zero.
- Invalid square root operations, if supported.
- Invalid exponentiation operations, if supported.
Define consistent behavior for ambiguous input sequences and document these decisions. Add unit tests for each supported edge case.
Implement standard mathematical operator precedence instead of evaluating every operation strictly from left to right.
- Respect standard precedence and associativity rules:
  - Parentheses
  - Exponentiation, if supported
  - Unary operators
  - Multiplication and division
  - Addition and subtraction
- Correctly handle the interaction between exponentiation and unary minus.
- Support parentheses for grouping expressions.
- Use a safe expression parser or an appropriate parsing library.
- Do not use eval(), new Function(), or unsafe dynamic code execution.
- Keep arithmetic evaluation and authoritative input validation on the backend.
- Preserve the frontend's responsibility for input handling, API communication, and result presentation.
- Maintain backward compatibility with existing API endpoints wherever possible.
Add tests covering at least:
- 2 + 3 * 4 = 14
- (2 + 3) * 4 = 20
- 10 - 2 * 3 = 4
- 8 / 2 * 2 = 8
- 10 - 3 - 2 = 5
- 2 ^ 3 ^ 2 = 512, if exponentiation is supported
- -2 ^ 2 = -4, if exponentiation is supported
- (-2) ^ 2 = 4, if exponentiation is supported
- Nested parentheses
- Unbalanced parentheses
- Malformed expressions
- Division by zero within an expression
- Inspect the existing test suite before making changes.
- Preserve all valid existing tests.
- Add missing frontend and backend unit tests.
- Add API integration tests for modified functionality.
- Add targeted end-to-end tests for critical calculator workflows.
- Cover successful operations, invalid inputs, numerical precision, API failures, accessibility, and responsive behavior.
- Run all available tests, linting checks, and production builds.
- Do not remove, skip, or weaken existing tests merely to obtain passing results.
- Do not fabricate test results or coverage statistics.
Update the existing README with:
- Numerical precision and rounding strategy.
- Mathematical operator precedence rules.
- Input editing behavior.
- Frontend linting instructions.
- Test execution commands.
- CI workflow explanation.
- Accessibility testing instructions.
- Mobile-device testing instructions.
- Updated API usage examples, if applicable.
- Known limitations and relevant design trade-offs.
- Follow the existing project structure and coding conventions.
- Keep the implementation clean, maintainable, idiomatic, and testable.
- Avoid overengineering.
- Introduce new dependencies only when technically justified.
- Do not duplicate arithmetic business logic between the frontend and backend.
- Do not unnecessarily redesign the existing UI.
- Do not introduce authentication, databases, additional microservices, or unrelated features.
- Preserve all existing working functionality.
- Implement the changes directly in the existing codebase rather than merely providing recommendations.
```
