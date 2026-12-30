package api

import (
	"encoding/json"
	"io"
	"net/http/httptest"
	"strings"
	"testing"
	"testing/iotest"
)

func TestHandler(t *testing.T) {
	const valid = `{"operation":"sqrt","a":9}`
	tests := []struct {
		name, body string
		status     int
		expected   string
	}{
		{"add", `{"operation":"add","a":0,"b":3}`, 200, `{"result":3}`},
		{"subtract", `{"operation":"subtract","a":1,"b":1}`, 200, `{"result":0}`},
		{"multiply", `{"operation":"multiply","a":-2,"b":1.5}`, 200, `{"result":-3}`},
		{"divide", `{"operation":"divide","a":7,"b":2}`, 200, `{"result":3.5}`},
		{"power", `{"operation":"power","a":2,"b":3}`, 200, `{"result":8}`},
		{"sqrt", `{"operation":"sqrt","a":9}`, 200, `{"result":3}`},
		{"percent", `{"operation":"percent","a":25}`, 200, `{"result":0.25}`},
		{"at size limit", valid + strings.Repeat(" ", 4096-len(valid)), 200, `{"result":3}`},
		{"null optional operand", `{"operation":"sqrt","a":0,"b":null}`, 200, `{"result":0}`},
		{"decimal percent", `{"operation":"percent","a":-12.5}`, 200, `{"result":-0.125}`},
		{"zero exponent", `{"operation":"power","a":0,"b":0}`, 200, `{"result":1}`},
		{"tiny product", `{"operation":"multiply","a":1e-300,"b":1e-100}`, 200, `{"result":1e-400}`},
		{"zero over zero", `{"operation":"divide","a":0,"b":0}`, 422, "Cannot divide by zero."},
		{"non-real power", `{"operation":"power","a":-1,"b":0.5}`, 422, "The result is not a real number."},
		{"negative exponent of zero", `{"operation":"power","a":0,"b":-1}`, 422, "Zero cannot have a negative exponent."},
		{"divide by zero", `{"operation":"divide","a":2,"b":0}`, 422, "Cannot divide by zero."},
		{"negative root", `{"operation":"sqrt","a":-1}`, 422, "Cannot take the square root of a negative number."},
		{"large power", `{"operation":"power","a":10,"b":400}`, 200, `{"result":1e+400}`},
		{"overflow", `{"operation":"power","a":10,"b":501}`, 422, "The result is outside the supported range."},
		{"underflow", `{"operation":"power","a":10,"b":-501}`, 422, "The result is outside the supported range."},
		{"precise sum", `{"operation":"add","a":0.1,"b":0.2}`, 200, `{"result":0.3}`},
		{"large decimal", `{"operation":"add","a":9007199254740993.000001,"b":0.000002}`, 200, `{"result":9007199254740993.000003}`},
		{"precedence", `{"expression":"2 + 3 * 4"}`, 200, `{"result":14}`},
		{"grouped", `{"expression":"(2 + 3) * 4"}`, 200, `{"result":20}`},
		{"decimal expression", `{"expression":"0.3-0.1"}`, 200, `{"result":0.2}`},
		{"repeating", `{"expression":"1/3"}`, 200, `{"result":0.33333333333333333333333333333333333333333333333333}`},
		{"invalid expression", `{"expression":"(3+2"}`, 400, ""},
		{"numeric expression", `{"expression":23}`, 400, ""},
		{"mixed modes", `{"operation":"sqrt","expression":"4","a":4}`, 400, ""},
		{"expression domain", `{"expression":"1/(2-2)"}`, 422, "Cannot divide by zero."},
		{"oversize", strings.Repeat(" ", 4097), 413, "Request exceeds 4096 bytes."},
		{"empty", "", 400, ""},
		{"trailing data", `{"operation":"sqrt","a":9} {}`, 400, ""},
		{"invalid JSON", `{"operation":"sqrt","a":NaN}`, 400, ""},
		{"string", `{"operation":"sqrt","a":"4"}`, 400, ""},
		{"out of range", `{"operation":"sqrt","a":1e900}`, 400, ""},
		{"array body", `[]`, 400, ""},
		{"truncated", `{"operation":"sqrt","a":`, 400, ""},
		{"object operand", `{"operation":"sqrt","a":{}}`, 400, ""},
		{"boolean operand", `{"operation":"add","a":1,"b":false}`, 400, ""},
		{"numeric operation", `{"operation":1,"a":1}`, 400, ""},
		{"null body", `null`, 400, "Provide an operation."},
		{"null operation", `{"operation":null,"a":1}`, 400, "Provide an operation."},
		{"null a", `{"operation":"sqrt","a":null}`, 400, "Provide a number for a."},
		{"wrong case", `{"operation":"ADD","a":1,"b":2}`, 400, "Unknown operation."},
		{"missing operation", `{"a":4}`, 400, "Provide an operation."},
		{"unknown operation", `{"operation":"sin","a":5}`, 400, "Unknown operation."},
		{"missing a", `{"operation":"sqrt"}`, 400, "Provide a number for a."},
		{"missing b", `{"operation":"add","a":5}`, 400, "Provide a number for b."},
		{"null b", `{"operation":"add","a":5,"b":null}`, 400, "Provide a number for b."},
		{"extra operand", `{"operation":"percent","a":5,"b":1}`, 400, "This operation only takes a."},
	}
	for _, tc := range tests {
		t.Run(tc.name, func(t *testing.T) {
			r := httptest.NewRequest("POST", "/api/calculate", strings.NewReader(tc.body))
			r.Header.Set("Content-Type", "application/json; charset=utf-8")
			w := httptest.NewRecorder()
			Handler(w, r)
			checkResponse(t, w, tc.status, tc.expected)
		})
	}
}

