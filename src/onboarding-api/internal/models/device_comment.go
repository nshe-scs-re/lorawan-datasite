package models
import "time"

type DeviceComment struct {
    DeviceCommentID int
    DeviceID        int
    DateTime        time.Time
    Comment         string
}