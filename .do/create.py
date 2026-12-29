"""Create the App Platform app once, keeping secrets out of files and arguments."""
import getpass
import json
import re
import subprocess
from pathlib import Path

cluster = input("Existing PostgreSQL cluster name: ").strip()
if not re.fullmatch(r"[a-zA-Z0-9-]+", cluster):
    raise SystemExit("Enter the cluster name, not its hostname or connection URL.")

spec = Path(__file__).with_name("app.yaml").read_text().replace("YOUR_DATABASE_SERVER", cluster)
token = getpass.getpass("GitHub read:packages token (leave blank for a public image): ")
if token:
    credentials = json.dumps("sumansundaresh:" + token)
    spec = spec.replace("tag: main", "tag: main\n      registry_credentials: " + credentials)

subprocess.run(["doctl", "apps", "spec", "validate", "-"], input=spec, text=True,
               stdout=subprocess.DEVNULL, check=True)
password = getpass.getpass("New wedding admin password (hidden): ")
if len(password) < 12 or len(password.encode()) > 72 or "${" in password:
    raise SystemExit("Use at least 12 characters and at most 72 bytes, without ${ sequences.")
if password != getpass.getpass("Repeat password: "):
    raise SystemExit("Passwords did not match.")

if spec.count("type: SECRET") != 1:
    raise SystemExit("Review the app spec before assigning the admin password.")
spec = spec.replace("type: SECRET", "type: SECRET\n        value: " + json.dumps(password))
subprocess.run(["doctl", "apps", "create", "--spec", "-", "--format", "ID"],
               input=spec, text=True, check=True)
