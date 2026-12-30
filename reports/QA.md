# Calculator QA report

The final local run passed 326 individual cases. Counts exclude parent groups and repeated coverage runs.

| Suite | Passed | Failed | Skipped |
| --- | ---: | ---: | ---: |
| Go decimal arithmetic and numeric input | 81 | 0 | 0 |
| Go expression parser | 40 | 0 | 0 |
| Go REST handler | 59 | 0 | 0 |
| React and TypeScript API client | 71 | 0 | 0 |
| Chromium integration | 75 | 0 | 0 |

The Go count includes 57 arithmetic results, 16 invalid operations, eight invalid number cases, 18 valid and 22 invalid expressions, 51 HTTP request bodies, seven routing cases and one interrupted body read. Node reports 80 browser passes including five parent tests. Each viewport has 15 scenarios.

## Coverage

| Layer | Statements | Branches | Functions | Lines |
| --- | ---: | ---: | ---: | ---: |
| [React and TypeScript](frontend.txt) | 97.71% | 95.93% | 100% | 99.30% |
| [Go](backend.txt) | 98.2% | — | — | — |

Go recorded 100% statement coverage for the decimal engine, expression evaluator, validation and HTTP handler. The unit profile excludes execution of server startup in `main.go`. Docker exercised startup separately. The V8 report excludes the React bootstrap and tests. Remaining gaps include defensive error paths and the expression length guard.

## What changed and what passed

- Decimal tests now compare exact values, including 0.1 + 0.2, 0.3 − 0.1, 0.1 × 0.2, half-even ties, 50-digit recurring fractions, large and tiny values. Previous binary overflow and underflow expectations changed because 1e400 and 1e-400 are now representable. Tests beyond the decimal limits still require errors.
- Expression tests cover precedence, grouping, associativity, unary minus, fractional and negative powers, malformed inputs and domain errors. Legacy requests remain supported. Four README examples were checked against the live API.
- Frontend tests cover keyboard editing, invalid paste, input length, fresh entries, reusing previous results without conversion to binary, retries, network errors and malformed responses. Cases that depended on eager evaluation were updated for the requested precedence rules. The entry limit test now exercises the 100-digit boundary.
- Clean npm installation, ESLint with zero warnings allowed, strict TypeScript checks, Vitest, production build, Go module download, formatting, vet, tests and build all passed. The GitHub Actions file passed local actionlint 1.7.9 validation. A hosted Actions run was not performed.
- Docker Compose built and started both services. Chromium verified requests, responses, display values and recovery through Nginx. Arithmetic and domain errors used Go. The browser tests simulate an HTTP 400 for layout and abort a request to exercise connection loss.

## Accessibility and device scope

Chromium ran at 1440 × 900 with pointer input and at 768 × 1024, 390 × 844, 375 × 667 and 320 × 568 with touch emulation. Controls were checked for minimum 44 × 44 CSS pixel size, spacing, logical Tab order and focus outlines. Long results scroll inside the display.

The initial axe-core scans identified visible-label mismatches for AC and power. A 100-digit stress case exposed keyboard-inaccessible scrolling. The controls now include their visible labels and long display regions are focusable. Final scans reported zero violations in four states at each viewport, covering the initial screen, an error, recovery and long numbers.

Some contrast and symbolic label checks were marked incomplete by axe-core. Supplementary sRGB contrast checks of representative CSS color pairs gave 6.05:1 for dark key text on coral, 5.65:1 for error text against a darker sample of the display, 4.86:1 for shortcut text against a shaded background, and 7.08:1 for focus blue against cream. These checks and visual inspection do not establish full WCAG conformance.

Physical iOS and Android devices, Safari, Firefox, VoiceOver and NVDA were not tested. The [manual checklists](../README.md#accessibility-and-manual-checks) remain open.

## Reproduce

See the [README commands](../README.md#tests-and-coverage) for local Go, Node.js 24, lint, coverage, Docker and the browser suite. This run used Go 1.26 in Docker since Go was unavailable on the host. Run from the repository root.

```sh
docker run --rm -v "$PWD/backend:/src" -v "$PWD/reports:/reports" -w /src golang:1.26-alpine sh -ec '
  go mod download
  test -z "$(gofmt -l .)"
  go vet ./...
  go test ./...
  go build ./...
  go test -count=1 -v -coverpkg=./... -coverprofile=coverage.out ./...
  go tool cover -func=coverage.out > /reports/backend.txt
  go tool cover -html=coverage.out -o coverage.html
'
docker run --rm -v "$PWD/.github/workflows:/work:ro" -w /work rhysd/actionlint:1.7.9 ci.yml
```

The generated HTML reports are `backend/coverage.html` and `frontend/coverage/index.html`.
