package models
import "time"

type ProjectHistory struct {
    ProjectHistoryID int
    DeviceID         int
    ProjectID        int
    ContactFirstName string
    ContactLastName  string
    Email            string
    DeploymentDate   time.Time
    RemovalDate      *time.Time
    Latitude         float64
    Longitude        float64
}