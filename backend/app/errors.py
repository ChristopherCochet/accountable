"""Plain errors raised by services, and the one place that turns them into responses."""

from fastapi import FastAPI, Request
from fastapi.exceptions import RequestValidationError
from fastapi.responses import JSONResponse


class AppError(Exception):
    status = 400

    def __init__(self, message: str, field: str | None = None):
        super().__init__(message)
        self.message = message
        self.field = field


class NotFound(AppError):
    status = 404


class Conflict(AppError):
    status = 409


class Invalid(AppError):
    status = 422


def _field_message(error: dict) -> str:
    field = str(error["loc"][-1]).removesuffix("_id").replace("_", " ")
    kind = error["type"]
    if kind == "value_error":
        return error["msg"].removeprefix("Value error, ")
    if kind in ("missing", "string_too_short") or error.get("input") is None:
        article = "an" if field[0] in "aeiou" else "a"
        verb = "Choose" if str(error["loc"][-1]).endswith("_id") else "Enter"
        return f"{verb} {article} {field}"
    if kind == "greater_than_equal":
        return f"Use {error['ctx']['ge']} or more"
    if kind == "less_than_equal":
        return f"Use {error['ctx']['le']} or less"
    if kind == "string_too_long":
        return f"Use at most {error['ctx']['max_length']} characters"
    return f"Check the {field}"


def add_error_handlers(app: FastAPI) -> None:
    @app.exception_handler(AppError)
    def app_error(_request: Request, error: AppError) -> JSONResponse:
        errors = {error.field: error.message} if error.field else {}
        return JSONResponse({"detail": error.message, "errors": errors}, error.status)

    @app.exception_handler(RequestValidationError)
    def invalid_input(_request: Request, error: RequestValidationError) -> JSONResponse:
        errors = {str(e["loc"][-1]): _field_message(e) for e in error.errors()}
        detail = next(iter(errors.values()), "Check what you entered")
        return JSONResponse({"detail": detail, "errors": errors}, 422)
