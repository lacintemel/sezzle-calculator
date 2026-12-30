package api

import (
	"encoding/json"
	"errors"
	"io"
	"mime"
	"net/http"

	"calculator/internal/calculator"
)

func writeJSON(w http.ResponseWriter, status int, body any) {
	w.Header().Set("Content-Type", "application/json")
	w.WriteHeader(status)
	json.NewEncoder(w).Encode(body)
}

func fail(w http.ResponseWriter, status int, message string) {
	writeJSON(w, status, map[string]string{"error": message})
}

func Handler(w http.ResponseWriter, r *http.Request) {
	if r.URL.Path != "/api/calculate" {
		fail(w, http.StatusNotFound, "Endpoint not found.")
		return
	}
	if r.Method != http.MethodPost {
		w.Header().Set("Allow", http.MethodPost)
		fail(w, http.StatusMethodNotAllowed, "Use POST.")
		return
	}
	if mediaType, _, _ := mime.ParseMediaType(r.Header.Get("Content-Type")); mediaType != "application/json" {
		fail(w, http.StatusUnsupportedMediaType, "Send application/json.")
		return
	}

	body, err := io.ReadAll(http.MaxBytesReader(w, r.Body, 4096))
	if err != nil {
		var tooLarge *http.MaxBytesError
		if errors.As(err, &tooLarge) {
			fail(w, http.StatusRequestEntityTooLarge, "Request exceeds 4096 bytes.")
		} else {
			fail(w, http.StatusBadRequest, "Cannot read request.")
		}
		return
	}
	var req request
	if err := json.Unmarshal(body, &req); err != nil {
		fail(w, http.StatusBadRequest, "Send a valid expression or an operation with numeric operands.")
		return
	}
	if err := req.validate(); err != nil {
		fail(w, http.StatusBadRequest, err.Error())
		return
	}
	result, err := req.evaluate()
	if err != nil {
		status := http.StatusUnprocessableEntity
		if errors.Is(err, calculator.ErrSyntax) || errors.Is(err, calculator.ErrNumber) {
			status = http.StatusBadRequest
		}
		fail(w, status, err.Error())
		return
	}
	writeJSON(w, http.StatusOK, map[string]json.Number{"result": json.Number(calculator.Format(result))})
}
