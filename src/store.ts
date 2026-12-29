// Browser storage that never throws, for private windows and blocked storage.
const memory=new Map<string,string>()
export const store={
 get(key:string){try{return localStorage.getItem(key)??memory.get(key)??''}catch{return memory.get(key)??''}},
 set(key:string,value:string){memory.set(key,value);try{localStorage.setItem(key,value)}catch{/* kept in memory */}}
}
