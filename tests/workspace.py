"""Settings, privacy, legal publication, dashboard metrics, and backup history."""
import os
from pathlib import Path
import runpy
import shutil
import subprocess
from tempfile import TemporaryDirectory

helpers = runpy.run_path(str(Path(__file__).with_name("non-regression.py")))
ROOT, SERVER = helpers["ROOT"], helpers["SERVER"]
start, stop, call = (helpers[name] for name in ("start", "stop", "call"))
PORT = 4305


def api(path, status=200, data=None, token=None, method=None):
    return call(PORT, "/api/" + path, status, data, token, method)


def login(slug, status=200):
    return api("login", status, {"email": slug+"@tantsaha.test", "password": api("demo-access")["password"]})


with TemporaryDirectory() as temp:
    base = Path(temp)
    shutil.copytree(ROOT / SERVER.parent, base / SERVER.parent, ignore=shutil.ignore_patterns("data", "data-demo"))
    normal = base / "normal"
    server = start(base, PORT, normal, demo=True)
    try:
        admin, member = login("admin"), login("consommateur")
        token = admin["token"]
        api("admin/workspace", 401)
        api("admin/workspace", 403, token=member["token"])
        assert api("public-workspace")["legal"] is None
        assert "session_minutes" not in api("public-workspace")["settings"]
        stats = api("dashboard-summary", token=token)
        assert stats["collected"] == 251000 and stats["finished"] == 82000
        assert stats["sold"] == 4 and stats["revenue"] == 26000
        assert api("dashboard-summary?from=2000-01-01&to=2000-01-01", token=token)["revenue"] == 0
        api("dashboard-summary", 403, token=member["token"])
        api("dashboard-summary?from=2030-01-01&to=2020-01-01", 400, token=token)
        api("admin/workspace/preferences", 400, {"page_size":"2"}, token, "PUT")
        api("admin/workspace/preferences", data={"theme":"sombre","page_size":"20","session_minutes":"60"}, token=token, method="PUT")
        assert login("distributeur")["expires_in"] == 3600
        assert api("public-workspace")["settings"]["theme"] == "sombre"

        ref = {"category":"varietes","label":"Roma","active":True}
        api("admin/workspace/references", 201, ref, token)
        api("admin/workspace/references", 409, {**ref,"label":"  ROMA  "}, token)
        identifier = api("admin/workspace", token=token)["references"][0]["id"]
        api(f"admin/workspace/references/{identifier}", data={**ref,"active":False,"label":"Roma VF"}, token=token, method="PUT")
        assert api("admin/workspace", token=token)["references"][0]["active"] == 0

        keys = "presentation finalite editeur coordonnees hebergement cgu confidentialite donnees cookies propriete responsabilites disponibilite reclamations".split()
        sections = {key: "Texte de test "+key for key in keys}
        api("admin/workspace/legal", 400, {"sections":{"presentation":"Partiel"},"publish":True}, token, "PUT")
        api("admin/workspace/legal", data={"sections":sections,"publish":False}, token=token, method="PUT")
        assert api("public-workspace")["legal"] is None
        api("admin/workspace/legal", data={"sections":sections,"publish":True}, token=token, method="PUT")
        api("admin/workspace/legal", data={"sections":{"presentation":"Brouillon privé"},"publish":False}, token=token, method="PUT")
        assert api("public-workspace")["legal"] == sections
        api("admin/site-settings", 400, {"settings":{"tiktok":"javascript:alert(1)"}}, token, "PUT")
        api("admin/site-settings", data={"settings":{"tiktok":"https://www.tiktok.com/@example"}}, token=token, method="PUT")

        target = member["user"]["id"]
        route = f"admin/workspace/users/{target}"
        api(f"admin/workspace/users/{admin['user']['id']}", 409, {"role":"ADMIN","active":False}, token, "PUT")
        api(route, data={"role":"CONSOMMATEUR","active":False}, token=token, method="PUT")
        api("me", 401, token=member["token"])
        login("consommateur", 401)
        api(route, data={"role":"CONSOMMATEUR","active":True}, token=token, method="PUT")
        login("consommateur")

        subprocess.run(["node", str(base / SERVER.with_name("sauvegarder.cjs")), str(base / "copy.sqlite")],
            env={**os.environ,"TM_DATA_DIR":str(base / SERVER.parent / "data-demo")}, check=True)
        assert len(api("admin/workspace", token=token)["technical"]["backups"]) == 1
    finally:
        stop(server)
    server = start(base, PORT, normal, demo=True)
    try:
        token = login("admin")["token"]
        assert api("public-workspace")["legal"] == sections
        assert api("public-workspace")["settings"]["page_size"] == "20"
        assert api("admin/workspace", token=token)["references"][0]["label"] == "Roma VF"
        api("admin/workspace/legal/unpublish", token=token, method="POST")
        assert api("public-workspace")["legal"] is None
    finally:
        stop(server)
print("OK : indicateurs SQLite, permissions, persistance, comptes, référentiels, publication légale et historique de sauvegarde")
