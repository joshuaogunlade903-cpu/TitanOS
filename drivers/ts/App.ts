/// <reference no-default-lib="true">
/// <reference path="../../libs/index.d.ts">

//@ts-expect-error
@external("env","log")
declare function _log(str: string): void;

//@ts-expect-error
@external("env","log_num")
declare function _log_num(str: number): void;

export namespace Debugger{
    export function log(str: string): void{
        _log(str)
    }
    export function log_num(str: number): void{
        _log_num(str)
    }
}
