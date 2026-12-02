# SupplyTrace-GNN

SupplyTrace-GNN is a research project on using evidence from Python package installation to help screen for suspicious packages. It explores how a graph can represent relationships between the behaviors observed during installation.

I carried out the experiments for this collaborative project. This portfolio page shows how to inspect an installation evidence graph and includes a short excerpt from the split audit used in the project.

## Interactive demo

[Open the interactive SupplyTrace-GNN demo](https://abdalhamedalbek.github.io/supplytrace-gnn/)

Choose either of the two synthetic examples and select an evidence node to see its relationships. You can switch to counts by evidence type to see what information is lost when the connections are removed. The browser displays illustrative examples and does not install packages or run a model.

## Code excerpt

[`split_overlap.py`](code-excerpts/split_overlap.py) checks whether the same identifiers appear in more than one prepared split. The public repository contains the browser demo and this excerpt. The full pipeline, dashboard, trained models, and research data are kept private.
