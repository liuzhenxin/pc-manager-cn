const fs = require('fs');
const vm = require('vm');
const assert = require('assert/strict');
const path = require('path');
const root = path.resolve(__dirname, '..');
const compiler = require(root + '/node_modules/vue-template-compiler');
const iconv = require(root + '/node_modules/iconv-lite');
const file = process.argv[2] || path.join(root, 'src/components/operationLog/operationLogDetail.vue');
const parsed = compiler.parseComponent(fs.readFileSync(file, 'utf8'));
const script = parsed.script.content.replace(/^import .*$/mg, '').replace('export default', 'module.exports =');
const subject = '/C=CN/O=测试/CN=审计员';
let responses, calls, payloads, errors, goBack;
const usbKey = new Proxy({}, {get: (_, method) => (cb, ...args) => {
  calls.push({method, args});
  let value = responses[method];
  if (typeof value === 'function') return value(cb, ...args);
  queueMicrotask(() => cb(value || {success:true, data:undefined}));
}});
const context = {module:{exports:{}}, usbKey, iconv, setTimeout, clearTimeout};
vm.runInNewContext(script, context);
const component = context.module.exports;
function fresh(overrides={}) {
  calls=[];payloads=[];errors=[];goBack=0;
  responses={Lookup:{success:true,data:['device']},FindCertificates:{success:true,data:[subject]},SelectCertificate:{success:true,data:'handle'},CheckPIN:{success:true,data:true},ExportCertificate:{success:true,data:'CERT'},SignData:{success:true,data:'SIGNATURE'},FreeCertificate:{success:true,data:true},...overrides};
  const instance=component.data.call({$route:{query:{mode:'3',id:42}}});
  instance.$message={error:m=>errors.push(m)};
  instance.$router={push:()=>goBack++};
  instance.$commonJs={getScreenValue:x=>x,getMethodData:async (url,method,data)=>{payloads.push({url,method,data});return {data:{code:100000}};}};
  instance.$url={GetUpdateOperation:'/operationLog/audit'};
  Object.keys(component.methods).forEach(name=>instance[name]=component.methods[name].bind(instance));
  instance.form={id:42,systems:'hsm',service:'hsm',modules:'card',operator_type:'10',business_type:'14',title:'设备查询',method:'getDeviceConfig()',request_method:'POST',operator_url:'/device',user_id:3,log_content:'获取中文设备配置',operator_param:null,result_param:'{}',error_msg:null};
  return instance;
}
async function ready(overrides) {const x=fresh(overrides);await x.preOnUpdate();x.formCRL.PINStr='123456';x.formCRL.pass_content='确认';return x;}
async function run() {
  let count=0;
  for (const [type,status] of [['1','12'],['2','20']]) {
    let x=await ready();
    await x.onUpdate(type);
    assert.equal(errors.length,0);
    assert.equal(payloads[0].data.status,status);
    assert.equal(payloads[0].data.audit_indata,'CERT');
    assert.equal(payloads[0].data.audit_signature,'SIGNATURE');
    assert.equal(payloads[0].data.audit_content,'确认');
    const signed=calls.find(c=>c.method==='SignData');
    const expected='42hsmhsmcard1014设备查询getDeviceConfig()POST/device3获取中文设备配置null{}null';
    // Golden GBK bytes, independent of the production encoder.
    assert.equal(signed.args[1], 'NDJoc21oc21jYXJkMTAxNMnosbiy6dGvZ2V0RGV2aWNlQ29uZmlnKClQT1NUL2RldmljZTO78cih1tDOxMnosbjF5NbDbnVsbHt9bnVsbA==');
    assert.notEqual(signed.args[1],Buffer.from(expected,'utf8').toString('base64'));
    assert.equal(calls.find(c=>c.method==='SelectCertificate').args[0],Buffer.from('审计员','utf8').toString('base64'));
    assert.equal(calls.at(-1).method,'FreeCertificate');
    assert.equal(goBack,1);assert.equal(x.formCRL.PINStr,'');assert.equal(x.auditSubmitting,false);count++;
  }
  for (const failed of ['CheckPIN','ExportCertificate','SignData']) {
    let x=await ready({[failed]:{success:false,message:failed+' failed'}});
    await x.onUpdate('2');
    assert.equal(payloads.length,0);assert.equal(errors.at(-1),failed+' failed');
    assert.equal(calls.at(-1).method,'FreeCertificate');assert.equal(x.auditSubmitting,false);count++;
  }
  let x=await ready({FindCertificates:{success:true,data:[]}});
  await x.onUpdate('2');assert.equal(payloads.length,0);assert.ok(errors.at(-1).includes('未读取到'));count++;
  x=await ready({Lookup:{success:false,message:'service offline'}});
  assert.equal(errors[0],'service offline');assert.equal(x.certificateLoading,false);count++;
  x=await ready();responses.FindCertificates={success:true,data:[]};await x.onUpdate('2');
  assert.equal(payloads.length,0);assert.ok(errors.at(-1).includes('已不可用'));count++;
  x=await ready({FindCertificates:{success:true,data:[subject,'/C=CN/CN=other']}});
  await x.onUpdate('2');assert.ok(errors.at(-1).includes('请选择'));assert.equal(payloads.length,0);count++;
  x=await ready({FindCertificates:{success:true,data:[subject,'/C=CN/O=other/CN=审计员']}});
  x.selectedCertificate=subject;await x.onUpdate('2');assert.ok(errors.at(-1).includes('同名'));assert.equal(payloads.length,0);count++;
  x=await ready();x.formCRL.PINStr='';await x.onUpdate('2');assert.equal(payloads.length,0);assert.ok(errors.at(-1).includes('PIN'));count++;
  x=await ready();
  let release;responses.CheckPIN=(cb)=>{release=()=>cb({success:true,data:true});};
  const pending=x.onUpdate('2');
  while (!release) await new Promise(resolve=>setImmediate(resolve));
  await x.onUpdate('1');release();await pending;assert.equal(payloads.length,1);count++;
  x=await ready();x.$commonJs.getMethodData=async()=>({data:{code:900000,msg:'backend failed'}});
  await x.onUpdate('2');assert.equal(errors.at(-1),'backend failed');assert.equal(goBack,0);assert.equal(calls.at(-1).method,'FreeCertificate');count++;
  x=await ready();x.$commonJs.getMethodData=async()=>{throw Error('network failed')};
  await x.onUpdate('2');assert.equal(errors.at(-1),'network failed');assert.equal(calls.at(-1).method,'FreeCertificate');count++;
  console.log(count+' audit flow checks passed (mock USBKey and backend; GBK bytes, Chinese CN, pass/reject, failures, unplug, multiple keys, duplicate submit, cleanup)');
}
run().catch(error=>{console.error(error);process.exitCode=1;});
