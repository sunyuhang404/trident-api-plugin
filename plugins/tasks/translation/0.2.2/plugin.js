// Google public Discovery documents, retrieved 2026-12-18 (v3/v3beta1 revision 20261211).
// Only static API definitions live at module scope; no request data or credentials.
export const API_METHODS = [
  {"id":"v2.detections.detect","method":"POST","path":"language/translate/v2/detect","parameters":{},"request":true,"operation":false},
  {"id":"v2.detections.list","method":"GET","path":"language/translate/v2/detect","parameters":{"q":{"location":"query","type":"string","required":true,"repeated":true}},"request":false,"operation":false},
  {"id":"v2.languages.list","method":"GET","path":"language/translate/v2/languages","parameters":{"target":{"location":"query","type":"string"},"model":{"location":"query","type":"string"}},"request":false,"operation":false},
  {"id":"v2.translations.list","method":"GET","path":"language/translate/v2","parameters":{"format":{"location":"query","type":"string","enum":["html","text"]},"q":{"location":"query","type":"string","required":true,"repeated":true},"source":{"location":"query","type":"string"},"model":{"location":"query","type":"string"},"cid":{"location":"query","type":"string","repeated":true},"target":{"location":"query","type":"string","required":true}},"request":false,"operation":false},
  {"id":"v2.translations.translate","method":"POST","path":"language/translate/v2","parameters":{},"request":true,"operation":false},
  {"id":"v3.projects.detectLanguage","method":"POST","path":"v3/{+parent}:detectLanguage","parameters":{"parent":{"location":"path","type":"string","required":true,"pattern":"^projects/[^/]+$"}},"request":true,"operation":false},
  {"id":"v3.projects.getSupportedLanguages","method":"GET","path":"v3/{+parent}/supportedLanguages","parameters":{"model":{"location":"query","type":"string"},"displayLanguageCode":{"location":"query","type":"string"},"parent":{"location":"path","type":"string","required":true,"pattern":"^projects/[^/]+$"}},"request":false,"operation":false},
  {"id":"v3.projects.locations.adaptiveMtDatasets.adaptiveMtFiles.adaptiveMtSentences.list","method":"GET","path":"v3/{+parent}/adaptiveMtSentences","parameters":{"pageToken":{"location":"query","type":"string"},"pageSize":{"location":"query","type":"integer"},"parent":{"location":"path","type":"string","required":true,"pattern":"^projects/[^/]+/locations/[^/]+/adaptiveMtDatasets/[^/]+/adaptiveMtFiles/[^/]+$"}},"request":false,"operation":false},
  {"id":"v3.projects.locations.adaptiveMtDatasets.adaptiveMtFiles.delete","method":"DELETE","path":"v3/{+name}","parameters":{"name":{"location":"path","type":"string","required":true,"pattern":"^projects/[^/]+/locations/[^/]+/adaptiveMtDatasets/[^/]+/adaptiveMtFiles/[^/]+$"}},"request":false,"operation":false},
  {"id":"v3.projects.locations.adaptiveMtDatasets.adaptiveMtFiles.get","method":"GET","path":"v3/{+name}","parameters":{"name":{"location":"path","type":"string","required":true,"pattern":"^projects/[^/]+/locations/[^/]+/adaptiveMtDatasets/[^/]+/adaptiveMtFiles/[^/]+$"}},"request":false,"operation":false},
  {"id":"v3.projects.locations.adaptiveMtDatasets.adaptiveMtFiles.list","method":"GET","path":"v3/{+parent}/adaptiveMtFiles","parameters":{"pageSize":{"location":"query","type":"integer"},"parent":{"location":"path","type":"string","required":true,"pattern":"^projects/[^/]+/locations/[^/]+/adaptiveMtDatasets/[^/]+$"},"pageToken":{"location":"query","type":"string"}},"request":false,"operation":false},
  {"id":"v3.projects.locations.adaptiveMtDatasets.adaptiveMtSentences.list","method":"GET","path":"v3/{+parent}/adaptiveMtSentences","parameters":{"pageSize":{"location":"query","type":"integer"},"pageToken":{"location":"query","type":"string"},"parent":{"location":"path","type":"string","required":true,"pattern":"^projects/[^/]+/locations/[^/]+/adaptiveMtDatasets/[^/]+$"}},"request":false,"operation":false},
  {"id":"v3.projects.locations.adaptiveMtDatasets.create","method":"POST","path":"v3/{+parent}/adaptiveMtDatasets","parameters":{"parent":{"location":"path","type":"string","required":true,"pattern":"^projects/[^/]+/locations/[^/]+$"}},"request":true,"operation":false},
  {"id":"v3.projects.locations.adaptiveMtDatasets.delete","method":"DELETE","path":"v3/{+name}","parameters":{"name":{"location":"path","type":"string","required":true,"pattern":"^projects/[^/]+/locations/[^/]+/adaptiveMtDatasets/[^/]+$"}},"request":false,"operation":false},
  {"id":"v3.projects.locations.adaptiveMtDatasets.get","method":"GET","path":"v3/{+name}","parameters":{"name":{"location":"path","type":"string","required":true,"pattern":"^projects/[^/]+/locations/[^/]+/adaptiveMtDatasets/[^/]+$"}},"request":false,"operation":false},
  {"id":"v3.projects.locations.adaptiveMtDatasets.importAdaptiveMtFile","method":"POST","path":"v3/{+parent}:importAdaptiveMtFile","parameters":{"parent":{"location":"path","type":"string","required":true,"pattern":"^projects/[^/]+/locations/[^/]+/adaptiveMtDatasets/[^/]+$"}},"request":true,"operation":false},
  {"id":"v3.projects.locations.adaptiveMtDatasets.list","method":"GET","path":"v3/{+parent}/adaptiveMtDatasets","parameters":{"filter":{"location":"query","type":"string"},"pageSize":{"location":"query","type":"integer"},"pageToken":{"location":"query","type":"string"},"parent":{"location":"path","type":"string","required":true,"pattern":"^projects/[^/]+/locations/[^/]+$"}},"request":false,"operation":false},
  {"id":"v3.projects.locations.adaptiveMtTranslate","method":"POST","path":"v3/{+parent}:adaptiveMtTranslate","parameters":{"parent":{"location":"path","type":"string","required":true,"pattern":"^projects/[^/]+/locations/[^/]+$"}},"request":true,"operation":false},
  {"id":"v3.projects.locations.batchTranslateDocument","method":"POST","path":"v3/{+parent}:batchTranslateDocument","parameters":{"parent":{"location":"path","type":"string","required":true,"pattern":"^projects/[^/]+/locations/[^/]+$"}},"request":true,"operation":true},
  {"id":"v3.projects.locations.batchTranslateText","method":"POST","path":"v3/{+parent}:batchTranslateText","parameters":{"parent":{"location":"path","type":"string","required":true,"pattern":"^projects/[^/]+/locations/[^/]+$"}},"request":true,"operation":true},
  {"id":"v3.projects.locations.datasets.create","method":"POST","path":"v3/{+parent}/datasets","parameters":{"parent":{"location":"path","type":"string","required":true,"pattern":"^projects/[^/]+/locations/[^/]+$"}},"request":true,"operation":true},
  {"id":"v3.projects.locations.datasets.delete","method":"DELETE","path":"v3/{+name}","parameters":{"name":{"location":"path","type":"string","required":true,"pattern":"^projects/[^/]+/locations/[^/]+/datasets/[^/]+$"}},"request":false,"operation":true},
  {"id":"v3.projects.locations.datasets.examples.list","method":"GET","path":"v3/{+parent}/examples","parameters":{"filter":{"location":"query","type":"string"},"pageSize":{"location":"query","type":"integer"},"pageToken":{"location":"query","type":"string"},"parent":{"location":"path","type":"string","required":true,"pattern":"^projects/[^/]+/locations/[^/]+/datasets/[^/]+$"}},"request":false,"operation":false},
  {"id":"v3.projects.locations.datasets.exportData","method":"POST","path":"v3/{+dataset}:exportData","parameters":{"dataset":{"location":"path","type":"string","required":true,"pattern":"^projects/[^/]+/locations/[^/]+/datasets/[^/]+$"}},"request":true,"operation":true},
  {"id":"v3.projects.locations.datasets.get","method":"GET","path":"v3/{+name}","parameters":{"name":{"location":"path","type":"string","required":true,"pattern":"^projects/[^/]+/locations/[^/]+/datasets/[^/]+$"}},"request":false,"operation":false},
  {"id":"v3.projects.locations.datasets.importData","method":"POST","path":"v3/{+dataset}:importData","parameters":{"dataset":{"location":"path","type":"string","required":true,"pattern":"^projects/[^/]+/locations/[^/]+/datasets/[^/]+$"}},"request":true,"operation":true},
  {"id":"v3.projects.locations.datasets.list","method":"GET","path":"v3/{+parent}/datasets","parameters":{"pageSize":{"location":"query","type":"integer"},"pageToken":{"location":"query","type":"string"},"parent":{"location":"path","type":"string","required":true,"pattern":"^projects/[^/]+/locations/[^/]+$"}},"request":false,"operation":false},
  {"id":"v3.projects.locations.detectLanguage","method":"POST","path":"v3/{+parent}:detectLanguage","parameters":{"parent":{"location":"path","type":"string","required":true,"pattern":"^projects/[^/]+/locations/[^/]+$"}},"request":true,"operation":false},
  {"id":"v3.projects.locations.get","method":"GET","path":"v3/{+name}","parameters":{"name":{"location":"path","type":"string","required":true,"pattern":"^projects/[^/]+/locations/[^/]+$"}},"request":false,"operation":false},
  {"id":"v3.projects.locations.getSupportedLanguages","method":"GET","path":"v3/{+parent}/supportedLanguages","parameters":{"model":{"location":"query","type":"string"},"parent":{"location":"path","type":"string","required":true,"pattern":"^projects/[^/]+/locations/[^/]+$"},"displayLanguageCode":{"location":"query","type":"string"}},"request":false,"operation":false},
  {"id":"v3.projects.locations.glossaries.create","method":"POST","path":"v3/{+parent}/glossaries","parameters":{"parent":{"location":"path","type":"string","required":true,"pattern":"^projects/[^/]+/locations/[^/]+$"}},"request":true,"operation":true},
  {"id":"v3.projects.locations.glossaries.delete","method":"DELETE","path":"v3/{+name}","parameters":{"name":{"location":"path","type":"string","required":true,"pattern":"^projects/[^/]+/locations/[^/]+/glossaries/[^/]+$"}},"request":false,"operation":true},
  {"id":"v3.projects.locations.glossaries.get","method":"GET","path":"v3/{+name}","parameters":{"name":{"location":"path","type":"string","required":true,"pattern":"^projects/[^/]+/locations/[^/]+/glossaries/[^/]+$"}},"request":false,"operation":false},
  {"id":"v3.projects.locations.glossaries.glossaryEntries.create","method":"POST","path":"v3/{+parent}/glossaryEntries","parameters":{"parent":{"location":"path","type":"string","required":true,"pattern":"^projects/[^/]+/locations/[^/]+/glossaries/[^/]+$"}},"request":true,"operation":false},
  {"id":"v3.projects.locations.glossaries.glossaryEntries.delete","method":"DELETE","path":"v3/{+name}","parameters":{"name":{"location":"path","type":"string","required":true,"pattern":"^projects/[^/]+/locations/[^/]+/glossaries/[^/]+/glossaryEntries/[^/]+$"}},"request":false,"operation":false},
  {"id":"v3.projects.locations.glossaries.glossaryEntries.get","method":"GET","path":"v3/{+name}","parameters":{"name":{"location":"path","type":"string","required":true,"pattern":"^projects/[^/]+/locations/[^/]+/glossaries/[^/]+/glossaryEntries/[^/]+$"}},"request":false,"operation":false},
  {"id":"v3.projects.locations.glossaries.glossaryEntries.list","method":"GET","path":"v3/{+parent}/glossaryEntries","parameters":{"parent":{"location":"path","type":"string","required":true,"pattern":"^projects/[^/]+/locations/[^/]+/glossaries/[^/]+$"},"pageToken":{"location":"query","type":"string"},"pageSize":{"location":"query","type":"integer"}},"request":false,"operation":false},
  {"id":"v3.projects.locations.glossaries.glossaryEntries.patch","method":"PATCH","path":"v3/{+name}","parameters":{"name":{"location":"path","type":"string","required":true,"pattern":"^projects/[^/]+/locations/[^/]+/glossaries/[^/]+/glossaryEntries/[^/]+$"}},"request":true,"operation":false},
  {"id":"v3.projects.locations.glossaries.list","method":"GET","path":"v3/{+parent}/glossaries","parameters":{"pageSize":{"location":"query","type":"integer"},"filter":{"location":"query","type":"string"},"pageToken":{"location":"query","type":"string"},"parent":{"location":"path","type":"string","required":true,"pattern":"^projects/[^/]+/locations/[^/]+$"}},"request":false,"operation":false},
  {"id":"v3.projects.locations.glossaries.patch","method":"PATCH","path":"v3/{+name}","parameters":{"name":{"location":"path","type":"string","required":true,"pattern":"^projects/[^/]+/locations/[^/]+/glossaries/[^/]+$"},"updateMask":{"location":"query","type":"string"}},"request":true,"operation":true},
  {"id":"v3.projects.locations.list","method":"GET","path":"v3/{+name}/locations","parameters":{"filter":{"location":"query","type":"string"},"extraLocationTypes":{"location":"query","type":"string","repeated":true},"pageSize":{"location":"query","type":"integer"},"name":{"location":"path","type":"string","required":true,"pattern":"^projects/[^/]+$"},"pageToken":{"location":"query","type":"string"}},"request":false,"operation":false},
  {"id":"v3.projects.locations.models.create","method":"POST","path":"v3/{+parent}/models","parameters":{"parent":{"location":"path","type":"string","required":true,"pattern":"^projects/[^/]+/locations/[^/]+$"}},"request":true,"operation":true},
  {"id":"v3.projects.locations.models.delete","method":"DELETE","path":"v3/{+name}","parameters":{"name":{"location":"path","type":"string","required":true,"pattern":"^projects/[^/]+/locations/[^/]+/models/[^/]+$"}},"request":false,"operation":true},
  {"id":"v3.projects.locations.models.get","method":"GET","path":"v3/{+name}","parameters":{"name":{"location":"path","type":"string","required":true,"pattern":"^projects/[^/]+/locations/[^/]+/models/[^/]+$"}},"request":false,"operation":false},
  {"id":"v3.projects.locations.models.list","method":"GET","path":"v3/{+parent}/models","parameters":{"filter":{"location":"query","type":"string"},"pageSize":{"location":"query","type":"integer"},"parent":{"location":"path","type":"string","required":true,"pattern":"^projects/[^/]+/locations/[^/]+$"},"pageToken":{"location":"query","type":"string"}},"request":false,"operation":false},
  {"id":"v3.projects.locations.operations.cancel","method":"POST","path":"v3/{+name}:cancel","parameters":{"name":{"location":"path","type":"string","required":true,"pattern":"^projects/[^/]+/locations/[^/]+/operations/[^/]+$"}},"request":true,"operation":false},
  {"id":"v3.projects.locations.operations.delete","method":"DELETE","path":"v3/{+name}","parameters":{"name":{"location":"path","type":"string","required":true,"pattern":"^projects/[^/]+/locations/[^/]+/operations/[^/]+$"}},"request":false,"operation":false},
  {"id":"v3.projects.locations.operations.get","method":"GET","path":"v3/{+name}","parameters":{"name":{"location":"path","type":"string","required":true,"pattern":"^projects/[^/]+/locations/[^/]+/operations/[^/]+$"}},"request":false,"operation":true},
  {"id":"v3.projects.locations.operations.list","method":"GET","path":"v3/{+name}/operations","parameters":{"filter":{"location":"query","type":"string"},"pageToken":{"location":"query","type":"string"},"name":{"location":"path","type":"string","required":true,"pattern":"^projects/[^/]+/locations/[^/]+$"},"returnPartialSuccess":{"location":"query","type":"boolean"},"pageSize":{"location":"query","type":"integer"}},"request":false,"operation":false},
  {"id":"v3.projects.locations.operations.wait","method":"POST","path":"v3/{+name}:wait","parameters":{"name":{"location":"path","type":"string","required":true,"pattern":"^projects/[^/]+/locations/[^/]+/operations/[^/]+$"}},"request":true,"operation":true},
  {"id":"v3.projects.locations.refineText","method":"POST","path":"v3/{+parent}:refineText","parameters":{"parent":{"location":"path","type":"string","required":true,"pattern":"^projects/[^/]+/locations/[^/]+$"}},"request":true,"operation":false},
  {"id":"v3.projects.locations.romanizeText","method":"POST","path":"v3/{+parent}:romanizeText","parameters":{"parent":{"location":"path","type":"string","required":true,"pattern":"^projects/[^/]+/locations/[^/]+$"}},"request":true,"operation":false},
  {"id":"v3.projects.locations.translateDocument","method":"POST","path":"v3/{+parent}:translateDocument","parameters":{"parent":{"location":"path","type":"string","required":true,"pattern":"^projects/[^/]+/locations/[^/]+$"}},"request":true,"operation":false},
  {"id":"v3.projects.locations.translateText","method":"POST","path":"v3/{+parent}:translateText","parameters":{"parent":{"location":"path","type":"string","required":true,"pattern":"^projects/[^/]+/locations/[^/]+$"}},"request":true,"operation":false},
  {"id":"v3.projects.romanizeText","method":"POST","path":"v3/{+parent}:romanizeText","parameters":{"parent":{"location":"path","type":"string","required":true,"pattern":"^projects/[^/]+$"}},"request":true,"operation":false},
  {"id":"v3.projects.translateText","method":"POST","path":"v3/{+parent}:translateText","parameters":{"parent":{"location":"path","type":"string","required":true,"pattern":"^projects/[^/]+$"}},"request":true,"operation":false},
  {"id":"v3beta1.projects.detectLanguage","method":"POST","path":"v3beta1/{+parent}:detectLanguage","parameters":{"parent":{"location":"path","type":"string","required":true,"pattern":"^projects/[^/]+$"}},"request":true,"operation":false},
  {"id":"v3beta1.projects.getSupportedLanguages","method":"GET","path":"v3beta1/{+parent}/supportedLanguages","parameters":{"model":{"location":"query","type":"string"},"displayLanguageCode":{"location":"query","type":"string"},"parent":{"location":"path","type":"string","required":true,"pattern":"^projects/[^/]+$"}},"request":false,"operation":false},
  {"id":"v3beta1.projects.locations.batchTranslateDocument","method":"POST","path":"v3beta1/{+parent}:batchTranslateDocument","parameters":{"parent":{"location":"path","type":"string","required":true,"pattern":"^projects/[^/]+/locations/[^/]+$"}},"request":true,"operation":true},
  {"id":"v3beta1.projects.locations.batchTranslateText","method":"POST","path":"v3beta1/{+parent}:batchTranslateText","parameters":{"parent":{"location":"path","type":"string","required":true,"pattern":"^projects/[^/]+/locations/[^/]+$"}},"request":true,"operation":true},
  {"id":"v3beta1.projects.locations.detectLanguage","method":"POST","path":"v3beta1/{+parent}:detectLanguage","parameters":{"parent":{"location":"path","type":"string","required":true,"pattern":"^projects/[^/]+/locations/[^/]+$"}},"request":true,"operation":false},
  {"id":"v3beta1.projects.locations.get","method":"GET","path":"v3beta1/{+name}","parameters":{"name":{"location":"path","type":"string","required":true,"pattern":"^projects/[^/]+/locations/[^/]+$"}},"request":false,"operation":false},
  {"id":"v3beta1.projects.locations.getSupportedLanguages","method":"GET","path":"v3beta1/{+parent}/supportedLanguages","parameters":{"parent":{"location":"path","type":"string","required":true,"pattern":"^projects/[^/]+/locations/[^/]+$"},"model":{"location":"query","type":"string"},"displayLanguageCode":{"location":"query","type":"string"}},"request":false,"operation":false},
  {"id":"v3beta1.projects.locations.glossaries.create","method":"POST","path":"v3beta1/{+parent}/glossaries","parameters":{"parent":{"location":"path","type":"string","required":true,"pattern":"^projects/[^/]+/locations/[^/]+$"}},"request":true,"operation":true},
  {"id":"v3beta1.projects.locations.glossaries.delete","method":"DELETE","path":"v3beta1/{+name}","parameters":{"name":{"location":"path","type":"string","required":true,"pattern":"^projects/[^/]+/locations/[^/]+/glossaries/[^/]+$"}},"request":false,"operation":true},
  {"id":"v3beta1.projects.locations.glossaries.get","method":"GET","path":"v3beta1/{+name}","parameters":{"name":{"location":"path","type":"string","required":true,"pattern":"^projects/[^/]+/locations/[^/]+/glossaries/[^/]+$"}},"request":false,"operation":false},
  {"id":"v3beta1.projects.locations.glossaries.list","method":"GET","path":"v3beta1/{+parent}/glossaries","parameters":{"pageToken":{"location":"query","type":"string"},"filter":{"location":"query","type":"string"},"pageSize":{"location":"query","type":"integer"},"parent":{"location":"path","type":"string","required":true,"pattern":"^projects/[^/]+/locations/[^/]+$"}},"request":false,"operation":false},
  {"id":"v3beta1.projects.locations.list","method":"GET","path":"v3beta1/{+name}/locations","parameters":{"filter":{"location":"query","type":"string"},"pageToken":{"location":"query","type":"string"},"name":{"location":"path","type":"string","required":true,"pattern":"^projects/[^/]+$"},"extraLocationTypes":{"location":"query","type":"string","repeated":true},"pageSize":{"location":"query","type":"integer"}},"request":false,"operation":false},
  {"id":"v3beta1.projects.locations.operations.cancel","method":"POST","path":"v3beta1/{+name}:cancel","parameters":{"name":{"location":"path","type":"string","required":true,"pattern":"^projects/[^/]+/locations/[^/]+/operations/[^/]+$"}},"request":true,"operation":false},
  {"id":"v3beta1.projects.locations.operations.delete","method":"DELETE","path":"v3beta1/{+name}","parameters":{"name":{"location":"path","type":"string","required":true,"pattern":"^projects/[^/]+/locations/[^/]+/operations/[^/]+$"}},"request":false,"operation":false},
  {"id":"v3beta1.projects.locations.operations.get","method":"GET","path":"v3beta1/{+name}","parameters":{"name":{"location":"path","type":"string","required":true,"pattern":"^projects/[^/]+/locations/[^/]+/operations/[^/]+$"}},"request":false,"operation":true},
  {"id":"v3beta1.projects.locations.operations.list","method":"GET","path":"v3beta1/{+name}/operations","parameters":{"returnPartialSuccess":{"location":"query","type":"boolean"},"pageSize":{"location":"query","type":"integer"},"filter":{"location":"query","type":"string"},"pageToken":{"location":"query","type":"string"},"name":{"location":"path","type":"string","required":true,"pattern":"^projects/[^/]+/locations/[^/]+$"}},"request":false,"operation":false},
  {"id":"v3beta1.projects.locations.operations.wait","method":"POST","path":"v3beta1/{+name}:wait","parameters":{"name":{"location":"path","type":"string","required":true,"pattern":"^projects/[^/]+/locations/[^/]+/operations/[^/]+$"}},"request":true,"operation":true},
  {"id":"v3beta1.projects.locations.refineText","method":"POST","path":"v3beta1/{+parent}:refineText","parameters":{"parent":{"location":"path","type":"string","required":true,"pattern":"^projects/[^/]+/locations/[^/]+$"}},"request":true,"operation":false},
  {"id":"v3beta1.projects.locations.translateDocument","method":"POST","path":"v3beta1/{+parent}:translateDocument","parameters":{"parent":{"location":"path","type":"string","required":true,"pattern":"^projects/[^/]+/locations/[^/]+$"}},"request":true,"operation":false},
  {"id":"v3beta1.projects.locations.translateText","method":"POST","path":"v3beta1/{+parent}:translateText","parameters":{"parent":{"location":"path","type":"string","required":true,"pattern":"^projects/[^/]+/locations/[^/]+$"}},"request":true,"operation":false},
  {"id":"v3beta1.projects.translateText","method":"POST","path":"v3beta1/{+parent}:translateText","parameters":{"parent":{"location":"path","type":"string","required":true,"pattern":"^projects/[^/]+$"}},"request":true,"operation":false}
];

