import fs from 'node:fs'
const files={}
for(const name of fs.readdirSync('web'))files['/'+name]=[({html:'text/html',js:'text/javascript',css:'text/css',woff2:'font/woff2',svg:'image/svg+xml',jpg:'image/jpeg'})[name.split('.').pop()]||'text/plain',fs.readFileSync('web/'+name).toString('base64')]
fs.writeFileSync('app.mjs','const files='+JSON.stringify(files)+';\n'+fs.readFileSync('supabase.mjs','utf8')+'\n'+fs.readFileSync('worker.mjs'))
