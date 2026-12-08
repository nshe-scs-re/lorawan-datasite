package models
import "time"

type DeviceImage struct {
    DeviceImageID int
    DeviceID      int
    DateTime      time.Time
    ImageType     string
    ImagePath     string
}