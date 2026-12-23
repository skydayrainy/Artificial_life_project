"use strict";

const data = window.escapeStudy;
const byId = id => document.getElementById(id);
const number = n => n.toLocaleString("en-GB");
const percent = (v, digits = 2) => (v * 100).toFixed(digits) + "%";
function points(v, digits = 2) {
  const magnitude = (100 * Math.abs(v)).toFixed(digits);
  const sign = Number(magnitude) === 0 ? "" : v < 0 ? "−" : "+";
  return sign + magnitude;
}
function selectButton(container, chosen) {
  for (const button of container.querySelectorAll("button")) {
    button.setAttribute("aria-pressed", String(chosen === button));
  }
}

function drawTrace(side) {
  const trace = data.example;
  const before = trace.states[side];
  const after = trace.states[side ? 2 : 3];
  function row(name, state) {
    const bits = Array.from(state.bits, (value, index) => {
      const active = index === state.bits.length - trace.bit_from_right;
      return '<span class="' + (active ? 'chosen' : '') + '">' + value + '</span>';
    }).join("");
    return '<div class="trace-row"><span>' + name + '</span><div class="genotype">' +
      bits + '</div><strong>' + state.fitness.toFixed(5) + '</strong></div>';
  }
  byId("trace").innerHTML = row(side ? "B" : "A", before) + row("Flip 8", after);
  const delta = after.fitness - before.fitness;
  byId("traceNote").textContent = "Flip bit 8 from the right. Fitness " +
    (delta > 0 ? "rises by " : "falls by ") + Math.abs(delta).toFixed(5) +
    (side ? ". The search accepts this move." : ". This alternative would be rejected.");
  byId("traceSource").textContent = "The one-bit run visited A at evaluation 44, B at 67 and the improved genotype at 68. A and B have identical fitness. The flip from A is a computed alternative. This example was selected to show a sign change. N = 12, K = 2, p = 0.5, landscape 5, start index 1.";
}
for (const b of byId("traceChoice").querySelectorAll("button")) {
  b.onclick = () => {
    selectButton(byId("traceChoice"), b);
    drawTrace(Number(b.dataset.side));
  };
}
drawTrace(1);

const groupSelect = byId("group");
for (const key of Object.keys(data.group)) {
  if (/^N\d/.test(key)) byId("settings").append(new Option(key.replaceAll("_", " · "), key));
  if (/^\d+$/.test(key)) byId("times").append(new Option("Evaluation " + key, key));
}
let horizon = 32;
function renderComparison() {
  const key = groupSelect.value;
  const group = data.group[key];
  const levels = group.probabilities[horizon];
  const delta = levels.mixed - levels.one;
  const scale = [0.01,0.02,0.05,0.1,0.2,0.4,0.6,0.8,1].find(v => v >= Math.max(levels.mixed, levels.one, levels.strict)) || 1;
  byId("bars").replaceChildren();
  for (const [name, value, colour] of [["One bit", levels.one, ""], ["Mixed",levels.mixed,"green"], ["Mixed, strict",levels.strict,"amber"]]) {
    const bar = document.createElement("div");
    bar.className = "bar-row";
    bar.innerHTML = '<span>' + name + '</span><div class="track"><div class="fill ' + colour +
      '" style="width:' + Math.min(100,100*value/scale) + '%"></div></div><span>' + percent(value) + '</span>';
    byId("bars").append(bar);
  }
  byId("scale").textContent = "Scale 0 to " + percent(scale, 0);
  byId("sampleSize").textContent = number(group.n) + " checkpoints across " + group.landscapes +
    " landscapes. Strict search rejects equal fitness. All other rules accept it.";
  byId("effect").innerHTML = points(delta) + " <small>percentage points</small>";
  const interval = data.intervals[key]?.mutation;
  byId("interval").textContent = horizon === 32 && interval ?
    "95% interval " + interval.ci95.map(v=>points(v)).join(" to ") : "Descriptive comparison";
  const message = key==="closed" ? "A fitter genotype cannot be reached with one-bit moves alone." :
    key==="open" ? "A one-bit route already exists. Wider proposals can displace useful attempts." :
    "Both operators start at exactly the same checkpoints.";
  byId("explain").textContent = message + " The horizon is " + horizon + (horizon===1 ? " proposal." : " proposals.");
  const parts = [["Displaced one-bit attempts",levels.hold-levels.one],
    ["Improving two-bit moves",levels.direct-levels.hold],["Neutral two-bit moves",levels.mixed-levels.direct]];
  byId("mechanism").innerHTML = parts.map(([label,value])=>
    "<div>"+label+"<strong>"+points(value,3)+" pp</strong></div>").join("");
  byId("drift").textContent = "With the same mixed proposals, accepting equal fitness changes the chance of improvement by " +
    points(levels.mixed-levels.strict,3) + " percentage points compared with strict hill climbing.";
}
groupSelect.onchange = renderComparison;
for (const b of byId("horizons").querySelectorAll("button")) {
  b.onclick = () => {
    horizon = Number(b.textContent);
    selectButton(byId("horizons"),b);
    renderComparison();
  };
}
byId("reset").onclick = () => {
  groupSelect.value = "all";
  byId("horizons").querySelectorAll("button")[2].click();
};
renderComparison();

