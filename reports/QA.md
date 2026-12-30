# Calculator QA report

The final run passed all 176 individual cases. Counts below exclude parent test groups and repeated coverage runs.

| Suite | Passed | Failed | Skipped |
| --- | ---: | ---: | ---: |
| Go arithmetic | 64 | 0 | 0 |
| Go REST API | 47 | 0 | 0 |
| React component | 22 | 0 | 0 |
| TypeScript REST client | 17 | 0 | 0 |
| Chromium desktop | 13 | 0 | 0 |
| Chromium touch emulation | 13 | 0 | 0 |

Go cases comprise 48 valid calculations, 16 invalid calculations, 39 request bodies, seven routing cases and one interrupted read. Node reports 28 passes including the two viewport parent tests.

## Findings and fixes

- The global Enter shortcut intercepted native button activation after Tab. Keyboard focus now takes precedence. Pointer clicks release focus so Enter still evaluates a typed expression.
- Backspace on an empty second operand silently created a zero. It now leaves the operand missing. An explicitly entered zero still works.
- The REST client surfaced blank errors and accepted a successful body containing both a result and an error. It now supplies a readable fallback and rejects contradictory bodies.
- Two 15-digit operands clipped the expression, and a three-line validation message pushed the displayed number against the edge on a small phone. Long expressions now wrap, and compact displays reserve room for the result.

Six new frontend assertions failed before the behavior fixes. The long-expression browser check initially failed at both viewport sizes. All passed after the fixes. The arithmetic implementation and API contract were unchanged.

## Coverage

| Layer | Statements | Branches | Functions | Lines |
| --- | ---: | ---: | ---: | ---: |
| [React and TypeScript](frontend.txt) | 100% | 94.44% | 100% | 100% |
| [Go](backend.txt) | 96.0% | — | — | — |

Go statement coverage reached 100% for arithmetic, operand validation and HTTP handling, including interrupted and oversized requests. Only the server startup code in `main.go` remained uncovered by unit tests. Compose exercised startup separately. The V8 report excludes the React bootstrap and test sources. Uncovered branches include defensive fallbacks, extreme number formatting and some editing paths.

## Verification

- Arithmetic cases cover signed and fractional values, zero, precision, extreme magnitudes, underflow, overflow and invalid domains for all applicable operations. The relative tolerance scales with the expected magnitude and requires exact zero when zero is expected.
- HTTP tests check status, JSON shape, content type, method handling, body limits and numeric validation. The frontend and API share an origin through Nginx or Vite. No cross-origin access is configured or required.
- React and client tests check request construction, input editing, loading, duplicate submissions, retry, timeouts and malformed responses. A deliberately different mock result verifies that the UI uses the returned number.
- Compose built and started both images. Chromium verified all seven operations through Nginx, with request bodies, HTTP statuses, JSON and displayed values checked together. Tests include chained operations, percentages, negative decimals, zero, recovery and keyboard navigation.
- Automated layout checks ran at 1440 × 900 and 320 × 568. Additional screenshots and overflow measurements at 1366 × 768, 390 × 844 and 320 × 568 confirmed the long expression and validation message fit after the fix.
- A clean npm install, dependency tree check, TypeScript unused-symbol checks, production build, Go formatting check, vet and build passed. No standalone frontend lint script is configured. Playwright runs outside the project dependencies.

## Limits

Mobile checks used Chromium touch emulation. Physical devices, other browser engines and screen readers were not tested. Connection loss was simulated by aborting a browser request, and the long validation message used a controlled HTTP 400 response. Go uses binary floating point, so rounding and underflow to zero remain possible. The keypad ignores input while a request is pending.

## Reproduce

Use Node.js 24, Docker Compose and a POSIX shell. Run the [frontend and browser commands](../README.md#tests-and-coverage) from the repository root. The browser checks require the running stack on ports 3000 and 8080. The local Go instructions are in the same section. This run used the Go 1.26 Alpine image because Go was unavailable on the host.

```sh
docker run --rm -v "$PWD/backend:/src" -v "$PWD/reports:/reports" -w /src golang:1.26-alpine sh -ec '
  test -z "$(gofmt -l .)"
  go vet ./...
  go build ./...
  go test -count=1 -v -coverpkg=./... -coverprofile=coverage.out ./...
  go tool cover -func=coverage.out > /reports/backend.txt
  go tool cover -html=coverage.out -o coverage.html
  cat /reports/backend.txt
'
```

The generated HTML reports are `backend/coverage.html` and `frontend/coverage/index.html`. The text summaries are tracked for review.
