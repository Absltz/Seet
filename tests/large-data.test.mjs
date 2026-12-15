import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {strToU8, zipSync} from 'fflate';
import read from 'read-excel-file/node';
import {fromMatrix, validateDataset} from '../src/data.mjs';
import {dimensionsFor} from '../src/analysis.mjs';

test('multi-dimensional imports retain fields and support monthly aggregation across 7300 rows',async()=>{
 const matrix=[['日期','家庭','用电量（kWh）','费用（元）'],...Array.from({length:7300},(_,i)=>[new Date(Date.UTC(2025,0,1+i%365)),`H${i%20}`,1,0.5])];
 const d=fromMatrix(matrix,'用电');
 const {buildView, defaultView, chartAvailability, dataProfile}=await import('../src/analysis.mjs');
 assert.equal(d.rows.length,7300);
 assert.deepEqual(d.dimensions.map(x=>x.key),['日期','家庭']);
 assert.equal(d.dimensions[0].type,'date');
 assert.equal(d.rows[0]['家庭'],'H0');
 const v=buildView(d,{...defaultView(d),groupBy:'日期',granularity:'month',aggregation:'sum'});
 assert.equal(v.rows.length,12); assert.equal(v.rows.reduce((s,r)=>s+r.用电量,0),7300);
 assert.equal(v.rows[0].name,'2025-01');
 assert.equal(chartAvailability(v,'用电量','pie').ok,true);
 assert.equal(validateDataset(d).dimensions.length,2);
 assert.equal(dataProfile(d).rowCount,7300);
});
test('grouping and filtering do not alter the raw table, missing stays missing',async()=>{
 const d=fromMatrix([['门店','天气','营业额（元）'],['A','晴',10],['A','雨',null],['B','晴',20]]);
 const {buildView,chartAvailability}=await import('../src/analysis.mjs');
 const v=buildView(d,{groupBy:'门店',granularity:'none',aggregation:'sum',filters:[{field:'天气',op:'eq',value:'晴'}]});
 assert.deepEqual(v.rows.map(r=>r.营业额),[10,20]); assert.equal(d.rows.length,3);
 assert.equal(chartAvailability({...v,rows:[{name:'A',营业额:-1}]},'营业额','pie').ok,false);
});
test('Excel workbooks preserve every source row and dimension',async ()=>{
 // Build a tiny worksheet in memory so a clean checkout needs no local workbooks.
 const main='http://schemas.openxmlformats.org/spreadsheetml/2006/main';
 const rel='http://schemas.openxmlformats.org/officeDocument/2006/relationships';
 const workbook=zipSync({
  'xl/workbook.xml':strToU8(`<workbook xmlns="${main}" xmlns:r="${rel}"><sheets><sheet name="Test" sheetId="1" r:id="rId1"/></sheets></workbook>`),
  'xl/_rels/workbook.xml.rels':strToU8(`<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="${rel}/worksheet" Target="worksheets/sheet1.xml"/></Relationships>`),
  'xl/worksheets/sheet1.xml':strToU8(`<worksheet xmlns="${main}"><sheetData>
   <row r="1"><c r="A1" t="inlineStr"><is><t>分类</t></is></c><c r="B1" t="inlineStr"><is><t>数量</t></is></c></row>
   <row r="2"><c r="A2" t="inlineStr"><is><t>A</t></is></c><c r="B2"><v>0</v></c></row>
   <row r="3"><c r="A3" t="inlineStr"><is><t>B</t></is></c><c r="B3"><v>2</v></c></row>
  </sheetData></worksheet>`),
 });
 async function check(input,file){
  const [{data}]=await read(input); const d=fromMatrix(data,file);
  assert.equal(d.rows.length,data.length-1,file); assert.ok(dimensionsFor(d).length>=1,file);
  assert.equal(d.metrics.length+dimensionsFor(d).length,data[0].length,file);
  assert.equal(validateDataset(d).rows.length,d.rows.length,file);
  return d;
 }
 const generated=await check(Buffer.from(workbook),'test.xlsx');
 assert.deepEqual(generated.rows.map(row=>row.数量),[0,2]);
 const root=process.env.SEET_EXTRA_FIXTURES;
 if(root) for(const file of fs.readdirSync(root).filter(f=>/\.xlsx$/i.test(f))) await check(root+'/'+file,file);
});
