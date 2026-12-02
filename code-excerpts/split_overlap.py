"""Split audit excerpt from SupplyTrace-GNN."""

import pandas as pd


def _pairwise_overlap_counts(
    frame: pd.DataFrame,
    column: str,
) -> dict[str, int]:
    """Count identifier overlap between every pair of prepared splits."""

    values = {
        split: set(frame.loc[frame["__split"] == split, column].astype(str))
        for split in ("train", "validation", "test")
    }
    return {
        "train_validation": len(values["train"] & values["validation"]),
        "train_test": len(values["train"] & values["test"]),
        "validation_test": len(values["validation"] & values["test"]),
    }
