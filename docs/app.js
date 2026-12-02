"use strict";

const get = (id) => document.getElementById(id);
const titles = {
  package: "Package", process: "Process", dependency: "Dependency", syscall: "System call",
  directory_category: "Directory", network_evidence: "Network", behavior_pattern: "Pattern", pattern_step: "Step",
};
const tabs = Array.from(get("tabs").querySelectorAll("button"));
const percentage = new Intl.NumberFormat("en", { style: "percent", maximumFractionDigits: 2 });
const modelNames = [["graphsage", "Typed GraphSAGE"], ["xgboost", "XGBoost"]];
const caseName = (item) => item.id === "sample-a" ? "Sample A" : "Sample B";
const decision = (prediction) => prediction.positive ? "Malicious" : "Benign";

let cases = [];
let current;
let points = [];
let selected = 0;
let revealed = 0;
let timer;
let started = false;

function el(tag, text) {
  const element = document.createElement(tag);
  if (text !== undefined) element.textContent = text;
  return element;
}

function setView(id) {
  for (const tab of tabs) {
    const active = tab.dataset.view === id;
    tab.setAttribute("aria-pressed", String(active));
    get(tab.dataset.view).hidden = !active;
  }
  if (id === "evidence") updateGraph();
}

function showCase(id) {
  clearInterval(timer);
  current = cases.find((item) => item.id === id);
  get("case").value = id;
  get("selected-case").textContent = current.id;
  get("case-topic").textContent = current.title;
  get("case").disabled = false;
  get("start").disabled = false;
  get("start").textContent = "Start Analysis";
  get("status").textContent = "READY · NOT STARTED";
  get("staging").hidden = false;
  get("graph-interface").hidden = true;
  get("cards").hidden = true;
  started = false;
  for (const tab of tabs.slice(1)) tab.disabled = true;
  setView("evidence");
}

function positionNodes(item) {
  const depths = Array(item.nodes.length).fill(Infinity);
  depths[0] = 0;
  for (let depth = 0; depth < item.nodes.length; depth++) {
    for (const edge of item.edges) {
      if (depths[edge.from] === depth && depths[edge.to] === Infinity) depths[edge.to] = depth + 1;
    }
  }
  const maxDepth = Math.max(1, ...depths.filter(Number.isFinite));
  const groups = Array.from({ length: maxDepth + 1 }, () => []);
  depths.forEach((depth, index) => groups[Number.isFinite(depth) ? depth : maxDepth].push(index));
  const layout = Array(item.nodes.length);
  groups.forEach((column, x) => column.forEach((id, y) => {
    layout[id] = { x: 12 + 76 * x / maxDepth, y: column.length === 1 ? 50 : 11 + 78 * y / (column.length - 1) };
  }));
  const rowCount = Math.max(...groups.map((group) => group.length));
  get("plot").style.minHeight = `${Math.max(21, rowCount * 4.2)}rem`;
  return layout;
}

function relation(edge) {
  const nodes = current.nodes;
  return `${nodes[edge.from].label} → ${nodes[edge.to].label} · ${edge.type.replaceAll("_", " ")}`;
}

function inspect(index) {
  selected = index;
  const node = current.nodes[index];
  get("node-title").textContent = node.label;
  get("node-type").textContent = titles[node.type];
  for (const [id, child] of Array.from(get("nodes").children).entries()) child.setAttribute("aria-pressed", String(id === index));
  const links = current.edges.slice(0, revealed).filter((edge) => edge.from === index || edge.to === index);
  get("relations").replaceChildren(...(links.length ? links.map((edge) => el("li", relation(edge))) : [el("li", "Connections appear as the saved evidence is revealed.")]));
}

function updateGraph() {
  if (!started || get("evidence").hidden) return;
  const canvas = get("edges");
  const { width, height } = canvas.getBoundingClientRect();
  const scale = Math.min(window.devicePixelRatio || 1, 2);
  canvas.width = Math.round(width * scale);
  canvas.height = Math.round(height * scale);
  const context = canvas.getContext("2d");
  context.scale(scale, scale);
  const visible = new Set([0]);
  const supportingNodes = new Set();
  const finished = revealed === current.edges.length;
  const currentEdge = finished ? undefined : current.edges[revealed - 1];
  const accent = current.predictions.graphsage.positive ? "#ff97a7" : "#86edc4";
  for (const edge of current.edges.slice(0, revealed)) {
    visible.add(edge.from);
    visible.add(edge.to);
    const from = points[edge.from];
    const to = points[edge.to];
    const highlighted = finished && edge.supporting;
    if (highlighted) {
      supportingNodes.add(edge.from);
      supportingNodes.add(edge.to);
    }
    context.strokeStyle = edge === currentEdge ? "#8ceaf6" : highlighted ? accent : "#6085a7";
    context.lineWidth = edge === currentEdge || highlighted ? 2.6 : 1.4;
    context.setLineDash(edge.type === "followed_by" ? [5, 5] : []);
    context.beginPath();
    context.moveTo(from.x * width / 100, from.y * height / 100);
    context.lineTo(to.x * width / 100, to.y * height / 100);
    context.stroke();
  }
  for (const [index, button] of Array.from(get("nodes").children).entries()) {
    button.hidden = !visible.has(index);
    button.classList.toggle("current", currentEdge?.to === index);
    button.classList.toggle("supporting", supportingNodes.has(index));
  }
  inspect(selected);
}

