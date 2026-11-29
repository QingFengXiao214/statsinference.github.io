'use strict';
// Stress suites are separate from the official Test results.
(function(){
 const host=document.getElementById('stress-view');
 const nav=document.getElementById('benchmark-views');
 if(!host||!nav)return;
 const esc=value=>String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 const suites=()=>window.ArenaTestView?.getSuites()||[];
 const numeric=value=>typeof value==='number'&&Number.isFinite(value);
 const num=value=>numeric(value)?(value<0?'−':'')+Math.abs(value).toFixed(4):'—';
 const coverage=(metric,precision=1)=>metric&&numeric(metric.coverage)&&Number.isInteger(metric.hits)&&Number.isInteger(metric.n)?`${(100*metric.coverage).toFixed(precision)}% <span class="stress-count">(${metric.hits}/${metric.n})</span>`:'—';
 const td=(metric,key)=>key==='coverage'?coverage(metric):num(metric?.[key]);
 let domain='ate', suiteId=null, rows=[];
 let selected='test', selectedMechanism=null, expanded=null, openCase=null;
 const stressSuites={
  ate:{
   title:'ATE stress test',
   file:'data/ate-stress.json',
   report:'ate/StatArena_ATE_Stress_Test_Results.pdf',
   coveragePrecision:2,
   truthNote:'Truth is specific to each population'
  },
  cate:{
   title:'CATE stress test',
   file:'data/cate-stress.json',
   report:'cate/StatArena_CATE_Stress_Test_Results.pdf',
   coveragePrecision:2,
   truthNote:'Truth is specific to each population at a query point held fixed across settings'
  },
  did_sc:{
   title:'DiD stress test',
   file:'data/did-stress.json',
   report:'did/StatArena_DiD_Stress_Test_Results.pdf',
   truthNote:'Population ATT is specific to each parameter draw and assignment condition'
  },
  iv:{
   title:'IV stress test',
   file:'data/iv-stress.json',
   report:'iv/IV_Stress_Test_2200_Tables_Revised.pdf',
   coveragePrecision:2,
   truthNote:'True LATE: 1'
  },
  mediation:{
   leaderboardId:'mediation-fivefold-2026-11-16',
   title:'Mediation stress test',
   file:'data/mediation-stress.json',
   methods:{'MediPFN':'medipfn','Linear':'linear','RF + bootstrap':'random-forest','XGB-TD':'xgboost','CatBoost-TD':'catboost'}
  },
  proximal:{
   leaderboardId:'proximal-unified-2026-11-16-normalized',
   title:'Proximal stress test',
   file:'data/proximal-stress.json',
   report:'proximal/stress-test-results.pdf',
   methods:{'ProximalFM':'proximalfm','RF + bootstrap':'random-forest','Linear + GMM':'linear','XGB-TD + GMM':'xgboost','CatBoost-TD + GMM':'catboost'}
  }
 };
 const loadedSuites=new Map();
 function identity(row,config){
  // Only exact suite/source identities are mapped. Reviewed submissions are separate methods.
  if(!config?.methods||suiteId!==config.leaderboardId||row.status==='reviewed')return null;
  return Object.hasOwn(config.methods,row.source_method)?config.methods[row.source_method]:null;
 }
 function loadSuite(config){
  const requestedDomain=domain;
  const state=loadedSuites.get(requestedDomain);
  if(state)return state;
  const resource={status:'loading'};
  loadedSuites.set(requestedDomain,resource);
  fetch(config.file,{cache:'no-cache'}).then(response=>{
   if(!response.ok)throw Error('Stress test data request failed');
   return response.json();
  }).then(result=>{
   if(result?.schemaVersion!==1||!Number.isSafeInteger(result.suite?.totalTables)||!result.summary||
      ![result.cases,result.methods,result.settings,result.mechanisms].every(Array.isArray)||!result.mechanisms.length){
    throw Error('Invalid stress test data');
   }
   resource.data=result;
   resource.status='ready';
  }).catch(err=>{
   resource.status='error';
   console.error(err);
  }).finally(()=>{
   if(domain===requestedDomain)render();
  });
  return resource;
 }
 function name(row){
  if(row.method==='Linear')return 'Regularized Linear';
  if(row.method==='XGB-TD')return 'XGBoost';
  if(row.method==='CatBoost-TD')return 'CatBoost';
  return row.method;
 }
 function methodEntries(config,data){
  if(data&&!config.methods)return data.methods.map(method=>({id:method.id,label:method.label}));
  return rows.map(row=>({id:identity(row,config),label:name(row)}));
 }
 function render(){
  const active=selected==='stress';
  for(const b of nav.querySelectorAll('[data-benchmark-view]')){
   const on=b.dataset.benchmarkView===selected;b.classList.toggle('active',on);b.setAttribute('aria-pressed',String(on));
  }
  host.hidden=!active;
  if(active){
   document.getElementById('table').hidden=true;
   document.querySelector('.test-controls').hidden=true;
   document.getElementById('methodology').hidden=true;
   document.getElementById('coming-soon').hidden=true;
  }
  if(!active)return;
  const config=Object.hasOwn(stressSuites,domain)?stressSuites[domain]:null;
  const state=config?loadSuite(config):null;
  const data=state?.data;
  const title=config?.title||'Stress test';
  let description='No stress-test results have been reported for this domain.';
  if(state?.status==='loading')description='Loading stress-test results…';
  else if(state?.status==='error')description='Stress-test results are temporarily unavailable.';
  else if(data)description='';
  const note=[data?.suite.summaryNote,data?.suite.note].filter(Boolean).map(note=>`<p>${esc(note)}</p>`).join('');
  const report=data&&config.report?`<p><a class="stress-report-link" href="${esc(config.report)}">Full results report (PDF)</a> · <a class="stress-report-link" href="${esc(config.report)}" download>Download PDF</a></p>`:'';
  const count=data?`<span class="stress-suite-count">${esc(data.suite.totalTables.toLocaleString('en-US'))} tables · ${esc(data.suite.caseCount)} cases</span>`:'';
  const eyebrow=domain==='proximal'?'':'<span class="stress-eyebrow">EXPLORATORY RESULTS</span>';
  const entries=methodEntries(config,data);
  const body=entries.length?entries.map(({id,label})=>{
   const metric=data&&id?data.summary[id]:null;
   const open=metric&&expanded===id;
   const method=metric?`<button class="stress-method-button" data-stress-method="${esc(id)}" aria-expanded="${open}">${esc(label)}<span aria-hidden="true">${open?'⌃':'⌄'}</span></button>`:esc(label);
   const detail=open?methodDetail(data,id):'';
   return `<tr><th scope="row">${method}</th><td>${td(metric,'bias')}</td><td>${td(metric,'rmse')}</td><td>${coverage(metric,config?.coveragePrecision)}</td><td>${td(metric,'meanCiLength')}</td><td>${metric?esc(metric.tableCount??metric.n):'—'}</td></tr>${detail}`;
  }).join(''):'<tr><td class="stress-empty" colspan="6">No methods available —</td></tr>';
  const footer=data?'— Not reported. Select a method to explore the settings and cases.':'— Not reported.';
  host.innerHTML=`<div class="stress-intro"><div>${eyebrow}<h2>${esc(title)}</h2>${description?`<p>${esc(description)}</p>`:''}${note}${report}</div>${count}</div><div class="stress-table-wrap" role="region" tabindex="0" aria-label="Stress test summary"><table class="stress-table"><caption class="sr-only">Stress test summary by method</caption><thead><tr><th scope="col">Method</th><th scope="col">Bias</th><th scope="col">RMSE</th><th scope="col">95% coverage</th><th scope="col">Mean CI length</th><th scope="col">Tables</th></tr></thead><tbody>${body}</tbody></table></div><p class="stress-note">${footer}</p>`;
 }
 function methodDetail(data,id){
  const method=data.methods.find(m=>m.id===id);if(!method)return '';
  const pooledCases=data.pooledCases||[];
  const mechanisms=pooledCases.length?[{
   id:'all',
   label:`All ${data.mechanisms.length} DGP families`,
   description:`Pooled results across ${pooledCases[0].n} simulated tables per setting.`
  },...data.mechanisms]:data.mechanisms;
  const mechanism=mechanisms.find(m=>m.id===selectedMechanism)||mechanisms[0];
  const options=mechanisms.map(m=>`<option value="${esc(m.id)}"${m.id===mechanism.id?' selected':''}>${esc(m.label)}</option>`).join('');
  const cases=mechanism.id==='all'?pooledCases:data.cases;
  const caseRows=data.settings.map(setting=>{
   const item=cases.find(c=>c.settingId===setting.id&&c.mechanismId===mechanism.id);
   if(!item)return '';
   const metric=item.results[id],isOpen=openCase===item.id;
   return `<tr><th scope="row"><button type="button" class="stress-case-button" data-stress-case="${esc(item.id)}" aria-expanded="${isOpen}">${esc(setting.label)} <span aria-hidden="true">${isOpen?'⌃':'↗'}</span></button></th><td>${td(metric,'bias')}</td><td>${td(metric,'rmse')}</td><td>${td(metric,'coverage')}</td><td>${td(metric,'meanCiLength')}</td><td>${esc(item.n)}</td></tr>${isOpen?caseDetail(data,item,setting,mechanism):''}`;
  }).join('');
  const methodNote=domain==='iv'?[method.estimator,method.folds,method.interval,method.settings].filter(Boolean).map(text=>esc(text.replace(/\.$/,''))+'. ').join(''):domain==='did_sc'?[method.estimator,method.interval].filter(Boolean).map(text=>esc(text)+'. ').join(''):'';
  const comparisons=mechanism.id==='all'?pairedChanges(data,id,pooledCases[0].n):'';
  return `<tr class="stress-detail-row"><td colspan="6"><div class="stress-method-detail"><div class="stress-detail-heading"><div><h3>${esc(method.label)} · settings</h3><p>${methodNote}Choose a mechanism, then open a setting to compare all methods in that case.</p></div><label>Mechanism <select class="stress-mechanism" aria-label="Select mechanism">${options}</select></label></div><p class="stress-mechanism-description">${esc(mechanism?.description||'')}</p><div class="stress-table-wrap"><table class="stress-table stress-cases-table"><thead><tr><th scope="col">Setting</th><th scope="col">Bias</th><th scope="col">RMSE</th><th scope="col">95% coverage</th><th scope="col">Mean CI length</th><th scope="col">Tables</th></tr></thead><tbody>${caseRows}</tbody></table></div>${comparisons}</div></td></tr>`;
 }
 function pairedChanges(data,id,pairLimit){
  const paired=data.paired?.filter(item=>item.method===id)||[];
  if(!paired.length)return '';
  const pairedRows=paired.map(item=>{const setting=data.settings.find(s=>s.id===item.scenario);return `<tr><th scope="row">${esc(setting?.label||item.scenario)}</th><td>${num(item.deltaRmse)}</td><td>${(item.deltaCoveragePp<0?'−':'')+Math.abs(item.deltaCoveragePp).toFixed(1)} pp</td><td>${num(item.deltaMeanWidth)}</td><td>${esc(item.paired)}/${esc(pairLimit)}${item.checkpointCount>1?` <span class="stress-count">(${esc(item.pairedEvaluations)} evaluations)</span>`:''}</td></tr>`;}).join('');
  return `<div class="stress-detail-heading"><h3 class="stress-paired-heading">Paired change from the original setting</h3></div><p class="stress-mechanism-description">Changes are computed on the same prior-draw IDs. Positive RMSE and interval-width values indicate an increase; coverage is shown in percentage points.</p><div class="stress-table-wrap"><table class="stress-table stress-cases-table"><thead><tr><th scope="col">Setting</th><th scope="col">Δ RMSE</th><th scope="col">Δ coverage</th><th scope="col">Δ mean CI length</th><th scope="col">Paired</th></tr></thead><tbody>${pairedRows}</tbody></table></div>`;
 }
 function caseDetail(data,item,setting,mechanism){
  const rows=data.methods.map(method=>{
   const metric=item.results[method.id];
   return `<tr><th scope="row">${esc(method.label)}</th><td>${td(metric,'bias')}</td><td>${td(metric,'rmse')}</td><td>${td(metric,'coverage')}</td><td>${td(metric,'meanCiLength')}</td><td>${esc(metric?.tableCount??metric?.n??'—')}</td></tr>`;
  }).join('');
  const truth=esc(data.suite.truthNote||stressSuites[domain]?.truthNote||`True NIE: ${num(data.suite.truth)}`);
  return `<tr class="stress-case-detail-row"><td colspan="6"><div class="stress-case-detail"><h4>${esc(setting.label)} · ${esc(mechanism.label)}</h4><p>${esc(setting.description)} ${esc(mechanism.description)}</p><p>Target: ${esc(data.suite.target)} · ${truth} · Sample size: ${esc(setting.sampleSize)} · ${esc(item.n)} simulated tables</p><div class="stress-table-wrap"><table class="stress-table stress-comparison-table"><thead><tr><th scope="col">Method</th><th scope="col">Bias</th><th scope="col">RMSE</th><th scope="col">95% coverage</th><th scope="col">Mean CI length</th><th scope="col">Tables</th></tr></thead><tbody>${rows}</tbody></table></div>${caseDocumentation(item.documentation)}</div></td></tr>`;
 }
 function caseDocumentation(doc){
  if(!doc||!Array.isArray(doc.equations)||!Array.isArray(doc.variables)||!doc.dag)return '';
  const graph=caseDag(doc.dag);
  const equations=doc.equations.map(eq=>`<div class="stress-equation"><strong>${esc(eq.label)}</strong><span>${esc(eq.text)}</span></div>`).join('');
  const symbols=doc.variables.map(v=>`<tr><th scope="row">${esc(v.symbol)}</th><td>${esc(v.description)}</td></tr>`).join('');
  return `<details class="stress-documentation"><summary>Variables, structural equations and DAG</summary><div class="stress-documentation-content"><h5>DAG</h5>${graph}<p>${esc(doc.dag.note||'')}</p><h5>Variables and generation process</h5><div class="stress-equations">${equations}</div><p>${esc(doc.samplingNote||'')}</p><p>${esc(doc.generatorNote||'')}</p><h5>Symbols</h5><div class="stress-table-wrap"><table class="stress-symbols"><tbody>${symbols}</tbody></table></div></div></details>`;
 }
 function caseDag(dag){
  const proximal=dag.layout==='proximal';
  const paths=proximal?{
   'XU>W':'M 317 51 L 130 112','XU>A':'M 362 53 L 491 110','XU>Y':'M 337 66 L 323 188',
   'XU>Z':'M 359 27 C 480 -7, 632 49, 609 188','W>Y':'M 127 131 L 296 204',
   'A>Y':'M 493 133 L 344 203','Z>A':'M 582 195 L 533 141'
  }:{
   'X>A':'M 318 55 L 130 166','X>M':'M 340 66 L 340 155','X>Y':'M 362 55 L 550 166',
   'A>M':'M 129 180 L 315 180','M>Y':'M 365 180 L 551 180',
   'A>Y':'M 126 192 C 215 265, 465 265, 554 192'
  };
  const edges=Array.isArray(dag.edges)?dag.edges.map(e=>paths[`${e.from}>${e.to}`]).filter(Boolean):[];
  const extra=Array.isArray(dag.nodes)&&dag.nodes.some(n=>n.id==='X_extra');
  const base=proximal?[['X,U',340,42],['W',105,122],['A',515,122],['Y',320,214],['Z',599,214]]:
   [['X',340,42],['A',105,180],['M',340,180],['Y',575,180]];
  const edgeMarkup=edges.map(p=>`<path d="${esc(p)}" marker-end="url(#stress-dag-arrow)"/>`).join('');
  const nodeMarkup=base.map(([label,x,y])=>`<g><circle cx="${x}" cy="${y}" r="24"/><text x="${x}" y="${y+6}" text-anchor="middle">${esc(label)}</text></g>`).join('');
  const extraMarkup=extra?'<g><rect x="38" y="19" width="120" height="46" rx="20"/><text x="98" y="47" text-anchor="middle">X extra</text></g>':'';
  const label=proximal?'Grouped baseline variables X and latent U point to A, W, Z and Y. Z points to A. A and W point to Y.':
   'Grouped causal diagram. X points to treatment, mediator, and outcome. Treatment points to mediator and outcome. Mediator points to outcome.';
  return `<svg class="stress-dag" viewBox="0 0 680 260" role="img" aria-label="${label}${extra?' Additional covariates are independent.':''}"><defs><marker id="stress-dag-arrow" markerWidth="8" markerHeight="8" refX="7" refY="4" orient="auto" markerUnits="strokeWidth"><path d="M 0 0 L 8 4 L 0 8 z"/></marker></defs><g class="stress-dag-edges">${edgeMarkup}</g><g class="stress-dag-nodes">${nodeMarkup}${extraMarkup}</g></svg>`;
 }
 nav.addEventListener('click',event=>{
  const b=event.target.closest('[data-benchmark-view]');if(!b)return;
  selected=b.dataset.benchmarkView;expanded=null;openCase=null;
  if(selected==='test'){
   const coming=!suites().some(s=>s.domain===domain)&&['nonparametric_regression','quantile','semi_supervised','missing_data'].includes(domain);
   document.getElementById('table').hidden=coming;
   document.querySelector('.test-controls').hidden=coming;
   document.getElementById('methodology').hidden=coming;
   document.getElementById('coming-soon').hidden=!coming;
  }
  render();
 });
 // The existing domain header link should always reveal its target leaderboard.
 document.addEventListener('click',event=>{
  if(selected==='stress'&&event.target.closest('a[href="#table"]'))nav.querySelector('[data-benchmark-view="test"]').click();
 });
 host.addEventListener('click',event=>{
  const b=event.target.closest('[data-stress-method]');
  if(b){expanded=expanded===b.dataset.stressMethod?null:b.dataset.stressMethod;openCase=null;render();host.querySelector(`[data-stress-method="${CSS.escape(b.dataset.stressMethod)}"]`)?.focus();return;}
  const c=event.target.closest('[data-stress-case]');
  if(c){openCase=openCase===c.dataset.stressCase?null:c.dataset.stressCase;render();host.querySelector(`[data-stress-case="${CSS.escape(c.dataset.stressCase)}"]`)?.focus();}
 });
 host.addEventListener('change',event=>{
  if(event.target.matches('.stress-mechanism')){selectedMechanism=event.target.value;openCase=null;render();host.querySelector('.stress-mechanism')?.focus();}
 });
 document.addEventListener('arena:domain-render',event=>{
  const info=event.detail;
  if(domain!==info.domain){expanded=null;openCase=null;selectedMechanism=null;}
  domain=info.domain;suiteId=info.suiteId;rows=info.rows||[];
  render();
 });
 const params=new URLSearchParams(location.hash.slice(1));
 domain=params.get('domain')||'ate';
 if(params.get('view')==='stress')selected='stress';
 const initial=suites().find(s=>s.domain===domain);suiteId=initial?.id||null;rows=initial?.rows||[];
 render();
})();
