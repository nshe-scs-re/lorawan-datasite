package handlers

import (
    "encoding/json"
    "net/http"

    "onboarding-api/internal/requests"
    "onboarding-api/internal/services"
)

// Submit a new onboarding request.
func SubmitRequest(w http.ResponseWriter, r *http.Request) {

    // Decode incoming JSON.
    var req requests.OnboardingRequest

    err := json.NewDecoder(r.Body).Decode(&req)
    if err != nil {
        writeJSONError(w, http.StatusBadRequest, "Invalid JSON payload")
        return
    }

    // Convert request into database models.
    _, _, _, _, _, err = services.ProcessOnboardingRequest(req)
    if err != nil {
        writeJSONError(w, http.StatusBadRequest, "Unable to process onboarding request")
        return
    }

    // Return a temporary response.
    // The actual request ID will come from the database later.
    w.Header().Set("Content-Type", "application/json")
    w.WriteHeader(http.StatusCreated)

    json.NewEncoder(w).Encode(map[string]int{
        "request_id": 1,
    })
}

// Helper function for returning JSON errors.
func writeJSONError(w http.ResponseWriter, status int, message string) {
    w.Header().Set("Content-Type", "application/json")
    w.WriteHeader(status)

    json.NewEncoder(w).Encode(map[string]string{
        "error": message,
    })
}