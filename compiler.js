import asc from "./libs/asc/asc.js"
import { App } from "./app.js"


export async function CompileASToWASM(source,options){
    const ret = await asc.compileString(source,{
        optimizeLevel: options.optimizeLevel || 3,
        runtime: options.runtime || "stub"
    })
    return ret
}

export const RULES=Enum([
    "Entry","Name","Version","Length"
])
export const M_POS=Object.freeze({
    sign: 0,
    entry: 4,
    name: 8,
    version: 12
})

const ASDEC = new TextDecoder("utf-16le");

export const AppCompiler={
    createRules(entry="main.ts",name="Undefined",version="0.0.1"){
        const f = entry.length+name.length+version.length
        return [entry,name,version,f]
    },
    getManifestRules(text){
        const file = JSON.parse(text)
        const rules = this.createRules(file.Entry,file.Name,file.Version)
        return rules
    },
    compileRules(Rules){
        const stub = 16
        const last = Rules[RULES.Length]
        const buf = new ArrayBuffer(stub+last+3)
        const dv = new DataView(buf)
        const u8 = new Uint8Array(buf)
        const pos = 16
        const pos_2 = 16+Rules[0].length
        const pos_3 = pos_2+Rules[1].length
        const end_pos = pos_3+Rules[2].length
        dv.setUint32(0,0xf1f2f3,true)
        dv.setUint32(4,16,true)
        dv.setUint32(8,pos_2,true)
        dv.setUint32(12,pos_3,true)
        dv.setUint32(16,end_pos,true)
        const n = new TextEncoder().encode(Rules[0])
        const n2 = new TextEncoder().encode(Rules[1])
        const n3 = new TextEncoder().encode(Rules[2])
        u8.set(n,pos)
        u8.set(n2,pos_2)
        u8.set(n3,pos_3)
        return buf
    },
    async compileASMain(name,files){
        const out = new Map()
        const stdout = asc.createMemoryStream()
        const stderr = asc.createMemoryStream()
        
        const { error } = await asc.main(
            [name,"-o","main.wasm", "--optimize","--exportRuntime",'--exportTable'],
            {
                stdout,stderr,
                readFile:(name)=>files.get(name)??null,
                writeFile: (name, data)=>{
                    out.set(name,data)
                },
                listFiles:(dir)=>[...files.keys()].filter((f)=>f.startsWith(dir)).map((f)=>f.slice(dir.length))
            }
        )
        if(error) return {type:"Error",msg:stderr.toString()}
        const wasm = out.get("main.wasm")
        return wasm
    },
    async createApp(d,env,Starter){
        const mod = await WebAssembly.compile(d)
        const app = new App()
        app.Module = mod;
        app.Exports = (await WebAssembly.instantiate(mod,env)).exports;
        app.Runner = Starter
        app.CreatedBy = Starter
        return app
    },
    ConvertASString(app,ptr){
        if (!ptr) return null;
        const buf = app.Exports.memory.buffer;                 // fresh every call
        const bytes = new DataView(buf).getUint32(ptr - 4, true); // rtSize header
        return ASDEC.decode(new Uint8Array(buf, ptr, bytes));
    }
}

/**
 * @typedef _CompileErrors
 * @property {number} NoManifest
 * @property {number} InvalidManifest
 * @property {number} IncompleteManifest
 * @property {number} InAccurateManifest
 * @property {number} NoStartupFile
 * @property {number} NoIcon
 * @property {number} Success
 */
/** @type {_CompileErrors} */
export const CompileErrors=Enum([
    "NoManifest",
    "InvalidManifest",
    "IncompleteManifest",
    "InAccurateManifest",
    "NoStartupFile",
    "NoIcon",
    "Success"
])


// const rules = AppCompiler.getManifestRules(JSON.stringify({
//     Name:"Try",
//     Entry:"main.ts",
//     Version: "0.0.2"
// }))
// const bytes = AppCompiler.compileRules(rules)
// console.log(bytes)
// const dv = new DataView(bytes)
// const u8 = new Uint8Array(bytes)
// const sig = dv.getUint32(M_POS.sign,true)
// const strpos = dv.getUint32(M_POS.name,true)
// const strpos2 = dv.getUint32(M_POS.version,true)
// console.log(strpos,strpos2)
// const str = new TextDecoder().decode(u8.subarray(strpos,strpos2))



// APP TEST
// const a = (async()=>{
//     const cf = await AppCompiler.compileASMain("run.ts",new Map([
//         ["run.ts",`
// @external("env","log")
// declare function log(msg: string): void;

// export function main(): void{
//     log("Hello")
// }
// `]
//     ]))
//     const app = await AppCompiler.createApp(cf,{
//         env: {
//             log(msg){
//                 console.log(AppCompiler.ConvertASString(app,msg))
//             },
//             abort(msg,file,line,col){
//                 console.error("abort",line,col)
//             }
//         }
//     })
//     console.log(app)
//     app.run()
// })
// a()
