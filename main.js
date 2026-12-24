import kernel from "./kernel.js"
import DC from "./dc.js"
import { malloc } from "./cjs.js"
import { AppCompiler, CompileErrors } from "./compiler.js"
import { App } from "./app.js"
import osmp from "./osmp.js"

lucide.createIcons()

const DEBUG = false

globalThis.NAV_ACTION = []


const DOMUsers = document.body.querySelector(".users")
const BeginScreen = document.body.querySelector(".loading")
const LoadingText = document.body.querySelector(".tos")
const LoadingPrgress = document.body.querySelector(".ln")
const UserListScreen = document.body.querySelector(".ovly")
const UserScreen = document.body.querySelector(".user")
const UserName = document.body.querySelector(".user-name")
const PasswordView = document.body.querySelector(".on_pass")
const NoPasswordView = document.body.querySelector(".no_pass")

const SearchMenu = document.getElementById('search-menu')
const TerminalWindow = document.getElementById('terminal')

const AppListMenu = document.querySelector('.app-list')

globalThis.toggleSearchMenu=()=>{
    SearchMenu.togglePopover()
}
globalThis.toggleTerminalWindow=()=>{
    TerminalWindow.togglePopover()
}

const Screens = Enum([
    "FLOAD",
    "USERS",
    "USER",
    "DESKTOP"
])

function SwitchScreen(n){
    switch(n){
        case Screens.FLOAD:
            UserScreen.style.display="none"
            BeginScreen.style.display="flex"
            break;
        case Screens.USERS:
            BeginScreen.style.display="none"
            UserScreen.style.display="none"
            UserListScreen.style.display="flex"
            break;
        case Screens.USER:
            BeginScreen.style.display="none"
            UserListScreen.style.display="none"
            UserScreen.style.display="flex"
            break;
        case Screens.DESKTOP:
            BeginScreen.style.display="none"
            UserScreen.style.display="none"
            UserListScreen.style.display="none"
            break;
    }
}


function TakePassword(t){
    if(t){
        PasswordView.style.display="flex"
        NoPasswordView.style.display="none"
    } else{
        PasswordView.style.display="none"
        NoPasswordView.style.display="flex"
    }
}

async function InstallUIDriver(fs,path,manifest,str,asstr=null,cstr=null){
    

    await fs.mkdir(path,manifest.name)
    const npath = path+"/"+manifest.name
    const file = await fs.mkfile(npath,"permisions.p_dat")
    const wfile = await file.createWritable()
    await wfile.write(JSON.stringify(manifest["C#"]))
    await wfile.close()

    const source = await fs.mkfile(npath,"source.sjs")
    const wsource = await source.createWritable()
    await wsource.write(str)
    await wsource.close()

    if(asstr){
        const source_t = await fs.mkfile(npath,"source.ts")
        const wsource_t = await source_t.createWritable()
        await wsource_t.write(asstr)
        await wsource_t.close()
    }
    if(cstr){
        const source_c = await fs.mkfile(npath,"source.c")
        const wsource_c = await source_c.createWritable()
        await wsource_c.write(asstr)
        await wsource_c.close()
    }
}

async function InstallApp(_fs,files){

    let rmanifest = null
    try{
        rmanifest = JSON.parse(files.get("/manifest.json"))
    }catch{
        return CompileErrors.InvalidManifest
    }
    if(!rmanifest){
        return CompileErrors.NoManifest
    }
    if(!files.has("/icon.svg"))return CompileErrors.NoIcon
    if(!rmanifest.Name || !rmanifest.Version || !rmanifest.ShortName || !rmanifest.PackageName)return CompileErrors.IncompleteManifest
    const dir = await _fs.mkdir("",rmanifest.PackageName.replaceAll(" ","_").toLowerCase())
    const fs = kernel.fs(dir)


    files.delete("/manifest.json")
    files.delete("permisions.p_dat")

    const manifest = rmanifest
    const f = await fs.mkfile("","manifest.json")
    const w = await f.createWritable()
    w.write(JSON.stringify(manifest))
    w.close()

    const folders = new Map()
    
    

    for(const [path,content] of files.entries()){
        
        /** @type {string} */
        let _path = path;

        if(_path[0]==="/") _path=_path.slice(1);

        const nsp = _path.split("/")

        /** @type {string|undefined} */
        const folder = (nsp[nsp.length-2]) ? nsp.splice(0,nsp.length-2).join("/") : null

        if(folder !==null && !folders.has(folder)){
            await fs.mkdir(folder)
            folders.set(folder,true)
        }

        const name = nsp.splice(nsp.length-1,1)
        /** @type {FileSystemFileHandle} */
        const file = await fs.mkfile(nsp.join("/"),name)
        
        const w = await file.createWritable()
        w.write(content)
        w.close()
    }

    for(let [dname,dscript] of DC.AS.entries()){
        files.set("native/"+dname+".ts",dscript)
    }
    // console.log(files)

    const app = await AppCompiler.compileASMain(manifest.Entry||"/main.ts",files)
    if(app.msg) {
        console.log(app.msg)
        return app
    }
    const file1 = await fs.mkfile("","main.tcapp")
    const w1 = await file1.createWritable()
    w1.write(app)
    w1.close()
    return CompileErrors.Success
}

