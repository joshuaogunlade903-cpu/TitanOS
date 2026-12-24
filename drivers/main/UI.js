function EmptyFunc(){}

function Maximize(root){
    root.classList.toggle("win-size")
}
function Minimize(root){
    root.classList.toggle("win-toggle")
}
async function AddViewToWin(view_promise,win){
    const view = await view_promise
    if(view){
        win.doc.body.appendChild(view)
        win.frame.contentWindow.lucide.createIcons()
    }
}
async function AddStyleToWin(view_promise,win){
    const view = await view_promise
    if(view){
        win.doc.head.appendChild(view)
    }
}
async function SelectElement(view_promise,selector){
    const view = await view_promise
    if(view){
        return view.querySelector(selector)
    }
}
async function SetElementProp(elem_promise,p,v){
    /** @type {HTMLDivElement} */
    const elem = await elem_promise
    if(elem){
        elem.style.setProperty(p,v)
    }
}
async function SetElementAttr(elem_promise,p,v){
    /** @type {HTMLDivElement} */
    const elem = await elem_promise
    if(elem){
        elem.setAttribute(p,v)
    }
}
async function LogElement(elem_promise){
    /** @type {HTMLDivElement} */
    const elem = await elem_promise
    if(elem){
        console.log(elem)
    }else console.error("elem doesnt exist")
}
async function CreateView(hold,id,fs,an){
    if(an){
        const file = await fs.getFile(an.replaceAll("-","/")+".xml")
        if(file){
            const de = document.createElement("div")
            de.id = an
            const txt = (await (await file.getFile()).text()).replaceAll("{(","\"call('"+an+"','").replaceAll(")}","',this,event)\"")
            de.innerHTML=txt
            hold.set(id,de)
            return de
        }
    }
}
async function CreateStyle(fs,an){
    if(an){
        if(an === "TOS_Style"){
            const de = document.createElement("style")
            de.id = an
            de.innerHTML=await (await fetch("/baseStyle.css")).text()
            return de
        }
        const file = await fs.getFile(an.replaceAll("-","/")+".css")
        if(file){
            const de = document.createElement("style")
            de.id = an
            de.innerHTML=await (await file.getFile()).text()
            return de
        }
    }
}
function Position_Window(win,x,y){
    if(win && x!==-1){
        win.root.style.left=x+"px"
    }
    if(win && x!==-1){
        win.root.style.top=y+"px"
    }
}


async function CreateViewCallback(win,view_promise,cn,cfptr){
    const v = await view_promise
    if(v && win){
        const n = v.id
        win.events.set(n+"->"+cn,win.app.Exports.table.get(cfptr))
    }
}


const icon_holder = document.querySelector(".bottom .one")

