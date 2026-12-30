const fs=require("fs"),vm=require("vm");
const h=fs.readFileSync(process.env.HTML||__dirname+"/../../작업SQL점검기.html","utf8").match(/<script>([\s\S]*?)\/\* -+ 4\./)[1];
const c={};vm.createContext(c);vm.runInContext(h+";this.check=check;this.split=split;this.tokenize=tokenize;this.dynText=dynText",c);module.exports=c;