let Sleep;
if(DEBUG){
    Sleep = async(timeInMs) => {
        return true
    }
}else{
    Sleep = async(timeInMs)=>{
        return await (new Promise((res,rej)=>{
            setTimeout(res,timeInMs)
        }))
    }
}


//@help: HELPS WITH INSTALLING DRIVERS FROM MEMORY
async function InitInstallDriver(fs,name){
    const s = await fetch("./drivers/main/"+name+".js")
    const as = await fetch("./drivers/ts/"+name+".ts")
    const m = await fetch("./drivers/config/"+name+".json")
    // console.log(await m.json())
    await InstallUIDriver(fs,"SYS_USER/DRIVERS",await m.json(),await s.text(),await as.text())
}


//ENTRY POINT SETUP FOR FIRST INSTALL
async function NewInit(fs){
    await InitInstallDriver(fs,"UI")
    await InitInstallDriver(fs,"App")
}

const DRIVER_LIST = []

async function LoadUpAllDrivers(fs){
    const base = await fs.getDir("SYS_USER/DRIVERS")
    for await(let [name, handle] of base.entries()){
        let refas = null 
        try {
            refas = await (await (await handle.getFileHandle("source.ts")).getFile()).text()
        }catch{}
        const source = await handle.getFileHandle("source.sjs")
        const sfile = await source.getFile()
        const perm = await handle.getFileHandle("permisions.p_dat")
        /** @type {File}*/
        const pfile = await perm.getFile()
        DC.addDriver(name,await sfile.text(),JSON.parse(await pfile.text()),refas)
        DRIVER_LIST.push(name)
    }
    // console.log(DC)
}


// GETS ALL DEFAULT APP DIRS
async function GetDefaultAppDirectory(){
    const obj = {}
    obj.Settings=new Map([
        ["/manifest.json",await (await fetch("/apps/settings/manifest.json")).text()],
        ["/App.xml",await (await fetch("/apps/settings/App.xml")).text()],
        ["/Style.css",await (await fetch("/apps/settings/Style.css")).text()],
        ["/icon.svg",await (await fetch("/apps/settings/icon.svg")).text()],
        ["/main.ts",await (await fetch("/apps/settings/main.ts")).text()]
    ])
    obj.FileManager=new Map([
        ["/manifest.json",await (await fetch("/apps/filemanager/manifest.json")).text()],
        ["/App.xml",await (await fetch("/apps/filemanager/App.xml")).text()],
        ["/Style.css",await (await fetch("/apps/filemanager/Style.css")).text()],
        ["/icon.svg",await (await fetch("/apps/filemanager/icon.svg")).text()],
        ["/main.ts",await (await fetch("/apps/filemanager/main.ts")).text()]
    ])

    return obj
}

function StartUpAllDrivers(ctx){
    for(let i of DRIVER_LIST){
        DC.initDriver(i,ctx)
    }
}

