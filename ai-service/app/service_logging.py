import json
import logging
from contextvars import ContextVar

LOGGER_NAME = "ai_service"
RECORD_ATTRIBUTES = frozenset(vars(logging.makeLogRecord({}))) | {"message", "asctime"}

current_request_id: ContextVar[str | None] = ContextVar("current_request_id", default=None)


class RequestIdFilter(logging.Filter):
    def filter(self, record: logging.LogRecord) -> bool:
        request_id = current_request_id.get()
        if request_id is not None:
            record.request_id = request_id
        return True


class JsonLineFormatter(logging.Formatter):
    """Una línea JSON por registro, con los campos de `extra`, para filtrar en los logs de Render."""

    def format(self, record: logging.LogRecord) -> str:
        fields = {key: value for key, value in vars(record).items() if key not in RECORD_ATTRIBUTES}
        line = {"nivel": record.levelname, "evento": record.getMessage(), **fields}
        if record.exc_info:
            line["traza"] = self.formatException(record.exc_info)
        return json.dumps(line, ensure_ascii=False, default=str)


def configure_logging(level: str) -> None:
    logger = logging.getLogger(LOGGER_NAME)
    logger.setLevel(level)
    logger.propagate = False
    if all(handler.get_name() != LOGGER_NAME for handler in logger.handlers):
        handler = logging.StreamHandler()
        handler.set_name(LOGGER_NAME)
        handler.addFilter(RequestIdFilter())
        handler.setFormatter(JsonLineFormatter())
        logger.addHandler(handler)
