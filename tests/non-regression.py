"""Smoke test of the compiled app, demo access, and upgrade from the previous version."""
from concurrent.futures import ThreadPoolExecutor
import json
import os
from pathlib import Path
import re
import shutil
import subprocess
import sys
from tempfile import TemporaryDirectory
import time
from urllib.error import HTTPError, URLError
from urllib.request import Request, urlopen

ROOT = Path(__file__).resolve().parents[1]
SERVER = Path("services/api-v03/server.cjs")


def call(port, path, status=200, data=None, token=None, method=None, raw=None, origin=None):
    headers = {"Content-Type": "application/json"}
    if token:
        headers["Authorization"] = "Bearer " + token
    if origin:
        headers["Origin"] = origin
    body = raw if raw is not None else (None if data is None else json.dumps(data).encode())
    request = Request(f"http://127.0.0.1:{port}{path}", body, headers, method=method)
    try:
        result = urlopen(request, timeout=2)
    except HTTPError as exc:
        result = exc
    with result:
        raw = result.read()
        assert result.status == status, (path, result.status, raw)
        return json.loads(raw) if "application/json" in result.headers.get("Content-Type", "") else raw


def start(root, port, data_dir, demo=False):
    env = {**os.environ, "TM_API_PORT": str(port), "TM_DATA_DIR": str(data_dir)}
    args = ["node", str(root / SERVER)]
    if demo:
        args.append("--demo")
    server = subprocess.Popen(args, env=env, stdout=subprocess.DEVNULL)
    for _ in range(70):
        if server.poll() is not None:
            raise RuntimeError("Le serveur s’est arrêté")
        try:
            call(port, "/api/health")
            return server
        except URLError:
            time.sleep(.1)
    server.terminate()
    server.wait()
    raise RuntimeError("Le serveur ne répond pas")


def stop(server):
    server.terminate()
    server.wait(timeout=5)


