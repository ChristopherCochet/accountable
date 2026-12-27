"""Prints the API description, which the frontend's types are generated from."""

import json

from app.main import app

if __name__ == "__main__":
    print(json.dumps(app.openapi()))
