import {readFileSync} from 'node:fs'
import {runInNewContext} from 'node:vm'
import assert from 'node:assert/strict'
const js=readFileSync('web/app.js','utf8')
const report=runInNewContext(js.slice(js.indexOf('function reportingPosts'),js.indexOf('function dashboard()'))+';reportingPosts')
const start=Date.parse('2026-12-14T03:00Z'),day=86400000
const old=Object.freeze({n:0,postId:'1',at:start-400*day,likes:20})
const rows=[old,old,{...old,n:1},{...old,postId:'2',at:start+day}]
assert.equal(report([old],start)[0].d,0)
assert.deepEqual(Array.from(report(rows,start+29*day),p=>p.d),[29,429,28])
assert.equal(report(rows,start+30*day).filter(p=>p.d<30).length,1)
assert.equal(report(rows,start)[0].at,old.at)
console.log('Saldo inicial, deduplicação e virada de 30 dias OK')
