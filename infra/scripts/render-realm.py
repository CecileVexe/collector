import argparse
import json
import uuid


def collect_ids(node, ids):
    if isinstance(node, dict):
        value = node.get("id")
        if isinstance(value, str):
            ids.add(value)
        for child in node.values():
            collect_ids(child, ids)
    elif isinstance(node, list):
        for child in node:
            collect_ids(child, ids)


def replace_ids(node, mapping):
    if isinstance(node, dict):
        return {key: replace_ids(value, mapping) for key, value in node.items()}
    if isinstance(node, list):
        return [replace_ids(value, mapping) for value in node]
    if isinstance(node, str):
        return mapping.get(node, node)
    return node


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--source", required=True)
    parser.add_argument("--name", required=True)
    parser.add_argument("--realm", required=True)
    parser.add_argument("--front-url", required=True)
    parser.add_argument("--back-office-url", required=True)
    parser.add_argument("--fresh-ids", action="store_true")
    args = parser.parse_args()

    with open(args.source, encoding="utf-8") as source:
        realm = json.load(source)

    if args.fresh_ids:
        ids = set()
        collect_ids(realm, ids)
        realm = replace_ids(realm, {old: str(uuid.uuid5(uuid.NAMESPACE_URL, f"{args.realm}/{old}")) for old in ids})

    realm["realm"] = args.realm
    urls = {"collector-front": args.front_url, "collector-back-office": args.back_office_url}
    for client in realm.get("clients", []):
        url = urls.get(client.get("clientId"))
        if url:
            client["redirectUris"] = [f"{url}/*"]
            client["webOrigins"] = [url]

    manifest = {
        "apiVersion": "k8s.keycloak.org/v2beta1",
        "kind": "KeycloakRealmImport",
        "metadata": {"name": args.name, "namespace": "keycloak"},
        "spec": {
            "keycloakCRName": "collector-kc",
            "placeholders": {
                key: {"secret": {"name": "collector-test-users", "key": key}}
                for key in ("ALICE_PASSWORD", "BOB_PASSWORD", "ADMIN_PASSWORD")
            },
            "realm": realm,
        },
    }
    print(json.dumps(manifest, ensure_ascii=False, indent=2))


if __name__ == "__main__":
    main()
