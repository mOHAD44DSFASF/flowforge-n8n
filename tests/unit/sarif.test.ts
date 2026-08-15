import { expect, test } from 'vitest';
import { findingsToSarif } from '../../src/reporting/sarif.js';

test('maps existing findings to valid SARIF 2.1.0 structures', () => {
  const sarif = findingsToSarif(
    [
      {
        code: 'SEC-HTTP-NO-TLS',
        severity: 'error',
        category: 'security',
        message: 'HTTP Request uses an unencrypted endpoint.',
        nodeId: 'node-2',
        nodeName: 'Fetch Orders',
        detail: 'Use HTTPS for remote endpoints.',
        docsUrl: 'https://example.test/rules/sec-http-no-tls'
      },
      {
        code: 'REL-NO-ERROR-HANDLING',
        severity: 'warning',
        category: 'reliability',
        message: 'No error handling is configured.'
      },
      {
        code: 'COST-LLM-IN-LOOP',
        severity: 'info',
        category: 'cost',
        message: 'An LLM node may run in a loop.'
      }
    ],
    {
      artifactPath: 'workflows/orders.json',
      workingDirectory: process.cwd(),
      version: '0.2.0'
    }
  );

  expect(sarif.version).toBe('2.1.0');
  expect(sarif.$schema).toContain('sarif-2.1.0');
  expect(sarif.runs).toHaveLength(1);
  expect(sarif.runs[0].tool.driver.rules).toHaveLength(3);
  expect(sarif.runs[0].results.map((result) => result.level)).toEqual(['error', 'warning', 'note']);
  expect(sarif.runs[0].results[0]).toMatchObject({
    ruleId: 'SEC-HTTP-NO-TLS',
    locations: [
      {
        physicalLocation: { artifactLocation: { uri: 'workflows/orders.json' } },
        logicalLocations: [{ name: 'Fetch Orders', kind: 'n8n node' }]
      }
    ]
  });
  expect(sarif.runs[0].tool.driver.rules[0].helpUri).toBe(
    'https://example.test/rules/sec-http-no-tls'
  );
  expect(sarif.runs[0].results[0]).not.toHaveProperty('locations.0.physicalLocation.region');
});

test('deduplicates SARIF rule metadata while preserving each result', () => {
  const sarif = findingsToSarif(
    [
      {
        code: 'SEC-AUTH-HEADER',
        severity: 'warning',
        category: 'security',
        message: 'First header finding.'
      },
      {
        code: 'SEC-AUTH-HEADER',
        severity: 'warning',
        category: 'security',
        message: 'Second header finding.'
      }
    ],
    { artifactPath: 'workflow.json' }
  );

  expect(sarif.runs[0].tool.driver.rules).toHaveLength(1);
  expect(sarif.runs[0].results).toHaveLength(2);
  expect(sarif.runs[0].results.every((result) => result.ruleIndex === 0)).toBe(true);
});