// Existing hosts persist Task.action in VARCHAR(40). Public Google method IDs
// and polling state stay complete; only oversized internal actions are compacted.
// Fixed segment aliases, rather than catalog positions, keep stored IDs stable.
const TASK_ACTION_PARTS = Object.freeze({
  projects: "p",
  locations: "l",
  adaptiveMtDatasets: "amd",
  adaptiveMtFiles: "amf",
  adaptiveMtSentences: "ams",
  glossaryEntries: "ge",
});
const TASK_ACTIONS = Object.freeze(Object.fromEntries(API_METHODS.map(function (method) {
  const action = method.id.length <= 40 ? method.id : method.id.split(".").map(function (part) {
    return TASK_ACTION_PARTS[part] || part;
  }).join(".");
  if (action.length > 40) throw new Error("Translation task action exceeds the host storage limit: " + method.id);
  return [method.id, action];
})));
const METHOD_IDS_BY_ACTION = Object.freeze(Object.fromEntries(Object.entries(TASK_ACTIONS).map(function (entry) {
  return [entry[1], entry[0]];
})));
if (Object.keys(METHOD_IDS_BY_ACTION).length !== API_METHODS.length) throw new Error("Translation task actions must be unique");

const MODEL = "google-translation";
const MAX_FACT = 2147483647;
const QUERY_PARAMETERS = {
  alt: { type: "string", location: "query", enum: ["json"] },
  prettyPrint: { type: "boolean", location: "query" },
  quotaUser: { type: "string", location: "query" },
  fields: { type: "string", location: "query" },
  "$.xgafv": { type: "string", location: "query", enum: ["1", "2"] },
};
const BILLING_FIELDS = [
  ["nmt_characters", "NMT translation unit price", "NMT 翻译单价"],
  ["automl_characters", "Custom model translation unit price", "自定义模型翻译单价"],
  ["llm_input_characters", "Translation LLM input unit price", "翻译 LLM 输入单价"],
  ["llm_output_characters", "Translation LLM output unit price", "翻译 LLM 输出单价"],
  ["adaptive_input_characters", "Adaptive translation input unit price", "自适应翻译输入单价"],
  ["adaptive_output_characters", "Adaptive translation output unit price", "自适应翻译输出单价"],
  ["romanization_characters", "Text romanization unit price", "文本罗马化单价"],
  ["refinement_input_characters", "Translation refinement input unit price", "翻译优化输入单价"],
  ["refinement_output_characters", "Translation refinement output unit price", "翻译优化输出单价"],
  ["nmt_document_pages", "NMT document translation unit price", "NMT 文档翻译单价"],
  ["automl_document_pages", "Custom model document translation unit price", "自定义模型文档翻译单价"],
  ["training_hours", "Translation model training unit price", "翻译模型训练单价"],
];
const USAGE_SCHEMA = Object.fromEntries(BILLING_FIELDS.map(function (field) {
  // credit carries actual character/page/hour quantities with localized labels,
  // not tokens, money, or millions of characters. Prices must use that same scale.
  let unitLabel = { en: "character", zh: "字符", "zh-TW": "字元" };
  if (field[0].endsWith("_pages")) {
    unitLabel = { en: "page", zh: "页", "zh-TW": "頁" };
  } else if (field[0].endsWith("_hours")) {
    unitLabel = { en: "hour", zh: "小时", "zh-TW": "小時" };
  }
  return [field[0], { type: "number", unit: "credit", unitLabel, description: { en: field[1], zh: field[2] } }];
}));

