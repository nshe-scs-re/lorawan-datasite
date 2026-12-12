package services

import (
    "onboarding-api/internal/models"
    "onboarding-api/internal/requests"
)

func ProcessOnboardingRequest(req requests.OnboardingRequest) (
    models.Device,
    models.DeviceImage,
    []models.DeviceComment,
    models.ProjectHistory,
    models.SensorMetadata,
    error,
) {

    // 1. Create Device model
    device := models.Device{
        DeviceType: req.DeviceType,
        IsActive:   false,
        IsPublic:   false,
    }

    // 2. Create SensorMetadata model
    sensor := models.SensorMetadata{
        DevEUI:     req.DevEUI,
        DevAddress: req.DevAddr,
        JoinEUI:    req.JoinEUI,
        NWSKey:     req.DevNwsKey,
        AppSKey:    req.DevAppsKey,
        OTAAAppKey: req.AppKey,
        ATPin:      req.ATPin,
        OTAPin:     req.OTAPin,
        SerialNo:   req.SerialNo,
    }

    // 3. Create ProjectHistory model
    projectHistory := models.ProjectHistory{
        DeviceName:       req.DevName,
        ContactFirstName: req.ContactFName,
        ContactLastName:  req.ContactLName,
        Email:            req.Email,
        DeploymentDate:   req.DeploymentDate,
        Latitude:         req.Latitude,
        Longitude:        req.Longitude,
    }

    // 4. Convert incoming comments into DeviceComment models
    comments := make([]models.DeviceComment, 0, len(req.Comments))

    for _, comment := range req.Comments {
        comments = append(comments, models.DeviceComment{
            DateTime: comment.PostedDate,
            Comment:  comment.Comment,
        })
    }

    // 5. Return the populated models
    return device, models.DeviceImage{}, comments, projectHistory, sensor, nil
}