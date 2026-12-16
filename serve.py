"""Run this directory as a loopback-only static site."""
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
import sys
class Handler(SimpleHTTPRequestHandler):
    extensions_map = {**SimpleHTTPRequestHandler.extensions_map, '.mjs':'text/javascript'}
    def __init__(self,*args,**kwargs):
        super().__init__(*args,directory=str(Path(__file__).resolve().parent),**kwargs)
    def end_headers(self):
        self.send_header('Cache-Control','no-store')
        super().end_headers()
if __name__=='__main__':
    port = int(sys.argv[1]) if len(sys.argv)>1 else 4173
    with ThreadingHTTPServer(('127.0.0.1',port),Handler) as server:
        print(f'http://127.0.0.1:{port}/',flush=True)
        server.serve_forever()
