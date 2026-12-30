# Calculator

A single-screen React and TypeScript calculator backed by a stateless Go REST service. The browser edits numeric text and displays responses. Go performs all seven calculations, including parsing and evaluating grouped expressions.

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
go mod download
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

Enter a number or a group, select operations, then press **=**. Compound expressions stay editable until submission. Go applies these rules, from highest to lowest precedence.

| Rank | Operation | Example |
| --- | --- | --- |
| 1 | Parenthesized groups, including nested groups | `(2+3)*4 = 20` |
| 2 | Powers, right to left | `2^3^2 = 512` |
| 3 | Unary minus | `-2^2 = -4`, `(-2)^2 = 4`, `2^-2 = 0.25` |
| 4 | Multiplication and division, left to right | `8/2*2 = 8` |
| 5 | Addition and subtraction, left to right | `2+3*4 = 14`, `10-3-2 = 5` |

**√** and **%** immediately transform the current number or closed group. Percentage always divides by 100. For example, `25 %` gives `0.25`, `200 × 10 % =` gives `20`, and `200 + 10 % =` gives `200.1`. Wait for these requests to finish before continuing.

### Entry and editing rules

- Type digits, `.`, `+`, `-`, `*`, `/`, `^`, `(`, `)`, `%`, `r` (square root) or `s` (change sign). **±** toggles the current sign. Unrecognized keys and modified shortcuts are ignored. Uncheck **Shortcuts** to disable single-character shortcuts.
- Tab and Shift+Tab move between controls. Enter or Space activates a focused button. Enter after pointer input or `=` evaluates. Long displays can be focused and scrolled.
- Leading zeros collapse, a leading point becomes `0.`, and a second point is ignored. A trailing point is allowed. A typed or pasted entry accepts up to 100 digits. Paste replaces the current entry with one signed or unsigned decimal number. Pasted expressions, exponents and invalid characters are rejected without losing the entry.
- An operator before another number replaces the previous operator, except that minus starts a negative operand. Thus `2+*3` becomes `2*3`, and `2--3` means `2-(-3)`. Write multiplication explicitly between groups.
- Empty or repeated equals is a no-op. Missing operands, unmatched groups and invalid arithmetic show errors. Backspace removes one character, or the entire current group or result. Delete clears the current operand. Neither turns a missing operand into zero. **AC** or Escape clears the expression and error.
- A digit following a result starts a new entry. An operator reuses the full answer. Raising a previously computed negative answer to a power groups that answer as the base. While a request is pending, input is locked for up to eight seconds. Errors retain the expression for correction or retry.

## Decimal precision and limits

Go reads JSON number tokens directly into arbitrary-precision base-10 decimals using `cockroachdb/apd`. Addition, subtraction, multiplication and percentage are exact within the resource limits. Division, square root and power use a 50-significant-digit context with round-to-nearest, ties-to-even. Rounding happens at each such operation. For example, `1/3` gives 50 threes after the point and multiplying that result by 3 gives 50 nines. Fractional powers are numerical approximations. Negative bases require integer exponents. `0^0` is 1 and raising zero to a negative exponent is invalid.

The service emits unquoted JSON numbers. React uses `lossless-json` to read and write the original digits, including scientific notation. Other clients should also use a decimal-aware decoder. A conventional JavaScript JSON decoder can round long numbers before the caller sees them.

- Nonzero inputs and intermediate results are limited to 1,024 significant digits after trimming trailing zeros and a scientific exponent from −500 through 500. Larger or smaller results return an error instead of infinity or silent underflow.
- Power exponents have absolute value at most 10,000. Expressions allow up to 128 operand, group, function and unary parsing steps combined. The UI limits expression editing to 3,000 characters and the API limits request bodies to 4,096 bytes.
- These bounds keep work predictable. The calculator supports real numbers only and does not promise symbolic exactness for roots or recurring fractions.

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

Alternatively, send just an `expression` string to the same endpoint. The backend accepts decimal literals, optional scientific notation, whitespace, the five binary operators, unary minus, parentheses, `sqrt(...)` and `percent(...)`. Use ASCII `*` and `/` for multiplication and division. The parser does not execute code, allow variables or support implicit multiplication. A numeric `power` request with `a: -2` passes a signed base directly, equivalent to `(-2)^b`.

**Grouped calculation, HTTP 200**

```sh
curl -i http://127.0.0.1:8080/api/calculate \
  -H 'Content-Type: application/json' \
  -d '{"expression":"(0.1 + 0.2) * 10 + 2^3^2"}'
```

```json
{"result":515}
```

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
| 400 | Invalid expression, mixed request forms, invalid JSON, unknown or missing operation, missing or invalid operands, or a second number on a unary operation |
| 404 | Unknown API path |
| 405 | Wrong method for the calculation endpoint. The `Allow` header specifies POST |
| 413 | Request body exceeds 4096 bytes |
| 415 | Missing or incorrect content type |
| 422 | Division by zero, negative square root, non-real power, zero to a negative exponent, or numerical limit exceeded |

## Tests and coverage

Run each block from the repository root. The unit tests run independently of live services. See the [QA report](reports/QA.md) for the verified results and limitations.

**Go** uses table-driven tests with `testing` and `net/http/httptest`. Cross-package coverage includes arithmetic code exercised through the handler.