async function Main(){
    let PERSIST = null
    if(!navigator.storage?.persist)return PERSIST=false;
    else{
        if(await navigator.storage?.persisted()) PERSIST=true;
        else{
            PERSIST = ("granted"=== await navigator.storage.persist())
        }
    }


    await kernel.init()
    const fs = kernel.fs(kernel.BaseDirectory)

    await fs.remove("","SYS_USER")
    await fs.remove("","USERS_DIR")
    
    LoadingText.textContent="Setting Up Things..."
    LoadingPrgress.value=0
    await Sleep(500)



    //CREATING SETTINGS DIRECTORY
    let SettingsDir = await fs.getDir("SYS_USER")
    // console.log(SettingsDir)
    if(!SettingsDir){
        LoadingText.textContent="Making Settings Directory"
        await fs.mkdir("","SYS_USER")
        await fs.mkdir("SYS_USER","DRIVERS")

        await NewInit(fs)
    }



    LoadingText.textContent="Getting Users..."
    LoadingPrgress.value=20
    await Sleep(500)



    //SETTING DEFAULT USER LIST
    let UserList
    if(!(await fs.getFile("SYS_USER/user_list"))){
        LoadingText.textContent="Creating Default User..."
        const file = await fs.mkfile("SYS_USER","user_list")
        const writable = await file.createWritable()
        writable.write(JSON.stringify({USER:""}))
        writable.close()
        UserList = {USER:""}
    }else{
        let a = await fs.getFile("SYS_USER/user_list")
        UserList=JSON.parse(await (await a.getFile()).text())
    }
    LoadingPrgress.value=50
    await Sleep(500)

    LoadingText.textContent="Starting TitanOS Foundation..."
    LoadingPrgress.value=70


    //DRIVER LOADING AND STARTUP
    await LoadUpAllDrivers(fs)
    StartUpAllDrivers({malloc})


    await Sleep(500)

    //CREATING USERS DIRECTORY
    let UsersDir = await fs.getDir("USERS_DIR")
    if(!UsersDir){
        LoadingText.textContent="Creating Default User Paths..."
        UsersDir = await fs.mkdir("","USERS_DIR")
        await fs.mkdir("USERS_DIR","USER")
        await fs.mkdir("USERS_DIR/USER","Sys")
        await fs.mkdir("USERS_DIR/USER","Apps")
        await fs.mkdir("USERS_DIR/USER","Home")
        await fs.mkdir("USERS_DIR/USER/Home","Documents")
        await fs.mkdir("USERS_DIR/USER/Home","Desktop")
        await fs.mkdir("USERS_DIR/USER/Home","Photos")
        await fs.mkdir("USERS_DIR/USER/Home","Videos")
        await fs.mkdir("USERS_DIR/USER/Home","Music")
        await fs.mkdir("USERS_DIR/USER/Home","Others")

        const AppFs = kernel.fs(await fs.getDir("USERS_DIR/USER/Apps"))

        const dirs = await GetDefaultAppDirectory()
        for(let i in dirs){
            await InstallApp(AppFs,dirs[i])
        }
    }

    LoadingPrgress.value=100
    await Sleep(100)
    let SessionBaseDir;
    async function loadIntoUser(name,password){
        SessionBaseDir = await fs.getDir("USERS_DIR/"+name)
        UserName.textContent=name
        SwitchScreen(Screens.USER)
        if(!password){
            TakePassword(false)
            const button = NoPasswordView.querySelector("button")
            button.onclick=()=>{
                LoadIntoDesktop(name,SessionBaseDir)
            }

            //@temp: FOR FAST LOAD 
            if(DEBUG)LoadIntoDesktop(name,SessionBaseDir)

        }else {
            TakePassword(true)
            const input = PasswordView.querySelector("input")
            const button = PasswordView.querySelector("button")
            button.onclick=()=>{
                if(input.value===password){
                    LoadIntoDesktop(name,SessionBaseDir)
                }else{
                    alert("Wrong Password")
                }
            }
        }
    }

    LoadingText.textContent="Listing Users..."
    for(let name in UserList){
        const div = document.createElement("div")
        const i = lucide.createElement(lucide.icons.User)
        const n = document.createElement("h3")
        n.textContent=name

        //@temp: FOR FAST LOAD 
        if(DEBUG)loadIntoUser(name,UserList[name])

        div.onclick=()=>loadIntoUser(name,UserList[name])

        div.appendChild(i)
        div.appendChild(n)

        DOMUsers.appendChild(div)
    }
    LoadingText.textContent="Done"
    SwitchScreen(Screens.USERS)


//     console.log(await InstallApp(kernel.fs(await fs.getDir("USERS_DIR/USER/Apps")),new Map([
//         ["/manifest.json",`{
//     "Name": "TestApp",
//     "Version": "0.0.2",
//     "ShortName":"TA"
// }`]
//     ])))
}

