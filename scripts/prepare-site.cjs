const fs=require('node:fs');fs.rmSync('public',{recursive:true,force:true});fs.cpSync('site','public',{recursive:true});console.log('Prepared static practice assets.');
