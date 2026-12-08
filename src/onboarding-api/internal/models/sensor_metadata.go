package models

type SensorMetadata struct {
    SensorMetadataID  int
    SensorTypeID      int
    Name              string
    DevEUI            string
    DevAddress        string
    JoinEUI          *string
    NWSKey            string
    AppSKey           string
    OTAAAppKey        string
    ATPin             string
    OTAPin            string
    SerialNo          string
}