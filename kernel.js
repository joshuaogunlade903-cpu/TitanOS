
globalThis.Enum=function(a){
    let obj = {}
    for(let i = 0; i < a.length; i++){
        obj[a[i]]=i
    }
    return Object.freeze(obj)
}
const kernel=({
    BaseDirectory: null,
    async init(name){
        kernel.BaseDirectory = await navigator.storage.getDirectory()

        Object.freeze(kernel)
    },
    /**
     * @typedef FileSystem
     * @property {async function(string,string): null|undefined} - mkfile
     * @property {async function(string,string): null|undefined} - mkdir
     */
    /**
     * 
     * @param {FileSystemDirectoryHandle} dir 
     * @param {string} perm 
     * @returns { FileSystem }
     */
    fs(dir,perm="rw"){
        return {
            home: dir,
            async mkfile(path,filename){
                if(perm.includes("w")){
                    const dir = await this.getDir(path)
                    if(dir)return await dir.getFileHandle(filename,{create:true})
                    else null
                }else return null
            },
            async mkdir(path,filename){
                const dir = await this.getDir(path)
                if(dir){
                    const file = await dir.getDirectoryHandle(filename,{create:true})
                    return file
                }else return null
            },
            async getDir(path){
                let base = null
                const breakDown = path.split("/")
                for(let i = 0; i<breakDown.length; i++){
                    const name = breakDown[i]
                    try{
                        if(!base)base = await dir.getDirectoryHandle(name)
                        else {
                            base = await base.getDirectoryHandle(name)
                        }
                    }catch{
                        break
                    }
                }
                if(path==="")return dir
                return base
            },
            async remove(path,name){
                /**
                 * @type {FileSystemDirectoryHandle|null}
                 */
                const dir = await this.getDir(path)
                if(dir){
                    try{await dir.removeEntry(name,{recursive:true})
                    return true
                    }catch{return false}
                }
            },
            async getFile(path){
                let base = null
                const breakDown = path.split("/")
                for(let i = 0; i<breakDown.length-1; i++){
                    const name = breakDown[i]
                    try{
                        if(!base)base = await dir.getDirectoryHandle(name)
                        else {
                            base = await base.getDirectoryHandle(name)
                        }
                    }catch{
                        break
                    }
                }
                try{
                    if(!base)base = await dir.getFileHandle(breakDown[breakDown.length-1])
                    else base = await base.getFileHandle(breakDown[breakDown.length-1])
                }catch{base = false}
                return base
            }
        }
    }  
})

export default kernel