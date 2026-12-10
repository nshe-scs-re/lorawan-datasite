import { SensorInformation } from "../../sensor_information/models/SensorInformation";
import { SensorComment } from "../../sensor_information/models/SensorComment";
import { ProjectHistory } from "../../sensor_information/models/ProjectHistory";
import { Data } from "../../data/models/Data";

// Sensors are connected while a transmission was received within the past 24 hours.
export const MAX_TIME_SINCE_DATA_MS = 24 * 60 * 60 * 1000;

export class MapSensor extends SensorInformation{
    connectionStatus:boolean = true;
    sensorData:Data[];
    // Kind of data reported (soil_moisture / air_temperature / tilt). deviceType is the broad classification.
    dataType:string | null;

    constructor(devEUI: string, devName: string, deviceType: string, comments: SensorComment[], closeUpAssetId:number, contextAssetId:number, history: ProjectHistory,
                sensorData: Data[], dataType: string | null = null){
        super(devEUI, devName, deviceType, comments, closeUpAssetId, contextAssetId, history);
        this.sensorData = sensorData;
        this.dataType = dataType;
    }

    // Falls back to the latest reading's type when no data type was given
    getDataType():string | null{
        return this.dataType ?? this.sensorData.at(-1)?.getDataType() ?? null;
    }

    setDataType(newDataType:string | null){
        this.dataType = newDataType;
    }

    getConnectionStatus():boolean{
        const latestData = this.sensorData.at(-1);

        if(!latestData){
            // No sensor data retrieved, assume it is offline
            this.connectionStatus = false;
            return false;
        }

        this.connectionStatus =
            new Date().getTime() - latestData.getGatewayTime().getTime() <= MAX_TIME_SINCE_DATA_MS;

        return this.connectionStatus;
    }

    getSensorData():Data[]{
        return this.sensorData;
    }

    getSensorDataAt(index:number):Data{
        return this.sensorData[index];
    }
    
    getSensorLocation():[number, number]{
        return this.projectHistory.getDeploymentCoords();
    }

    setSensorData(newDataSet:Data[]){
        this.sensorData = newDataSet;
    }
}