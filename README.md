# Calculator

A single-screen React and TypeScript calculator backed by a stateless Go REST service. The browser edits numeric text and displays responses. Go performs all seven calculations, including intermediate steps in a chain.

## Run with Docker

From the repository root, with Docker and the Compose plugin installed and running, use

```sh
docker compose up --build -d
docker compose ps
```

Open [the calculator](http://127.0.0.1:3000). Nginx serves the production build and forwards `/api/` to Go. The API is also available directly at `http://127.0.0.1:8080`. Both host ports bind to loopback. No environment file, database, or local Go or Node installation is needed.

To see logs or stop the stack, use

```sh
docker compose logs
docker compose down
```

## Run locally

Use Go 1.26 and Node.js 24 with npm. Stop the Compose stack first if it is using port 8080. Start each command block in a separate terminal from the repository root.

**Backend**

```sh
cd backend
go run .
```

**Frontend**

```sh
cd frontend
npm ci
npm run dev
```

Open the URL Vite prints, normally [http://localhost:5173](http://localhost:5173). Vite forwards `/api` to `http://127.0.0.1:8080`. Run `npm run build` in `frontend/` to type-check and create the production assets in `dist/`.

## Using the calculator

- Enter the first number, choose a binary operation, enter the second number and press **=**. Selecting another operator before typing the second number replaces the previous operator.
- Operations chain left to right. For example, `2 + 3 × 4 =` gives `20`. Wait for the intermediate result before entering the next number. Input is disabled during each request, with an eight-second timeout.
- **√** and **%** operate immediately on the current entry. **%** divides it by 100. For example, `25 %` gives `0.25`, and `200 × 10 % =` gives `20`. There is no special percentage rule for addition or subtraction.
- **±** toggles the sign of the current numeric text. Backspace removes a digit or clears a completed result. **AC** resets everything. An error preserves the operands for correction and retry.
- Use digits, `.`, `+`, `-`, `*`, `/`, `^`, `%`, `r` (square root), `s` (change sign), Backspace, Enter or `=` (evaluate), and Escape (clear).
- Tab moves between buttons. Enter activates a focused button. After pointer input, Enter evaluates the expression.

## REST API

### `POST /api/calculate`

Send a single JSON object with `Content-Type: application/json`. The request limit is 4096 bytes. Provide a lowercase `operation` and finite JSON numbers for the required operands. Null counts as missing. Omit `b` for unary operations. Numeric strings, malformed JSON, and out-of-range numbers are rejected.

| Operation | Operands | Meaning | Example result |
| --- | --- | --- | --- |
| `add` | `a`, `b` | a + b | 3 + 5 = 8 |
| `subtract` | `a`, `b` | a − b | 4 − 9 = −5 |
| `multiply` | `a`, `b` | a × b | −2.5 × 4 = −10 |
| `divide` | `a`, `b` | a ÷ b | 7 ÷ 2 = 3.5 |
| `power` | `a`, `b` | a raised to b | 2⁸ = 256 |
| `sqrt` | `a` | Nonnegative square root | √81 = 9 |
| `percent` | `a` | a ÷ 100 | 25% = 0.25 |

**Addition, HTTP 200**

```sh
curl -i http://127.0.0.1:8080/api/calculate \
  -H 'Content-Type: application/json' \
  -d '{"operation":"add","a":3,"b":5}'
```

```json
{"result":8}
```

**Percentage, HTTP 200**

```sh
curl -i http://127.0.0.1:8080/api/calculate \
  -H 'Content-Type: application/json' \
  -d '{"operation":"percent","a":25}'
```

```json
{"result":0.25}
```

**Division by zero, HTTP 422**

```sh
curl -i http://127.0.0.1:8080/api/calculate \
  -H 'Content-Type: application/json' \
  -d '{"operation":"divide","a":1,"b":0}'
```

```json
{"error":"Cannot divide by zero."}
```

All application errors use a JSON object with an `error` message.

| HTTP status | Meaning |
| --- | --- |
| 400 | Invalid JSON, unknown or missing operation, missing or invalid operands, or a second number on a unary operation |
| 404 | Unknown API path |
| 405 | Wrong method for the calculation endpoint. The `Allow` header specifies POST |
| 413 | Request body exceeds 4096 bytes |
| 415 | Missing or incorrect content type |
| 422 | Division by zero, negative square root, non-real power, zero to a negative exponent, or result overflow |

## Tests and coverage

Run each block from the repository root. The unit tests run independently of live services. See the [QA report](reports/QA.md) for the verified results and limitations.

**Go** uses table-driven tests with `testing` and `net/http/httptest`. Cross-package coverage includes arithmetic code exercised through the handler.

```sh
cd backend
test -z "$(gofmt -l .)"
go vet ./...
go build ./...
go test -count=1 -v -coverpkg=./... -coverprofile=coverage.out ./...
go tool cover -func=coverage.out > ../reports/backend.txt
go tool cover -html=coverage.out -o coverage.html
```

**React** uses Vitest, jsdom, and React Testing Library with mocked HTTP responses. Tests cover the keypad, keyboard, request payloads, chaining, duplicate submissions, invalid input, and recovery from errors.

```sh
cd frontend
npm ci --no-audit --no-fund
npm ls --depth=0
npm exec -- tsc --noEmit --noUnusedLocals --noUnusedParameters
npm run build
npm test
npm run coverage
```

The committed [backend report](reports/backend.txt) and [frontend report](reports/frontend.txt) are regenerated by these commands. Open `backend/coverage.html` or `frontend/coverage/index.html` locally for line-level details. The React entry point and tests are excluded from frontend coverage.

### Browser integration

The optional [smoke test](scripts/smoke.cjs) uses Node's test runner and Playwright with Chromium. The following commands install browser tooling in a temporary directory outside the app. Use Node.js 24 and a POSIX shell with Docker running.

```sh
docker compose config -q
docker compose up --build -d
docker compose ps
tools_dir="$(mktemp -d)"
npm install --prefix "$tools_dir" --no-audit --no-fund playwright@1.58.2
"$tools_dir/node_modules/.bin/playwright" install chromium
NODE_PATH="$tools_dir/node_modules" node --test scripts/smoke.cjs
```

The tests exercise the deployed UI, Nginx and Go at 1440 × 900 and 320 × 568. They compare each operation's request, response and display, check keyboard and touch input, and retry after errors. A simulated HTTP 400 and an aborted request cover long messages and connection loss. Arithmetic and domain errors use the real service.

For a manual check, open the browser's Network panel and try the seven examples above. Each operation should send a POST to `/api/calculate`. Try `1 ÷ 0 =`, then type `2 =` to confirm recovery to `0.5`. Stop the stack with `docker compose down` when finished.

## Design and assumptions

- One endpoint shares the same validation and error handling for seven closely related operations. Go's standard library supplies HTTP, JSON and math. Pointer fields distinguish zero from missing operands.
- A React hook holds the current entry, pending binary operation, completed expression, and request state. A typed API function owns HTTP handling. Both Vite and Nginx proxy the same relative path so browser requests stay on the same origin.
- The service uses IEEE 754 `float64` arithmetic and real-valued Go `math.Pow` semantics, including `0^0 = 1`. Floating-point rounding and underflow are possible. The keypad accepts up to 15 digits per entry and ignores repeated decimal points. Values longer than 17 characters are formatted to 12 significant digits for display. Chained operations reuse the full returned number.
- Multi-stage images ship static assets in Nginx and a standalone Go binary running as a non-root user. Compose exposes the backend directly to make API evaluation easy.

## Repository layout

```text
backend/
  main.go                 HTTP server
  internal/api/           JSON handler, validation and API tests
  internal/calculator/    Arithmetic and unit tests
  go.mod, Dockerfile
frontend/
  src/
    Calculator.tsx        Display, buttons and keyboard controls
    useCalculator.ts      Input and operation state
    api.ts                Typed REST client
    Calculator.test.tsx   User interaction and recovery tests
    api.test.ts           REST client contract tests
    main.tsx, styles.css  Application entry point and responsive layout
  index.html, vite.config.ts, tsconfig.json
  package.json, package-lock.json
  Dockerfile, nginx.conf
compose.yaml              Local two-service deployment
scripts/smoke.cjs         Optional Chromium integration checks
reports/                  Coverage summaries and QA results
PROMPTS.md                Implementation and testing prompts
```
