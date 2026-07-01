import fs from 'fs';

const file = 'src/App.tsx';
const lines = fs.readFileSync(file, 'utf8').split('\n');

for (let i = 0; i < lines.length; i++) {
  if (lines[i].includes('setTimeout(() => dispatchSync(')) {
    // We remove the line.
    lines[i] = '';
  }
}

fs.writeFileSync(file, lines.join('\n').replace(/\n\n+/g, '\n'), 'utf8');
console.log("Removed setTimeouts");
