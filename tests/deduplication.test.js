const assert = require('assert');
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const sourcePath = path.join(__dirname, '..', 'digester.gs');
const sourceCode = fs.readFileSync(sourcePath, 'utf8');
const context = {
  ScriptApp: {
    WeekDay: {
      MONDAY: 1
    }
  }
};

vm.createContext(context);
vm.runInContext(
  `${sourceCode}
globalThis.digestTestApi = {
  deduplicateConversations,
  findMessagesFromMainGroup,
  findMessagesFromAdditionalGroup,
  validateGroupCandidates,
  extractMessageIds
};`,
  context
);

const {
  deduplicateConversations,
  findMessagesFromMainGroup,
  findMessagesFromAdditionalGroup,
  validateGroupCandidates,
  extractMessageIds
} = context.digestTestApi;

function makeRecord(
  source,
  threadId,
  messageId,
  references,
  inReplyTo,
  subject
) {
  return {
    source,
    threadId,
    subject,
    messageId: extractMessageIds(messageId)[0] || '',
    references: extractMessageIds(references),
    inReplyTo: extractMessageIds(inReplyTo)
  };
}

function makeCandidate(
  listId,
  to,
  cc,
  extraHeaders
) {
  const headers = extraHeaders || {};
  headers['List-ID'] = listId;

  return {
    getHeader(name) {
      return headers[name] || '';
    },
    getTo() {
      return to || '';
    },
    getCc() {
      return cc || '';
    }
  };
}

function testSameMessagePrefersMainSource() {
  const result = deduplicateConversations([
    makeRecord(
      'additional',
      'additional-thread',
      '<same@example.org>',
      '',
      ''
    ),
    makeRecord(
      'main',
      'main-thread',
      '<same@example.org>',
      '',
      ''
    )
  ]);

  assert.strictEqual(result.uniqueMessages.length, 1);
  assert.strictEqual(result.uniqueMessages[0].source, 'main');
  assert.strictEqual(result.duplicateMessages.length, 1);
  assert.strictEqual(result.duplicateMessages[0].source, 'additional');
}

function testRelatedRepliesDeduplicateAcrossSources() {
  const result = deduplicateConversations([
    makeRecord(
      'main',
      'main-thread',
      '<original@example.org>',
      '',
      ''
    ),
    makeRecord(
      'additional',
      'additional-thread',
      '<reply@example.org>',
      '<original@example.org>',
      '<original@example.org>'
    )
  ]);

  assert.strictEqual(result.uniqueMessages.length, 1);
  assert.strictEqual(result.uniqueMessages[0].source, 'main');
  assert.strictEqual(result.duplicateMessages.length, 1);
}

function testSimilarSubjectsDoNotMerge() {
  const result = deduplicateConversations([
    makeRecord(
      'main',
      'main-thread-a',
      '<first@example.org>',
      '',
      '',
      'Same opportunity subject'
    ),
    makeRecord(
      'additional',
      'additional-thread-b',
      '<second@example.org>',
      '',
      '',
      'Same opportunity subject'
    )
  ]);

  assert.strictEqual(result.uniqueMessages.length, 2);
  assert.strictEqual(result.duplicateMessages.length, 0);
}

function testSameSourceConversationKeepsItsMessages() {
  const result = deduplicateConversations([
    makeRecord(
      'additional',
      'additional-thread',
      '<original@example.org>',
      '',
      ''
    ),
    makeRecord(
      'additional',
      'additional-thread',
      '<reply@example.org>',
      '<original@example.org>',
      '<original@example.org>'
    )
  ]);

  assert.strictEqual(result.uniqueMessages.length, 2);
  assert.strictEqual(result.duplicateMessages.length, 0);
}

function testSourceDiscoveryIsNotAcceptance() {
  const mainCandidate =
    makeCandidate('<int-opp.esn.hu>');
  const additionalCandidate =
    makeCandidate('<int-opp-add.esn.hu>');
  const recipientOnlyCandidate =
    makeCandidate(
      '',
      'int-opp@esn.hu',
      'int-opp-add@esn.hu'
    );
  const forgedHeaderCandidate =
    makeCandidate(
      '<int-opp.esn.hu>',
      '',
      '',
      {
        'X-BeenThere': 'int-opp@esn.hu',
        'X-Google-Group-Id': 'forged'
      }
    );

  assert.deepStrictEqual(
    Array.from(
      findMessagesFromMainGroup([
        mainCandidate,
        additionalCandidate,
        recipientOnlyCandidate,
        forgedHeaderCandidate
      ])
    ),
    [mainCandidate, forgedHeaderCandidate]
  );
  assert.deepStrictEqual(
    Array.from(
      findMessagesFromAdditionalGroup([
        mainCandidate,
        additionalCandidate,
        recipientOnlyCandidate,
        forgedHeaderCandidate
      ])
    ),
    [additionalCandidate]
  );
  assert.strictEqual(
    validateGroupCandidates(
      [mainCandidate, forgedHeaderCandidate],
      [additionalCandidate]
    ).length,
    0
  );
}

[
  testSameMessagePrefersMainSource,
  testRelatedRepliesDeduplicateAcrossSources,
  testSimilarSubjectsDoNotMerge,
  testSameSourceConversationKeepsItsMessages,
  testSourceDiscoveryIsNotAcceptance
].forEach(test => test());

console.log('Deduplication tests passed.');
