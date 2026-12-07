import assert from 'node:assert/strict';
import test from 'node:test';
import {
  localizeActionLabel,
  localizeCurrentModel,
  localizeEffortLabel,
  localizeMessageText,
  localizeModelDescription,
  localizeModelLabel,
} from '../public/ja-localize.js';

test('localizeMessageText translates IDE status and tool step phrases to Japanese', () => {
  assert.equal(
    localizeMessageText('User cancelled agent execution.'),
    'ユーザーによりエージェントの実行が中断されました。'
  );
  assert.equal(localizeMessageText('11 files changed'), '11 件のファイルを変更');
  assert.equal(localizeMessageText('Review'), 'レビュー');
  assert.equal(localizeMessageText('Agent said'), 'エージェントの応答');
  assert.equal(localizeMessageText('Agent working'), 'エージェント作業中');
  assert.equal(localizeMessageText('Worked for 1m 36s'), '作業時間: 1分36秒');
  assert.equal(
    localizeMessageText('Canceled verify Orchestrator level-3 effort options'),
    'キャンセル済み: verify Orchestrator level-3 effort options'
  );
  assert.equal(
    localizeMessageText('Ran run install-startup.ps1 to register and start daemon'),
    'コマンド実行: run install-startup.ps1 to register and start daemon'
  );
  assert.equal(localizeMessageText('Edited src/server.js'), '編集: src/server.js');
});

test('localizeActionLabel and model/effort localizers translate UI controls', () => {
  assert.equal(localizeActionLabel('Approve'), '承認');
  assert.equal(localizeActionLabel('Reject'), '拒否');
  assert.equal(localizeActionLabel('Stop'), '停止');
  assert.equal(localizeModelLabel('Orchestrator'), 'Orchestrator');
  assert.equal(localizeEffortLabel('High'), '高 (High)');
  assert.equal(localizeEffortLabel('Medium'), '中 (Medium)');
  assert.equal(localizeEffortLabel('Low'), '低 (Low)');
  assert.equal(localizeEffortLabel('Extra High'), '最高 (Extra High)');
  assert.equal(localizeModelDescription('現在: High'), '現在: 高 (High)');
  assert.equal(
    localizeCurrentModel('Orchestrator Gemini 4 Neon High'),
    'Orch G4 Neon (H)'
  );
  assert.equal(
    localizeCurrentModel('Gemini 4 Carbon Extra High'),
    'G4 Carbon (XH)'
  );
  assert.equal(
    localizeCurrentModel('Claude Sonnet 5.5 Medium'),
    'Sonnet 5.5 (M)'
  );
});
