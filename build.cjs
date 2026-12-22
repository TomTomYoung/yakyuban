// Usage: node build.cjs [output.html] — no third-party tools or requests.
const fs = require('node:fs');
const path = require('node:path');
const read = file => fs.readFileSync(path.join(__dirname,file),'utf8');
const html = read('index.html')
 .replace(/<link rel="stylesheet" href="(src\/[^"]+)">/g,(_,file)=>'<style>\n'+read(file)+'</style>')
 .replace(/<script src="(src\/[^"]+)"><\/script>/g,(_,file)=>'<script>\n'+read(file)+'</script>');
if(/(?:src|href)="src\//.test(html))throw Error('Unbundled asset');
fs.writeFileSync(process.argv[2] || 'Turbo-Diamond.html',html);
