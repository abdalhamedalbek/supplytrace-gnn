"use strict";

const byId = (id) => document.getElementById(id);
const typeNames = {
  package: "Package", process: "Process", dependency: "Dependency", syscall: "System call",
  directory_category: "Directory category", network_evidence: "Network evidence",
  behavior_pattern: "Behavior pattern", pattern_step: "Pattern step",
};

let showcase;
let example;
let selected;
let pooled = false;

function element(tag, text) {
  const item = document.createElement(tag);
  if (text !== undefined) item.textContent = text;
  return item;
}

function addOption(select, id, label) {
  const option = element("option", label);
  option.value = id;
  select.append(option);
}

function inspect(node) {
  selected = node.id;
  for (const button of byId("nodes").children) {
    button.setAttribute("aria-pressed", String(button.dataset.nodeId === selected));
  }
  byId("node-type").textContent = typeNames[node.type];
  byId("node-title").textContent = node.label;
  byId("node-description").textContent = node.description;
  const displayNames = Object.fromEntries(example.nodes.map((item) => [item.id, item.label]));
  const relations = example.edges.filter((edge) => edge.from === selected || edge.to === selected);
  byId("relations").replaceChildren(...relations.map((edge) =>
    element("li", `${displayNames[edge.from]} → ${displayNames[edge.to]} · ${edge.type.replaceAll("_", " ")}`)));
}

function drawEdges() {
  if (!example || pooled) return;
  const canvas = byId("connections");
  const { width, height } = canvas.getBoundingClientRect();
  const pixelRatio = Math.min(2, window.devicePixelRatio || 1);
  canvas.width = Math.round(width * pixelRatio);
  canvas.height = Math.round(height * pixelRatio);
  const context = canvas.getContext("2d");
  context.scale(pixelRatio, pixelRatio);
  const nodes = new Map(example.nodes.map((node) => [node.id, node]));
  const focus = byId("focus").checked;

  for (const edge of example.edges) {
    const source = nodes.get(edge.from);
    const target = nodes.get(edge.to);
    const highlighted = focus && source.focus && target.focus;
    context.strokeStyle = highlighted ? "#facd88" : focus ? "#3b5364" : "#759ba9";
    context.lineWidth = highlighted ? 2.5 : 1.45;
    context.setLineDash(edge.type === "followed_by" ? [5, 4] : []);
    context.beginPath();
    context.moveTo(source.x * width / 100, source.y * height / 100);
    context.lineTo(target.x * width / 100, target.y * height / 100);
    context.stroke();
  }
}

function refreshHighlight() {
  const focus = byId("focus").checked;
  for (const [index, button] of Array.from(byId("nodes").children).entries()) {
    button.classList.toggle("is-focus", focus && example.nodes[index].focus);
    button.classList.toggle("is-muted", focus && !example.nodes[index].focus);
  }
  byId("view-description").textContent = pooled
    ? `Same ${example.nodes.length} nodes summarized as counts. Edge connectivity is omitted.`
    : focus ? "Highlighted connections illustrate evidence an analyst could inspect."
      : `${example.nodes.length} evidence nodes · ${example.edges.length} typed relations`;
  drawEdges();
}

function showExample() {
  example = showcase.examples.find((item) => item.id === byId("case").value);
  byId("case-summary").textContent = example.summary;
  const counts = new Map();
  const buttons = example.nodes.map((node) => {
    counts.set(node.type, (counts.get(node.type) || 0) + 1);
    const button = element("button");
    button.type = "button";
    button.classList.add("graph-node");
    button.classList.toggle("is-root", node.type === "package");
    button.dataset.nodeId = node.id;
    button.style.left = `${node.x}%`;
    button.style.top = `${node.y}%`;
    button.append(element("small", typeNames[node.type]), element("span", node.label));
    button.addEventListener("click", () => inspect(node));
    return button;
  });
  byId("nodes").replaceChildren(...buttons);
  byId("counts").replaceChildren(...Array.from(counts.entries()).flatMap(([type, count]) =>
    [element("dt", typeNames[type]), element("dd", String(count))]));
  inspect(example.nodes[0]);
  refreshHighlight();
}

function setView(usePooled) {
  pooled = usePooled;
  byId("typed").setAttribute("aria-pressed", String(!pooled));
  byId("pooled").setAttribute("aria-pressed", String(pooled));
  byId("graph").hidden = pooled;
  byId("pooled-view").hidden = !pooled;
  byId("detail").hidden = pooled;
  byId("pooled-detail").hidden = !pooled;
  byId("focus").disabled = pooled;
  refreshHighlight();
}

async function load() {
  byId("loading").hidden = false;
  byId("failure").hidden = true;
  try {
    const response = await fetch("./showcase.json", { credentials: "omit" });
    if (!response.ok) throw new Error("Demo data unavailable");
    showcase = await response.json();
    if (showcase.schema !== 1 || showcase.example_data !== "synthetic") throw new Error("Unexpected demo data");
    byId("case").replaceChildren();
    for (const item of showcase.examples) addOption(byId("case"), item.id, item.label);
    byId("explorer").hidden = false;
    showExample();
  } catch {
    byId("explorer").hidden = true;
    byId("failure").hidden = false;
  } finally {
    byId("loading").hidden = true;
  }
}

byId("case").addEventListener("change", showExample);
byId("typed").addEventListener("click", () => setView(false));
byId("pooled").addEventListener("click", () => setView(true));
byId("focus").addEventListener("change", refreshHighlight);
byId("retry").addEventListener("click", load);
new ResizeObserver(drawEdges).observe(byId("graph"));
load();
