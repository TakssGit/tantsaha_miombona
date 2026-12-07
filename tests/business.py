"""Commerce, contact, contrôles de rôle et conservation des écritures V10."""
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
import runpy
import shutil
import sqlite3
import subprocess
from tempfile import TemporaryDirectory

helpers = runpy.run_path(str(Path(__file__).with_name("non-regression.py")))
ROOT, SERVER = helpers["ROOT"], helpers["SERVER"]
start, stop, call = (helpers[name] for name in ("start", "stop", "call"))
PORT = 4305


def api(path, status=200, data=None, token=None, method=None):
    return call(PORT, "/api/" + path, status, data, token, method)


def validate(project, normal):
    server = start(project, PORT, normal, demo=True)
    try:
        password = api("demo-access")["password"]
        login = lambda slug: api("login", data={"email": slug+"@tantsaha.test", "password": password})
        admin, consumer, distributor = [login(name)["token"] for name in ("admin", "consommateur", "distributeur")]
        api("commerce/state", 401)
        for slug in ("producteur", "point-focal", "transformateur"):
            api("commerce/state", 403, token=login(slug)["token"])
        api("admin/contact", 403, token=consumer)
        start_state = api("commerce/state", token=admin)
        assert start_state["totals"] == {"sales": 1, "revenue": 26000}
        assert len(start_state["products"]) >= 3
        assert set(api("commerce/state", token=consumer)) >= {"products", "orders"}
        assert api("commerce/state", token=consumer)["totals"] is None
        assert api("commerce/state", token=consumer)["movements"] == []

        producer = api("operations/producers", 201, {"name":"Parcelle test","parcel":"A"}, admin)["id"]
        api(f"operations/producers/{producer}", data={"name":"Parcelle test modifiée","parcel":"B"}, token=admin, method="PUT")
        lot_id = api("operations/lots", 201, {"producer_id":producer,"collected_on":"2026-11-01","collected_g":3000}, admin)["id"]
        api(f"operations/producers/{producer}", 409, token=admin, method="DELETE")
        api(f"operations/lots/{lot_id}", data={"producer_id":producer,"collected_on":"2026-11-02","collected_g":4000}, token=admin, method="PUT")
        assert any(row["id"] == lot_id and row["collected_g"] == 4000 for row in api("operations/state", token=admin)["lots"])
        api(f"operations/lots/{lot_id}", token=admin, method="DELETE")
        api(f"operations/producers/{producer}", token=admin, method="DELETE")

        def order(key, lines):
            return api("commerce/orders", 201, {"key": key, "lines": lines}, consumer)["id"]

        sauce, puree = "TM10-SAUCE", "TM10-PUREE"
        lines = [{"product_id": sauce, "quantity": 2}, {"product_id": puree, "quantity": 3}]
        order_id = order("test-create-key-01", lines)
        route = f"commerce/orders/{order_id}"
        assert api("commerce/orders", data={"key": "test-create-key-01", "lines": lines}, token=consumer)["id"] == order_id
        api(route, 404, {"revision": 0, "lines": lines}, distributor, "PUT")
        api(route+"/sell", 403, {"revision": 0}, consumer)
        api(route, data={"revision": 0, "lines": lines}, token=consumer, method="PUT")
        api(route+"/sell", 409, {"revision": 0}, admin)
        receipt = api(route+"/sell", data={"revision": 1}, token=admin)
        assert receipt["amount"] == 28000
        assert api(route+"/sell", data={"revision": 1}, token=admin) == receipt
        api(route+"?revision=2", 409, token=consumer, method="DELETE")
        api("managed-products/" + sauce, 409, token=admin, method="DELETE")

        cancelled = order("test-cancel-key-01", lines)
        api(f"commerce/orders/{cancelled}/cancel", data={"revision": 0}, token=consumer)
        api(f"commerce/orders/{cancelled}/sell", 409, {"revision": 1}, admin)
        deleted = order("test-delete-key-01", lines)
        api(f"commerce/orders/{deleted}?revision=0", token=consumer, method="DELETE")
        api("commerce/orders", 409, {"key": "test-delete-key-01", "lines": lines}, consumer)
        assert deleted not in [x["id"] for x in api("commerce/state", token=consumer)["orders"]]

        movement = {"key": "test-movement-01", "product_id": puree, "delta": 3, "note": "Entrée validée"}
        api("commerce/movements", 403, movement, consumer)
        move = api("commerce/movements", 201, movement, admin)
        assert api("commerce/movements", data=movement, token=admin)["id"] == move["id"]
        api("commerce/movements", 409, {**movement, "key": "test-movement-02", "delta": -9000}, admin)
        batch_id = start_state["batches"][0]["id"]
        api("commerce/movements", 409, {**movement, "key": "test-batch-too-much",
                                       "batch_id": batch_id, "grams_per_unit": 30000}, admin)
        concurrent = [{"product_id": sauce,"quantity": 30}]
        ids = [order("test-concurrent-"+str(i), concurrent) for i in range(2)]
        def attempt(item):
            index, status = item
            try:
                api(f"commerce/orders/{ids[index]}/sell", status, {"revision": 0}, admin)
                return status
            except AssertionError as error:
                return error.args[0][1]
        with ThreadPoolExecutor(2) as pool:
            assert sorted(pool.map(attempt, enumerate([200, 200]))) == [200, 409]
        assert next(x for x in api("commerce/state", token=admin)["products"] if x["id"] == sauce)["balance"] == 4

        form = {"key": "test-contact-public", "name": "Épicerie test", "email": "test@example.test",
                "subject": "Catalogue produits", "message": "Demande de disponibilité pour la semaine."}
        api("contact", 400, {**form, "email": "invalide"})
        api("contact", 201, form)
        api("contact", data=form)
        pending = api("admin/contact", token=admin)["requests"]
        matches = [r for r in pending if r["email"] == form["email"]]
        assert len(matches) == 1
        api(f"admin/contact/{matches[0]['id']}", data={"status":"TRAITE"}, token=admin, method="PUT")
        assert any(r["status"] == "TRAITE" for r in api("admin/contact", token=admin)["requests"])
        return api("commerce/state", token=admin)
    finally:
        stop(server)


