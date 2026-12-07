"""Gera o hash de uma senha no mesmo formato que o nó Autenticar do n8n compara.

Uso: python3 scripts/gerar_hash.py
A senha é pedida sem aparecer na tela e nunca é salva.
"""
import getpass
import hashlib
import re
import unicodedata

SAL = "evento|"  # use o mesmo sal do nó "Preparar entrada"


def normalizar(texto: str) -> str:
    texto = unicodedata.normalize("NFD", texto.lower())
    texto = "".join(c for c in texto if not unicodedata.combining(c))
    return re.sub(r"\s+", "", texto)


if __name__ == "__main__":
    senha = getpass.getpass("Senha: ")
    print(hashlib.sha256((SAL + normalizar(senha)).encode()).hexdigest())
