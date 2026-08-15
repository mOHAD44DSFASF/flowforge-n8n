import path from 'node:path';
import { Finding, FindingSeverity } from '../core/findings.js';
import { VERSION } from '../version.js';

const SARIF_SCHEMA = 'https://json.schemastore.org/sarif-2.1.0.json';

export interface SarifOptions {
  artifactPath: string;
  version?: string;
  workingDirectory?: string;
}

interface SarifRule {
  id: string;
  name: string;
  shortDescription: { text: string };
  fullDescription?: { text: string };
  help?: { text: string; markdown: string };
  helpUri?: string;
  defaultConfiguration: { level: SarifLevel };
  properties: { tags: string[] };
}

type SarifLevel = 'error' | 'warning' | 'note';

export interface SarifLog {
  $schema: string;
  version: '2.1.0';
  runs: Array<{
    tool: {
      driver: {
        name: string;
        version: string;
        informationUri: string;
        rules: SarifRule[];
      };
    };
    results: Array<{
      ruleId: string;
      ruleIndex: number;
      level: SarifLevel;
      message: { text: string };
      locations: Array<{
        physicalLocation: { artifactLocation: { uri: string } };
        logicalLocations?: Array<{ name: string; kind: string }>;
      }>;
      properties: { category: string; nodeId?: string; nodeName?: string };
    }>;
  }>;
}

export function findingsToSarif(findings: Finding[], options: SarifOptions): SarifLog {
  const workingDirectory = options.workingDirectory ?? process.cwd();
  const artifactUri = toArtifactUri(options.artifactPath, workingDirectory);
  const uniqueFindings = new Map<string, Finding>();

  for (const finding of findings) {
    if (!uniqueFindings.has(finding.code)) uniqueFindings.set(finding.code, finding);
  }

  const rules = [...uniqueFindings.values()].map(toRule);
  const ruleIndexes = new Map(rules.map((rule, index) => [rule.id, index]));

  return {
    $schema: SARIF_SCHEMA,
    version: '2.1.0',
    runs: [
      {
        tool: {
          driver: {
            name: 'FlowForge n8n',
            version: options.version ?? VERSION,
            informationUri: 'https://github.com/mOHAD44DSFASF/flowforge-n8n',
            rules
          }
        },
        results: findings.map((finding) => ({
          ruleId: finding.code,
          ruleIndex: ruleIndexes.get(finding.code)!,
          level: toSarifLevel(finding.severity),
          message: { text: finding.message },
          locations: [
            {
              physicalLocation: { artifactLocation: { uri: artifactUri } },
              ...(finding.nodeName
                ? { logicalLocations: [{ name: finding.nodeName, kind: 'n8n node' }] }
                : {})
            }
          ],
          properties: {
            category: finding.category,
            ...(finding.nodeId ? { nodeId: finding.nodeId } : {}),
            ...(finding.nodeName ? { nodeName: finding.nodeName } : {})
          }
        }))
      }
    ]
  };
}

function toRule(finding: Finding): SarifRule {
  const description = finding.detail ?? finding.message;
  const help = finding.fix?.rationale ?? description;

  return {
    id: finding.code,
    name: finding.code.toLowerCase().replaceAll('-', '_'),
    shortDescription: { text: description },
    fullDescription: { text: description },
    help: { text: help, markdown: help },
    ...(finding.docsUrl ? { helpUri: finding.docsUrl } : {}),
    defaultConfiguration: { level: toSarifLevel(finding.severity) },
    properties: { tags: ['n8n', finding.category] }
  };
}

function toSarifLevel(severity: FindingSeverity): SarifLevel {
  if (severity === 'info') return 'note';
  return severity;
}

function toArtifactUri(filePath: string, workingDirectory: string): string {
  const absolutePath = path.resolve(filePath);
  const relativePath = path.relative(path.resolve(workingDirectory), absolutePath);
  const displayPath = relativePath && !relativePath.startsWith('..') ? relativePath : absolutePath;
  return displayPath.split(path.sep).join('/');
}