with TemporaryDirectory() as temp:
    base = Path(temp)
    shutil.copytree(ROOT / SERVER.parent, base / SERVER.parent, ignore=shutil.ignore_patterns("data", "data-demo"))
    expected = validate(base, base / "normal")
    server = start(base, PORT, base / "normal", demo=True)
    try:
        token = api("login", data={"email":"admin@tantsaha.test","password":api("demo-access")["password"]})["token"]
        assert api("commerce/state", token=token) == expected
        with sqlite3.connect(base / SERVER.parent / "data-demo" / "tantsaha_v03.sqlite") as db:
            assert db.execute("PRAGMA integrity_check").fetchall() == [("ok",)]
            assert db.execute("PRAGMA foreign_key_check").fetchall() == []
    finally:
        stop(server)
    backup_dir = base / "backup"
    backup_dir.mkdir()
    backup_file = backup_dir / "tantsaha_v03.sqlite"
    import os
    subprocess.run(["node", str(base / SERVER.with_name("sauvegarder.cjs")), str(backup_file)],
                   env={**os.environ, "TM_DATA_DIR": str(base / SERVER.parent / "data-demo")}, check=True)
    received = base / "restore"
    shutil.copytree(base / SERVER.parent, received / SERVER.parent, ignore=shutil.ignore_patterns("data", "data-demo"))
    shutil.copytree(backup_dir, received / SERVER.parent / "data-demo")
    server = start(received, PORT, base / "normal", demo=True)
    try:
        token = api("login", data={"email":"admin@tantsaha.test","password":api("demo-access")["password"]})["token"]
        assert api("commerce/state", token=token) == expected
        assert any(row["email"] == "test@example.test" and row["status"] == "TRAITE"
                   for row in api("admin/contact", token=token)["requests"])
    finally:
        stop(server)
print("OK : seed idempotent, permissions, CRUD, prix et stock, concurrence, contact et intégrité SQLite")