```sh
cd backend
go mod download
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
npm run lint
npm exec -- tsc --noEmit --noUnusedLocals --noUnusedParameters
npm run build
npm test
npm run coverage
```

Run `npm run lint` independently in `frontend/` for ESLint checks on TypeScript and React hooks. Warnings fail the command. The [backend report](reports/backend.txt) and [frontend report](reports/frontend.txt) are regenerated by these commands. Open `backend/coverage.html` or `frontend/coverage/index.html` locally for line-level details. The React entry point and tests are excluded from frontend coverage.

### Browser integration

The optional [smoke test](scripts/smoke.cjs) uses Node's test runner and Playwright with Chromium. The following commands install browser tooling in a temporary directory outside the app. Use Node.js 24 and a POSIX shell with Docker running.

```sh
npm ci --prefix frontend
docker compose config -q
docker compose up --build -d
docker compose ps
tools_dir="$(mktemp -d)"
npm install --prefix "$tools_dir" --no-audit --no-fund playwright@1.58.2
"$tools_dir/node_modules/.bin/playwright" install chromium
NODE_PATH="$tools_dir/node_modules" node --test scripts/smoke.cjs
```

The tests exercise the deployed UI, Nginx and Go at 1440 × 900 and with touch emulation at 768 × 1024, 390 × 844, 375 × 667 and 320 × 568. They run axe-core with WCAG A and AA tags through 2.2 on initial, error, result and long-number screens. They compare each operation's request, response and display, check keyboard and touch input, and retry after errors. A simulated HTTP 400 and an aborted request cover long messages and connection loss. Arithmetic and domain errors use the real service.

For a manual check, open the browser's Network panel and try the seven examples above. Each operation should send a POST to `/api/calculate`. Try `1 ÷ 0 =`, then type `2 =` to confirm recovery to `0.5`. Stop the stack with `docker compose down` when finished.

## Accessibility and manual checks

The calculator uses native buttons, an output with an implicit polite status region and an alert for errors. Automated checks cover focus order and visibility, 44 × 44 CSS pixel keypad targets, spacing, page overflow and selected [WCAG 2.2](https://www.w3.org/TR/WCAG22/) rules. Browser emulation and automated scans cannot establish full conformance. Record the OS, device, browser and assistive technology versions when performing the checks below.

### Real-device checklist (pending)

Use Safari on an iPhone and Chrome on an Android phone. For physical devices, use a trusted development connection such as USB port forwarding to the local frontend. Compose binds to the development computer's loopback interface.

- [ ] Test both orientations, zoom and enlarged text. Confirm the page has no sideways scrolling, controls remain reachable and focus stays visible.
- [ ] Tap every keypad row, including parentheses and adjacent function keys. Try `(2+3)*4`, `0.1+0.2`, `1/3` and a long operand. Confirm full digits can be read by scrolling.
- [ ] Try `8/0`, correct the denominator, clear, and try a negative square root. Check error visibility and layout stability. Disconnect/reconnect and retry.

### Screen reader checklist (pending)

Use VoiceOver with Safari on iOS or macOS and NVDA with Firefox or Chrome on Windows. Disable character shortcuts when using screen reader navigation commands.

- [ ] Navigate by heading, keypad group and button. Confirm names for power, square root, parentheses, sign, Backspace, AC and equals. Activate each with the platform's standard command.
- [ ] Test forward and reverse keyboard navigation, Enter and Space. Verify visible focus, no keyboard traps, scrollable long values and focus recovery after a request.
- [ ] Calculate `2+3*4` and listen for 14. Trigger division by zero and check that the error is announced. Correct it, retry and confirm the new result replaces the error.

## Continuous integration

[GitHub Actions](.github/workflows/ci.yml) runs independent jobs on pushes and pull requests. Frontend steps install the lockfile, lint, test and build. Go steps download modules, vet, test and build. Setup actions cache dependencies using the npm lockfile and Go checksums. Any failed required command fails its job. The workflow has read-only repository permissions and no deployment or custom secrets. The Docker browser suite is a separate local check.

## Design and assumptions

- One endpoint accepts either a single operation or an expression. Both use the same Go arithmetic and error handling. Pointer fields distinguish zero from missing inputs.
- React edits tokens and submits expressions without implementing operator precedence or evaluating arithmetic. Vite and Nginx proxy the same relative API path.
- Multi-stage images ship static assets in Nginx and a standalone Go binary running as a non-root user. Compose exposes the backend directly for API testing.

## Repository layout

```text
backend/
  main.go                 HTTP server
  internal/api/           JSON handler, validation and API tests
  internal/calculator/    Decimal arithmetic, expression parser and tests
  go.mod, go.sum, Dockerfile
frontend/
  src/
    Calculator.tsx        Display, buttons and keyboard controls
    input.ts              Token editing and paste validation
    useCalculator.ts      State and calculation requests
    api.ts                Typed REST client
    Calculator.test.tsx   User interaction and recovery tests
    api.test.ts           REST client contract tests
    main.tsx, styles.css  Application entry point and responsive layout
  index.html, vite.config.ts, tsconfig.json, eslint.config.js
  package.json, package-lock.json
  Dockerfile, nginx.conf
.github/workflows/ci.yml  Push and pull request checks
compose.yaml              Local two-service deployment
scripts/smoke.cjs         Optional Chromium integration checks
reports/                  Coverage summaries and QA results
PROMPTS.md                Implementation and testing prompts
```
