import { Data } from "./Data";

export class AirTempData extends Data{
    sensorInt:number;
    tempC:number;
    override hexColor:string = "#FFD580";
    override dataType:string = "air_temperature";

    constructor(gatewayTime:Date, sensorInt:number, tempC:number){
        super(gatewayTime);
        this.sensorInt = sensorInt;
        this.tempC = tempC;
    }

    getSensorInt():number{
        return this.sensorInt;
    }

    getTempC():number{
        return this.tempC;
    }

    getMeasurements(): Record<string, number> {
        return{
            sensorInt: this.sensorInt,
            tempc: this.tempC,
        };
    }

    setSensorInt(newSensorInt:number){
        this.sensorInt = newSensorInt;
    }

    setTempC(newTempC:number){
        this.tempC = newTempC;
    }
}