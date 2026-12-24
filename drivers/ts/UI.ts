/// <reference no-default-lib="true"/>
/// <reference path="../../libs/index.d.ts"/>


declare type UIPtr = i32;

//@ts-expect-error
@external("UI","create_window")
declare function r_create_window(title: string, x: i32, y: i32): UIPtr;

//@ts-expect-error
@external("UI","maximize_window")
declare function r_maximize_window(id: UIPtr): bool;

//@ts-expect-error
@external("UI","minimize_window")
declare function r_minimize_window(id: UIPtr): bool;

//@ts-expect-error
@external("UI","pos_window")
declare function r_pos_window(id: UIPtr,x: i32, y: i32): bool;

//@ts-expect-error
@external("UI","create_view")
declare function r_create_view(id: UIPtr,path: string): UIPtr;

//@ts-expect-error
@external("UI","add_view_to_window")
declare function r_add_view_towin(win_id: UIPtr,v_id: UIPtr): bool;

//@ts-expect-error
@external("UI","add_view_event")
declare function r_add_view_event(win_id: UIPtr,v_id: UIPtr,name: string,funcptr: u32): void;

//@ts-expect-error
@external("UI","create_style")
declare function r_create_style(id: UIPtr,path: string): UIPtr;

//@ts-expect-error
@external("UI","add_style_to_window")
declare function r_add_style_towin(win_id: UIPtr,v_id: UIPtr): bool;

//@ts-expect-error
@external("UI","select_elem")
declare function r_select_elem(win_id: UIPtr,v_id: UIPtr,s: string): UIPtr;

//@ts-expect-error
@external("UI","set_elem_prop")
declare function r_set_elem_prop(win_id: UIPtr,e_id: UIPtr,s: string,val: string): bool;

//@ts-expect-error
@external("UI","set_elem_attr")
declare function r_set_elem_attr(win_id: UIPtr,e_id: UIPtr,s: string,val: string): bool;

//@ts-expect-error
@external("UI","log_element")
declare function r_log_element(win_id: UIPtr,e_id: UIPtr): bool;

class UIWindow{

    private id: UIPtr

    constructor(title: string, x: i32, y: i32){
        this.id = r_create_window(title,x,y)
    }
    Maximize(): bool{
        return r_maximize_window(this.id)
    }
    Minimize(): bool{
        return r_minimize_window(this.id)
    }
    set x(v: i32){
        r_pos_window(this.id,v,-1)
    }
    set y(v: i32){
        r_pos_window(this.id,-1,v)
    }
    setPos(x: i32, y: i32): void{
        r_pos_window(this.id,x,y)
    }
    getID(): UIPtr{
        return this.id
    }
    addView(v: View.UIView): bool{
        return r_add_view_towin(this.id,v.getID())
    }
    addStyle(v: Style.UIStyle): bool{
        return r_add_style_towin(this.id,v.getID())
    }
}



export namespace Win{
    export function Create(title: string,x: i32=0,y: i32=0): UIWindow{
        return new UIWindow(title,x,y)
    }
}

const EventCallbacks: Events.UIEvent[] = []



export namespace View{
    export class UIView{
        private id: UIPtr
        public valid: bool
        public win: UIWindow

        constructor(win: UIWindow, name: string){
            this.win = win
            this.id = r_create_view(win.getID(),name)
            this.valid = true
            if(this.id === -1){
                this.valid = false
            }
        }
        getID(): UIPtr{
            return this.id
        }
        select(selector: string): UIElement{
            const elem = new UIElement(this.win)
            elem.setRootID(r_select_elem(this.win.getID(),this.id,selector))
            elem.valid = true
            return elem
        }
        addEvent(name: string,func: UIEventCallback): void{
            r_add_view_event(this.win.getID(),this.id,name,func.index)
        }
    }

    export class UIElement{
        private id: UIPtr
        public valid: bool
        public win: UIWindow

        constructor(win: UIWindow){
            this.id = -1
            this.valid = false
            this.win = win
        }
        getID(): UIPtr{
            return this.id
        }
        setRootID(id: UIPtr): void{
            this.id = id
        }
        prop(k: string,v: string): bool{
            if(this.id === -1) return false
            return r_set_elem_prop(this.win.getID(),this.id,k,v)
        }
        attr(k: string,v: string): bool{
            if(this.id === -1) return false
            return r_set_elem_attr(this.win.getID(),this.id,k,v)
        }
        log(): bool{
            if(this.id === -1) return false
            return r_log_element(this.win.getID(),this.id)
        }
    }
    export function Create(win: UIWindow,name: string = ""): UIView{
        return new UIView(win,name)
    }
}

export namespace Style{
    export class UIStyle{
        private id: UIPtr
        public valid: bool

        constructor(win: UIWindow, name: string){
            this.id = r_create_style(win.getID(),name)
            this.valid = true
            if(this.id === -1){
                this.valid = false
            }
        }
        getID(): UIPtr{
            return this.id
        }
    }
    export function Create(win: UIWindow,name: string = ""): UIStyle{
        return new UIStyle(win,name)
    }
}

export namespace Events{
    export enum Types{
        CLICK,
        CHANGE,
        INPUT,
        DBLCLICK,
        CTXMENU,
        POINTER_DOWN,
        POINTER_UP,
        POINTER_CANCL,
        POINTER_MOVE
    }
    export class UIEvent{
        x: u32 = 0
        y: u32 = 0
        clientX: u32 = 0
        clientY: u32 = 0
        private ptr: usize = -1
        set(ptr: UIEventPtr, x: u32,y: u32,cx: u32, cy: u32): void{
            this.x = x
            this.y = y
            this.clientX = cx
            this.clientY = cy
        }
        public static from(ptr: UIEventPtr): UIEvent{
            const val = new Events.UIEvent()
            val.set(ptr,load<u32>(ptr),load<u32>(ptr+4),load<u32>(ptr+8),load<u32>(ptr+12))
            return val
        }
    }
    export declare type UIEventPtr = usize
}
export type UIEventCallback = (x: Events.UIEventPtr) => void;

export namespace Routers{
    export class InternalRouter{
        private elem: View.UIElement
        private routes: Map<string,View.UIView>
        constructor(base: View.UIElement,routes: Map<string,View.UIView> = new Map()){
            this.elem = base
            this.routes = routes
        }
        routeTo(str: string): void{
            const elem = this.routes.get(str)
            
        }
    }
}