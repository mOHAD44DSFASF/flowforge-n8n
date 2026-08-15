import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const cwd = process.cwd();
const cliPath = requiredEnvironment('FLOWFORGE_ACTION_CLI');
const inputPath = process.env.FLOWFORGE_ACTION_PATH || 'workflows/**/*.json';
const failOn = process.env.FLOWFORGE_ACTION_FAIL_ON || 'error';
const offline = process.env.FLOWFORGE_ACTION_OFFLINE !== 'false';
const format = process.env.FLOWFORGE_ACTION_FORMAT || 'sarif';
const reportPath = path.resolve(cwd, process.env.FLOWFORGE_ACTION_REPORT || defaultReport(format));

if (!['info', 'warning', 'error'].includes(failOn)) {
  fail(`fail-on must be one of: info, warning, error (received ${failOn})`);
}
if (!['json', 'sarif'].includes(format)) {
  fail(`output-format must be one of: json, sarif (received ${format})`);
}

const files = discoverWorkflowFiles(inputPath, cwd);
if (files.length === 0) fail(`No workflow JSON files matched: ${inputPath}`);

const temporaryDirectory = fs.mkdtempSync(path.join(os.tmpdir(), 'flowforge-action-'));
const reports = [];
let failed = false;

try {
  for (const [index, file] of files.entries()) {
    const outputPath = path.join(temporaryDirectory, `${index}.${format}`);
    const relativeFile = normalizePath(path.relative(cwd, file));
    process.stdout.write(`FlowForge: analyzing ${relativeFile}\n`);

    try {
      execFileSync(
        process.execPath,
        [cliPath, 'analyze', file, '--format', format, '--out', outputPath, '--fail-on', failOn],
        {
          cwd,
          env: { ...process.env, FLOWFORGE_OFFLINE: offline ? '1' : '0' },
          stdio: ['ignore', 'inherit', 'inherit']
        }
      );
    } catch (error) {
      failed = true;
      if (!fs.existsSync(outputPath)) {
        const status = typeof error?.status === 'number' ? error.status : 'unknown';
        fail(`FlowForge could not produce a report for ${relativeFile} (exit ${status}).`);
      }
    }

    reports.push({ file: relativeFile, report: JSON.parse(fs.readFileSync(outputPath, 'utf8')) });
  }

  fs.mkdirSync(path.dirname(reportPath), { recursive: true });
  fs.writeFileSync(reportPath, `${JSON.stringify(aggregateReports(reports, format), null, 2)}\n`);
} finally {
  fs.rmSync(temporaryDirectory, { recursive: true, force: true });
}

appendActionOutput('report-path', reportPath);
appendActionOutput('files-scanned', String(files.length));
process.stdout.write(
  `FlowForge: scanned ${files.length} workflow file(s); report: ${reportPath}\n`
);
if (failed) process.exitCode = 1;

function aggregateReports(fileReports, outputFormat) {
  if (outputFormat === 'sarif') {
    return {
      $schema: 'https://json.schemastore.org/sarif-2.1.0.json',
      version: '2.1.0',
      runs: fileReports.flatMap(({ report }) => report.runs)
    };
  }

  return {
    files: fileReports,
    summary: fileReports.reduce(
      (summary, { report }) => {
        const findings = report.findings ?? [];
        return {
          files: summary.files + 1,
          total: summary.total + (report.summary?.total ?? findings.length),
          error:
            summary.error +
            (report.summary?.error ??
              findings.filter(({ severity }) => severity === 'error').length),
          warning:
            summary.warning +
            (report.summary?.warning ??
              findings.filter(({ severity }) => severity === 'warning').length),
          info:
            summary.info +
            (report.summary?.info ?? findings.filter(({ severity }) => severity === 'info').length)
        };
      },
      { files: 0, total: 0, error: 0, warning: 0, info: 0 }
    )
  };
}

function discoverWorkflowFiles(spec, root) {
  const resolved = path.resolve(root, spec);
  if (fs.existsSync(resolved)) {
    if (fs.statSync(resolved).isFile()) return resolved.endsWith('.json') ? [resolved] : [];
    return walk(resolved).filter(isWorkflowJson).sort();
  }

  const absolutePattern = path.isAbsolute(spec);
  const matcher = globToRegExp(normalizePath(spec));
  const searchRoot = globSearchRoot(spec, root);
  return walk(searchRoot)
    .filter(isWorkflowJson)
    .filter((file) =>
      matcher.test(normalizePath(absolutePattern ? path.resolve(file) : path.relative(root, file)))
    )
    .sort();
}

function globSearchRoot(spec, root) {
  const wildcardIndex = spec.search(/[?*]/);
  const prefix = wildcardIndex === -1 ? spec : spec.slice(0, wildcardIndex);
  const endsWithSeparator = prefix.endsWith('/') || prefix.endsWith('\\');
  let candidate = path.resolve(root, prefix || '.');
  if (!endsWithSeparator) candidate = path.dirname(candidate);

  while (!fs.existsSync(candidate)) {
    const parent = path.dirname(candidate);
    if (parent === candidate) return root;
    candidate = parent;
  }
  return candidate;
}

function walk(directory) {
  const files = [];
  for (const entry of fs.readdirSync(directory, { withFileTypes: true })) {
    if (
      entry.isDirectory() &&
      ['.git', '.flowforge', 'dist', 'node_modules', 'tmp'].includes(entry.name)
    ) {
      continue;
    }
    const entryPath = path.join(directory, entry.name);
    if (entry.isDirectory()) files.push(...walk(entryPath));
    else if (entry.isFile()) files.push(entryPath);
  }
  return files;
}

function isWorkflowJson(file) {
  const name = path.basename(file);
  return (
    name.endsWith('.json') &&
    !name.endsWith('.flowforge.test.json') &&
    !name.endsWith('.flowforge.eval.json') &&
    !name.endsWith('.snap.json')
  );
}

function globToRegExp(glob) {
  let pattern = glob.replace(/[.+^${}()|[\]\\]/g, '\\$&');
  pattern = pattern.replaceAll('**/', '__DOUBLE_STAR_DIRECTORY__');
  pattern = pattern.replaceAll('**', '__DOUBLE_STAR__');
  pattern = pattern.replaceAll('*', '[^/]*').replaceAll('?', '[^/]');
  pattern = pattern.replaceAll('__DOUBLE_STAR_DIRECTORY__', '(?:.*/)?');
  pattern = pattern.replaceAll('__DOUBLE_STAR__', '.*');
  return new RegExp(`^${pattern}$`);
}

function appendActionOutput(name, value) {
  const outputFile = process.env.GITHUB_OUTPUT;
  if (outputFile) fs.appendFileSync(outputFile, `${name}=${value}\n`);
}

function defaultReport(outputFormat) {
  return outputFormat === 'sarif' ? 'flowforge-results.sarif' : 'flowforge-results.json';
}

function normalizePath(value) {
  return value.split(path.sep).join('/');
}

function requiredEnvironment(name) {
  const value = process.env[name];
  if (!value) fail(`Missing required environment variable: ${name}`);
  return value;
}

function fail(message) {
  process.stderr.write(`FlowForge Action: ${message}\n`);
  process.exit(1);
}