function updateLog() {
  const finished = revealed === current.edges.length;
  const log = get("log-entries");
  for (const [index, item] of Array.from(log.children).entries()) {
    item.hidden = index >= revealed;
    item.classList.toggle("is-supporting", finished && current.edges[index].supporting);
    if (!finished && index === revealed - 1) item.setAttribute("aria-current", "step");
    else item.removeAttribute("aria-current");
  }
  if (!finished && revealed > 0) log.scrollTop = log.scrollHeight;
  if (finished) log.scrollTop = 0;
  get("log-count").textContent = `${revealed} / ${current.edges.length}`;
  get("log-note").textContent = finished
    ? "Highlighted relations are the explainer-selected evidence."
    : "Relations appear in explanation rank order.";
}

function completeReplay() {
  clearInterval(timer);
  revealed = current.edges.length;
  get("skip").hidden = true;
  get("status").textContent = "REPLAY COMPLETE";
  updateGraph();
  updateLog();
}

function reveal() {
  clearInterval(timer);
  if (get("mode").value === "complete" || window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
    completeReplay();
    return;
  }
  revealed = 0;
  inspect(0);
  get("skip").hidden = false;
  get("status").textContent = "REPLAYING SAVED EVIDENCE";
  updateGraph();
  updateLog();
  timer = setInterval(() => {
    revealed++;
    if (revealed >= current.edges.length) completeReplay();
    else {
      updateGraph();
      updateLog();
    }
  }, 135);
}

function startAnalysis() {
  started = true;
  get("cards").hidden = false;
  get("staging").hidden = true;
  get("graph-interface").hidden = false;
  get("start").textContent = "Replay Analysis";
  for (const tab of tabs.slice(1)) tab.disabled = false;
  points = positionNodes(current);
  get("nodes").replaceChildren(...current.nodes.map((node, index) => {
    const button = el("button");
    button.type = "button";
    button.className = "node";
    button.style.left = `${points[index].x}%`;
    button.style.top = `${points[index].y}%`;
    button.append(el("small", titles[node.type]), el("span", node.label));
    button.addEventListener("click", () => inspect(index));
    return button;
  }));
  const { graphsage, xgboost } = current.predictions;
  const predicted = get("gnn-class");
  predicted.textContent = decision(graphsage);
  predicted.className = graphsage.positive ? "positive" : "negative";
  get("plot").dataset.signal = graphsage.positive ? "positive" : "negative";
  get("gnn-score").textContent = percentage.format(graphsage.score);
  get("score-ring").style.setProperty("--value", percentage.format(graphsage.score));
  get("agreement").textContent = graphsage.positive === xgboost.positive ? "Agree" : "Disagree";
  get("log-entries").replaceChildren(...current.edges.map((edge) => {
    const row = el("li");
    const button = el("button", relation(edge));
    button.type = "button";
    button.addEventListener("click", () => inspect(edge.to));
    row.append(button);
    return row;
  }));
  get("ranked").replaceChildren(...current.edges.map((edge) => {
    const item = el("li", relation(edge) + (edge.supporting ? " · Selected evidence" : ""));
    item.classList.toggle("is-supporting", edge.supporting);
    return item;
  }));
  get("comparison-scores").replaceChildren(...modelNames.flatMap(([key, label]) => {
    const model = current.predictions[key];
    return [el("span", `${label} · ${decision(model)}`), el("strong", percentage.format(model.score))];
  }));
  get("graph-count").textContent = `${current.nodes.length} / ${current.edges.length}`;
  revealed = 0;
  selected = 0;
  get("mode").value = "replay";
  setView("evidence");
  reveal();
}

async function load() {
  get("load-error").hidden = true;
  try {
    const response = await fetch("./showcase.json?v=console-3", { credentials: "omit" });
    if (!response.ok) throw new Error("Demo data unavailable");
    const data = await response.json();
    if (data.schema !== 3 || data.source !== "synthetic_precomputed" || data.cases.length !== 2) throw new Error("Unexpected data");
    cases = data.cases;
    get("case").replaceChildren(...cases.map((item) => {
      const choice = el("option", caseName(item));
      choice.value = item.id;
      return choice;
    }));
    get("quick").replaceChildren(...cases.map((item) => {
      const button = el("button", caseName(item));
      button.type = "button";
      button.addEventListener("click", () => { showCase(item.id); get("start").focus(); });
      return button;
    }));
    showCase(cases[0].id);
  } catch {
    get("load-error").hidden = false;
    get("status").textContent = "Cases unavailable";
  }
}

get("case").addEventListener("change", () => showCase(get("case").value));
get("start").addEventListener("click", startAnalysis);
get("mode").addEventListener("change", reveal);
get("skip").addEventListener("click", completeReplay);
get("retry").addEventListener("click", load);
for (const tab of tabs) tab.addEventListener("click", () => setView(tab.dataset.view));
new ResizeObserver(updateGraph).observe(get("plot"));
load();