export const meta = {
  apiVersion: 1,
  key: "translation",
  name: "Translation",
  icon: "text:GT",
  version: "0.2.2",
  author: { name: "Trident" },
  description: { en: "Google Cloud Translation APIs with service-account authentication", zh: "通过服务账号接入 Google Cloud Translation 接口" },
  website: "https://docs.cloud.google.com/translate/docs",
  baseUrl: "https://translation.googleapis.com",
  models: [MODEL],
  fetchMode: "per_task",
  auth: { type: "oauth2_jwt" },
  requiredCapabilities: ["task-failure-usage@1", "credit-unit-label@1"],
  settleFailureUsage: true,
  keyHint: { en: "Google Cloud service-account JSON, not an API key or an access token", zh: "Google Cloud 服务账号 JSON，不是 API Key 或访问令牌" },
  usageSchema: USAGE_SCHEMA,
  channelConfig: {
    type: "object",
    properties: {
      quotaProject: { type: "string", title: { en: "Quota project", zh: "配额项目" }, default: "" },
      storagePrefixes: { type: "array", title: { en: "Allowed Cloud Storage prefixes", zh: "允许的 Cloud Storage 前缀" }, default: [], maxItems: 64, items: { type: "string", title: "Cloud Storage prefix" } },
      allowResourceManagement: { type: "boolean", title: { en: "Allow resource changes", zh: "允许资源变更" }, default: false },
      allowPaidAsync: { type: "boolean", title: { en: "Allow paid asynchronous operations", zh: "允许付费异步操作" }, default: false, description: { en: "Enable only after the host supports partial-charge failure settlement", zh: "仅在宿主支持失败任务的部分扣费结算后启用" } },
      allowOperationCancellation: { type: "boolean", title: { en: "Allow operation cancellation and deletion", zh: "允许取消和删除 Operation" }, default: false },
      outputCharacterReservation: { type: "integer", title: { en: "Output character reservation", zh: "输出字符预留数量" }, default: 30000, minimum: 1, maximum: MAX_FACT },
      batchSourceCharacterReservation: { type: "integer", title: { en: "Batch source character reservation", zh: "批量源文本字符预留数量" }, default: 0, minimum: 0, maximum: MAX_FACT },
      documentPageReservation: { type: "integer", title: { en: "Document page reservation", zh: "文档页数预留数量" }, default: 0, minimum: 0, maximum: MAX_FACT },
      documentCharacterReservation: { type: "integer", title: { en: "Spreadsheet character reservation", zh: "电子表格字符预留数量" }, default: 0, minimum: 0, maximum: MAX_FACT },
      batchPageReservation: { type: "integer", title: { en: "Batch source page reservation", zh: "批量源文档页数预留数量" }, default: 0, minimum: 0, maximum: MAX_FACT },
      trainingHourReservation: { type: "number", title: { en: "Training hour reservation", zh: "训练小时预留数量" }, default: 0, minimum: 0, maximum: MAX_FACT },
    },
  },
  routes: [
    { method: "POST", path: "/translation/v1/invoke", type: "submit", decode: "invoke", render: "invoked", retainResult: false },
    { method: "GET", path: "/translation/v1/tasks/:task_id", type: "query", render: "task" },
    { method: "GET", path: "/translation/v1/methods", type: "read", source: "models", render: "methods" },
  ],
};