return {
    Windows: new Map(),
    WindowCount: new Map(),
    active_app_menu: document.querySelector(".active-apps"),
    count: 0,
    next: 0,
    vcount: 0,
    scount: 0,
    CurrentWindow: null,
    Init({ malloc, osmp }){

        const self = this
        function KillWindows(appuuid,id){
            /** @type {Array} */
            const a = self.WindowCount.get(appuuid)
            if(a){
                a.splice(a.indexOf(id),1)
                const win = self.Windows.get(id)
                win.root.remove()
                win.icon?.remove()
                self.Windows.delete(id)

                if(a.length===0){
                    self.WindowCount.delete(appuuid)
                    win.app.kill()
                    osmp.RunningProcesses.delete(win.app.ProcessUUID)
                }
            }
        }
        NAV_ACTION.push((v)=>{
            if(this.CurrentWindow){
                if(v===0){
                    // KillWindows(this.CurrentWindow.app.ProcessUUID,this.CurrentWindow.scount)
                    Minimize(this.CurrentWindow.root)
                }else if(v===1){
                    
                }
            }
        })
    },
    NewInstance({ appc, as, app_mem, osmp }){
        let app = null
        let mem = null
        const self=this
        return {
            create_window(title,x,y){

                app = appc.value
                

                mem = app_mem()
                
                const root = document.createElement("div")
                root.classList.add("win")

                if(!self.WindowCount.has(app.ProcessUUID)){
                    self.WindowCount.set(app.ProcessUUID,[])
                }


                //Creating The Window
                const icon = document.createElement("img")
                const title_ = document.createElement("p")

                const iconh = document.createElement("div")
                iconh.className = "iconh"

                const file = osmp.AppIcon.get(app.CreatedBy)

                const objectURL = URL.createObjectURL(file)
                icon.src = objectURL

                icon.onload=()=>{
                    URL.revokeObjectURL(objectURL)
                }
                title_.textContent = as.str(app,title)||osmp.AppInfo.get(app.CreatedBy).ShortName

                const top = document.createElement("div")
                top.classList.add("top","desktop-only")

                const hdv = document.createElement("div")
                hdv.classList.add("hl")

                const min = document.createElement("div")
                min.className="min"

                const med = document.createElement("div")
                med.className="med"

                const max = document.createElement("div")
                max.className="max"

                hdv.appendChild(min)
                hdv.appendChild(med)
                hdv.appendChild(max)

                iconh.appendChild(icon)
                iconh.appendChild(title_)

                top.appendChild(iconh)
                top.appendChild(hdv)

                root.appendChild(top)

                const frame = document.createElement("iframe")
                root.appendChild(frame)

                document.body.appendChild(root)


                class TOS_Sidebar extends frame.contentWindow.HTMLElement{
                    constructor(){
                        super();
                        this.style.display="block"
                        this.style.width="170px"
                        this.style.borderRight="1px solid var(--dim)"
                        this.style.height="100%"
                        // this.style.height="100px"
                        this.style.borderRadius="15px"
                    }
                }
                frame.contentWindow.customElements.define("tos-sidebar",TOS_Sidebar)

                class TOS_SidebarHeading extends frame.contentWindow.HTMLElement{
                    constructor(){
                        super();
                        this.style.display="flex"
                        this.style.height="70px"
                        this.style.alignItems="center"
                        this.style.justifyContent="center"
                        this.style.borderBottom="1px solid var(--dim)"
                        this.style.gap="5px"
                        const dv = frame.contentWindow.document.createElement("i")
                        dv.setAttribute("data-lucide",this.getAttribute("icon"))
                        this.appendChild(dv)

                        const hv = frame.contentWindow.document.createElement("h4")
                        hv.textContent=this.getAttribute("fulltitle")
                        this.appendChild(hv)
                    }
                }
                frame.contentWindow.customElements.define("tos-sidehead",TOS_SidebarHeading)

                class TOS_SidebarItem extends frame.contentWindow.HTMLElement{
                    constructor(){
                        super();
                        this.style.display="flex"
                        this.style.height="70px"
                        this.style.alignItems="center"
                        this.style.justifyContent="center"
                        this.style.gap="8px"
                        this.style.margin="20px 15px"
                        this.style.borderRadius="10px"
                        this.style.border ="1px solid var(--dim)"
                        this.style.cursor="pointer"
                        const dv = frame.contentWindow.document.createElement("i")
                        dv.setAttribute("data-lucide",this.getAttribute("icon"))
                        dv.setAttribute("width",this.getAttribute("size")||"20")
                        dv.setAttribute("height",this.getAttribute("size")||"20")
                        this.appendChild(dv)

                        const hv = frame.contentWindow.document.createElement("p")
                        hv.textContent=this.getAttribute("fulltitle")
                        this.appendChild(hv)
                    }
                }
                frame.contentWindow.customElements.define("tos-sideitem",TOS_SidebarItem)


                root.style.left = x+"px"
                root.style.top = y+"px"

                let dX = x
                let dY = y

                let sX = 0
                let sY = 0

                let target = false
                top.ondragstart=(e)=>e.preventDefault()

                top.onpointerdown=(e)=>{
                    target = true
                    sX = e.clientX - dX
                    sY = e.clientY - dY
                    try{top.setPointerCapture(e.pointerId)}catch{}
                }
                top.onpointermove=(e)=>{
                    if(!target)return

                    dX=e.clientX-sX
                    dY=e.clientY-sY

                    root.style.top=(dY)+"px"
                    root.style.left=(dX)+"px"
                }
                top.onpointerup=(e)=>{
                    target=false
                    sX=0
                    sY=0
                }

                function KillWindows(appuuid,id){
                    /** @type {Array} */
                    const a = self.WindowCount.get(appuuid)
                    if(a){
                        a.splice(a.indexOf(id),1)
                        const win = self.Windows.get(id)
                        win.root.remove()
                        win.icon?.remove()
                        self.Windows.delete(id)

                        if(a.length===0){
                            self.WindowCount.delete(appuuid)
                            win.app.kill()
                            osmp.RunningProcesses.delete(win.app.ProcessUUID)
                        }
                    }
                }
                const scount = self.count
                min.onpointerdown=()=>{
                    Minimize(root)
                }
                med.onpointerdown=()=>{
                    Maximize(root)
                }
                max.onpointerdown=()=>{
                    KillWindows(app.ProcessUUID,scount)
                }

                let icon2=null
                if(self.WindowCount.get(app.ProcessUUID).length===0){
                    icon2 = document.createElement("img")
                    const objectURL2 = URL.createObjectURL(file)
                    icon2.src = objectURL2

                    icon2.onload=()=>{
                        URL.revokeObjectURL(objectURL2)
                    }

                    icon2.classList.toggle("icon-active")

                    icon_holder.appendChild(icon2)
                    icon2.onpointerdown=()=>{
                        Minimize(root)
                    }
                }

                const icon3 = document.createElement("img")
                const objectURL2 = URL.createObjectURL(file)
                icon3.src = objectURL2

                icon3.onload=()=>{
                    URL.revokeObjectURL(objectURL2)
                }

                const dv3 = document.createElement("div")
                dv3.className="iapp"
                dv3.appendChild(icon3)

                const text3 = document.createElement("p")
                text3.textContent = as.str(app,title)||osmp.AppInfo.get(app.CreatedBy).ShortName
                dv3.appendChild(text3)

                self.active_app_menu.appendChild(dv3)

                icon3.classList.toggle("icon-active")


                if(icon2){
                    icon_holder.appendChild(icon2)
                    icon2.onpointerdown=()=>{
                        Minimize(root)
                    }
                }

                const fs = osmp.fs(osmp.AppHandle.get(app.PackageName))


                const doc = frame.contentWindow.document
                const el = doc.createElement("script")
                el.src="/libs/lucide.min.js"
                doc.head.appendChild(el)

                frame.contentWindow._events=new Map()
                frame.contentWindow.call=(n,n2,e,arg)=>{
                    const ptr = mem.alloc(16)
                    const view = mem.u32(ptr,4)
                    view.set([arg.x,arg.y,arg.clientX,arg.clientY])
                    frame.contentWindow._events.get(n+"->"+n2.trim())(ptr)
                    mem.dealloc(ptr)
                }

                class _ImageElement extends HTMLElement{
                    static observableAttributes=["src"]
                    constructor(){
                        super();
                    }
                    async LoadImage(){
                        this.innerHTML=""
                        const src = this.getAttribute("src")
                        const imgdata = await fs.getFile(src)
                        if(imgdata){
                            const objectURL = URL.createObjectURL(imgdata)
                            const elem = document.createElement("img")
                            elem.src = objectURL
                            elem.onload=()=>{
                                URL.revokeObjectURL(objectURL)
                                elem.onload=EmptyFunc
                                elem.onerror=EmptyFunc
                            }
                            elem.onerror=()=>{
                                URL.revokeObjectURL(objectURL)
                                elem.onload=EmptyFunc
                                elem.onerror=EmptyFunc
                            }
                        }
                    }
                    connectedCallback(){
                        this.LoadImage()
                    }
                    attributeChangedCallback(){}
                }
                frame.contentWindow.customElements.define("tos-img",_ImageElement)

                const win = {
                    root,
                    frame,
                    doc: frame.contentWindow.document,
                    app,
                    icon: icon2,
                    name: app.Runner,
                    views: new Map(),
                    viewProm: new Map(),
                    styleProm: new Map(),
                    s_elem: new Map(),
                    events: frame.contentWindow._events,
                    fs,
                    ecount: 0,
                    scount: scount,
                }
                self.Windows.set(self.count,win)
                self.CurrentWindow = win


                self.WindowCount.get(app.ProcessUUID).push(self.count)

                return self.count++
            },
            maximize_window(id){
                const win = self.Windows.get(id)
                if(win && win.name === appc.value.Runner){
                    Maximize(win.root)
                    return true
                }
                return false
            },
            minimize_window(id){
                const win = self.Windows.get(id)
                if(win && win.name === appc.value.Runner){
                    Minimize(win.root)
                    return true
                }
                return false
            },
            pos_window(id,x,y){
                const win = self.Windows.get(id)
                Position_Window(win,x,y)
            },

            //VIEWS 

            create_view(win_id,appname){
                const win = self.Windows.get(win_id)
                if(win){
                    const app_name = as.str(win.app,appname)
                    win.viewProm.set(self.vcount,CreateView(win.views,self.vcount,win.fs,app_name))
                    return self.vcount++
                }
                return -1
            },
            add_view_to_window(win_id,view_id){
                const win = self.Windows.get(win_id)
                const view_promise = win.viewProm.get(view_id)
                if(win && view_promise){
                    AddViewToWin(view_promise,win)
                    return true
                }
                return false
            },
            add_view_event(win_id,view_id,name,funcptr){
                const win = self.Windows.get(win_id)
                const view_promise = win.viewProm.get(view_id)
                CreateViewCallback(win,view_promise,as.str(win.app,name),funcptr)
            },


            //STYLES


            create_style(win_id,appname){
                const win = self.Windows.get(win_id)
                if(win){
                    const app_name = as.str(win.app,appname)
                    win.styleProm.set(self.scount,CreateStyle(win.fs,app_name))
                    return self.scount++
                }
                return -1
            },
            add_style_to_window(win_id,style_id){
                const win = self.Windows.get(win_id)
                const view_promise = win.styleProm.get(style_id)
                if(win && view_promise){
                    AddStyleToWin(view_promise,win)
                    return true
                }
                return false
            },

            //Select Elements


            select_elem(win_id,view_id,selector){
                const win = self.Windows.get(win_id)
                const view_promise = win.viewProm.get(view_id)
                if(win && view_promise){
                    const str_select = as.str(win.app,selector)
                    win.s_elem.set(win.ecount,SelectElement(view_promise,str_select))
                    return win.ecount++
                }
                return -1
            },

            set_elem_prop(win_id,e_id,p,v){
                const win = self.Windows.get(win_id)
                const elem_promise = win.s_elem.get(e_id)
                if(win && elem_promise){
                    SetElementProp(elem_promise,as.str(win.app,p),as.str(win.app,v))
                    return true
                }
                return false
            },
            set_elem_attr(win_id,e_id,p,v){
                const win = self.Windows.get(win_id)
                const elem_promise = win.s_elem.get(e_id)
                if(win && elem_promise){
                    SetElementAttr(elem_promise,as.str(win.app,p),as.str(win.app,v))
                    return true
                }
                return false
            },
            set_elem_callback(win_id,e_id,p,v){
                const win = self.Windows.get(win_id)
                const elem_promise = win.s_elem.get(e_id)
                if(win && elem_promise){
                    SetElementAttr(elem_promise,as.str(win.app,p),as.str(win.app,v))
                    return true
                }
                return false
            },
            log_element(win_id,e_id){
                const win = self.Windows.get(win_id)
                const elem_promise = win.s_elem.get(e_id)
                if(win && elem_promise){
                    LogElement(elem_promise)
                    return true
                }
                return false
            }
        }
    }
}