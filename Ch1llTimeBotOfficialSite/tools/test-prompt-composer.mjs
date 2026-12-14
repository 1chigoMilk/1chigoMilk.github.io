import assert from "node:assert/strict";
import test from "node:test";
import { createPromptBundle, MESSAGE_LIMIT } from "../assets/prompt-composer.mjs";

test("short requests retain the existing copy text", () => {
  const result = createPromptBundle({ topic: "ちるたいむ、交流会を考えて", conditions: "6人", format: "短く" });
  assert.equal(result.mode, "inline");
  assert.equal(result.message, "ちるたいむ、交流会を考えて。\n条件：6人。\n答え方：短く。");
  assert.equal(result.characterCount, result.message.length);
  assert.equal(result.attachment, null);
});

test("2000 characters stay in the message; 2001 move the complete reference into a file", () => {
  const topic = "読んで";
  const prefix = "ちるたいむ、読んで。\n\n参考にする文章：\n";
  const reference = "あ".repeat(MESSAGE_LIMIT - prefix.length);
  const exact = createPromptBundle({ topic, reference });
  assert.equal(exact.mode, "inline");
  assert.equal(exact.message.length, 2000);
  assert.equal(exact.message, prefix + reference);
  const over = createPromptBundle({ topic, reference: reference + "終" });
  assert.equal(over.mode, "reference-file");
  assert.ok(over.message.length <= MESSAGE_LIMIT);
  assert.equal(over.attachment.filename, "chilltime-reference.txt");
  assert.equal(over.attachment.text, reference + "終");
  assert.ok(over.message.includes(over.attachment.filename));
});

test("the audited long-reference case becomes a short message plus a complete file", () => {
  const reference = "資料".repeat(1862);
  assert.equal(reference.length, 3724);
  const result = createPromptBundle({ topic: "内容をまとめて", reference });
  assert.equal(result.mode, "reference-file");
  assert.ok(result.characterCount <= MESSAGE_LIMIT);
  assert.equal(result.attachment.text, reference);
  assert.equal(result.attachment.characterCount, 3724);
});

test("reference whitespace, newlines and Unicode survive UTF-8 download bytes", async () => {
  const reference = " \n\t先頭\r\n" + "🍓資料\n".repeat(600) + "末尾\n \t";
  const result = createPromptBundle({ topic: "資料を整理して", reference });
  assert.equal(result.mode, "reference-file");
  assert.equal(result.attachment.text, reference);
  const file = new Blob([result.attachment.text], { type: "text/plain;charset=utf-8" });
  assert.equal(await file.text(), reference);
  assert.deepEqual(new Uint8Array(await file.arrayBuffer()), new TextEncoder().encode(reference));
});

test("a long request and all optional inputs are preserved in the request file", () => {
  const values = {
    topic: "  " + "依頼".repeat(1100) + "\n終わり  ",
    conditions: " 条件をすべて保持\n ",
    format: " 出力形式も保持 ",
    reference: "\n参考資料の先頭\n" + "参考".repeat(2500) + "\n参考資料の末尾  ",
    verify: true
  };
  const result = createPromptBundle(values);
  assert.equal(result.mode, "request-file");
  assert.ok(result.characterCount <= MESSAGE_LIMIT);
  assert.equal(result.attachment.filename, "chilltime-request.txt");
  for (const key of ["topic", "conditions", "format", "reference"]) assert.ok(result.attachment.text.includes(values[key]));
  assert.ok(result.attachment.text.includes("公式情報を優先し、確認できない点は分けて教えて。"));
  assert.ok(result.message.includes(result.attachment.filename));
});

test("the attachment instruction itself cannot push the copied message over 2000", () => {
  const result = createPromptBundle({ topic: "あ".repeat(1970), reference: "資料".repeat(200) });
  assert.equal(result.mode, "request-file");
  assert.ok(result.characterCount <= MESSAGE_LIMIT);
  assert.ok(result.attachment.text.includes("あ".repeat(1970)));
  assert.ok(result.attachment.text.includes("資料".repeat(200)));
});

test("long topic-only requests also remain usable without truncation", () => {
  const topic = "要望".repeat(5000);
  const result = createPromptBundle({ topic });
  assert.equal(result.mode, "request-file");
  assert.ok(result.message.length <= MESSAGE_LIMIT);
  assert.ok(result.attachment.text.endsWith(topic));
});

test("a missing request does not produce a misleading copy or download", () => {
  for (const topic of ["", "  ", "ちるたいむ、 "]) {
    const result = createPromptBundle({ topic, reference: "参考資料".repeat(2000) });
    assert.equal(result.mode, "empty");
    assert.equal(result.message, "");
    assert.equal(result.characterCount, 0);
    assert.equal(result.attachment, null);
  }
});

test("emoji at the boundary are preserved intact and never split", () => {
  const reference = "🍓".repeat(1100);
  const result = createPromptBundle({ topic: "この文章を読む", reference });
  assert.equal(result.mode, "reference-file");
  assert.ok(result.characterCount <= MESSAGE_LIMIT);
  assert.equal(result.attachment.text, reference);
  assert.equal(Array.from(result.attachment.text).length, 1100);
});