function object(value, name) {
  if (!value || typeof value !== "object" || Array.isArray(value)) throw new Error(name + " must be a JSON object");
  return value;
}

function apiMethod(id) {
  const found = API_METHODS.find(function (method) { return method.id === id; });
  if (!found) throw new Error("Unknown Translation API method");
  return found;
}

function resourceName(value, pattern, name) {
  if (typeof value !== "string" || /[%?#\\\s\x00-\x1f\x7f]/.test(value) || value.split("/").some(function (part) { return part === "." || part === ".." || part === ""; })) {
    throw new Error(name + " must be an unescaped Google resource name");
  }
  if (pattern && !new RegExp(pattern).test(value)) throw new Error(name + " does not match the API resource format");
  return value;
}

function queryValue(value, schema, name) {
  if (schema.type === "boolean") {
    if (value !== true && value !== false && value !== "true" && value !== "false") throw new Error(name + " must be a boolean");
  } else if (schema.type === "integer") {
    if ((typeof value !== "number" && typeof value !== "string") || !/^\d+$/.test(String(value)) || !Number.isSafeInteger(Number(value)) || Number(value) > MAX_FACT) {
      throw new Error(name + " must be a bounded nonnegative integer");
    }
  } else if (typeof value !== "string") {
    throw new Error(name + " must be a string");
  }
  const text = String(value);
  if (text.length > 32768 || /[\x00-\x1f\x7f]/.test(text)) throw new Error(name + " is too long or contains control characters");
  if (schema.enum && !schema.enum.includes(text)) throw new Error(name + " has an unsupported value");
  return text;
}

// Native decoding has no selected channel. Only driver hooks resolve the real scope
// from host-authenticated metadata; the decoder's placeholders never go upstream.
const TRANSLATION_LOCATION = "us-central1";

function translationScope(ctx) {
  const project = ctx.auth && ctx.auth.projectId;
  if (typeof project !== "string" || !/^[a-zA-Z0-9_-]+$/.test(project)) throw new Error("The host must provide the service-account project for the Translation channel");
  if (ctx.config && ctx.config.project && ctx.config.project !== project) throw new Error("Configured project does not match the service-account Translation channel project");
  return { project: project, location: TRANSLATION_LOCATION };
}

function prepare(value, originTasks, scope) {
  const projectRoot = "projects/" + (scope ? scope.project : "_");
  const parent = projectRoot + "/locations/" + (scope ? scope.location : "_");
  const envelope = object(value, "Request");
  for (const key of Object.keys(envelope)) {
    if (!["method", "params", "query", "body", "model", "originTaskId"].includes(key)) throw new Error("Unsupported invoke member: " + key);
  }
  if (envelope.model !== undefined && envelope.model !== MODEL) throw new Error("model must be google-translation");
  const method = apiMethod(envelope.method);
  const params = Object.assign({}, object(envelope.params || {}, "params"));
  let authorizedOperationName;
  const operation = method.id.includes(".operations.");
  if (operation) {
    if (method.id.endsWith(".list")) throw new Error("Project-wide Operation listing is disabled; retrieve owned gateway tasks instead");
    if (typeof envelope.originTaskId !== "string" || !/^[A-Za-z0-9_-]{1,128}$/.test(envelope.originTaskId)) throw new Error("Operation methods require a gateway originTaskId");
    if (params.name !== undefined) throw new Error("Operation names must come from the owned gateway task, not params.name");
    // Native decoding emits the public reference. Only driver hooks receive
    // host-resolved originTasks, after ownership checks and channel pinning.
    if (originTasks !== undefined) {
      if (!Array.isArray(originTasks) || originTasks.length !== 1 || originTasks[0].taskId !== envelope.originTaskId) throw new Error("An owned origin task must be resolved by the host");
      const origin = originTasks[0];
      // Accept legacy full method IDs as well as compact actions from this release.
      const sourceMethod = apiMethod(Object.hasOwn(METHOD_IDS_BY_ACTION, origin.action) ? METHOD_IDS_BY_ACTION[origin.action] : origin.action);
      if (!sourceMethod.operation || sourceMethod.id.includes(".operations.") || sourceMethod.id.split(".")[0] !== method.id.split(".")[0]) throw new Error("Origin task must be a Translation operation from the same API version");
      authorizedOperationName = resourceName(origin.upstreamTaskId, "^projects/[^/]+/locations/[^/]+/operations/[^/]+$", "Origin Operation name");
    }
  } else if (envelope.originTaskId !== undefined) {
    throw new Error("originTaskId is only supported by Operation methods");
  }
  const query = Object.assign({}, object(envelope.query || {}, "query"));
  if (typeof query.model === "string" && /^models\//.test(query.model)) query.model = parent + "/" + query.model;
  const queryParts = [];
  for (const name of Object.keys(params)) {
    if (!method.parameters[name] || method.parameters[name].location !== "path") throw new Error("Unsupported path parameter: " + name);
  }
  // Project-level translation aliases also use the channel's fixed regional endpoint.
  const regionalAlias = /^(?:v3|v3beta1)\.projects\.(?:translateText|detectLanguage|romanizeText|getSupportedLanguages)$/.test(method.id);
  const template = regionalAlias ? method.path.replace("{+parent}", "{+parent}/locations/" + (scope ? scope.location : "_")) : method.path;
  const path = template.replace(/\{\+?(\w+)\}/g, function (_, name) {
    const schema = method.parameters[name];
    if (operation && name === "name") return authorizedOperationName ? authorizedOperationName.split("/").map(encodeURIComponent).join("/") : "";
    let value = params[name];
    if (value === undefined && schema.pattern === "^projects/[^/]+$") value = projectRoot;
    if (value === undefined && schema.pattern === "^projects/[^/]+/locations/[^/]+$") value = parent;
    if (typeof value === "string" && /^(?:glossaries|datasets|models|adaptiveMtDatasets)\//.test(value)) value = parent + "/" + value;
    return resourceName(value, schema.pattern, name).split("/").map(encodeURIComponent).join("/");
  });
  for (const name of Object.keys(query)) {
    const schema = method.parameters[name] || QUERY_PARAMETERS[name];
    if (name === "fields" && billingKind(method) !== "none") throw new Error("Partial responses are not allowed on billable Translation methods");
    if (!schema || schema.location !== "query") throw new Error("Unsupported query parameter: " + name);
    const values = schema.repeated ? query[name] : [query[name]];
    if (!Array.isArray(values) || values.length === 0 || values.length > 1024) throw new Error(name + " has an invalid value count");
    for (const item of values) queryParts.push(encodeURIComponent(name) + "=" + encodeURIComponent(queryValue(item, schema, name)));
  }
  for (const name of Object.keys(method.parameters)) {
    const schema = method.parameters[name];
    if (schema.location === "query" && schema.required && query[name] === undefined) throw new Error(name + " is required");
  }
  let body;
  if (method.request) {
    body = JSON.parse(JSON.stringify(object(envelope.body === undefined ? {} : envelope.body, "body")));
    // ProtoJSON accepts original snake_case names too. Require canonical field
    // names before policy/billing inspection; never rewrite opaque map keys.
    const stack = [{ value: body, mapKeys: false, field: "" }];
    while (stack.length) {
      const item = stack.pop();
      if (!item.value || typeof item.value !== "object") continue;
      for (const key of Object.keys(item.value)) {
        if (!item.mapKeys && key.includes("_")) throw new Error("Use canonical lowerCamelCase Translation fields, not " + key);
        const reference = (!item.mapKeys && ["name", "parent", "model", "dataset", "glossary", "adaptiveMtDataset"].includes(key)) || item.field === "models";
        if (reference && typeof item.value[key] === "string" && /^(?:glossaries|datasets|models|adaptiveMtDatasets)\//.test(item.value[key])) item.value[key] = parent + "/" + item.value[key];
        const mapKeys = !item.mapKeys && ["labels", "models", "glossaries", "formatConversions"].includes(key);
        stack.push({ value: item.value[key], mapKeys: mapKeys, field: key });
      }
    }
  }
  else if (envelope.body !== undefined && Object.keys(object(envelope.body, "body")).length !== 0) throw new Error("This API method does not accept a body");
  return { method: method, path: "/" + path + (queryParts.length ? "?" + queryParts.join("&") : ""), body: body, query: query, originTaskId: envelope.originTaskId, authorizedOperationName: authorizedOperationName };
}

function quantity(value, name, integer) {
  if (typeof value !== "number" || !Number.isFinite(value) || value < 0 || value > MAX_FACT || (integer && !Number.isInteger(value))) {
    throw new Error(name + " must be a finite nonnegative " + (integer ? "integer" : "number") + " within the host usage limit");
  }
  return value;
}

function codepoints(text) {
  if (typeof text !== "string") throw new Error("Translation content must be a string");
  let count = 0;
  for (const point of text) count++;
  return count;
}

function inputCharacters(values, limit, maximum = 30000) {
  if (!Array.isArray(values) || values.length === 0 || values.length > limit) throw new Error("Translation content has an invalid item count");
  let total = 0;
  let bytes = 0;
  for (const value of values) {
    total += codepoints(value);
    if (maximum === 100000) {
      for (const point of value) {
        const number = point.codePointAt(0);
        bytes += number <= 0x7f ? 1 : number <= 0x7ff ? 2 : number <= 0xffff ? 3 : 4;
      }
    }
  }
  if (total > maximum) throw new Error("Synchronous translation content must not exceed " + maximum + " Unicode codepoints");
  if (bytes > 100000) throw new Error("Basic translation content must not exceed 100000 UTF-8 bytes");
  return total;
}

function billingKind(method) {
  const action = method.id.split(".").pop();
  if (method.id.startsWith("v2.detections.")) return "detect";
  if (method.id.startsWith("v2.translations.")) return "text";
  if (method.id.endsWith(".models.create")) return "training";
  return ({ translateText: "text", detectLanguage: "detect", romanizeText: "romanize", adaptiveMtTranslate: "adaptive", refineText: "refine", translateDocument: "document", batchTranslateText: "batch_text", batchTranslateDocument: "batch_document" })[action] || "none";
}

function modelFamily(model) {
  if (model === undefined || model === "" || model === "nmt" || model === "base" || /\/models\/general\/nmt$/.test(model)) return "nmt";
  if (typeof model !== "string") throw new Error("Google model must be a string");
  if (/\/models\/general\/translation-llm$/.test(model)) return "llm";
  return "automl";
}

function channelPolicy(ctx, request) {
  const config = ctx.config || {};
  const scope = translationScope(ctx);
  const project = scope.project;
  const pathProject = /^\/(?:v3|v3beta1)\/projects\/([^/:?]+)/.exec(request.path);
  // Only a host-owned Operation may use Google's canonical numeric project name.
  if (pathProject && pathProject[1] !== project && (!request.authorizedOperationName || !/^\d+$/.test(pathProject[1]))) throw new Error("Request project does not match the Translation channel project");
  const pathLocation = /^\/(?:v3|v3beta1)\/projects\/[^/]+\/locations\/([^/:?]+)/.exec(request.path);
  if (pathLocation && pathLocation[1] !== scope.location) throw new Error("Request location does not match the Translation channel location");
  const projects = [project];
  const prefixes = config.storagePrefixes || [];
  const stack = [{ value: request.body || {}, key: "", parent: "" }, { value: request.query || {}, key: "", parent: "" }];
  while (stack.length) {
    const item = stack.pop();
    const value = item.value;
    if (typeof value === "string") {
      // Inspect protocol resource fields, never text/labels containing those strings.
      const reference = ["name", "parent", "model", "dataset", "glossary", "adaptiveMtDataset"].includes(item.key) || item.parent === "models";
      if (reference && value.startsWith("projects/")) {
        resourceName(value, "^projects/[^/]+(?:/.*)?$", "Resource reference");
        if (!projects.includes(value.split("/")[1])) throw new Error("Resource project is not allowed by the Translation channel");
        const location = /^projects\/[^/]+\/locations\/([^/]+)/.exec(value);
        if (location && location[1] !== scope.location) throw new Error("Resource location is not allowed on this Translation channel");
      }
      if (["inputUri", "inputUriPrefix", "outputUriPrefix"].includes(item.key)) {
        if (!/^gs:\/\/[a-z0-9][a-z0-9._-]*\//.test(value) || /[\x00-\x1f\x7f\\?#]/.test(value) || /%(?:2e|2f|5c)/i.test(value) || value.split("/").some(function (part) { return part === "." || part === ".."; }) || !prefixes.some(function (prefix) { return typeof prefix === "string" && /^gs:\/\/[^/]+\/(?:.*\/)?$/.test(prefix) && value.startsWith(prefix); })) {
          throw new Error("Cloud Storage URI is not allowed by the Translation channel");
        }
      }
    } else if (value && typeof value === "object") {
      // Labels and format-conversion map entries are opaque, not resources.
      if (item.key === "labels" || item.key === "formatConversions") continue;
      for (const key of Object.keys(value)) {
        const field = item.key === "models" || item.key === "glossaries" ? "" : key;
        stack.push({ value: value[key], key: field, parent: item.key });
      }
    }
  }
  const kind = billingKind(request.method);
  const action = request.method.id.split(".").pop();
  if ((kind === "batch_text" || kind === "batch_document" || kind === "training") && config.allowPaidAsync !== true) throw new Error("Paid asynchronous operations require channel opt-in");
  if (request.method.id.includes(".operations.") && (action === "cancel" || action === "delete") && config.allowOperationCancellation !== true) throw new Error("Operation cancellation and deletion require channel opt-in");
  if (kind === "none" && request.method.method !== "GET" && !request.method.id.includes(".operations.") && config.allowResourceManagement !== true) throw new Error("Resource changes are disabled on this Translation channel");
  if (kind === "training" && config.allowResourceManagement !== true) throw new Error("Model training requires resource management permission on the channel");
  return config;
}

function zeroFacts() {
  return Object.fromEntries(BILLING_FIELDS.map(function (field) { return [field[0], 0]; }));
}

function reservation(config, key, integer) {
  const value = quantity(config[key], key, integer);
  if (value === 0) throw new Error(key + " must be configured before using this API method");
  return value;
}

function documentBasis(input) {
  object(input, "document input config");
  let mime = input.mimeType;
  if (!mime) {
    const uri = input.gcsSource && input.gcsSource.inputUri;
    if (typeof uri === "string") {
      if (/\.xlsx$/i.test(uri)) mime = "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet";
      else if (/\.(pdf|docx|pptx)$/i.test(uri)) mime = "paged";
    }
  }
  if (mime === "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet") return "characters";
  if (["paged", "application/pdf", "application/vnd.openxmlformats-officedocument.wordprocessingml.document", "application/vnd.openxmlformats-officedocument.presentationml.presentation"].includes(mime)) return "pages";
  throw new Error("A supported document MIME type or Cloud Storage file extension is required for billing");
}

function usagePlan(ctx, request) {
  const config = channelPolicy(ctx, request);
  const facts = zeroFacts();
  const kind = billingKind(request.method);
  const body = request.body || {};
  const family = modelFamily(body.model || request.query.model);
  const plan = { method: request.method.id, kind: kind, family: family, facts: facts, evidence: "request", expectedOutputs: 0 };
  if (kind === "none") return plan;
  if (kind === "text" || kind === "detect" || kind === "romanize" || kind === "adaptive" || kind === "refine") {
    let values;
    if (request.method.id.startsWith("v2.")) values = body.q === undefined ? request.query.q : body.q;
    else if (kind === "detect") values = [body.content];
    else if (kind === "adaptive") values = body.content;
    else if (kind === "refine") {
      if (!Array.isArray(body.refinementEntries) || body.refinementEntries.length === 0 || body.refinementEntries.length > 1024) throw new Error("refinementEntries must contain 1 to 1024 entries");
      values = body.refinementEntries.map(function (entry) { return object(entry, "refinement entry").sourceText; });
      const originals = body.refinementEntries.map(function (entry) { return entry.originalTranslation; });
      facts.refinement_input_characters = inputCharacters(values, 1024) + inputCharacters(originals, 1024);
    } else values = body.contents;
    if (typeof values === "string" && request.method.id.startsWith("v2.")) values = [values];
    const count = inputCharacters(values, request.method.id.startsWith("v2.") ? 128 : 1024, request.method.id.startsWith("v2.") ? 100000 : 30000);
    if ((kind === "refine" ? facts.refinement_input_characters : count) === 0) throw new Error("Empty Translation content is not supported; Google charges a minimum character per request");
    plan.expectedOutputs = values.length;
    if (kind === "adaptive") facts.adaptive_input_characters = count;
    else if (kind === "romanize") facts.romanization_characters = count;
    else if (kind !== "refine") facts[(family === "llm" ? "llm_input" : family) + "_characters"] = count;
    const outputKey = kind === "adaptive" ? "adaptive_output_characters" : kind === "refine" ? "refinement_output_characters" : kind === "text" && family === "llm" ? "llm_output_characters" : "";
    if (outputKey) {
      facts[outputKey] = reservation(Object.assign({ outputCharacterReservation: 30000 }, config), "outputCharacterReservation", true);
      plan.outputKey = outputKey;
    }
    return plan;
  }
  plan.evidence = "reservation";
  if (kind === "document") {
    if (family === "llm") throw new Error("Document translation billing requires an NMT or custom model");
    plan.basis = documentBasis(body.documentInputConfig);
    const key = plan.basis === "pages" ? family + "_document_pages" : family + "_characters";
    facts[key] = reservation(config, plan.basis === "pages" ? "documentPageReservation" : "documentCharacterReservation", true);
    return plan;
  }
  if (kind === "training") {
    facts.training_hours = reservation(config, "trainingHourReservation", false);
    return plan;
  }
  const targets = body.targetLanguageCodes;
  if (!Array.isArray(targets) || targets.length === 0 || targets.length > 10 || targets.some(function (target) { return typeof target !== "string" || !/^[A-Za-z][A-Za-z0-9-]{0,34}$/.test(target); }) || new Set(targets).size !== targets.length) {
    throw new Error("targetLanguageCodes must contain 1 to 10 distinct language codes");
  }
  if (!Array.isArray(body.inputConfigs) || body.inputConfigs.length === 0 || body.inputConfigs.length > 100) throw new Error("inputConfigs must contain 1 to 100 files");
  const models = object(body.models || {}, "models");
  for (const target of Object.keys(models)) if (!targets.includes(target)) throw new Error("A model target must be in targetLanguageCodes");
  const familyCounts = { nmt: 0, automl: 0, llm: 0 };
  for (const target of targets) familyCounts[modelFamily(models[target])]++;
  plan.families = Object.keys(familyCounts).filter(function (name) { return familyCounts[name] > 0; });
  plan.family = plan.families.length === 1 ? plan.families[0] : "mixed";
  if (kind === "batch_document") {
    if (familyCounts.llm) throw new Error("Batch document billing requires NMT or custom models");
    const bases = body.inputConfigs.map(documentBasis);
    for (const name of plan.families) {
      if (bases.includes("pages")) facts[name + "_document_pages"] = quantity(reservation(config, "batchPageReservation", true) * familyCounts[name], "Batch pages", true);
      if (bases.includes("characters")) facts[name + "_characters"] = quantity(reservation(config, "batchSourceCharacterReservation", true) * familyCounts[name], "Batch characters", true);
    }
  } else {
    const sourceCount = reservation(config, "batchSourceCharacterReservation", true);
    for (const name of plan.families) {
      facts[(name === "llm" ? "llm_input" : name) + "_characters"] = quantity(sourceCount * familyCounts[name], "Batch characters", true);
      if (name === "llm") facts.llm_output_characters = quantity(reservation(Object.assign({ outputCharacterReservation: 30000 }, config), "outputCharacterReservation", true) * familyCounts[name], "Batch output characters", true);
    }
  }
  return plan;
}

function bearerHeaders(ctx) {
  const header = ctx.authHeader || (ctx.auth && ctx.auth.authHeader);
  if (typeof header !== "string" || !/^Bearer [^\s]+$/.test(header)) throw new Error("The host must provide a service-account OAuth Bearer token");
  const headers = { Accept: "application/json", "Content-Type": "application/json", Authorization: header };
  const quotaProject = ctx.config && ctx.config.quotaProject;
  if (quotaProject) {
    if (typeof quotaProject !== "string" || !/^[a-zA-Z0-9_-]+$/.test(quotaProject)) throw new Error("Quota project is invalid");
    headers["X-Goog-User-Project"] = quotaProject;
  }
  return headers;
}

function googleRoot(ctx) {
  if (typeof ctx.baseUrl !== "string" || !/^https:\/\/(?:translation|translate|translate-eu|translate-us)\.googleapis\.com(?::443)?\/?$/.test(ctx.baseUrl)) throw new Error("Translation requires an official Google HTTPS API origin");
  return ctx.baseUrl.replace(/\/$/, "");
}

function upstreamData(data) {
  return data && data.translationEnvelope === true ? data.response : data;
}

function taskResponse(task) {
  const data = task.data && typeof task.data === "object" ? task.data : {};
  // task_id is always the host-owned identifier. Google resource/Operation names
  // remain inside data; they must not be substituted with gateway task IDs.
  const view = { task_id: task.task_id, status: task.status, data: upstreamData(data), billing_evidence: data.billingEvidence || "unavailable" };
  if (task.status === "FAILURE") view.error = { message: task.fail_reason || "Translation task failed" };
  return view;
}

export const native = {
  invoke: function (ctx) {
    if (!ctx.body || ctx.body.kind !== "json") throw new Error("JSON body required");
    const request = prepare(ctx.body.value);
    const intent = { kind: "submit", model: MODEL, action: TASK_ACTIONS[request.method.id], requestBody: ctx.body.value };
    if (request.originTaskId) intent.originTaskIds = [request.originTaskId];
    return intent;
  },
  invoked: function (ctx, task) { return taskResponse(task); },
  task: function (ctx, task) { return taskResponse(task); },
  methods: function () { return { model: MODEL, versions: ["v3", "v3beta1", "v2"], methods: API_METHODS, compatibility: "invoke-wrapper", host_upgrade_required: true, operation_reference: "originTaskId", operation_list: "disabled", scope: { projectSource: "service-account", location: TRANSLATION_LOCATION, resourceNames: "relative-or-matching-full" } }; },
  error: function (ctx, error) { return { error: { code: error.code, message: error.message } }; },
};

export function buildSubmitRequest(ctx) {
  const request = prepare(ctx.requestBody, ctx.originTasks || [], translationScope(ctx));
  usagePlan(ctx, request);
  const descriptor = { url: googleRoot(ctx) + request.path, method: request.method.method, headers: bearerHeaders(ctx), action: TASK_ACTIONS[request.method.id] };
  if (request.method.request) descriptor.body = request.body;
  return descriptor;
}

export function extractUsage(ctx) {
  if (ctx.usagePurpose === "billing_ratios") return null;
  return usagePlan(ctx, prepare(ctx.requestBody, ctx.originTasks || [], translationScope(ctx))).facts;
}

function operationResult(body) {
  if (!body || typeof body !== "object" || Array.isArray(body) || typeof body.name !== "string" || !/^projects\/[^/]+\/locations\/[^/]+\/operations\/[^/]+$/.test(body.name)) return { status: "UNKNOWN", reason: "Invalid Google Operation response" };
  if (body.done !== undefined && typeof body.done !== "boolean") return { status: "UNKNOWN", reason: "Google Operation.done must be a boolean" };
  if (body.done !== true) return { status: "IN_PROGRESS" };
  if (body.error) return { status: "FAILURE", progress: "100%", reason: typeof body.error.message === "string" ? body.error.message : "Google Operation failed" };
  if (!body.response || typeof body.response !== "object" || Array.isArray(body.response)) return { status: "UNKNOWN", reason: "Completed Google Operation has no response" };
  return { status: "SUCCESS", progress: "100%" };
}

export function parseSubmitResponse(ctx, response) {
  const request = prepare(ctx.requestBody, ctx.originTasks || [], translationScope(ctx));
  const state = usagePlan(ctx, request);
  const body = object(response.body, "Google response");
  const taskData = { translationEnvelope: true, response: body, billingEvidence: state.evidence };
  if (body.error && !request.method.operation) return { taskId: ctx.publicTaskId, taskData: taskData, state: state, immediate: { status: "FAILURE", reason: body.error.message || "Google Translation failed" } };
  // Operation GET/wait are snapshots, not a second task charging the same job.
  if (request.method.operation && !request.method.id.includes(".operations.")) {
    const result = operationResult(body);
    if (result.status === "UNKNOWN") throw new Error(result.reason);
    resourceName(body.name, "^projects/[^/]+/locations/[^/]+/operations/[^/]+$", "Operation name");
    const submitted = /^\/(?:v3|v3beta1)\/projects\/([^/:?]+)\/locations\/([^/:?]+)/.exec(request.path);
    const parts = body.name.split("/");
    // The authenticated response to a fixed, policy-checked Google submission
    // may canonicalize a project ID to its numeric project number. Freeze it
    // for this exact task, never as an alias for subsequent arbitrary requests.
    if (!submitted || parts[3] !== submitted[2] || (parts[1] !== submitted[1] && (!/^\d+$/.test(parts[1]) || /^\d+$/.test(submitted[1])))) throw new Error("Google Operation project or location does not match the submitted Translation request");
    state.requestProject = submitted[1];
    state.operationName = body.name;
    const out = { taskId: body.name, taskData: taskData, state: state };
    if (result.status === "SUCCESS" || result.status === "FAILURE") out.immediate = result;
    return out;
  }
  if (typeof ctx.publicTaskId !== "string" || !ctx.publicTaskId) throw new Error("Host public task ID is required for immediate completion");
  return { taskId: ctx.publicTaskId, taskData: taskData, state: state, immediate: { status: "SUCCESS", progress: "100%" } };
}

export function buildQueryRequest(ctx) {
  const name = resourceName(ctx.taskId, "^projects/[^/]+/locations/[^/]+/operations/[^/]+$", "Operation name");
  const version = ctx.state && ctx.state.method && ctx.state.method.startsWith("v3beta1.") ? "v3beta1" : "v3";
  const project = translationScope(ctx).project;
  const trustedName = ctx.state && ctx.state.requestProject === project && ctx.state.operationName === name ? name : undefined;
  const request = { path: "/" + version + "/" + name, method: apiMethod(version + ".projects.locations.operations.get"), authorizedOperationName: trustedName };
  channelPolicy(ctx, request);
  return { url: googleRoot(ctx) + request.path, method: "GET", headers: bearerHeaders(ctx) };
}

export function parseTaskResult(ctx, data) {
  const body = upstreamData(data);
  const result = operationResult(body);
  if (result.status !== "UNKNOWN" && body.name !== ctx.taskId) return { status: "UNKNOWN", reason: "Google Operation name changed while polling" };
  // The host stores the raw polling response; presenters accept both representations.
  return result;
}

function reportedCount(value) {
  if (typeof value === "string") {
    if (!/^\d+$/.test(value)) return undefined;
    value = Number(value);
  }
  if (typeof value !== "number" || !Number.isSafeInteger(value) || value < 0 || value > MAX_FACT) return undefined;
  return value;
}

function batchCounter(summary, field, schema) {
  // Canonical protobuf JSON omits scalar zero values. Only a matching Any type
  // establishes that default; an untyped missing counter remains unknown.
  const type = summary["@type"];
  if (summary[field] === undefined && typeof type === "string" && new RegExp("^type\\.googleapis\\.com/google\\.cloud\\.translation\\.v3(?:beta1)?\\." + schema + "$").test(type)) return 0;
  return reportedCount(summary[field]);
}

function outputCharacters(body, plan) {
  let entries;
  let field = "translatedText";
  if (plan.kind === "refine") {
    entries = body.refinedTranslations;
    field = "refinedText";
  } else {
    entries = Array.isArray(body.glossaryTranslations) && body.glossaryTranslations.length ? body.glossaryTranslations : body.translations;
  }
  if (!Array.isArray(entries) || entries.length !== plan.expectedOutputs) return undefined;
  let total = 0;
  for (const entry of entries) {
    const text = typeof entry === "string" && plan.kind === "refine" ? entry : entry && entry[field];
    if (typeof text !== "string") return undefined;
    total += codepoints(text);
  }
  return reportedCount(total);
}

export function extractUsageOnComplete(ctx, result, data) {
  const plan = ctx.state;
  if (!plan || !plan.facts) return {};
  const body = upstreamData(data);
  if (!body || typeof body !== "object") return {};
  if (plan.kind === "batch_text" || plan.kind === "batch_document") {
    // A failure/cancellation can have billable partial output. Return the facts
    // independently of status; the upgraded host freezes the failure billing policy.
    // Never disguise a failed or cancelled Operation as SUCCESS.
    if (plan.family === "mixed" || plan.family === "llm") return {};
    const summary = body.done === true && body.response && !body.error ? body.response : body.metadata;
    if (!summary || typeof summary !== "object") return {};
    if (plan.kind === "batch_text") {
      const count = batchCounter(summary, "translatedCharacters", "(?:BatchTranslateResponse|BatchTranslateMetadata)");
      return count === undefined ? {} : { [plan.family + "_characters"]: count };
    }
    const pages = batchCounter(summary, "totalBillablePages", "(?:BatchTranslateDocumentResponse|BatchTranslateDocumentMetadata)");
    const chars = batchCounter(summary, "totalBillableCharacters", "(?:BatchTranslateDocumentResponse|BatchTranslateDocumentMetadata)");
    const usage = {};
    if (pages !== undefined) usage[plan.family + "_document_pages"] = pages;
    if (chars !== undefined) usage[plan.family + "_characters"] = chars;
    return usage;
  }
  if (result.status !== "SUCCESS") return {};
  if (plan.kind === "document" || plan.kind === "training") return {};
  if (plan.outputKey) {
    const count = outputCharacters(body, plan);
    if (count === undefined) return {};
    return Object.assign({}, plan.facts, { [plan.outputKey]: count });
  }
  return plan.facts;
}
