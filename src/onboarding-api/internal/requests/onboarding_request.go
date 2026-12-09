// Defines the structure of the incoming JSON payload

package requests
import "time"

type OnboardingRequest struct {
    ContactFName       		string    `json:"contactFName"`
    ContactLName       		string    `json:"contactLName"`
    Email              		string    `json:"email"`
    DevEUI              	string    `json:"devEUI"`
    DevAddr             	string    `json:"devAddr"`
    JoinEUI                 string    `json:"joinEUI"`
    DevNwsKey           	string    `json:"devNwsKey"`
    DevAppsKey          	string    `json:"devAppsKey"`
    AppKey              	string    `json:"appKey"`
    ATPin               	string    `json:"atPin"`
    OTAPin              	string    `json:"otaPin"`
    SerialNo            	string    `json:"serialNo"`
    DevName             	string    `json:"devName"`
    DeviceType          	string    `json:"deviceType"`
    DevMake             	string    `json:"devMake"`
    DevModel            	string    `json:"devModel"`
    ProjectAssociation  	string    `json:"projectAssociation"`
    Longitude           	float64   `json:"longitude"`
    Latitude            	float64   `json:"latitude"`
    ImageCloseUpAssetID 	int       `json:"imageCloseUpAssetId"`
    ImageContextAssetID 	int       `json:"imageContextAssetId"`
    DeploymentDate      	time.Time `json:"deploymentDate"`
    Comments            	[]Comment `json:"comments"`
}

type Comment struct {
    PostedDate time.Time `json:"postedDate"`
    Comment    string    `json:"comment"`
}