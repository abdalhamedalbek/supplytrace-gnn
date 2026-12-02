# SupplyTrace-GNN

SupplyTrace-GNN is a research project on using evidence from Python package installation to help screen for suspicious packages. It explores how a graph can represent relationships between observed installation behaviors.

I carried out the experiments for this collaborative project. The portfolio console demonstrates the evidence inspection workflow and includes a short excerpt from the split audit.

## Interactive demo

[Open the SupplyTrace-GNN investigation console](https://abdalhamedalbek.github.io/supplytrace-gnn/)

Select a synthetic case and press **Start Analysis**. The summary cards show the saved prediction, score, model agreement, and graph size. The graph and explanation log reveal relations in rank order and highlight the explainer-selected evidence. Select any node or log entry to inspect its connections.

The original GraphSAGE and XGBoost models computed the scores locally on fictional inputs, along with an edge ranking from the original graph explanation method. GitHub Pages replays those saved outputs. These cases were created for the showcase and are outside the research evaluation.

## Code excerpt

[`split_overlap.py`](code-excerpts/split_overlap.py) checks for shared identifiers across prepared splits. The repository contains the static demo and this excerpt. The full pipeline, dashboard, model weights, and original data remain private.
