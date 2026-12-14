export const MESSAGE_LIMIT = 2000;

const REFERENCE_FILENAME = "chilltime-reference.txt";
const REQUEST_FILENAME = "chilltime-request.txt";

function sentence(text) {
  const value = text.trim();
  return value && !/[。．.!！?？]$/u.test(value) ? value + "。" : value;
}

function requestDocument({ topic, conditions, format, verify, reference }) {
  const sections = ["やってほしいこと：\n" + topic];
  if (conditions) sections.push("条件：\n" + conditions);
  if (format) sections.push("答え方：\n" + format);
  if (verify) sections.push("確認方針：\n公式情報を優先し、確認できない点は分けて教えて。");
  if (reference) sections.push("参考にする文章：\n" + reference);
  return sections.join("\n\n");
}

function bundle(mode, message, originalCharacterCount, attachment = null) {
  return { mode, message, characterCount: message.length, originalCharacterCount, attachment };
}

export function createPromptBundle({
  topic = "", reference = "", conditions = "", format = "", verify = false
} = {}) {
  const request = topic.trim().replace(/^(?:ちるたいむ[、,，:：\s]+)+/u, "").trim();
  if (!request) return bundle("empty", "", 0);

  const lines = ["ちるたいむ、" + sentence(request)];
  if (conditions.trim()) lines.push("条件：" + sentence(conditions));
  if (format.trim()) lines.push("答え方：" + sentence(format));
  if (verify) lines.push("公式情報を優先し、確認できない点は分けて教えて。");
  const requestText = lines.join("\n");
  const fullText = requestText + (reference ? "\n\n参考にする文章：\n" + reference : "");

  if (fullText.length <= MESSAGE_LIMIT) return bundle("inline", fullText, fullText.length);

  if (reference) {
    const message = requestText + "\n\n添付した「" + REFERENCE_FILENAME + "」を参考にしてください。";
    if (message.length <= MESSAGE_LIMIT) {
      return bundle("reference-file", message, fullText.length, {
        filename: REFERENCE_FILENAME,
        text: reference,
        characterCount: reference.length
      });
    }
  }

  const text = requestDocument({ topic, conditions, format, verify, reference });
  const message = "ちるたいむ、添付した「" + REQUEST_FILENAME + "」に書かれた依頼に対応して。";
  return bundle("request-file", message, fullText.length, {
    filename: REQUEST_FILENAME,
    text,
    characterCount: text.length
  });
}
