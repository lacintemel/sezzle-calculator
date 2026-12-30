package api

import (
	"encoding/json"
	"net/http/httptest"
	"strings"
	"testing"
)

func TestHandler(t *testing.T) {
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
		{"divide by zero", `{"operation":"divide","a":2,"b":0}`, 422, "Cannot divide by zero."},
		{"negative root", `{"operation":"sqrt","a":-1}`, 422, "Cannot take the square root of a negative number."},
		{"overflow", `{"operation":"power","a":10,"b":400}`, 422, "The result is too large."},
		{"oversize", strings.Repeat(" ", 4097), 413, "Request exceeds 4096 bytes."},
		{"empty", "", 400, ""},
		{"trailing data", `{"operation":"sqrt","a":9} {}`, 400, ""},
		{"invalid JSON", `{"operation":"sqrt","a":NaN}`, 400, ""},
		{"string", `{"operation":"sqrt","a":"4"}`, 400, ""},
		{"out of range", `{"operation":"sqrt","a":1e900}`, 400, ""},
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
			if w.Code != tc.status || w.Header().Get("Content-Type") != "application/json" {
				t.Fatalf("got %d %v %s", w.Code, w.Header(), w.Body)
			}
			if tc.status == 200 {
				if got := strings.TrimSpace(w.Body.String()); got != tc.expected {
					t.Errorf("got %s, want %s", got, tc.expected)
				}
				return
			}
			var response struct{ Error string }
			if err := json.Unmarshal(w.Body.Bytes(), &response); err != nil || response.Error == "" || (tc.expected != "" && response.Error != tc.expected) {
				t.Errorf("unexpected error response: %s", w.Body)
			}
		})
	}
}

func TestRouting(t *testing.T) {
	for _, tc := range []struct {
		method, path string
		status       int
	}{
		{"GET", "/api/calculate", 405},
		{"POST", "/api/unknown", 404},
		{"POST", "/api/calculate", 415},
	} {
		r := httptest.NewRequest(tc.method, tc.path, nil)
		w := httptest.NewRecorder()
		Handler(w, r)
		if w.Code != tc.status || !json.Valid(w.Body.Bytes()) {
			t.Errorf("%s %s: got %d %s", tc.method, tc.path, w.Code, w.Body)
		}
		if tc.status == 405 && w.Header().Get("Allow") != "POST" {
			t.Error("expected Allow: POST")
		}
	}
}