function reading(label,value) {
  return '<div class="reading"><span>'+label+'</span><strong>'+value+'</strong></div>';
}
const overall = data.group.all;
const primary = data.intervals.all.decision_gain;
byId("decisions").innerHTML = reading("Without revisit features",percent(overall.baseline_chosen,4))+
  reading("With revisit features",percent(overall.revisit_chosen,4))+
  reading("Always use the mixture",percent(overall.probabilities[32].mixed,4))+
  reading("Perfect offline choice",percent(overall.perfect,4));
byId("decisionNote").textContent = "Mean 32-step escape probability. Adding revisits changed the estimate by "+
  points(primary.mean,4)+" percentage points (95% interval "+primary.ci95.map(v=>points(v,4)).join(" to ")+
  "). The fitted models chose differently at "+overall.changed+" of "+number(overall.n)+" checkpoints. "+
  data.group.without_revisit.changed+" differences occurred without a recent revisit because other coefficients also differed.";
function renderDetector() {
  const sample = data.diagnostic.all;
  const tests = sample.rules[byId("rule").value];
  byId("detector").innerHTML = reading("True alerts / all alerts",number(tests.hits)+" / "+number(tests.flagged))+
    reading("Precision",percent(tests.precision))+
    reading("Drift-required cases detected",number(tests.hits)+" / "+number(sample.events))+
    reading("Recall",percent(tests.recall))+
    reading("False alerts",number(tests.false_positives));
}
byId("rule").onchange = renderDetector;
renderDetector();

function renderMemory(key) {
  const counts = data.memory.diagnostic.by_time;
  const short = key === "local";
  byId("memoryBars").innerHTML = [33,129,257,481].map(t => {
    const c = counts[t], share = c[key] / c.active;
    return '<div class="bar-row"><span>Eval. '+t+'</span><div class="track" title="'+c[key]+' / '+c.active+'"><div class="fill '+
      (short ? 'amber':'green')+'" style="width:'+100*share+'%"></div></div><span>'+percent(share,1)+'</span></div>';
  }).join("");
  const late = counts[481], totals = counts.all;
  const hits = totals[key+"_hits"], alerts = totals[key];
  byId("memoryExplanation").textContent = "At evaluation 481, "+late[key]+" of "+late.active+
    " active windows contained a return. "+(short ?
    "Forgetting older visits removes "+number((totals.revisit-totals.revisit_hits)-(alerts-hits))+
    " false alerts across all four evaluations, but misses "+(totals.revisit_hits-hits)+" more cases." :
    "The return flag now selects exactly the same windows as the neutral-move flag. In "+late.all_returns+
    " of them, every neutral move was a return.");
  byId("memoryResults").innerHTML = reading("True alerts / all alerts",number(hits)+" / "+number(alerts))+
    reading("Precision",percent(hits/alerts))+reading("Recall",percent(hits/totals.events));
}
for(const b of byId("memoryChoice").querySelectorAll("button")){
  b.onclick=()=>{selectButton(byId("memoryChoice"),b);renderMemory(b.dataset.memory)};
}
renderMemory("revisit");

byId("export").onclick = () => {
  const lines=["group,checkpoints,landscapes,horizon,one_bit_pct,hold_pct,direct_pct,mixed_pct,strict_pct,mixed_minus_one_pp"];
  for(const [name,g] of Object.entries(data.group)) {
    for(const [h,probs] of Object.entries(g.probabilities)) {
      const vals = [probs.one,probs.hold,probs.direct,probs.mixed,probs.strict,probs.mixed-probs.one];
      lines.push([name,g.n,g.landscapes,h,...vals.map(v=>(100*v).toFixed(8))].join(","));
    }
  }
  const file = URL.createObjectURL(new Blob([lines.join("\r\n")],{type:"text/csv;charset=utf-8"}));
  const link = document.createElement("a");
  link.href=file;
  link.download="NKp_group_means.csv";
  link.click();
  setTimeout(()=>URL.revokeObjectURL(file),2000);
};

