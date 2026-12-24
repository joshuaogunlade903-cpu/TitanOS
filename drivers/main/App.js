return {
    Init({ malloc }){
        
    },
    NewInstance({ appc, as}){
        let app = null
        return {
            log(title){
                app = appc.value
                console.log(as.str(app,title))
            },
            log_num(title){
                console.log(title)
            },
            abort(){}
        }
    }
}
