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
