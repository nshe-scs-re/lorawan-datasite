package main

import (
    "log"
    "net/http"

    "onboarding-api/internal/handlers"
)

func main() {
    mux := http.NewServeMux()

    // Submit a new onboarding request.
    mux.HandleFunc("POST /api/onboarding/requests", handlers.SubmitRequest)

    log.Println("Onboarding API running on port 8081")

    log.Fatal(http.ListenAndServe(":8081", mux))
}