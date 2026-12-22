import ast
from pathlib import Path


def test_layer_imports_respect_dependency_direction() -> None:
    layers = ["api", "services", "business", "adapters", "connectors"]
    root = Path(__file__).resolve().parents[1] / "app"
    for i, layer in enumerate(layers):
        for path in (root / layer).rglob("*.py"):
            if path == root / "api/deps.py":
                continue
            for node in ast.walk(ast.parse(path.read_text())):
                if isinstance(node, ast.ImportFrom):
                    names = [f"{node.module}.{a.name}" for a in node.names]
                elif isinstance(node, ast.Import):
                    names = [a.name for a in node.names]
                else:
                    continue
                for name in names:
                    parts = name.split(".")
                    if parts[0] == "app":
                        assert parts[1] in ["core", *layers[i : i + 2]], (path, name)
                    if layer == "business":
                        assert parts[0] not in {"fastapi", "sqlalchemy", "sqlite3"}, (path, name)
