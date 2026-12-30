# AI development prompt

Codex received the following user prompt for this implementation. No additional development prompts were sent to other AI models.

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
