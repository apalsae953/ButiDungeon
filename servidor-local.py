"""Servidor estatico de desarrollo (solo para pruebas locales).

Multihilo y sin cache: el navegador abre varias conexiones en paralelo y
guarda los .js en cache agresivamente, lo que hace que al recargar sigas
viendo la version antigua del codigo.

Uso:  python _servidor_dev.py [puerto] [directorio]
"""
import functools
import http.server
import os
import sys


class SinCache(http.server.SimpleHTTPRequestHandler):
    protocol_version = "HTTP/1.1"

    def end_headers(self):
        self.send_header("Cache-Control", "no-store, must-revalidate")
        self.send_header("Pragma", "no-cache")
        self.send_header("Expires", "0")
        super().end_headers()

    def log_message(self, *args):
        pass


def main():
    puerto = int(sys.argv[1]) if len(sys.argv) > 1 else 8123
    raiz = sys.argv[2] if len(sys.argv) > 2 else os.getcwd()
    manejador = functools.partial(SinCache, directory=raiz)
    # Cadena vacia = todas las interfaces. Si se ata solo a 127.0.0.1, el
    # navegador resuelve "localhost" por IPv6 (::1) y no conecta.
    servidor = http.server.ThreadingHTTPServer(("", puerto), manejador)
    servidor.daemon_threads = True
    print("sirviendo", raiz, "en el puerto", puerto, flush=True)
    servidor.serve_forever()


if __name__ == "__main__":
    main()