def main():
    previous = Path(sys.argv[1]).resolve()
    with TemporaryDirectory() as directory:
        port = 14305
        normal = Path(directory) / "normal"
        credentials = {"email": "upgrade@example.test", "password": "Test-upgrade-2026!"}
        server = start(previous, port, normal)
        try:
            call(port, "/api/register", 201, {**credentials, "name": "Migration", "role": "PRODUCTEUR"})
            subprocess.run(["node", str(previous / SERVER.with_name("attribuer-admin.cjs")), credentials["email"]],
                           env={**os.environ, "TM_DATA_DIR": str(normal)}, check=True, stdout=subprocess.DEVNULL)
            token = call(port, "/api/login", data=credentials)["token"]
            producer = call(port, "/api/operations/producers", 201, {"name": "Producteur version précédente", "parcel": "P1"}, token)["id"]
            ids = []
            for weight in [8000, 9000]:
                lot = call(port, "/api/operations/lots", 201, {
                    "producer_id": producer, "collected_on": "2026-12-01", "collected_g": weight,
                }, token)["id"]
                call(port, "/api/operations/receipt", 201, {
                    "lot_id": lot, "received_on": "2026-12-02", "received_g": weight,
                    "accepted_g": weight - 1000, "grade": "A", "note": "Tri",
                }, token)
                ids.append(lot)
            batch = {"product": "Purée", "made_on": "2026-12-03", "output_g": 7000,
                     "inputs": [{"lot_id": lot, "input_g": 6000} for lot in ids]}
            call(port, "/api/operations/batches", 201, batch, token)
            original = call(port, "/api/operations/state", token=token)
        finally:
            stop(server)

        server = start(ROOT, port, normal)
        try:
            assert call(port, "/api/health")["demo"] is False
            call(port, "/api/demo-access", 404)
            token = call(port, "/api/login", data=credentials)["token"]
            assert call(port, "/api/operations/state", token=token) == original
            call(port, "/api/health", 403, origin="https://example.test")
            for route in ["/api/operations/state", "/api/managed-products", "/api/admin/site-settings"]:
                call(port, route, 401)
            call(port, "/api/register", 400, {"email": "forbidden@example.test", "name": "Interdit",
                                              "password": "Test-membre-2026!", "role": "ADMIN"})
            for raw in (b"{", b"null", b"[]"):
                call(port, "/api/login", 400, raw=raw)
            for route, method in [("/api/login", "POST"), ("/api/operations/lots", "POST"),
                                  ("/api/managed-products", "POST"), ("/api/admin/site-settings", "PUT")]:
                call(port, route, 413, token=token, method=method, raw=b" " * 20001)

            call(port, "/api/operations/batches", 400, batch, token)
            call(port, "/api/login", 401, {"email": "admin@tantsaha.test", "password": "Tantsaha-Demo-2026!"})
            product = {"id": "TEST-01", "name": "Sauce test", "kind": "TRANSFORME", "price": 4000}
            call(port, "/api/managed-products", 201, product, token)
            call(port, "/api/admin/publishing/TEST-01", data={"published": True}, token=token, method="PUT")
            assert call(port, "/api/public-catalogue")["products"][0]["id"] == "TEST-01"
            call(port, "/api/managed-products/TEST-01", token=token, method="DELETE")
            call(port, "/api/admin/site-settings", data={"settings": {"facebook": "https://example.test/", "web": "https://example.test/site"}}, token=token, method="PUT")
            settings = call(port, "/api/public-settings")["settings"]
            assert settings["facebook"] == "https://example.test/"
            assert settings["web"] == "https://example.test/site"
            for page in ["/", "/a-propos", "/catalogue", "/connexion", "/dashboard"]:
                html = call(port, page).decode()
                for asset in re.findall(r'(?:src|href)="(/assets/[^"]+)"', html):
                    assert len(call(port, asset)) > 100
            for name in ["production", "coordination", "collecte", "transformation", "distribution", "qualite", "contact", "producteurs", "flux", "atelier"]:
                assert call(port, "/assets/images/v06/" + name + ".webp").startswith(b"RIFF")
            lot = call(port, "/api/operations/lots", 201, {
                "producer_id": producer, "collected_on": "2026-12-01", "collected_g": 8000
            }, token)["id"]
            receipt = {"lot_id": lot, "received_on": "2026-12-02",
                       "received_g": 8000, "accepted_g": 8000, "grade": "A"}
            def receive():
                request = Request(f"http://127.0.0.1:{port}/api/operations/receipt",
                                  json.dumps(receipt).encode(), {"Authorization": "Bearer " + token})
                try:
                    with urlopen(request, timeout=3) as response:
                        return response.status
                except HTTPError as error:
                    return error.code
            with ThreadPoolExecutor(2) as pool:
                statuses = sorted(pool.map(lambda _: receive(), range(2)))
            assert statuses == [201, 409], statuses
            upgraded = call(port, "/api/operations/state", token=token)
            restored = Path(directory) / "restored"
            restored.mkdir()
            backup = restored / "tantsaha_v03.sqlite"
            subprocess.run(["node", str(ROOT / SERVER.with_name("sauvegarder.cjs")), str(backup)],
                           env={**os.environ, "TM_DATA_DIR": str(normal)}, check=True)
            call(port, "/api/logout", data={}, token=token)
            call(port, "/api/me", 401, token=token)
        finally:
            stop(server)

        server = start(previous, port, restored)
        try:
            token = call(port, "/api/login", data=credentials)["token"]
            assert call(port, "/api/operations/state", token=token) == upgraded
            assert call(port, "/api/public-settings")["settings"] == settings
        finally:
            stop(server)

        demo_root = Path(directory) / "project"
        shutil.copytree(ROOT / SERVER.parent, demo_root / SERVER.parent,
                        ignore=shutil.ignore_patterns("data", "data-demo"))
        server = start(demo_root, 4305, normal, demo=True)
        try:
            access = call(4305, "/api/demo-access")
            assert len(access["accounts"]) == 6
            for slug, role in [("admin", "ADMIN"), ("producteur", "PRODUCTEUR"), ("point-focal", "POINT_FOCAL"),
                               ("transformateur", "TRANSFORMATEUR"), ("distributeur", "DISTRIBUTEUR"), ("consommateur", "CONSOMMATEUR")]:
                email = slug + "@tantsaha.test"
                assert any(account["email"] == email and account["role"] == role for account in access["accounts"])
                login = call(4305, "/api/login", data={"email": email, "password": access["password"]})
                assert login["user"]["role"] == role
                if role == "ADMIN":
                    state = call(4305, "/api/operations/state", token=login["token"])
                    assert len(state["lots"]) == 5 and len(state["batches"]) == 5
                else:
                    call(4305, "/api/operations/state", 403, token=login["token"])
                    call(4305, "/api/inquiries", token=login["token"])
        finally:
            stop(server)
    print("OK : reprise des données précédentes, opérations, catalogue, publication, ressources, contrôles sécurité, réception concurrente, restauration sur la version de référence et six comptes isolés")


if __name__ == "__main__":
    main()
