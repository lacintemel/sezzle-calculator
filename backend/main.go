package main

import (
	"log"
	"net/http"
	"time"

	"calculator/internal/api"
)

func main() {
	server := &http.Server{
		Addr:         ":8080",
		Handler:      http.HandlerFunc(api.Handler),
		ReadTimeout:  5 * time.Second,
		WriteTimeout: 10 * time.Second,
		IdleTimeout:  60 * time.Second,
	}
	log.Printf("Listening on %s", server.Addr)
	log.Fatal(server.ListenAndServe())
}
