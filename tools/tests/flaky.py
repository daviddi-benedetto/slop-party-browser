# static server like GitHub Pages (max-age=600) where chosen files fail: python flaky.py port root 'regex:times[:mode]' ; mode drop|503
import http.server,sys,re,socket,os
port,root=int(sys.argv[1]),sys.argv[2];rules=[]
for a in sys.argv[3:]:
    r,n,*m=a.split('@');rules.append([re.compile(r),int(n),(m or['drop'])[0],int(m[1]) if len(m)>1 else 0])
os.chdir(root);log=open('/tmp/flaky.log','w')
class H(http.server.SimpleHTTPRequestHandler):
    protocol_version='HTTP/1.1'
    def end_headers(s):
        if s.path!='/sw.js': s.send_header('cache-control','max-age=600')
        super().end_headers()
    def log_message(s,*a):pass
    def do_GET(s):
        for r in rules:
            if r[1]>0 and r[0].search(s.path) and r[3]>0: r[3]-=1
            elif r[1]>0 and r[0].search(s.path):
                r[1]-=1;print('FAIL',s.path,r[2],file=log,flush=True)
                if r[2]=='drop':
                    s.close_connection=True
                    s.wfile.write(b'HTTP/1.1 200 OK\r\ncontent-type: text/javascript\r\ncontent-length: 99999\r\n\r\nexport const a=');s.wfile.flush();s.connection.shutdown(socket.SHUT_RDWR);return
                s.send_response(503);s.send_header('content-length','0');s.end_headers();return
        print('GET',s.path,file=log,flush=True);super().do_GET()
http.server.ThreadingHTTPServer.request_queue_size=256
http.server.ThreadingHTTPServer(('127.0.0.1',port),H).serve_forever()
