// Fails when the app contains a library that src/libraries.json does not name, or whose licence text
// has changed. Usage: node scripts/licences/check.mjs <file>...
//   *.map          source map of the JavaScript bundle
//   Podfile.lock   the iPhone libraries
//   anything else  output of scripts/licences/android.gradle
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { basename, dirname, join, resolve } from 'node:path';

const PACKAGE = /^(.*node_modules\/((?:@[^/]+\/)?[^/]+))/;
const root = resolve(import.meta.dirname, '../..');

/** Each found library is { name, folder }, where only npm packages have a folder. */
function fromPath(path) {
  const match = PACKAGE.exec(path);
  return match ? [{ name: match[2], folder: match[1] }] : [];
}

function fromSourceMap(text) {
  // The paths in the map start at the project, with or without a leading slash.
  return JSON.parse(text).sources.flatMap((source) => {
    const at = source.indexOf('node_modules/');
    return at < 0 ? [] : fromPath(join(root, source.slice(at)));
  });
}

function fromPodfileLock(text, file) {
  const section = (title) => text.split(`\n${title}:\n`)[1]?.split(/\n(?=\S)/)[0] ?? '';
  const external = [
    ...section('EXTERNAL SOURCES').matchAll(/^ {4}:(?:path|podspec): "?([^"\n]+)/gm),
  ];
  const published = [...section('SPEC REPOS').matchAll(/^ {4}- "?([^"\n/]+)/gm)];
  return [
    ...external.flatMap(([, path]) => fromPath(resolve(dirname(file), path))),
    ...published.map(([, name]) => ({ name })),
  ];
}

function fromGradle(text) {
  const maven = [...text.matchAll(/^maven (\S+)$/gm)].map(([, name]) => ({ name }));
  return [...maven, ...[...text.matchAll(/^path (.+)$/gm)].flatMap(([, path]) => fromPath(path))];
}

const flat = (text) => text.replace(/\s+/g, ' ').trim();

const licences = new Map();
for (const { libraries, licence } of JSON.parse(
  readFileSync(join(root, 'src/libraries.json'), 'utf8'),
)) {
  for (const name of libraries) licences.set(name, licence);
}

const problems = new Set();
for (const file of process.argv.slice(2)) {
  const text = readFileSync(file, 'utf8');
  const read = file.endsWith('.map')
    ? fromSourceMap
    : basename(file) === 'Podfile.lock'
      ? fromPodfileLock
      : fromGradle;
  const found = read(text, file);
  const names = new Set(found.map(({ name }) => name));
  if (names.size === 0) problems.add(`${file} names no libraries, so nothing was checked`);
  console.log(`${file}: ${names.size} libraries`);

  for (const { name, folder } of found) {
    if (!licences.has(name)) {
      problems.add(`${name} is missing`);
    } else if (folder && existsSync(folder)) {
      const licence = readdirSync(folder).find((entry) => /^licen[sc]e(\.md|\.txt)?$/i.test(entry));
      if (
        licence &&
        flat(readFileSync(join(folder, licence), 'utf8')) !== flat(licences.get(name))
      ) {
        problems.add(`${name} has a new licence text`);
      }
    }
  }
}

if (process.argv.length < 3) problems.add('No files to check');
if (problems.size > 0) {
  console.error(
    `\nUpdate src/libraries.json, as docs/design.md explains:\n- ${[...problems].join('\n- ')}`,
  );
  process.exit(1);
}