const sample="instance,replicate,policy,final_score,m,evaluations\nuf20-91/uf20-0465.cnf,0,onebit,90,91,2049\nuf20-91/uf20-0465.cnf,0,fixed,90,91,2049\nuf20-91/uf20-0465.cnf,0,stagnation,90,91,2049\nuf20-91/uf20-0465.cnf,0,online_base,90,91,2049\nuf20-91/uf20-0465.cnf,0,online_revisit,90,91,2049\nuf20-91/uf20-0465.cnf,1,onebit,90,91,2049\nuf20-91/uf20-0465.cnf,1,fixed,90,91,2049\nuf20-91/uf20-0465.cnf,1,stagnation,90,91,2049\nuf20-91/uf20-0465.cnf,1,online_base,90,91,2049\nuf20-91/uf20-0465.cnf,1,online_revisit,90,91,2049\nuf20-91/uf20-0465.cnf,2,onebit,91,91,2049\nuf20-91/uf20-0465.cnf,2,fixed,91,91,2049\nuf20-91/uf20-0465.cnf,2,stagnation,90,91,2049\nuf20-91/uf20-0465.cnf,2,online_base,91,91,2049\nuf20-91/uf20-0465.cnf,2,online_revisit,91,91,2049";
const statusLine=document.querySelector("#status");
const table=document.querySelector("#results");
const picker=document.querySelector("#file");
let revision=0;

function clearView(message){
  table.hidden=true;
  table.tBodies[0].replaceChildren();
  statusLine.textContent=message;
}
// Exported project CSVs have scalar, unquoted fields and one run per line.
function scan(text,label){
  clearView("");
  const lines=text.replace(/^\uFEFF/,"").trim().split(/\r?\n/);
  const headers=lines.shift().split(",");
  const required=["instance","policy","replicate","m","final_score","evaluations"];
  const columns=required.map(k=>headers.indexOf(k));
  if(columns.includes(-1)||new Set(headers).size!==headers.length)throw Error("Choose a project test_runs.csv with the expected column names.");
  if(!lines.length)throw Error("The file contains no run rows.");
  const policies=new Map(),instances=new Set(),keys=new Set();
  for(const [i,line] of lines.entries()){
    const fields=line.split(",");
    const [instance,policy,rep,m,score,budget]=columns.map(j=>fields[j]);
    const integer=v=>/^\d+$/.test(v)&&Number.isSafeInteger(Number(v));
    if(fields.length!==headers.length||!instance||!policy||![rep,m,score,budget].every(integer)||+m===0||+budget===0||+score>+m)throw Error("Invalid project result on line "+(i+2)+".");
    const key=JSON.stringify([instance,policy,+rep]);
    if(keys.has(key))throw Error("Duplicate run on line "+(i+2)+".");
    keys.add(key);instances.add(instance);
    const entry=policies.get(policy)||{runs:0,solved:0,loss:0};
    entry.runs++;entry.solved+=Number(+score===+m);entry.loss+=(+m-score)/m;
    policies.set(policy,entry);
  }
  for(const [policy,p] of policies){
    const row=table.tBodies[0].insertRow();
    for(const value of [policy,p.runs,p.solved,(100*p.loss/p.runs).toFixed(4)])row.insertCell().textContent=value;
  }
  table.hidden=false;
  statusLine.textContent=label+" · "+keys.size.toLocaleString("en-GB")+" runs · "+instances.size+" distinct formula"+(instances.size===1?"":"s");
}
document.querySelector("#example").onclick=()=>{
  ++revision;picker.value="";scan(sample,"Recorded example from the online experiment");
};
picker.onchange=async()=>{
  const request=++revision,file=picker.files[0];
  clearView("");
  if(!file)return;
  try{
    if(file.size>12*1024*1024)throw Error("Select the per-run CSV (up to 12 MB).");
    const content=await file.text();
    if(request===revision)scan(content,file.name);
  }catch(e){if(request===revision)clearView(e.message);}
};