func checkResponse(t *testing.T, w *httptest.ResponseRecorder, status int, expected string) {
	t.Helper()
	if w.Code != status || w.Header().Get("Content-Type") != "application/json" {
		t.Fatalf("got %d %v %s, want %d JSON", w.Code, w.Header(), w.Body, status)
	}
	if status == 200 {
		if got := strings.TrimSpace(w.Body.String()); got != expected {
			t.Errorf("got %s, want %s", got, expected)
		}
		return
	}
	var response map[string]string
	if err := json.Unmarshal(w.Body.Bytes(), &response); err != nil || len(response) != 1 {
		t.Fatalf("expected a single JSON error field, got %s", w.Body)
	}
	if message := response["error"]; strings.TrimSpace(message) == "" || (expected != "" && message != expected) {
		t.Errorf("unexpected error response: %s", w.Body)
	}
}

func TestRouting(t *testing.T) {
	for _, tc := range []struct {
		method, path, contentType string
		status                    int
	}{
		{"GET", "/api/calculate", "", 405},
		{"PUT", "/api/calculate", "application/json", 405},
		{"DELETE", "/api/calculate", "", 405},
		{"OPTIONS", "/api/calculate", "", 405},
		{"POST", "/api/unknown", "", 404},
		{"POST", "/api/calculate", "", 415},
		{"POST", "/api/calculate", "text/plain", 415},
	} {
		t.Run(tc.method+" "+tc.path+" "+tc.contentType, func(t *testing.T) {
			r := httptest.NewRequest(tc.method, tc.path, nil)
			if tc.contentType != "" {
				r.Header.Set("Content-Type", tc.contentType)
			}
			w := httptest.NewRecorder()
			Handler(w, r)
			checkResponse(t, w, tc.status, "")
			if tc.status == 405 && w.Header().Get("Allow") != "POST" {
				t.Error("expected Allow: POST")
			}
		})
	}
}

func TestInterruptedRequest(t *testing.T) {
	r := httptest.NewRequest("POST", "/api/calculate", iotest.ErrReader(io.ErrUnexpectedEOF))
	r.Header.Set("Content-Type", "application/json")
	w := httptest.NewRecorder()
	Handler(w, r)
	checkResponse(t, w, 400, "Cannot read request.")
}
