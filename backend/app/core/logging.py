"""Logging setup used by the FastAPI app and the agent modules."""

import logging


def configure_logging(level: int = logging.INFO) -> None:
    """Configure a readable console format once per process."""
    logging.basicConfig(
        level=level,
        format="%(asctime)s | %(levelname)-8s | %(name)s | %(message)s",
        datefmt="%H:%M:%S",
    )


def get_logger(name: str) -> logging.Logger:
    return logging.getLogger(name)
