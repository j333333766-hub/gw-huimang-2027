// 저장된 내용을 form.hwpx의 {{칸이름}}에 채워 내려받기
function formMap(d){
  const box=b=>b?'■':'□',p=s=>String(s||'').split('_');
  const [y,m,dd]=String(d.at).slice(0,10).split('-').map(Number),ar=String(d.arrive||'').split('-').map(Number);
  const M={성명:d.name,담당교과:d.subj,연락처:d.phone,부임일:ar.length===3?`${ar[0]}. ${ar[1]}. ${ar[2]}.`:'',근무년수:d.years,
    정규:box(d.emp==='정규'),기간제:box(d.emp==='기간제'),전출:box(/전출/.test(d.plan)),휴직:box(/휴직/.test(d.plan)),복직:box(/복직/.test(d.plan)),
    비담임:d.hr==='비담임 희망'?'○':'  ',비담임사유:d.why,부장희망:d.head==='희망'?'○':'  ',기타:d.etc,최근표창:d.award,작성일:`${y}. ${m}. ${dd}.`};
  [1,2,3].forEach(i=>{const q=p(d['d'+i]);M['업무'+i+'부서']=q[0]||'';M['업무'+i]=q.slice(1).join('_');M['담임'+i]=d['h'+i];M['교과'+i]=d['s'+i];M['부장'+i]=d['b'+i]});
  [['업무','w'],['부장','k'],['담임','r']].forEach(([n,k])=>{M[n+'경력총']=d[k+'t']||'  ';[1,2,3].forEach(i=>M[n+'경력'+i]=d[k+i]);[1,2].forEach(i=>M['전입'+n+i]=d[k+'x'+i])});
  return M;
}
async function makeHwpx(d){
  const z=await JSZip.loadAsync(await (await fetch('form.hwpx?v=1')).arrayBuffer());
  const M=formMap(d);
  const esc=s=>String(s??'').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');
  const out=new JSZip();
  for(const n of Object.keys(z.files)){ if(z.files[n].dir)continue;
    if(/section\d+\.xml$|PrvText\.txt$/.test(n)){const raw=/txt$/.test(n);
      const t=(await z.file(n).async('string')).replace(/\{\{(.+?)\}\}/g,(_,k)=>{if(!(k in M))throw new Error('양식 칸 없음: '+k);return raw?String(M[k]??''):esc(M[k])});
      out.file(n,t,{compression:'DEFLATE'})}
    else out.file(n,await z.file(n).async('uint8array'),{compression:n==='mimetype'?'STORE':'DEFLATE'})}
  return out.generateAsync({type:'blob',mimeType:'application/hwp+zip'});
}
async function downloadHwpx(d){const b=await makeHwpx(d),a=document.createElement('a');a.href=URL.createObjectURL(b);a.download=`2027 업무희망원_${d.name}.hwpx`;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),60000)}

// 화면 내용을 한글 양식과 같은 모양으로 인쇄. draft=true면 '제출 전 확인용' 표시
function printForm(d,draft){
  const M=formMap(d),esc=s=>String(s??'').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');
  let el=document.getElementById('sheet');if(!el){el=document.createElement('div');el.id='sheet';document.body.append(el)}
  el.innerHTML=(draft?'<div class="draft">제출 전 확인용 · 이 종이는 제출용이 아닙니다</div>':'')+FORM_HTML.replace(/\{\{(.+?)\}\}/g,(_,k)=>esc(M[k]));
  const t=document.title;document.title=`2027 업무희망원_${d.name}${draft?'(제출 전)':''}`;
  addEventListener('afterprint',()=>{document.title=t},{once:true});window.print();
}
