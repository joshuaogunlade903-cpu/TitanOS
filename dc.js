import osmp from "./osmp.js"

function EmptyFunc(){}
const ASDEC = new TextDecoder("utf-16le");

const as=Object.freeze({
    str(app,ptr){
        if (!ptr) return null;
        const buf = app.Exports.memory.buffer;                 // fresh every call
        const bytes = new DataView(buf).getUint32(ptr - 4, true); // rtSize header
        return ASDEC.decode(new Uint8Array(buf, ptr, bytes));
    }
})

const dc = {
    Active: new Map(),
    Permissions: new Map(),
    InvPerm: new Map(),
    AS: new Map(),
    C: new Map(),
    addDriver(name,str,perm,as,c){
        const driver = (new Function(str))()
        this.Active.set(name,driver)
        this.Permissions.set(name,perm)
        this.InvPerm.set(perm,name)
        if(as){
            this.AS.set(name,as)
        }
        if(c){
            this.C.set(name,c)
        }
    },
    initDriver(name,ctx){
        if(this.Active.has(name)){
            ctx["osmp"] = osmp
            this.Active.get(name)?.Init(ctx)
        }
    },
    CreateInstance(name,appc){
        const app_mem = ()=> ({
            alloc: (size=64,id=1)=>{
                const ptr = appc.value.Exports.__pin(appc.value.Exports.__new(size,id))
                return ptr
            },
            dealloc: appc.value.Exports.__unpin,
            u8(ptr,size){
                return new Uint8Array(appc.value.Exports.memory.buffer,ptr,size)
            },
            u16(ptr,size){
                return new Uint16Array(appc.value.Exports.memory.buffer,ptr,size)
            },
            u32(ptr,size){
                return new Uint32Array(appc.value.Exports.memory.buffer,ptr,size)
            },
            i8(ptr,size){
                return new Int8Array(appc.value.Exports.memory.buffer,ptr,size)
            },
            i16(ptr,size){
                return new Int16Array(appc.value.Exports.memory.buffer,ptr,size)
            },
            i32(ptr,size){
                return new Int32Array(appc.value.Exports.memory.buffer,ptr,size)
            },
            f32(ptr,size){
                return new Float32Array(appc.value.Exports.memory.buffer,ptr,size)
            }
        })

        return this.Active.get(name)?.NewInstance({appc,app_mem,as,osmp})
    }
}

export default dc