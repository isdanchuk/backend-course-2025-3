// Lab 3 CLI (Variant 2: flights-1m.json)

const { program } = require('commander');
const fs = require('fs');
const path = require('path');

function toNumber(x) {
  const n = Number(x);
  return Number.isFinite(n) ? n : null;
}

program
  .name('lab3-cli')
  .description('Process flight dataset (JSON or NDJSON)')
  .option('-i, --input <path>', 'input JSON file (required)')
  .option('-o, --output <path>', 'output file (optional)')
  .option('-d, --display', 'print result to console (optional)')
  .option('--date', 'include FL_DATE at the beginning (optional)')
  .option('-a, --airtime <minutes>', 'filter by AIR_TIME > value', val => Number(val))
  .parse(process.argv);

const opts = program.opts();

if (!opts.input) {
  console.error('Please, specify input file');
  process.exit(1);
}

const inputPath = path.resolve(process.cwd(), opts.input);
if (!fs.existsSync(inputPath)) {
  console.error('Cannot find input file');
  process.exit(1);
}

let dataRaw = fs.readFileSync(inputPath, 'utf8');
let rows = [];

try {
  // Try normal JSON (array)
  const parsed = JSON.parse(dataRaw);
  rows = Array.isArray(parsed) ? parsed : (Array.isArray(parsed.data) ? parsed.data : []);
} catch (e) {
  // Try NDJSON: parse each line separately
  rows = dataRaw
    .split(/\r?\n/)
    .map(line => line.trim())
    .filter(line => line.length > 0)
    .map(line => {
      try {
        return JSON.parse(line);
      } catch {
        return null;
      }
    })
    .filter(x => x);
}

const wantDate = !!opts.date;
const minAirtime = toNumber(opts.airtime);
const lines = [];

for (const rec of rows) {
  const flDate = rec.FL_DATE ?? rec.fl_date ?? null;
  const airTime = toNumber(rec.AIR_TIME ?? rec.air_time);
  const distance = toNumber(rec.DISTANCE ?? rec.distance);

  if (airTime === null || distance === null) continue;
  if (minAirtime !== null && !(airTime > minAirtime)) continue;

  const line = wantDate ? `${flDate ?? ''} ${airTime} ${distance}`.trim()
                        : `${airTime} ${distance}`;
  lines.push(line);
}

const outputStr = lines.join('\n');

if (opts.output) fs.writeFileSync(path.resolve(process.cwd(), opts.output), outputStr, 'utf8');
if (opts.display && outputStr.length > 0) console.log(outputStr);

process.exit(0);