async function _StartApp(package_name, AppHandle, AppInfo){
    /** @type {Map<string,FileSystemDirectoryHandle>} */
    const handle = AppHandle

    const main_handle = handle.get(package_name)

    if(main_handle){
        const file = await main_handle.getFileHandle("main.tcapp")
        const buffer = await (await file.getFile()).arrayBuffer()

        const env = {}

        const appc = {value:null}

        for(let i of AppInfo.get(package_name).Perm){
            const name = DC.InvPerm.get(i)
            if(!name) continue
            const senv = DC.CreateInstance(name,appc)
            if(senv) env[name] = senv
        }

        const app = await AppCompiler.createApp(buffer,env,package_name)
        app.ProcessUUID=osmp.GenerateUUID()+"_app"
        app.PackageName=package_name
        appc.value = app
        app.run()

        osmp.RunningProcesses.set(app.ProcessUUID,app)
    }
}

function BuildAppSearchList(Apps,AppInfo,AppIcon,StartApp){
    for(let package_name of Apps){
        const div = document.createElement("div")
        const div2 = document.createElement("div")
        const icon = document.createElement("img")
        const namedv = document.createElement("h3")
        const pkname = document.createElement("p")

        div.classList.add("cont")

        const objectURL = URL.createObjectURL(AppIcon.get(package_name))
        icon.src=objectURL
        icon.onload=()=>{
            URL.revokeObjectURL(objectURL)
        }
        icon.onerror=()=>{
            URL.revokeObjectURL(objectURL)
        }

        namedv.textContent = AppInfo.get(package_name).ShortName
        pkname.textContent = package_name

        div.appendChild(icon)

        div.onclick=()=>StartApp(package_name)

        div2.appendChild(namedv)
        div2.appendChild(pkname)
        
        div.appendChild(div2)
        
        AppListMenu.appendChild(div)
    }
}

async function LoadIntoDesktop(name,BaseDir){
    globalThis.IsMobile = window.matchMedia("(pointer: coarse) and (hover: none)").matches
    console.log(IsMobile)
    SwitchScreen(Screens.DESKTOP)
    const fs = kernel.fs(BaseDir)
    const AppDir = await fs.getDir("Apps")
    
    const Apps = []
    const AppInfo = new Map()
    const AppIcon = new Map()
    const AppHandle = new Map()

    osmp.Apps=Apps
    osmp.AppInfo=AppInfo
    osmp.AppIcon=AppIcon
    osmp.AppHandle=AppHandle
    osmp.fs = kernel.fs

    const StartApp = (pn) => _StartApp(pn,AppHandle,AppInfo)
    osmp.StartAppProcess=StartApp

    for await(const [name,handle] of AppDir){
        Apps.push(name)
        const f_icon = await handle.getFileHandle("icon.svg")
        const file = await handle.getFileHandle("manifest.json")
        const f = await (await file.getFile()).text()

        AppInfo.set(name,JSON.parse(f))
        AppIcon.set(name,await f_icon.getFile())
        AppHandle.set(name,handle)
    }
    BuildAppSearchList(Apps,AppInfo,AppIcon,StartApp)


    const bubble = document.querySelector(".mobile-nav")
    const capp = document.querySelector(".capp")
    document.querySelector(".napps").onclick=()=>capp.togglePopover()   

    let sx = 0, sy = 0

    bubble.ondragstart = e => e.preventDefault()

    bubble.addEventListener("pointerdown", e => {
        sx = e.clientX
        sy = e.clientY
        bubble.setPointerCapture(e.pointerId)
    })

    const CLOSE_APP=0
    const WINDOW_SWITCHER=1

    bubble.addEventListener("pointerup", e => {
        const dx = e.clientX - sx
        const dy = e.clientY - sy

        if (dy > 10 && Math.abs(dy) > Math.abs(dx)) {
            for(let i of NAV_ACTION){
                i(CLOSE_APP)
            }
        }
        else if (dy < -10 && Math.abs(dy) > Math.abs(dx)) {
            for(let i of NAV_ACTION){
                i(WINDOW_SWITCHER)
            }
        }
    })

    capp.togglePopover()


    if(DEBUG) StartApp("com.titanos_foundation.settings.ecosystem.app")
}

Main()