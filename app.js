'use strict';
// Pure matching engine, with UTF-16 offsets matching JavaScript strings.
const ROUND={'(':')','（':'）'}, CLOSE=new Set(Object.values(ROUND));
const BREAK=/[\r\n\u0007\u000b\u000c]/u;
function positions(text){
 const marks=Array(text.length).fill('outside');let stack=[],pairs=[],invalid=0;
 const finish=()=>{if(stack.length){invalid++;stack=[];pairs=[];}};
 for(let i=0;i<text.length;i++){
  const ch=text[i];if(BREAK.test(ch)){finish();continue;}
  if(Object.hasOwn(ROUND,ch)){marks[i]='delimiter';stack.push({i,ch});}
  else if(CLOSE.has(ch)){marks[i]='delimiter';if(stack.length&&ROUND[stack.at(-1).ch]===ch){const left=stack.pop();pairs.push([left.i,i]);if(!stack.length){for(const [a,b] of pairs)for(let j=a+1;j<b;j++)if(marks[j]!=='delimiter')marks[j]='inside';pairs=[];}}else{invalid++;stack=[];pairs=[];}}
 }
 finish();return {marks,invalid};
}
function kind(ch){if(/^\p{Script=Han}$/u.test(ch))return 'han';if(/^\p{Script=Latin}$/u.test(ch)&&/^\p{L}$/u.test(ch))return 'latin';if(/^\p{Nd}$/u.test(ch))return 'number';if(/^\p{P}$/u.test(ch))return 'punct';return 'other';}
function formatMatches(text,rule,lo=0,hi=text.length){
 const {marks,invalid}=positions(text);if(rule.position!=='any'&&invalid)return {matches:[],invalid};
 const all=rule.types.includes('all'),chars=[];for(let i=0;i<text.length;){const ch=String.fromCodePoint(text.codePointAt(i));chars.push({ch,i,end:i+ch.length,t:kind(ch),pos:marks[i]});i+=ch.length;}
 const raw=[];let run=null;
 const flush=()=>{if(run){const value=text.slice(run.start,run.end);const leading=value.match(/^\s*/u)[0].length,trailing=value.match(/\s*$/u)[0].length;const a=run.start+leading,b=run.end-trailing;if(a<b)raw.push({start:a,end:b,text:text.slice(a,b),type:run.type});run=null;}};
 const allowed=c=>c.i>=lo&&c.end<=hi&&!BREAK.test(c.ch)&&(rule.position==='any'||c.pos===rule.position)&&(all||rule.types.includes(c.t));
 for(let n=0;n<chars.length;n++){const c=chars[n],next=chars[n+1];let ok=allowed(c),type=all?'all':c.t;
  if(!all&&c.ch===' '&&run?.type==='latin'&&next?.t==='latin'&&allowed(next)&&c.i>=lo&&c.end<=hi&&(rule.position==='any'||c.pos===rule.position)){ok=true;type='latin';}
  if(!ok){flush();continue;}if(run&&(run.end!==c.i||run.type!==type||run.pos!==c.pos&&rule.position!=='any'))flush();if(!run)run={start:c.i,end:c.end,type,pos:c.pos};else run.end=c.end;
 }flush();return {matches:raw,invalid};
}
function textMatches(text,rule,lo=0,hi=text.length){
 const matches=[];if(rule.operation==='replace'){let i=lo;while((i=text.indexOf(rule.find,i))!==-1&&i+rule.find.length<=hi){const end=i+rule.find.length;if(rule.find!==rule.replace)matches.push({start:i,end,text:rule.find,replacement:rule.replace,type:'replace'});i=end;}}
 else{const map=rule.operation==='half'?{'（':'(','）':')'}:{'(':'（',')':'）'};for(let i=lo;i<hi;i++)if(Object.hasOwn(map,text[i]))matches.push({start:i,end:i+1,text:text[i],replacement:map[text[i]],type:'replace'});}
 return {matches,invalid:0};
}
function occurrence(text,ch,at){let count=0,index=-1,ordinal=-1;while((index=text.indexOf(ch,index+1))!==-1){if(index===at)ordinal=count;count++;}if(ordinal<0)throw Error('文字边界校验失败。');return {ch,count,ordinal};}
function anchors(text,m){const first=String.fromCodePoint(text.codePointAt(m.start));const last=Array.from(m.text).at(-1);return {first:occurrence(text,first,m.start),last:occurrence(text,last,m.end-last.length)};}
function sameSnapshot(a,b){return JSON.stringify(a)===JSON.stringify(b);}
if(typeof module!=='undefined')module.exports={positions,kind,formatMatches,textMatches,anchors,sameSnapshot};
if(typeof document!=='undefined'){
const $=id=>document.getElementById(id),props=['color','size','name','bold','italic','underline','highlight'];
let ready=false,busy=false,mode='format',preview=null,excluded=new Set(),page=0;const PAGE=75,MAX=5000;
const types=Array.from(document.querySelectorAll('.type'));
const labels={all:'全部文字',han:'中文',latin:'英文',number:'数字',punct:'标点符号',replace:'文本处理'};

const translations={"正在连接 Word…": "Connecting to Word…", "批量排版": "Formatting", "文本处理": "Text tools", "修改范围": "Scope", "全文正文": "Document body", "当前选区": "Selection", "识别条件": "Match criteria", "内容类型（可多选）": "Content type (multi-select)", "全部文字": "All text", "中文": "Chinese", "英文": "English", "数字": "Numbers", "标点符号": "Punctuation", "所在位置": "Position", "不限位置": "Anywhere", "括号内部（不含括号）": "Inside parentheses (excluding brackets)", "括号外部（不含括号）": "Outside parentheses (excluding brackets)", "修改属性": "Formatting", "字体": "Font", "常用字体": "Common fonts", "宋体 · Songti SC": "Songti SC", "苹方 · PingFang SC": "PingFang SC", "黑体 · Heiti SC": "Heiti SC", "楷体 · Kaiti SC": "Kaiti SC", "自定义字体…": "Custom font…", "字体名称": "Font name", "输入已安装字体名称": "Enter an installed font", "字号": "Size", "颜色": "Color", "文字颜色": "Text color", "加粗": "Bold", "取消加粗": "Remove bold", "斜体": "Italic", "取消斜体": "Remove italic", "下划线": "Underline", "单下划线": "Single underline", "取消下划线": "Remove underline", "高亮": "Highlight", "黄色": "Yellow", "绿色": "Green", "青色": "Cyan", "粉色": "Pink", "浅灰色": "Light gray", "取消高亮": "Remove highlight", "未勾选的属性保持原样。每次操作只应用一套格式。": "Unchecked properties stay unchanged. One format per operation.", "处理方式": "Operation", "中文圆括号 → 英文圆括号": "Full-width → half-width parentheses", "英文圆括号 → 中文圆括号": "Half-width → full-width parentheses", "关键词替换（区分大小写）": "Find and replace (case-sensitive)", "查找": "Find", "替换为（留空则删除）": "Replace with (empty = delete)", "关键词替换可能改变被替换文字自身的格式。": "Replacement may change formatting of the replaced text.", "匹配结果": "Matches", "取消勾选仅排除本次修改，不会删除正文。": "Uncheck to exclude; document text is not deleted.", "全选": "Select all", "反选": "Invert", "上一页": "Previous", "下一页": "Next", "应用排版": "Apply format", "应用替换": "Apply replacement", "扫描预览": "Scan & preview", "重新扫描": "Rescan", "请选择条件，然后扫描。": "Choose settings, then scan.", "文档不上传 · 可通过 Word 撤销": "No document uploads · Undo in Word", "工具模式": "Tool mode", "设置已改变，请重新扫描。": "Settings changed. Scan again.", "请输入非空、单行关键词。": "Enter a non-empty, single-line search term.", "请至少选择一种内容类型。": "Select at least one content type.", "请输入有效字号（1–1638 pt）。": "Enter a valid size (1–1638 pt).", "请输入字体名称。": "Enter a font name.", "请至少勾选一种修改属性。": "Select at least one formatting property.", "此功能需要 WordApi 1.3。": "WordApi 1.3 is required.", "请先在 Word 正文中选中文字。": "Select text in the Word document first.", "选区位置校验失败，请重新选择正文。": "Selection verification failed. Select the text again.", "未找到正文内的选区（暂不支持页眉、脚注等）。": "No selection in document body (headers and footnotes are not supported).", "Word 返回的字符位置与正文不一致，已停止以避免误改。请缩小选区或排除特殊字符。": "Word returned inconsistent character positions. Narrow the selection or exclude special characters.", "匹配位置校验失败，未执行修改。": "Match verification failed. Nothing was changed.", "（删除）": "(delete)", "定位": "Locate", "没有符合条件的内容。": "No matches.", "正在扫描正文…": "Scanning document…", "正文或选区已改变，请重新扫描后再操作。": "Document or selection changed. Scan again.", "已定位该匹配，未修改文档。": "Match located. Document unchanged.", "正在校验匹配位置…": "Verifying matches…", "可能已执行部分修改，请检查正文，按需撤销。": "Some changes may have been applied. Check the document and undo if needed.", "Office.js 未加载，请重新打开插件。": "Office.js did not load. Reopen the add-in.", "● 已连接 Microsoft Word": "● Connected to Microsoft Word", "请在 Word 中打开此插件。": "Open this add-in in Word.", "文字边界校验失败。": "Text boundary verification failed."};
let language='zh';let statusSource='请选择条件，然后扫描。';
const tr=s=>language==='en'?(translations[s]||s):s;
const staticText=[],staticAttrs=[];
const walker=document.createTreeWalker(document.body,NodeFilter.SHOW_TEXT);
while(walker.nextNode()){const node=walker.currentNode,key=node.nodeValue.trim();if(Object.hasOwn(translations,key))staticText.push([node,key,node.nodeValue]);}
for(const el of document.querySelectorAll('[aria-label],[placeholder]'))for(const attr of ['aria-label','placeholder']){const key=el.getAttribute(attr);if(key&&Object.hasOwn(translations,key))staticAttrs.push([el,attr,key]);}
const storeKey='formatflow.preferences.v04';
const savedFields=['position','font-preset','bulk-name','bulk-size','bulk-color','bulk-bold','bulk-italic','bulk-underline','bulk-highlight','text-mode','type-all',...props.map(x=>'use-'+x)];
function savePreferences(){try{const fields={};for(const id of savedFields){const el=$(id);fields[id]=el.type==='checkbox'?el.checked:el.value;}localStorage.setItem(storeKey,JSON.stringify({language,scope:document.querySelector('input[name=scope]:checked').value,types:types.map(x=>x.checked),fields,mode}));}catch(e){/* storage may be unavailable */}}
function restorePreferences(){try{const s=JSON.parse(localStorage.getItem(storeKey)||'null');if(!s)return;language=s.language==='en'?'en':'zh';for(const id of savedFields){const el=$(id),v=s.fields?.[id];if(el.type==='checkbox'&&typeof v==='boolean')el.checked=v;else if(el.type!=='checkbox'&&typeof v==='string'&&(el.tagName!=='SELECT'||Array.from(el.options).some(o=>o.value===v)))el.value=v;}if(Array.isArray(s.types))types.forEach((el,i)=>{el.checked=!!s.types[i]});for(const el of document.querySelectorAll('input[name=scope]'))el.checked=el.value===(s.scope==='selection'?'selection':'body');mode=s.mode==='text'?'text':'format';}catch(e){/* use defaults */}}
function translateMessage(s){if(language!=='en')return s;if(translations[s])return translations[s];return s.replace(/找到 (\d+) 处匹配。/g,'Found $1 matches.').replace(' 已跳过括号未正确配对的段落。',' Skipped paragraphs with unmatched parentheses.').replace(' 尚未修改文档。',' Document unchanged.').replace(/已完成 (\d+) 处(排版|替换)。如需撤销，请使用 Word 的撤销功能。/g,(_,n,op)=>`Completed ${n} ${op==='排版'?'formatting changes':'replacements'}. Use Word Undo if needed.`).replace(/匹配超过 (\d+) 处，请缩小选区或减少识别类型后重试。/g,'More than $1 matches. Narrow the selection or criteria.').replace('可能已执行部分修改，请检查正文，按需撤销。',translations['可能已执行部分修改，请检查正文，按需撤销。']);}
let connectionSource='正在连接 Word…';
function setConnection(s){connectionSource=s;$('connection').textContent=tr(s);}
function updateLanguage(){document.documentElement.lang=language==='en'?'en':'zh-CN';for(const [node,key,original] of staticText)node.nodeValue=language==='en'?original.replace(key,tr(key)):original;for(const [el,attr,key] of staticAttrs)el.setAttribute(attr,tr(key));$('lang-zh').setAttribute('aria-pressed',String(language==='zh'));$('lang-en').setAttribute('aria-pressed',String(language==='en'));$('status').textContent=translateMessage(statusSource);setConnection(connectionSource);if(preview)render();syncControls();}

const exact={matchCase:true,matchWildcards:false,ignorePunct:false,ignoreSpace:false,matchWholeWord:false};
function message(t,error=false){statusSource=t;$('status').textContent=translateMessage(t);$('status').classList.toggle('error',error);}
function syncControls(){
 $('scan').textContent=tr(preview?'重新扫描':'扫描预览');if(!preview)$('apply').textContent=tr(mode==='format'?'应用排版':'应用替换');$('lang-zh').disabled=busy;$('lang-en').disabled=busy;
 for(const id of ['tab-format','tab-text','scan'])$(id).disabled=busy||(id==='scan'&&!ready);
 for(const el of document.querySelectorAll('input,select'))el.disabled=busy;
 for(const p of props){const enabled=$('use-'+p).checked&&!busy;if(p==='name'){$('font-preset').disabled=!enabled;$('bulk-name').disabled=!enabled;$('bulk-name').hidden=$('font-preset').value!=='custom';}else $('bulk-'+p).disabled=!enabled;}
 $('apply').disabled=busy||!ready||!preview||preview.matches.length===excluded.size;
 for(const id of ['check-all','invert'])$(id).disabled=busy||!preview?.matches.length;
 $('prev-page').disabled=busy||page===0;$('next-page').disabled=busy||!preview||(page+1)*PAGE>=preview.matches.length;
 for(const el of document.querySelectorAll('.locate'))el.disabled=busy;
}
function invalidate(){savePreferences();preview=null;excluded.clear();page=0;$('review').hidden=true;message('设置已改变，请重新扫描。');syncControls();}
function getRule(){const scope=document.querySelector('input[name=scope]:checked').value;
 if(mode==='text'){const operation=$('text-mode').value,find=$('find-text').value,replace=$('replace-text').value;if(operation==='replace'&&(!find.trim()||BREAK.test(find)||BREAK.test(replace)))throw Error('请输入非空、单行关键词。');return {mode,scope,operation,find,replace};}
 const selected=$('type-all').checked?['all']:types.filter(x=>x.checked).map(x=>x.value);if(!selected.length)throw Error('请至少选择一种内容类型。');return {mode,scope,types:selected,position:$('position').value};}
function settings(){const out={};for(const key of props){if(!$('use-'+key).checked)continue;const val=key==='name'&&$('font-preset').value!=='custom'?$('font-preset').value:$('bulk-'+key).value;
 if(key==='size'){const n=Number(val);if(!val||!Number.isFinite(n)||n<1||n>1638)throw Error('请输入有效字号（1–1638 pt）。');out.size=n;}
 else if(key==='name'){if(!val.trim())throw Error('请输入字体名称。');out.name=val.trim();}
 else if(key==='bold'||key==='italic')out[key]=val==='on';else if(key==='highlight')out.highlightColor=val==='none'?null:val;else out[key]=val;
 }if(!Object.keys(out).length)throw Error('请至少勾选一种修改属性。');return out;}
function switchMode(m){mode=m;$('format-panel').hidden=m!=='format';$('text-panel').hidden=m!=='text';for(const k of ['format','text']){$('tab-'+k).classList.toggle('active',k===m);$('tab-'+k).setAttribute('aria-pressed',String(k===m));}invalidate();}
$('tab-format').onclick=()=>switchMode('format');$('tab-text').onclick=()=>switchMode('text');
$('type-all').onchange=()=>{if($('type-all').checked)types.forEach(x=>x.checked=false);invalidate();};types.forEach(x=>x.onchange=()=>{if(x.checked)$('type-all').checked=false;invalidate();});
for(const el of document.querySelectorAll('input[name=scope],#position,#find-text,#replace-text'))el.addEventListener('input',invalidate);
$('text-mode').onchange=()=>{$('replace-fields').hidden=$('text-mode').value!=='replace';invalidate();};
for(const p of props){$('use-'+p).onchange=invalidate;$('bulk-'+p).oninput=invalidate;}$('font-preset').onchange=invalidate;
// Re-scan both document text and exact selection offsets before applying anything.
async function scanDocument(context,rule){
 if(!Office.context.requirements.isSetSupported('WordApi','1.3'))throw Error('此功能需要 WordApi 1.3。');
 const ps=context.document.body.paragraphs;ps.load('items/text');const selected=rule.scope==='selection'?context.document.getSelection():null;if(selected)selected.load('text');await context.sync();
 if(selected&&!selected.text.trim())throw Error('请先在 Word 正文中选中文字。');
 const plans=ps.items.map((p,i)=>({p,i,base:p.getRange('Content')}));for(const x of plans)x.base.load('text');await context.sync();
 if(selected){for(const x of plans){x.clip=x.base.intersectWithOrNullObject(selected);x.clip.load('text');}await context.sync();for(const x of plans){if(!x.clip.isNullObject&&x.clip.text.length){x.prefix=x.base.getRange('Start').expandTo(x.clip.getRange('Start'));x.prefix.load('text');}}await context.sync();}
 const snapshot=[],matches=[];let invalid=0;
 for(const x of plans){const text=x.base.text;let lo=0,hi=text.length;if(selected){if(!x.prefix){lo=hi=0;}else{lo=x.prefix.text.length;hi=lo+x.clip.text.length;if(text.slice(0,lo)!==x.prefix.text||text.slice(lo,hi)!==x.clip.text)throw Error('选区位置校验失败，请重新选择正文。');}}
  snapshot.push({text,lo,hi});if(hi<=lo)continue;
  const found=rule.mode==='format'?formatMatches(text,rule,lo,hi):textMatches(text,rule,lo,hi);invalid+=found.invalid;
  for(const m of found.matches){matches.push({...m,p:x.i,id:matches.length,before:text.slice(Math.max(0,m.start-25),m.start),after:text.slice(m.end,m.end+25)});if(matches.length>MAX)throw Error('匹配超过 '+MAX+' 处，请缩小选区或减少识别类型后重试。');}
 }
 if(selected&&!snapshot.some(x=>x.hi>x.lo))throw Error('未找到正文内的选区（暂不支持页眉、脚注等）。');
 return {plans,snapshot,matches,invalid};
}
// Locate each boundary by character occurrence, then verify the exact prefix and text.
// This preserves existing formatting, including repeated identical strings.
async function locate(context,found,matches){
 const tasks=new Map(),items=[];
 for(const m of matches){const p=found.plans[m.p],a=anchors(p.base.text,m);for(const boundary of [a.first,a.last]){const key=JSON.stringify([m.p,boundary.ch]);if(!tasks.has(key)){const query=boundary.ch==='^'?'^^':boundary.ch;const result=p.base.search(query,exact);result.load('items/text');tasks.set(key,{result,boundary});}}items.push({m,p,a});}
 if(tasks.size)await context.sync();
 for(const t of tasks.values()){t.hits=t.result.items.filter(r=>r.text===t.boundary.ch);if(t.hits.length!==t.boundary.count)throw Error('Word 返回的字符位置与正文不一致，已停止以避免误改。请缩小选区或排除特殊字符。');}
 for(const x of items){const get=a=>tasks.get(JSON.stringify([x.m.p,a.ch])).hits[a.ordinal];const start=get(x.a.first),end=get(x.a.last);x.range=x.m.start+x.a.first.ch.length===x.m.end?start:start.getRange('Start').expandTo(end.getRange('End'));x.range.load('text');x.prefix=x.p.base.getRange('Start').expandTo(x.range.getRange('Start'));x.prefix.load('text');}
 if(items.length)await context.sync();
 for(const x of items)if(x.range.text!==x.m.text||x.prefix.text!==x.p.base.text.slice(0,x.m.start))throw Error('匹配位置校验失败，未执行修改。');
 return items;
}
function checked(){return preview?preview.matches.filter(m=>!excluded.has(m.id)):[];}
function render(){const r=$('results');r.replaceChildren();const count=checked().length,n=preview.matches.length;$('count').textContent=(language==='en'?`${count} / ${n} selected`:`已选 ${count} / ${n} 处`);$('check-all').checked=n>0&&count===n;$('check-all').indeterminate=count>0&&count<n;$('page-label').textContent=`${page+1} / ${Math.max(1,Math.ceil(n/PAGE))}`;$('apply').textContent=tr(mode==='format'?'应用排版':'应用替换')+(language==='en'?` (${count})`:`（${count} 处）`);
 for(const m of preview.matches.slice(page*PAGE,(page+1)*PAGE)){const row=document.createElement('div');row.className='match'+(excluded.has(m.id)?' excluded':'');const box=document.createElement('input');box.type='checkbox';box.checked=!excluded.has(m.id);box.setAttribute('aria-label',(language==='en'?`Select match ${m.id+1}`:`选择第 ${m.id+1} 处`));box.onchange=()=>{box.checked?excluded.delete(m.id):excluded.add(m.id);render();};row.append(box);const content=document.createElement('div');content.className='match-body';const title=document.createElement('strong');title.textContent=mode==='format'?m.text:m.text+' → '+(m.replacement||tr('（删除）'));const detail=document.createElement('small');detail.textContent=`${language==='en'?`Paragraph ${m.p+1}`:`第 ${m.p+1} 段`} · ${tr(labels[m.type])}\n${m.before}【${m.text}】${m.after}`;content.append(title,detail);row.append(content);if(preview.rule.scope==='body'){const btn=document.createElement('button');btn.className='locate';btn.textContent=tr('定位');btn.onclick=()=>jump(m);row.append(btn);}r.append(row);}
 if(!n){const empty=document.createElement('p');empty.textContent=tr('没有符合条件的内容。');r.append(empty);}syncControls();}
$('check-all').onchange=()=>{excluded=new Set($('check-all').checked?[]:preview.matches.map(x=>x.id));render();};$('invert').onclick=()=>{excluded=new Set(checked().map(x=>x.id));render();};$('prev-page').onclick=()=>{page--;render();$('results').scrollTop=0;};$('next-page').onclick=()=>{page++;render();$('results').scrollTop=0;};
async function action(work){if(!ready||busy)return;busy=true;syncControls();try{await work();}catch(e){message(e.message||String(e),true);console.error(e);}finally{busy=false;syncControls();}}
$('scan').onclick=()=>action(async()=>{preview=null;excluded.clear();page=0;$('review').hidden=true;const rule=getRule();const config=mode==='format'?settings():null;message('正在扫描正文…');const data=await Word.run(ctx=>scanDocument(ctx,rule).then(({snapshot,matches,invalid})=>({snapshot,matches,invalid})));preview={...data,rule,config};$('review').hidden=false;render();$('review').scrollIntoView({block:'start'});message(`找到 ${data.matches.length} 处匹配。${data.invalid&&rule.position!=='any'?' 已跳过括号未正确配对的段落。':''} 尚未修改文档。`);});
async function verify(context){const found=await scanDocument(context,preview.rule);if(!sameSnapshot(found.snapshot,preview.snapshot)||!sameSnapshot(found.matches,preview.matches)){invalidate();throw Error('正文或选区已改变，请重新扫描后再操作。');}return found;}
async function jump(m){await action(async()=>{await Word.run(async ctx=>{const found=await verify(ctx);const [x]=await locate(ctx,found,[m]);x.range.select();await ctx.sync();});message('已定位该匹配，未修改文档。');});}
$('apply').onclick=()=>action(async()=>{if(!preview||!checked().length)return;const chosen=checked(),config=preview.config,operation=preview.rule.mode;let writing=false;message('正在校验匹配位置…');try{await Word.run(async ctx=>{const found=await verify(ctx);const located=await locate(ctx,found,chosen);if(operation==='format'){const desktop=Office.context.requirements.isSetSupported('WordApiDesktop','1.3');for(const {range} of located)for(const [key,value] of Object.entries(config)){range.font[key]=value;if(key==='name'&&desktop){range.font.nameAscii=value;range.font.nameFarEast=value;range.font.nameOther=value;}}}else{for(const {range,m} of [...located].reverse()){if(m.replacement==='')range.delete();else range.insertText(m.replacement,'Replace');}}writing=true;await ctx.sync();});invalidate();message(`已完成 ${chosen.length} 处${operation==='format'?'排版':'替换'}。如需撤销，请使用 Word 的撤销功能。`);}catch(e){if(writing){invalidate();throw Error((e.message||String(e))+'\n可能已执行部分修改，请检查正文，按需撤销。');}throw e;}});
restorePreferences();$('format-panel').hidden=mode!=='format';$('text-panel').hidden=mode!=='text';for(const k of ['format','text']){$('tab-'+k).classList.toggle('active',k===mode);$('tab-'+k).setAttribute('aria-pressed',String(k===mode));}$('replace-fields').hidden=$('text-mode').value!=='replace';$('lang-zh').onclick=()=>{language='zh';savePreferences();updateLanguage();};$('lang-en').onclick=()=>{language='en';savePreferences();updateLanguage();};updateLanguage();
if(typeof Office==='undefined'){setConnection('Office.js 未加载，请重新打开插件。');}else Office.onReady(info=>{if(info.host===Office.HostType.Word){ready=true;setConnection('● 已连接 Microsoft Word');$('connection').classList.add('connected');syncControls();}else setConnection('请在 Word 中打开此插件。');});syncControls();
}
