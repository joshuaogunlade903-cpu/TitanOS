const UUIDS = new Set()
const UUID_CHOICES = '1234567890abcdelvc'.split("")


export default{
    AppHandle: null,
    AppInfo: null,
    AppIcon: null,
    fs: null,
    RunningProcesses: new Map(),
    StartAppProcess(){},
    RandomFloatRange(min,max){
        return (Math.random()*(max-min))+min
    },
    RandomIntRange(min,max){
        return Math.floor((Math.random()*(max-min))+min)
    },
    RUUIDChoice(){
        return UUID_CHOICES[this.RandomIntRange(0,UUID_CHOICES.length-1)]
    },
    GenerateUUID(size=16,dash=false){
        let str = ""
        for(let i = 0; i < size; i++){
            str+=this.RUUIDChoice()
            if(dash && i%4 === 0){
                str+="-"
            }
        }
        if(UUIDS.has(str)){
            str = this.GenerateUUID(size,dash)
        }
        UUIDS.add(str)
        return str
    }
}