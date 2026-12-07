const ACTION_LABELS = new Map([
  ['approve', '承認'],
  ['accept', '許可'],
  ['accept all', 'すべて承認'],
  ['allow', '許可'],
  ['allow once', '1回許可'],
  ['allow always', '常に許可'],
  ['run', '実行'],
  ['proceed', '続行'],
  ['confirm', '確認'],
  ['apply', '適用'],
  ['reject', '拒否'],
  ['deny', '拒否'],
  ['decline', '辞退'],
  ['cancel', 'キャンセル'],
  ['dismiss', '閉じる'],
  ['skip', 'スキップ'],
  ['reject all', 'すべて拒否'],
  ['stop', '停止'],
  ['abort', '中断'],
  ['interrupt', '中断'],
  ['stop generating', '生成を停止'],
]);

const EFFORT_LABELS = new Map([
  ['extra high', '最高 (Extra High)'],
  ['high', '高 (High)'],
  ['medium', '中 (Medium)'],
  ['low', '低 (Low)'],
]);

function translateDuration(rawDuration) {
  return String(rawDuration || '')
    .replace(/(\d+)\s*h\b/gi, '$1時間')
    .replace(/(\d+)\s*m\b/gi, '$1分')
    .replace(/(\d+)\s*s\b/gi, '$1秒')
    .replace(/\s+/g, '');
}

/**
 * Translate IDE action button label to Japanese while preserving unknown labels.
 * @param {string} label
 * @returns {string}
 */
export function localizeActionLabel(label) {
  const raw = String(label || '').trim();
  if (!raw) return '';
  const mapped = ACTION_LABELS.get(raw.toLowerCase());
  if (mapped) return mapped;
  return raw;
}

/**
 * Translate effort level label (Low / Medium / High / Extra High).
 * @param {string} label
 * @returns {string}
 */
export function localizeEffortLabel(label) {
  const raw = String(label || '').trim();
  if (!raw) return '';
  return EFFORT_LABELS.get(raw.toLowerCase()) || raw;
}

const SHORT_EFFORT_LABELS = new Map([
  ['extra high', 'XH'],
  ['high', 'H'],
  ['medium', 'M'],
  ['low', 'L'],
]);

/**
 * Keep model row label in full English for the model picker modal (no Japanese Orchestrator translation).
 * @param {string} label
 * @returns {string}
 */
export function localizeModelLabel(label) {
  return String(label || '').trim();
}

/**
 * Translate model description (e.g., "現在: High" or "Gemini 4 Neon High").
 * @param {string} desc
 * @returns {string}
 */
export function localizeModelDescription(desc) {
  const raw = String(desc || '').trim();
  if (!raw) return '';
  let out = raw;
  out = out.replace(/^(現在:\s*)(Extra High|High|Medium|Low)\b/i, (_m, prefix, eff) => {
    return `${prefix}${localizeEffortLabel(eff)}`;
  });
  out = out.replace(/\b(Extra High|High|Medium|Low)$/i, (eff) => localizeEffortLabel(eff));
  return out;
}

/**
 * Format the current model badge in compact English for the composer bar
 * (e.g., "Orchestrator Gemini 4 Neon High" -> "Orch G4 Neon (H)").
 * Full unabbreviated names are preserved inside the model selection modal.
 * @param {string} currentModel
 * @returns {string}
 */
export function localizeCurrentModel(currentModel) {
  const raw = String(currentModel || '').trim();
  if (!raw) return '';
  let out = raw;
  out = out.replace(/^Orchestrator\b/i, 'Orch');
  out = out.replace(/\bGemini\s+(\d+(?:\.\d+)?)\b/gi, 'G$1');
  out = out.replace(/\bClaude\s+(Sonnet|Opus|Haiku)\b/gi, '$1');
  out = out.replace(/\b(Extra High|High|Medium|Low)$/i, (eff) => {
    const shortEff = SHORT_EFFORT_LABELS.get(eff.toLowerCase()) || eff;
    return `(${shortEff})`;
  });
  return out.replace(/\s+/g, ' ').trim();
}

/**
 * Translate known English Antigravity IDE log/status phrases in a plain text node.
 * Preserves code identifiers and does not touch content inside <pre> / <code> when used with localizeDomTree.
 * @param {string} text
 * @returns {string}
 */
export function localizeMessageText(text) {
  if (typeof text !== 'string' || text.length === 0) {
    return '';
  }

  let out = text;

  // Full / inline status phrases
  out = out.replace(/User cancelled agent execution\.?/gi, 'ユーザーによりエージェントの実行が中断されました。');
  out = out.replace(/\(opens in a new tab\)/gi, '（新しいタブで開く）');
  out = out.replace(/\bLoad older messages\b/g, '古いメッセージを読み込む');
  out = out.replace(/\bShow plan\b/g, '計画を表示');
  out = out.replace(/\bAgent said\b/g, 'エージェントの応答');
  out = out.replace(/\bAgent working\b/g, 'エージェント作業中');
  out = out.replace(/\bWorked for\s+((?:\d+\s*[hms]\s*)+)/gi, (_m, dur) => `作業時間: ${translateDuration(dur)}`);
  out = out.replace(/\bThought for\s+((?:\d+\s*[hms]\s*)+)/gi, (_m, dur) => `思考時間: ${translateDuration(dur)}`);
  out = out.replace(/\b(\d+)\s+files?\s+changed\b/gi, '$1 件のファイルを変更');

  // Standalone UI button/badge text
  out = out.replace(/^(\s*)Review(\s*)$/gm, '$1レビュー$2');
  out = out.replace(/^(\s*)Working(\s*)$/gm, '$1作業中$2');
  out = out.replace(/^(\s*)Done(\s*)$/gm, '$1完了$2');
  out = out.replace(/^(\s*)Error(\s*)$/gm, '$1エラー$2');

  // Tool step prefixes at line start
  out = out.replace(/^(\s*)(?:Canceled|Cancelled)\s+/gm, '$1キャンセル済み: ');
  out = out.replace(/^(\s*)Running\s+/gm, '$1コマンド実行中: ');
  out = out.replace(/^(\s*)Ran\s+/gm, '$1コマンド実行: ');
  out = out.replace(/^(\s*)Edited\s+/gm, '$1編集: ');
  out = out.replace(/^(\s*)Created\s+/gm, '$1作成: ');
  out = out.replace(/^(\s*)Deleted\s+/gm, '$1削除: ');
  out = out.replace(/^(\s*)Read\s+/gm, '$1読み込み: ');
  out = out.replace(/^(\s*)Searched\s+/gm, '$1検索: ');
  out = out.replace(/^(\s*)Failed\s+/gm, '$1失敗: ');

  return out;
}

/**
 * Walk text nodes inside a rendered DOM element (excluding <pre> and <code>) and localize phrases to Japanese.
 * @param {HTMLElement} rootEl
 */
export function localizeDomTree(rootEl) {
  if (!rootEl || typeof document === 'undefined' || typeof NodeFilter === 'undefined') {
    return;
  }
  const walker = document.createTreeWalker(rootEl, NodeFilter.SHOW_TEXT);
  const textNodes = [];
  let current = walker.nextNode();
  while (current) {
    const parent = current.parentElement;
    if (!parent || !parent.closest('pre, code')) {
      textNodes.push(current);
    }
    current = walker.nextNode();
  }
  for (const node of textNodes) {
    const nextVal = localizeMessageText(node.nodeValue || '');
    if (nextVal !== node.nodeValue) {
      node.nodeValue = nextVal;
    }
  }
}
