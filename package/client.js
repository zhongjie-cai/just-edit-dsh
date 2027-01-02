window.__ModuleLoader__.load({
  id: "@zhongjie-cai/just-edit-review",
  factory(require) {
    const module = { exports: {} }; const exports = module.exports;

var __create = Object.create;
var __defProp = Object.defineProperty;
var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
var __getOwnPropNames = Object.getOwnPropertyNames;
var __getProtoOf = Object.getPrototypeOf;
var __hasOwnProp = Object.prototype.hasOwnProperty;
var __export = (target, all) => {
  for (var name in all)
    __defProp(target, name, { get: all[name], enumerable: true });
};
var __copyProps = (to, from, except, desc) => {
  if (from && typeof from === "object" || typeof from === "function") {
    for (let key of __getOwnPropNames(from))
      if (!__hasOwnProp.call(to, key) && key !== except)
        __defProp(to, key, { get: () => from[key], enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable });
  }
  return to;
};
var __toESM = (mod, isNodeMode, target) => (target = mod != null ? __create(__getProtoOf(mod)) : {}, __copyProps(
  // If the importer is in node compatibility mode or this is not an ESM
  // file that has been converted to a CommonJS file using a Babel-
  // compatible transform (i.e. "__esModule" has not been set), then set
  // "default" to the CommonJS "module.exports" for node compatibility.
  isNodeMode || !mod || !mod.__esModule ? __defProp(target, "default", { value: mod, enumerable: true }) : target,
  mod
));
var __toCommonJS = (mod) => __copyProps(__defProp({}, "__esModule", { value: true }), mod);

// package/src/client/index.ts
var index_exports = {};
__export(index_exports, {
  PACKAGE_ID: () => PACKAGE_ID,
  REVIEW_ID: () => REVIEW_ID,
  REVIEW_KIND: () => REVIEW_KIND,
  REVIEW_TEXT_KEY: () => REVIEW_TEXT_KEY,
  ROW_ID: () => ROW_ID,
  apply: () => apply,
  inject: () => inject
});
module.exports = __toCommonJS(index_exports);
var import_react6 = require("react");

// package/src/client/locales.ts
var NS = "justEditReview";
var zh = {
  "tab.title": "\u7A3F\u4EF6\u5BA1\u9605",
  "guide.title": "\u7A3F\u4EF6\u5BA1\u9605",
  "guide.description": "\u6D4F\u89C8\u5E76\u5BA1\u9605\u5DE5\u4F5C\u76EE\u5F55\u4E0B\u7684 Markdown \u7A3F\u4EF6",
  "status.idle": "\u7A7A\u95F2",
  "status.running": "\u8FD0\u884C\u4E2D",
  "status.updated": "\u5DF2\u66F4\u65B0",
  "panel.error": "\u9762\u677F\u6E32\u67D3\u51FA\u9519\uFF08\u8BF7\u628A\u4E0B\u9762\u4FE1\u606F\u53CD\u9988\u7ED9\u5F00\u53D1\u8005\uFF09\uFF1A",
  "status.viewChanges": "\u67E5\u770B\u53D8\u5316",
  "status.queued": "\u672C\u9762\u677F\u6392\u961F\u4E2D\u7684\u8BF7\u6C42",
  "watch.on": "\u6B63\u5728\u81EA\u52A8\u8DDF\u8FDB\u6587\u4EF6\u53D8\u5316",
  "watch.off": "\u81EA\u52A8\u8DDF\u8FDB\u5DF2\u6682\u505C\uFF08\u6B63\u5728\u91CD\u8FDE\uFF09",
  "list.title": "\u7A3F\u4EF6\u5217\u8868",
  "list.loading": "\u6B63\u5728\u5217\u4E3E\u7A3F\u4EF6\u2026",
  "list.scanning": "\u5DF2\u626B\u63CF {n} \u4E2A\u76EE\u5F55\uFF0C\u7EE7\u7EED\u4E2D\u2026",
  "list.cancel": "\u505C\u6B62\u626B\u63CF",
  "list.cached": "\u5148\u663E\u793A\u4E0A\u6B21\u7ED3\u679C\uFF0C\u6B63\u5728\u5237\u65B0\u2026",
  "list.kind": "\u7A3F\u4EF6\u7C7B\u578B",
  "list.kind.all": "\u5168\u90E8\u7C7B\u578B",
  "list.kind.md": "\u53EA\u663E\u793A MD",
  "list.kind.txt": "\u53EA\u663E\u793A TXT",
  "list.include": "\u53EA\u663E\u793A\u5339\u914D\uFF08\u6587\u672C\u6216\u6B63\u5219\uFF09",
  "list.exclude": "\u9690\u85CF\u5339\u914D\uFF08\u6587\u672C\u6216\u6B63\u5219\uFF09",
  "list.includePlaceholder": "\u5305\u542B\uFF1A\u6587\u672C\u6216\u6B63\u5219\uFF0C\u56DE\u8F66\u6DFB\u52A0",
  "list.excludePlaceholder": "\u6392\u9664\uFF1A\u6587\u672C\u6216\u6B63\u5219\uFF0C\u56DE\u8F66\u6DFB\u52A0",
  "list.chipRemove": "\u79FB\u9664\u8BE5\u6761\u4EF6",
  "list.clearFilters": "\u6E05\u9664\u7B5B\u9009",
  "list.empty": "\u5DE5\u4F5C\u76EE\u5F55\u4E0B\u6CA1\u6709\u627E\u5230\u7A3F\u4EF6\uFF08Markdown / txt\uFF09\u3002",
  "list.error": "\u5217\u4E3E\u5931\u8D25\u3002",
  "list.retry": "\u91CD\u8BD5",
  "list.truncated": "\u5217\u8868\u5DF2\u88AB\u622A\u65AD",
  "list.close": "\u5173\u95ED\u5217\u8868",
  "list.partialErrors": "{n} \u4E2A\u76EE\u5F55\u65E0\u6CD5\u8BFB\u53D6",
  "list.search": "\u641C\u7D22\u7A3F\u4EF6\u2026",
  "list.refresh": "\u91CD\u65B0\u626B\u63CF\u76EE\u5F55",
  "list.searchEmpty": "\u6CA1\u6709\u5339\u914D\u7684\u7A3F\u4EF6\u3002",
  "card.title": "\u7A3F\u4EF6\u5BA1\u9605",
  "card.defaultAction": "\u5BA1\u9605",
  "card.open": "\u5728\u5BA1\u9605\u9762\u677F\u4E2D\u6253\u5F00",
  "doc.notSelected": "\u4ECE\u5217\u8868\u9009\u62E9\u4E00\u7BC7\u7A3F\u4EF6\u5F00\u59CB\u5BA1\u9605\u3002",
  "doc.loading": "\u6B63\u5728\u8BFB\u53D6\u2026",
  "doc.missing": "\u7A3F\u4EF6\u5DF2\u4E0D\u5B58\u5728\uFF08\u53EF\u80FD\u88AB\u5220\u9664\u6216\u79FB\u52A8\uFF09\u3002",
  "doc.truncated": "\u6587\u4EF6\u8FC7\u5927\uFF0C\u5185\u5BB9\u672A\u5B8C\u6574\u52A0\u8F7D\u3002",
  "doc.refreshFailed": "\u81EA\u52A8\u5237\u65B0\u5931\u8D25\uFF08\u8FDE\u63A5\u53EF\u80FD\u65AD\u4E86\uFF09\uFF0C\u5DF2\u4FDD\u7559\u5F53\u524D\u5185\u5BB9\u3002",
  "doc.refreshEmpty": "\u8BFB\u5230\u7A7A\u5185\u5BB9\uFF08\u6587\u4EF6\u53EF\u80FD\u6B63\u5728\u88AB\u5199\u5165\uFF09\uFF0C\u5DF2\u4FDD\u7559\u5F53\u524D\u5185\u5BB9\u3002",
  "doc.reload": "\u91CD\u65B0\u8BFB\u53D6",
  "doc.retryLoad": "\u91CD\u8BD5\u8F7D\u5165",
  "doc.lines": "\u884C",
  "doc.frontmatter": "\u5143\u6570\u636E\uFF08frontmatter\uFF09",
  "action.modify": "\u4FEE\u6539",
  "action.insert": "\u589E\u52A0",
  "action.delete": "\u5220\u9664",
  "action.custom": "\u81EA\u5B9A\u4E49\u52A8\u4F5C",
  "action.add": "\u6DFB\u52A0",
  "action.labelPlaceholder": "\u6309\u94AE\u540D\uFF08\u5982\uFF1A\u6269\u5199\uFF09",
  "action.instructionPlaceholder": "\u6307\u4EE4\uFF08\u4F5C\u4E3A\u300C{action}\u300D\u6267\u884C\uFF09",
  "action.remove": "\u5220\u9664\u8BE5\u52A8\u4F5C",
  "action.editTitle": "\u81EA\u5B9A\u4E49\u5BA1\u9605\u52A8\u4F5C",
  "action.editHint": "\u81EA\u5B9A\u4E49\u52A8\u4F5C\u4F1A\u51FA\u73B0\u5728\u9009\u533A\u52A8\u4F5C\u6761\u4E0A\uFF0C\u4E0E\u5185\u7F6E\u52A8\u4F5C\u540C\u6837\u8FDB\u5165\u5BF9\u8BDD\u6846\u4E0E\u6D88\u606F\u3002",
  "dialog.title": "\u5BF9\u9009\u4E2D\u5185\u5BB9\u6267\u884C\u300C{action}\u300D",
  "dialog.descriptionPlaceholder": "\u8BE6\u7EC6\u63CF\u8FF0\uFF08\u53EF\u7559\u7A7A\uFF0C\u7559\u7A7A\u5219\u6309\u8BE5\u52A8\u4F5C\u7684\u901A\u5E38\u542B\u4E49\u5904\u7406\uFF09",
  "dialog.send": "\u53D1\u9001",
  "dialog.sending": "\u53D1\u9001\u4E2D\u2026",
  "dialog.cancel": "\u53D6\u6D88",
  "dialog.hint": "Ctrl+Enter \u53D1\u9001",
  "dialog.failed": "\u53D1\u9001\u5931\u8D25\uFF0C\u8BF7\u91CD\u8BD5\u3002",
  "dialog.lostReply": "\u6CA1\u6536\u5230\u56DE\u6267\uFF0C\u4F46\u4F1A\u8BDD\u5DF2\u63A5\u624B\u8FD9\u6761\u8BF7\u6C42\uFF08\u6CA1\u6709\u91CD\u590D\u53D1\u9001\uFF09\u3002",
  "dialog.noReply": "Host \u6CA1\u6709\u56DE\u5E94\u3002\u8BF7\u5148\u786E\u8BA4\u4F1A\u8BDD\u91CC\u662F\u5426\u5DF2\u51FA\u73B0\u8FD9\u6761\u8BF7\u6C42\uFF0C\u518D\u51B3\u5B9A\u662F\u5426\u91CD\u53D1\u3002",
  "dialog.networkLost": "\u5916\u7F51\u8FDE\u63A5\u4E2D\u65AD\uFF1A\u8FD9\u6761\u8BF7\u6C42\u53EF\u80FD\u5DF2\u9001\u8FBE\uFF0C\u4E5F\u53EF\u80FD\u6CA1\u6709\u3002\u6587\u672C\u5DF2\u4FDD\u7559\u2014\u2014\u786E\u8BA4\u540E\u518D\u70B9\u300C\u53D1\u9001\u300D\u91CD\u8BD5\uFF08Host \u6309\u8BF7\u6C42\u8EAB\u4EFD\u53BB\u91CD\uFF0C\u4E0D\u4F1A\u91CD\u590D\u5165\u961F\uFF09\u3002",
  "dialog.unavailable": "\u5F53\u524D\u4F1A\u8BDD\u4E0D\u53EF\u7528\uFF08\u53EF\u80FD\u5C1A\u672A\u6253\u5F00\u6216\u5DF2\u5173\u95ED\uFF09\u3002",
  "dialog.escWarn": "\u518D\u6309\u4E00\u6B21 Esc \u5C06\u5173\u95ED\u5E76\u4E22\u5F03\u8349\u7A3F\u3002",
  "dialog.sourceQuote": "\u5F15\u7528\u4E3A Markdown \u6E90\u7801",
  "dialog.pickedQuote": "\u5F15\u7528\u4E3A\u4F60\u9009\u4E2D\u7684\u6587\u5B57",
  "dialog.mode": "\u53D1\u9001\u65B9\u5F0F",
  "mode.queue": "\u6392\u961F",
  "mode.steer": "\u6253\u65AD",
  "mode.steerHint": "\u6253\u65AD\u5F53\u524D\u8F6E\uFF0C\u7ACB\u5373\u6CE8\u5165\u672C\u6307\u4EE4",
  "mode.steerIdle": "agent \u5F53\u524D\u7A7A\u95F2\uFF0C\u53D1\u9001\u65F6\u5C06\u9000\u56DE\u6392\u961F",
  "settings.replace": "\u63A5\u7BA1 Markdown / \u6587\u672C\u6587\u4EF6\uFF08\u53D6\u4EE3\u5185\u7F6E\u9884\u89C8\uFF09",
  "settings.title": "\u5BA1\u9605\u9762\u677F\u8BBE\u7F6E",
  "settings.replaceHint": "\u5F00\u542F\u540E\uFF0C\u5168\u4EA7\u54C1\u7684 .md/.txt \u94FE\u63A5\u90FD\u6539\u5728\u5BA1\u9605\u9762\u677F\u6253\u5F00\uFF1B\u5173\u95ED\u65F6\u4EC5\u6309\u4F4F Shift \u70B9\u51FB .md/.txt \u4F1A\u8FDB\u5BA1\u9605\u9762\u677F\uFF0C\u5176\u4F59\u8D70\u5185\u7F6E\u9884\u89C8\u3002",
  "settings.watch": "\u5B9E\u65F6\u76D1\u542C\u6587\u4EF6\u53D8\u5316",
  "settings.watchHint": "\u5173\u95ED\u540E\u9762\u677F\u4E0D\u518D\u4FDD\u6301\u6587\u4EF6\u53D8\u5316\u6D41\uFF1A\u5916\u7F51/\u96A7\u9053\u62E5\u5835\u65F6\uFF0C\u540C\u4E00\u6761\u591A\u8DEF\u590D\u7528\u8FDE\u63A5\u4E0A\u7684\u6240\u6709\u6D41\u4F1A\u88AB\u4E00\u8D77\u5361\u4F4F\uFF0C\u8FD9\u65F6\u5173\u6389\u5B83\u6362\u53D6\u9762\u677F\u54CD\u5E94\u901F\u5EA6\uFF1B\u6539\u7A3F\u540E\u70B9 \u27F3 \u624B\u52A8\u5237\u65B0\u3002",
  "settings.version": "\u63D2\u4EF6\u7248\u672C",
  "settings.versionHint": "\u5F53\u524D\u6D4F\u89C8\u5668\u5DF2\u52A0\u8F7D\u7684\u63D2\u4EF6\u7248\u672C\uFF1B\u5347\u7EA7\u540E\u8981\u5237\u65B0\u9875\u9762\uFF08\u624B\u673A\u6D4F\u89C8\u5668\u540C\u6837\uFF09\u624D\u4F1A\u751F\u6548\u3002",
  "settings.on": "\u5F00",
  "settings.off": "\u5173",
  "menu.open": "\u7528\u5BA1\u9605\u9762\u677F\u6253\u5F00",
  "link.anchor": "\u8DF3\u8F6C\u5230\u6807\u9898",
  "prompt.tag": "\u7A3F\u4EF6\u5BA1\u9605",
  "prompt.file": "\u6587\u4EF6",
  "prompt.lines": "\u7EA6\u7B2C",
  "prompt.instruction": "\u8BF7\u5BF9\u4E0B\u9762\u9009\u4E2D\u7684\u539F\u6587\u6267\u884C\u300C{action}\u300D\uFF1A",
  "prompt.quoteStart": "<<<\u9009\u4E2D\u539F\u6587\u5F00\u59CB",
  "prompt.quoteEnd": "\u9009\u4E2D\u539F\u6587\u7ED3\u675F>>>",
  "prompt.descriptionLabel": "\u8865\u5145\u63CF\u8FF0",
  "prompt.emptyDescription": "\uFF08\u65E0\u8865\u5145\u63CF\u8FF0\uFF0C\u6309\u8BE5\u52A8\u4F5C\u7684\u901A\u5E38\u542B\u4E49\u5904\u7406\uFF09",
  "action.note.modify": "\u8BF7\u6309\u4E0A\u9762\u7684\u63CF\u8FF0\u6539\u5199\u8FD9\u6BB5\u6587\u5B57\uFF0C\u4FDD\u6301\u53D9\u4E8B\u58F0\u97F3\u4E0E\u4E0A\u4E0B\u6587\u8854\u63A5\u4E00\u81F4\u3002",
  "action.note.insert": "\u8865\u5199\u7684\u5185\u5BB9\u8981\u4E0E\u4E0A\u4E0B\u6587\u7684\u8BED\u6C14\u3001\u79F0\u8C13\u4E0E\u4FE1\u606F\u5BC6\u5EA6\u4E00\u81F4\uFF1B\u4E0D\u8981\u6539\u5199\u6216\u5220\u9664\u65E2\u6709\u5185\u5BB9\u3002",
  "action.note.delete": "\u5220\u9664\u8BE5\u6BB5\uFF1B\u5982\u4E3A\u8854\u63A5\u9700\u8981\uFF0C\u53EF\u5408\u5E76\u76F8\u90BB\u53E5\u5B50\u3002",
  "action.note.default": "\u8BF7\u6309\u4E0A\u9762\u7684\u63CF\u8FF0\u5904\u7406\u9009\u4E2D\u7684\u7247\u6BB5\u3002",
  "scope.label": "\u6539\u52A8\u8303\u56F4",
  "scope.hint": "\u9650\u5B9A agent \u80FD\u6539\u5230\u591A\u8FDC\uFF1B\u9ED8\u8BA4\u300C\u5F53\u524D\u6BB5\u843D\u300D\uFF0C\u9009\u8FC7\u4E00\u6B21\u4F1A\u8BB0\u4F4F\u3002",
  "scope.paragraph": "\u5F53\u524D\u6BB5\u843D",
  "scope.document": "\u5F53\u524D\u6587\u6863",
  "scope.directory": "\u5F53\u524D\u76EE\u5F55",
  "scope.workspace": "\u5F53\u524D\u5DE5\u4F5C\u533A",
  "scope.line.paragraph": "\u8303\u56F4\uFF1A\u53EA\u6539\u9009\u4E2D\u7684\u8FD9\u4E00\u6BB5\uFF0C\u4EE5\u53CA\u4E3A\u4FDD\u6301\u4E0A\u4E0B\u6587\u901A\u987A\u6240\u9700\u7684\u6700\u5C0F\u8303\u56F4\uFF1B\u4E0D\u52A8\u5176\u4F59\u6BB5\u843D\u3002",
  "scope.line.document": "\u8303\u56F4\uFF1A\u53EF\u4EE5\u5728\u5F53\u524D\u6587\u6863\u5185\u81EA\u7531\u8C03\u6574\uFF08\u542B\u524D\u540E\u6BB5\u843D\u3001\u5C0F\u6807\u9898\u4E0E\u7ED3\u6784\uFF09\uFF0C\u4F46\u4E0D\u8981\u6539\u5176\u5B83\u6587\u4EF6\uFF1B\u5B8C\u6210\u540E\u8BF4\u660E\u52A8\u4E86\u6587\u6863\u7684\u54EA\u4E9B\u90E8\u5206\u3002",
  "scope.line.directory": "\u8303\u56F4\uFF1A\u53EF\u4EE5\u5728\u5F53\u524D\u6587\u6863\u4E0E\u540C\u4E00\u76EE\u5F55\u4E0B\u7684\u7A3F\u4EF6\u4E4B\u95F4\u8C03\u6574\uFF08\u8BE5\u76EE\u5F55\u5185\u7684\u79FB\u52A8\u3001\u5408\u5E76\u3001\u91CD\u547D\u540D\u90FD\u53EF\u4EE5\uFF09\uFF0C\u4E0D\u8981\u52A8\u8BE5\u76EE\u5F55\u4E4B\u5916\u7684\u6587\u4EF6\uFF1B\u5B8C\u6210\u540E\u5217\u51FA\u5B9E\u9645\u6539\u52A8\u7684\u6587\u4EF6\u3002",
  "scope.line.workspace": "\u8303\u56F4\uFF1A\u6574\u4E2A\u5DE5\u4F5C\u533A\u90FD\u5728\u8303\u56F4\u5185\uFF0C\u53EF\u4EE5\u65B0\u589E\u3001\u91CD\u547D\u540D\u3001\u5220\u9664\u6587\u4EF6\uFF1B\u52A8\u624B\u524D\u5148\u8BF4\u660E\u4F60\u6253\u7B97\u6539\u54EA\u4E9B\u6587\u4EF6\uFF0C\u5B8C\u6210\u540E\u5217\u51FA\u5B9E\u9645\u6539\u52A8\u3002"
};
var en = {
  "tab.title": "Manuscript review",
  "guide.title": "Manuscript review",
  "guide.description": "Browse and review Markdown manuscripts in the working directory",
  "status.idle": "Idle",
  "status.running": "Running",
  "status.updated": "Updated",
  "panel.error": "Panel failed to render (please share the details below):",
  "status.viewChanges": "view changes",
  "status.queued": "Requests from this panel still queued",
  "watch.on": "Following file changes",
  "watch.off": "Auto-follow paused (reconnecting)",
  "list.title": "Manuscripts",
  "list.loading": "Listing manuscripts\u2026",
  "list.scanning": "Scanned {n} directories, still walking\u2026",
  "list.cancel": "Stop scanning",
  "list.cached": "showing the last result, refreshing\u2026",
  "list.kind": "Manuscript type",
  "list.kind.all": "All types",
  "list.kind.md": "Markdown only",
  "list.kind.txt": "Text only",
  "list.include": "Show only matches (text or regex)",
  "list.exclude": "Hide matches (text or regex)",
  "list.includePlaceholder": "include: text or regex, Enter to add",
  "list.excludePlaceholder": "exclude: text or regex, Enter to add",
  "list.chipRemove": "Remove this filter",
  "list.clearFilters": "Clear filters",
  "list.empty": "No manuscripts (Markdown / txt) in the working directory.",
  "list.error": "Failed to list manuscripts.",
  "list.retry": "Retry",
  "list.truncated": "list truncated",
  "list.close": "Close list",
  "list.partialErrors": "{n} unreadable directories",
  "list.search": "Search manuscripts\u2026",
  "list.refresh": "Rescan directories",
  "list.searchEmpty": "No matching manuscripts.",
  "card.title": "Manuscript review",
  "card.defaultAction": "review",
  "card.open": "Open in the review panel",
  "doc.notSelected": "Pick a manuscript from the list to start reviewing.",
  "doc.loading": "Loading\u2026",
  "doc.missing": "The manuscript no longer exists (deleted or moved).",
  "doc.truncated": "File too large: content not fully loaded.",
  "doc.refreshFailed": "Auto-refresh failed (the link probably dropped); the current content is kept.",
  "doc.refreshEmpty": "The read came back empty (the file may be mid-write); the current content is kept.",
  "doc.reload": "Reload",
  "doc.retryLoad": "Retry load",
  "doc.lines": "lines",
  "doc.frontmatter": "Frontmatter",
  "action.modify": "Modify",
  "action.insert": "Add",
  "action.delete": "Delete",
  "action.custom": "Custom actions",
  "action.add": "Add",
  "action.labelPlaceholder": "Button label (e.g. Expand)",
  "action.instructionPlaceholder": "Instruction (runs as \u201C{action}\u201D)",
  "action.remove": "Remove this action",
  "action.editTitle": "Custom review actions",
  "action.editHint": "Custom actions join the selection bar and go through the same dialog and message format.",
  "dialog.title": "{action} the selected text",
  "dialog.descriptionPlaceholder": "Detailed description (optional; empty means the action\u2019s usual meaning)",
  "dialog.send": "Send",
  "dialog.sending": "Sending\u2026",
  "dialog.cancel": "Cancel",
  "dialog.hint": "Ctrl+Enter to send",
  "dialog.failed": "Failed to send, please retry.",
  "dialog.lostReply": "No reply arrived, but the Session took this request (it was not sent twice).",
  "dialog.noReply": "The Host did not answer. Check whether this request already appears in the conversation before resending.",
  "dialog.networkLost": "The remote link dropped: this request may or may not have arrived. Your text is kept \u2014 check, then press Send again (the Host dedupes by request identity, so it is not queued twice).",
  "dialog.unavailable": "The current session is unavailable (not open or closed).",
  "dialog.escWarn": "Press Esc again to close; the draft will be lost.",
  "dialog.sourceQuote": "quoted from Markdown source",
  "dialog.pickedQuote": "quoted exactly as selected",
  "dialog.mode": "Send as",
  "mode.queue": "Queue",
  "mode.steer": "Steer",
  "mode.steerHint": "Interrupt the running turn and inject this instruction now",
  "mode.steerIdle": "The agent is idle; sending falls back to queue",
  "settings.replace": "Take over Markdown / text files (replace the built-in preview)",
  "settings.title": "Review panel settings",
  "settings.replaceHint": "On: every .md/.txt link opens in the review panel. Off: only Shift+click on a .md/.txt opens it here; other links use the built-in preview.",
  "settings.watch": "Watch files for changes",
  "settings.watchHint": "Off: the panel stops holding file-change streams. On a congested tunnel every stream on the shared multiplexed connection stalls together, so switching this off buys responsiveness \u2014 press \u27F3 after an edit to refresh.",
  "settings.version": "Plugin version",
  "settings.versionHint": "The version this browser has loaded; refresh the page (phone browsers too) after an update.",
  "settings.on": "On",
  "settings.off": "Off",
  "menu.open": "Open in review panel",
  "link.anchor": "Jump to heading",
  "prompt.tag": "Manuscript review",
  "prompt.file": "File",
  "prompt.lines": "around lines",
  "prompt.instruction": "Please {action} the selected text below:",
  "prompt.quoteStart": "<<<selection start",
  "prompt.quoteEnd": "selection end>>>",
  "prompt.descriptionLabel": "Additional description",
  "prompt.emptyDescription": "(no extra description; apply the usual meaning of the action)",
  "action.note.modify": "Revise this passage as described above, keeping the narrative voice and the links to what surrounds it.",
  "action.note.insert": "Match the surrounding voice, forms of address, and information density; do not rewrite or remove existing content.",
  "action.note.delete": "Remove this passage, merging adjacent sentences only if needed for flow.",
  "action.note.default": "Handle the selected passage as described above.",
  "scope.label": "Edit scope",
  "scope.hint": "How far the agent may reach; defaults to the current paragraph, and the last choice is remembered.",
  "scope.paragraph": "This paragraph",
  "scope.document": "This document",
  "scope.directory": "This directory",
  "scope.workspace": "Whole workspace",
  "scope.line.paragraph": "Scope: change only the selected passage plus the minimal context needed for coherence; leave the other paragraphs alone.",
  "scope.line.document": "Scope: you may rework this document freely (neighbouring paragraphs, subheadings, structure), but do not touch other files; say which parts of the document you changed.",
  "scope.line.directory": "Scope: you may move content between this document and the manuscripts in the same directory, including moving, merging or renaming files inside that directory; do not touch anything outside it, and list the files you changed.",
  "scope.line.workspace": "Scope: the whole workspace is in play \u2014 you may add, rename or delete files. State which files you intend to change before starting, then list what actually changed."
};

// package/src/client/panel.tsx
var import_react2 = __toESM(require("react"), 1);

// css-text:package/src/client/panel.module.css
var panel_default = `/* just-edit review panel styles. Classes are prefixed \`je-\` and colors come only
   from host theme tokens, so light/dark and renames degrade without breaking. */

.je-root {
  display: flex;
  flex-direction: column;
  height: 100%;
  min-height: 0;
  position: relative;
  color: var(--dsw-alias-text-color, inherit);
  font-size: 13px;
}

/* ---- status bar ---- */
.je-bar {
  display: flex;
  align-items: center;
  gap: 6px;
  padding: 6px 10px;
  border-bottom: 1px solid var(--dsw-alias-border-color, rgba(128, 128, 128, 0.25));
  flex: none;
}

.je-dot {
  width: 8px;
  height: 8px;
  border-radius: 50%;
  background: var(--dsw-alias-text-color-tertiary, #9aa4b2);
}

.je-dot-run {
  background: var(--dsw-alias-success-color, #2ea043);
  animation: je-pulse 1.2s ease-in-out infinite;
}

@keyframes je-pulse {
  0%, 100% { opacity: 1; }
  50% { opacity: 0.35; }
}

.je-status {
  opacity: 0.8;
}

.je-queued {
  opacity: 0.85;
}

.je-spacer {
  flex: 1;
}

.je-btn {
  border: none;
  background: transparent;
  color: inherit;
  font: inherit;
  padding: 2px 6px;
  border-radius: 4px;
  cursor: pointer;
}

.je-btn:hover {
  background: var(--dsw-alias-hover-bg-color, rgba(128, 128, 128, 0.15));
}

/* A switch that is currently open: pressed-in, so the second click is expected. */
.je-btn-on,
.je-btn-on:hover {
  background: var(--dsw-alias-selected-bg-color, rgba(76, 141, 255, 0.22));
  color: var(--dsw-alias-accent-color, #7fb0ff);
}

/* ---- list ---- */
.je-listbox {
  border-bottom: 1px solid var(--dsw-alias-border-color, rgba(128, 128, 128, 0.25));
  max-height: 40%;
  overflow: auto;
  flex: none;
}

.je-listbox-head {
  display: flex;
  align-items: center;
  gap: 6px;
  padding: 4px 10px;
  font-weight: 600;
  position: sticky;
  top: 0;
  background: var(--dsw-alias-panel-bg-color, var(--dsw-alias-bg-color, transparent));
}

.je-files {
  list-style: none;
  margin: 0;
  padding: 0 4px 6px;
}

.je-file {
  display: flex;
  gap: 8px;
  width: 100%;
  text-align: left;
  border: none;
  background: transparent;
  color: inherit;
  font: inherit;
  padding: 3px 8px;
  border-radius: 4px;
  cursor: pointer;
}

.je-file:hover {
  background: var(--dsw-alias-hover-bg-color, rgba(128, 128, 128, 0.15));
}

.je-file-on {
  background: var(--dsw-alias-selection-bg-color, rgba(36, 123, 191, 0.2));
}

.je-file-path {
  flex: 1;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.je-file-size {
  opacity: 0.55;
  flex: none;
}

/* ---- breadcrumb ---- */
.je-crumb {
  display: flex;
  gap: 10px;
  padding: 4px 12px;
  border-bottom: 1px solid var(--dsw-alias-border-color, rgba(128, 128, 128, 0.2));
  flex: none;
}

.je-crumb-path {
  font-weight: 600;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.je-crumb-meta {
  opacity: 0.6;
  flex: none;
}

/* ---- document ---- */
.je-body {
  flex: 1;
  min-height: 0;
  overflow: auto;
  padding: 12px 16px 40px;
}

.je-msg {
  padding: 18px 6px;
  opacity: 0.75;
  display: flex;
  gap: 10px;
  align-items: center;
}

.je-note {
  opacity: 0.6;
  font-size: 12px;
}

.je-doc {
  max-width: 68ch;
  margin: 0 auto;
  line-height: 1.75;
}

.je-h {
  line-height: 1.4;
  margin: 1.1em 0 0.5em;
}

.je-h1 { font-size: 1.5em; }
.je-h2 { font-size: 1.3em; }
.je-h3 { font-size: 1.15em; }
.je-h4, .je-h5, .je-h6 { font-size: 1.02em; }

.je-p {
  margin: 0.55em 0;
  text-indent: 1.5em;
}

.je-doc .je-h + .je-p,
.je-doc .je-list + .je-p,
.je-doc .je-bq + .je-p {
  text-indent: 0;
}

.je-list {
  margin: 0.5em 0;
  padding-inline-start: 1.8em;
}

.je-li {
  margin: 0.2em 0;
}

.je-check {
  margin-right: 6px;
}

.je-bq {
  margin: 0.7em 0;
  padding: 0.2em 0.9em;
  border-left: 3px solid var(--dsw-alias-border-color-strong, rgba(128, 128, 128, 0.45));
  opacity: 0.9;
}

.je-pre {
  margin: 0.7em 0;
  padding: 8px 10px;
  border-radius: 6px;
  background: var(--dsw-alias-code-bg-color, rgba(128, 128, 128, 0.12));
  overflow: auto;
  font-size: 12px;
  line-height: 1.5;
}

.je-code {
  font-family: var(--dsw-alias-code-font-family, ui-monospace, Consolas, monospace);
  background: var(--dsw-alias-code-bg-color, rgba(128, 128, 128, 0.12));
  border-radius: 3px;
  padding: 0 3px;
  font-size: 0.95em;
}

.je-table {
  border-collapse: collapse;
  margin: 0.7em 0;
  font-size: 12.5px;
}

.je-table th,
.je-table td {
  border: 1px solid var(--dsw-alias-border-color, rgba(128, 128, 128, 0.3));
  padding: 4px 8px;
}

.je-hr {
  border: none;
  border-top: 1px solid var(--dsw-alias-border-color, rgba(128, 128, 128, 0.35));
  margin: 1.2em 0;
}

.je-a {
  color: var(--dsw-alias-link-color, #247bbf);
  text-decoration: none;
}

.je-a:hover {
  text-decoration: underline;
}

.je-ref {
  color: var(--dsw-alias-link-color, #247bbf);
  border-bottom: 1px dashed currentColor;
}

/* A workspace-file link the reader can actually follow (the target is in the
   tooltip; there is no href because the navigation is in-app). */
.je-a-file {
  cursor: pointer;
  border-bottom: 1px dashed currentColor;
}

.je-img {
  max-width: 100%;
}

.je-img-missing {
  opacity: 0.55;
  font-style: italic;
}

.je-fm {
  margin: 0.4em 0 1em;
  opacity: 0.75;
}

.je-fm pre {
  background: var(--dsw-alias-code-bg-color, rgba(128, 128, 128, 0.1));
  padding: 6px 8px;
  border-radius: 6px;
  font-size: 12px;
  overflow: auto;
}

/* changed-block flash */
.je-doc [data-je-changed] {
  animation: je-flash 2.4s ease-out 1;
  border-radius: 4px;
}

@keyframes je-flash {
  0% { background: var(--dsw-alias-warning-bg-color, rgba(255, 196, 87, 0.4)); }
  70% { background: var(--dsw-alias-warning-bg-color, rgba(255, 196, 87, 0.25)); }
  100% { background: transparent; }
}

/* ---- toast ---- */
.je-toast {
  position: absolute;
  bottom: 10px;
  left: 50%;
  transform: translateX(-50%);
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 4px 12px;
  border-radius: 999px;
  background: var(--dsw-alias-panel-bg-color, rgba(128, 128, 128, 0.2));
  border: 1px solid var(--dsw-alias-border-color, rgba(128, 128, 128, 0.3));
  font-size: 12px;
  white-space: nowrap;
}

.je-crash {
  padding: 16px;
  font-size: 13px;
}

.je-crash pre {
  margin-top: 8px;
  font-size: 11px;
  white-space: pre-wrap;
  word-break: break-all;
  opacity: 0.8;
}

/* ---- selection action bar ---- */
.je-selbar {
  position: absolute;
  display: flex;
  gap: 2px;
  padding: 3px;
  border-radius: 8px;
  background: var(--dsw-alias-panel-bg-color, rgba(40, 44, 52, 0.95));
  border: 1px solid var(--dsw-alias-border-color, rgba(128, 128, 128, 0.4));
  box-shadow: 0 4px 14px rgba(0, 0, 0, 0.25);
  z-index: 20;
}

.je-selbtn {
  border: none;
  background: transparent;
  color: inherit;
  font: inherit;
  padding: 4px 10px;
  border-radius: 6px;
  cursor: pointer;
}

.je-selbtn:hover {
  background: var(--dsw-alias-hover-bg-color, rgba(128, 128, 128, 0.2));
}

/* ---- dialog ---- */
.je-backdrop {
  position: absolute;
  inset: 0;
  background: rgba(0, 0, 0, 0.35);
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 30;
}

.je-dialog {
  width: min(440px, calc(100% - 24px));
  background: var(--dsw-alias-panel-bg-color, var(--dsw-alias-bg-color, #262a33));
  color: var(--dsw-alias-text-color, inherit);
  border: 1px solid var(--dsw-alias-border-color, rgba(128, 128, 128, 0.4));
  border-radius: 10px;
  padding: 12px 14px;
  display: flex;
  flex-direction: column;
  gap: 8px;
  box-shadow: 0 10px 30px rgba(0, 0, 0, 0.35);
}

.je-dialog-head {
  font-weight: 600;
}

.je-dialog-meta {
  opacity: 0.65;
  font-size: 12px;
}

.je-dquote {
  max-height: 140px;
  overflow: auto;
  padding: 6px 10px;
  border-radius: 6px;
  background: var(--dsw-alias-code-bg-color, rgba(128, 128, 128, 0.12));
  white-space: pre-wrap;
  font-size: 12.5px;
  border: none;
  opacity: 1;
  margin: 0;
  font-family: var(--dsw-alias-code-font-family, ui-monospace, Consolas, monospace);
}

.je-watch {
  font-size: 11px;
  opacity: 0.8;
}

.je-watch-off {
  color: var(--dsw-alias-warning-color, #d29922);
}

.je-input {
  font: inherit;
  color: inherit;
  background: var(--dsw-alias-bg-color, rgba(128, 128, 128, 0.08));
  border: 1px solid var(--dsw-alias-border-color, rgba(128, 128, 128, 0.35));
  border-radius: 6px;
  padding: 6px 8px;
  resize: vertical;
}

.je-error {
  color: var(--dsw-alias-error-color, #e5534b);
  font-size: 12px;
}

.je-dialog-actions {
  display: flex;
  align-items: center;
  gap: 8px;
}

.je-hint {
  flex: 1;
  opacity: 0.55;
  font-size: 12px;
}

.je-btn2 {
  font: inherit;
  color: inherit;
  border: 1px solid var(--dsw-alias-border-color, rgba(128, 128, 128, 0.4));
  background: transparent;
  border-radius: 6px;
  padding: 4px 12px;
  cursor: pointer;
}

.je-btn2-primary {
  background: var(--dsw-alias-primary-bg-color, #247bbf);
  border-color: transparent;
  color: var(--dsw-alias-on-primary-color, #fff);
}

.je-btn2:disabled {
  opacity: 0.55;
  cursor: default;
}

/* Empty-list diagnostics: per-directory failure notes + retry. */
.je-empty-detail {
  display: flex;
  flex-direction: column;
  gap: 4px;
  margin-top: 8px;
  text-align: left;
  word-break: break-all;
}

/* List search box. */
.je-search {
  flex: 0 1 140px;
  min-width: 60px;
  margin-left: 8px;
  padding: 2px 6px;
  font-size: 12px;
  color: inherit;
  background: var(--dsw-alias-input-bg-color, rgba(255, 255, 255, 0.06));
  border: 1px solid var(--dsw-alias-border-color, rgba(255, 255, 255, 0.16));
  border-radius: 4px;
}

/* Send-mode segments in the request dialog. */
.je-mode {
  display: flex;
  align-items: center;
  gap: 6px;
  margin-top: 8px;
}

.je-settings-row {
  display: flex;
  align-items: center;
  gap: 6px;
  margin: 4px 0 2px;
}

.je-seg {
  padding: 2px 10px;
  font-size: 12px;
  color: inherit;
  background: transparent;
  border: 1px solid var(--dsw-alias-border-color, rgba(255, 255, 255, 0.2));
  border-radius: 999px;
  cursor: pointer;
}

.je-seg-on {
  border-color: var(--dsw-alias-primary-bg-color, #247bbf);
  background: var(--dsw-alias-primary-bg-color, #247bbf);
  color: var(--dsw-alias-on-primary-color, #fff);
}

.je-seg:disabled {
  opacity: 0.5;
  cursor: default;
}

/* Custom-actions editor rows. */
.je-action-row {
  display: flex;
  align-items: center;
  gap: 6px;
  margin-top: 6px;
}

.je-action-label {
  flex: 0 0 90px;
}

.je-action-instr {
  flex: 1 1 auto;
}

/* ---- chat-stream review card (tool.call.toolview) ---- */
.je-reviewcard {
  margin: 4px 0;
  padding: 8px 12px;
  max-width: 620px;
  border: 1px solid var(--dsw-alias-border-color, rgba(128, 128, 128, 0.4));
  border-radius: 8px;
  background: var(--dsw-alias-panel-bg-color, rgba(128, 128, 128, 0.12));
  color: var(--dsw-alias-text-color, inherit);
  font-size: 13px;
  line-height: 1.5;
}

.je-reviewcard-head {
  display: flex;
  align-items: center;
  gap: 8px;
  flex-wrap: wrap;
}

.je-reviewcard-tag {
  font-weight: 600;
}

.je-reviewcard-action {
  padding: 1px 8px;
  border-radius: 999px;
  font-size: 12px;
  background: var(--dsw-alias-primary-bg-color, #247bbf);
  color: var(--dsw-alias-on-primary-color, #fff);
}

.je-reviewcard-file {
  border: none;
  background: none;
  padding: 0;
  font: inherit;
  cursor: pointer;
  color: var(--dsw-alias-link-color, #247bbf);
  text-decoration: underline dotted;
}

/* The review-request header rendered inline in the user's own message: same
   words, but the whole span is a button that jumps to the passage. */
.je-jumpchip {
  border: none;
  background: var(--dsw-alias-primary-bg-color, rgba(36, 123, 191, 0.12));
  color: var(--dsw-alias-link-color, #247bbf);
  font: inherit;
  padding: 1px 8px;
  margin: 0 2px;
  border-radius: 999px;
  cursor: pointer;
  text-align: left;
}

.je-jumpchip:hover:not(:disabled) {
  text-decoration: underline dotted;
}

.je-jumpchip:disabled {
  cursor: default;
  color: var(--dsw-alias-text-color-secondary, #8b98a9);
  background: transparent;
}

.je-reviewcard-note {
  margin: 6px 0 0;
  white-space: pre-wrap;
}

.je-reviewcard-quote {
  margin: 8px 0 0;
  padding: 6px 10px;
  max-height: 180px;
  overflow: auto;
  border-left: 3px solid var(--dsw-alias-border-color-strong, rgba(128, 128, 128, 0.45));
  color: var(--dsw-alias-text-color-secondary, #8b98a9);
  white-space: pre-wrap;
}

/* Target block revealed by an external open (chat card \u2192 review panel). */
.je-jump-flash {
  animation: je-jumpflash 1.6s ease-out 1;
  border-radius: 4px;
}

@keyframes je-jumpflash {
  0% { background: var(--dsw-alias-warning-bg-color, rgba(255, 196, 87, 0.4)); }
  70% { background: var(--dsw-alias-warning-bg-color, rgba(255, 196, 87, 0.25)); }
  100% { background: transparent; }
}

/* A transient note under the status row: what happened to an action whose
   confirmation never came back. Read-only, so it announces itself politely. */
.je-notice {
  border-left: 2px solid var(--dsw-alias-warning-bg-color, rgba(255, 196, 87, 0.6));
  padding-left: 6px;
}

/* ---- list filters ---- */.je-filterrow {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 4px;
  padding: 4px 6px;
  border-bottom: 1px solid var(--dsw-alias-border-color, rgba(128, 128, 128, 0.25));
}

.je-select {
  font: inherit;
  color: inherit;
  background: var(--dsw-alias-panel-bg-color, rgba(20, 22, 26, 0.9));
  border: 1px solid var(--dsw-alias-border-color, rgba(128, 128, 128, 0.35));
  border-radius: 6px;
  padding: 2px 4px;
}

.je-filterinput {
  flex: 1 1 110px;
  min-width: 90px;
}

.je-chips {
  display: inline-flex;
  flex-wrap: wrap;
  gap: 3px;
}

/* A filter label is removable by clicking it, so it reads as a token, not text. */
.je-chip {
  font: inherit;
  display: inline-flex;
  align-items: center;
  gap: 3px;
  padding: 1px 7px;
  border-radius: 999px;
  border: 1px solid var(--dsw-alias-border-color, rgba(128, 128, 128, 0.4));
  background: var(--dsw-alias-hover-bg-color, rgba(128, 128, 128, 0.18));
  color: inherit;
  cursor: pointer;
  max-width: 170px;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.je-chip:hover {
  background: var(--dsw-alias-hover-bg-color, rgba(128, 128, 128, 0.32));
}

/* Exclude labels are dashed so "hidden by this" differs from "only this". */
.je-chip-out {
  border-style: dashed;
}

/* ---- listing scan progress ---- */
.je-progress {
  position: relative;
  height: 4px;
  margin: 6px 0 2px;
  border-radius: 999px;
  background: var(--dsw-alias-hover-bg-color, rgba(128, 128, 128, 0.18));
  overflow: hidden;
}

.je-progress-fill {
  display: block;
  height: 100%;
  border-radius: 999px;
  background: var(--dsw-alias-accent-color, #4c8dff);
  transition: width 240ms ease-out;
}

/* Listings arrive one round trip at a time; the sweep says work is in progress
   even in the gap between two of them. */
.je-progress::after {
  content: '';
  position: absolute;
  inset: 0;
  background: linear-gradient(90deg, transparent 0%, rgba(255, 255, 255, 0.16) 50%, transparent 100%);
  animation: je-scan-sweep 1.6s linear infinite;
}

@keyframes je-scan-sweep {
  0% { transform: translateX(-100%); }
  100% { transform: translateX(100%); }
}

@media (prefers-reduced-motion: reduce) {
  .je-progress::after {
    animation: none;
  }
}
`;

// package/src/client/fs.ts
var MANUSCRIPT_EXTENSIONS = ["md", "markdown", "txt"];
var FILE_RESOURCE_PREFIX = "dsh-resource://file/session/";
function parseFileResource(address) {
  if (typeof address !== "string" || !address.startsWith(FILE_RESOURCE_PREFIX)) return void 0;
  const tail = address.slice(FILE_RESOURCE_PREFIX.length);
  const slash = tail.indexOf("/");
  if (slash <= 0) return void 0;
  const sessionId = tail.slice(0, slash);
  const rest = tail.slice(slash + 1);
  const mark = rest.indexOf("?");
  const encoded = mark === -1 ? rest : rest.slice(0, mark);
  if (encoded === "") return void 0;
  let path;
  try {
    path = decodeURIComponent(encoded);
  } catch {
    path = encoded;
  }
  let hostId;
  if (mark !== -1) {
    try {
      const host = new URLSearchParams(rest.slice(mark + 1)).get("host");
      if (typeof host === "string" && host !== "") hostId = host;
    } catch {
    }
  }
  return { sessionId, path, hostId };
}
function basenameOfPath(path) {
  const i = Math.max(path.lastIndexOf("/"), path.lastIndexOf("\\"));
  return i === -1 ? path : path.slice(i + 1);
}
function sessionWorkingDirectory(sessions, sessionId) {
  try {
    const held = sessions?.binding?.(sessionId)?.session;
    const direct = typeof held?.workingDirectory === "function" ? held.workingDirectory() : void 0;
    if (typeof direct === "string" && direct !== "") return direct;
    const live = held?.projections?.faceOf?.("workingDirectory")?.getSnapshot?.();
    if (typeof live === "string" && live !== "") return live;
    const snap = sessions?.list?.getSnapshot?.();
    if (snap !== void 0 && snap !== null) {
      const values = snap.projectionsBySession?.[sessionId]?.values?.workingDirectory ?? snap.byId?.[sessionId]?.projectionValues?.workingDirectory ?? snap.byId?.[sessionId]?.cwd;
      if (typeof values === "string" && values !== "") return values;
    }
  } catch {
  }
  return void 0;
}
function sessionWorkspace(sessions, sessionId) {
  try {
    const host = sessions?.binding?.(sessionId)?.session?.projections?.faceOf?.("workingDirectoryHost")?.getSnapshot?.();
    if (host !== null && typeof host === "object" && typeof host.id === "string" && host.id !== "" && typeof host.cwd === "string" && host.cwd !== "") {
      return { root: host.cwd, hostId: host.id };
    }
  } catch {
  }
  const root = sessionWorkingDirectory(sessions, sessionId);
  return root === void 0 ? void 0 : { root };
}
function locationOf(workspace, path, hostOverride) {
  const hostId = hostOverride ?? workspace?.hostId;
  const location = { path: absoluteUnder(workspace?.root, path) };
  if (hostId !== void 0 && hostId !== "") location.hostId = hostId;
  return location;
}
function resolveDocLink(docAbsolutePath, url, root) {
  if (typeof url !== "string") return void 0;
  const bare = url.split("#")[0].split("?")[0].trim();
  if (bare === "") return void 0;
  let decoded = bare;
  try {
    decoded = decodeURIComponent(bare);
  } catch {
  }
  const sep = docAbsolutePath.includes("\\") && !docAbsolutePath.includes("/") ? "\\" : "/";
  const base = decoded.startsWith("/") ? root ?? "/" : docAbsolutePath.split(/[\\/]/).slice(0, -1).join(sep) || sep;
  const joined = `${base}${sep}${decoded.replace(/^\/+/, "")}`;
  const parts = [];
  for (const segment of joined.split(/[\\/]+/)) {
    if (segment === "" || segment === ".") continue;
    if (segment === "..") {
      parts.pop();
      continue;
    }
    parts.push(segment);
  }
  const rebuilt = `${joined.startsWith("/") ? sep : ""}${parts.join(sep)}`;
  return rebuilt === "" || rebuilt === sep ? void 0 : rebuilt;
}
function fileAddress(sessionId, absolutePath, hostId) {
  const encoded = absolutePath.split(/[\\/]/).map((segment) => encodeURIComponent(segment)).join("/");
  const query = hostId === void 0 || hostId === "" ? "" : `?host=${encodeURIComponent(hostId)}`;
  return `${FILE_RESOURCE_PREFIX}${encodeURIComponent(String(sessionId))}/${encoded}${query}`;
}
function relativizePath(workingDirectory, filePath) {
  if (workingDirectory === void 0 || workingDirectory === "") return filePath;
  const norm = (p) => p.replace(/\\/g, "/").replace(/\/+$/, "").replace(/^\/(?=[A-Za-z]:\/)/, "");
  const file = norm(filePath);
  const dir = norm(workingDirectory);
  if (dir === "") return filePath;
  if (file === dir) return filePath;
  if (file.startsWith(dir + "/")) return file.slice(dir.length + 1);
  return filePath;
}
function absoluteUnder(root, path) {
  const clean = path.replace(/\\/g, "/");
  if (clean === "" || clean === ".") return (root ?? ".").replace(/[\\/]+$/, "");
  const candidate = /^\/(?=[A-Za-z]:)/.test(clean) ? clean.slice(1) : clean;
  if (/^[A-Za-z]:\//.test(candidate)) return candidate.replace(/\/+$/, "");
  if (candidate.startsWith("/")) return candidate.replace(/\/+$/, "");
  if (root === void 0 || root === "") return path;
  const sep = root.includes("\\") ? "\\" : "/";
  const base = root.replace(/[\\/]+$/, "");
  const rel = clean.split("/").filter((s) => s !== "" && s !== ".").join(sep);
  return rel === "" ? base : `${base}${sep}${rel}`;
}
var MAX_WALK_DEPTH = 12;
var MAX_WALK_FILES = 2e3;
var SKIP_DIRECTORY_NAMES = [
  "node_modules",
  "bower_components",
  "dist",
  "build",
  "out",
  "target",
  "coverage",
  "vendor",
  "__pycache__",
  ".venv",
  "venv",
  ".next",
  ".nuxt",
  ".cache",
  ".turbo",
  ".pnpm-store",
  ".gradle",
  ".m2",
  "Caches",
  ".parcel-cache"
];
var MAX_WALK_CALLS = 240;
var MAX_WALK_MS = 6e4;
var RPC_TIMEOUT_MS = 12e3;
async function callWithin(label, call, signal, timeoutMs = RPC_TIMEOUT_MS, retries = 0) {
  for (let attempt = 0; ; attempt++) {
    const result = await callOnce(label, call, signal, timeoutMs);
    if (result.ok || attempt >= retries) return result;
    if (result.error.code !== "client/timeout") return result;
  }
}
async function callOnce(label, call, signal, timeoutMs) {
  if (signal.aborted) return { ok: false, error: { code: "client/aborted", message: `${label}: aborted` } };
  const inner = new AbortController();
  const onOuter = () => inner.abort();
  signal.addEventListener("abort", onOuter, { once: true });
  let timer;
  try {
    return await Promise.race([
      call(inner.signal),
      new Promise((resolve) => {
        timer = setTimeout(() => resolve({ ok: false, error: { code: "client/timeout", message: `${label}: no answer in ${timeoutMs}ms` } }), timeoutMs);
      })
    ]);
  } finally {
    if (timer !== void 0) clearTimeout(timer);
    signal.removeEventListener("abort", onOuter);
    inner.abort();
  }
}
function isHiddenName(name) {
  return name.startsWith(".");
}
function isManuscriptPath(path, extensions = MANUSCRIPT_EXTENSIONS) {
  const dot = path.lastIndexOf(".");
  if (dot < 0) return false;
  return extensions.includes(path.slice(dot + 1).toLowerCase());
}
async function walkManuscripts(remote, sessionId, workspace, signal, onProgress) {
  const files = [];
  const errors = [];
  let truncated = false;
  let dirs = 0;
  const started = Date.now();
  const queue = [{ dir: "", depth: 0 }];
  while (queue.length > 0) {
    if (signal.aborted) {
      truncated = true;
      break;
    }
    if (dirs >= MAX_WALK_CALLS) {
      truncated = true;
      errors.push(`listings: cap ${MAX_WALK_CALLS}`);
      break;
    }
    if (Date.now() - started > MAX_WALK_MS) {
      truncated = true;
      errors.push(`listings: budget ${MAX_WALK_MS}ms`);
      break;
    }
    const { dir, depth } = queue.shift();
    dirs += 1;
    const result = await callWithin(
      `list ${dir || "/"}`,
      (sig) => remote.list(sessionId, locationOf(workspace, dir), sig),
      signal,
      RPC_TIMEOUT_MS,
      1
    );
    if (!result.ok) {
      if (result.error.code !== "workspace-file/not-found") errors.push(`${dir || "/"}: ${result.error.code}`);
      continue;
    }
    if (result.value.truncated) truncated = true;
    const listed = result.value.path.replace(/\/+$/, "");
    for (const entry of result.value.entries) {
      if (isHiddenName(entry.name)) continue;
      if (entry.type === "directory" && SKIP_DIRECTORY_NAMES.includes(entry.name)) continue;
      const child = listed === "" ? entry.name : `${listed}/${entry.name}`;
      if (entry.type === "directory") {
        if (depth < MAX_WALK_DEPTH) queue.push({ dir: child, depth: depth + 1 });
        else truncated = true;
      } else if (entry.type === "file" && isManuscriptPath(child)) {
        if (files.length >= MAX_WALK_FILES) {
          truncated = true;
          continue;
        }
        files.push({ path: child, size: entry.size });
      }
    }
    onProgress?.({ files, dirs, truncated });
  }
  files.sort((a, b) => a.path < b.path ? -1 : a.path > b.path ? 1 : 0);
  return { files, truncated, errors };
}
var READ_PAGE_LIMIT = 2e3;
async function readDocument(remote, sessionId, path, signal, afterVersion, workspace, hostOverride) {
  const location = locationOf(workspace, path, hostOverride);
  const first = await callWithin(
    `read ${path}`,
    (sig) => remote.read(sessionId, location, { offset: 1, limit: READ_PAGE_LIMIT }, sig),
    signal,
    RPC_TIMEOUT_MS,
    1
  );
  if (!first.ok) return first;
  if (afterVersion !== void 0 && first.value.version === afterVersion) {
    return { ok: true, value: { absolutePath: first.value.absolutePath, version: first.value.version, text: first.value.text, lines: first.value.lines, truncated: !first.value.eof } };
  }
  let text = first.value.text;
  let next = first.value.offset + first.value.lines;
  let last = first.value;
  while (!last.eof && !signal.aborted) {
    const page = await callWithin(
      `read ${path} @${next}`,
      (sig) => remote.read(sessionId, location, { offset: next, limit: READ_PAGE_LIMIT }, sig),
      signal,
      RPC_TIMEOUT_MS,
      1
    );
    if (!page.ok) {
      if (page.error.code === "workspace-file/too-large") {
        return { ok: true, value: { absolutePath: last.absolutePath, version: last.version, text, lines: countLines(text), truncated: true } };
      }
      return page;
    }
    if (page.value.lines === 0) break;
    text += `
${page.value.text}`;
    last = page.value;
    next = page.value.offset + page.value.lines;
  }
  return { ok: true, value: { absolutePath: last.absolutePath, version: last.version, text, lines: countLines(text), truncated: !last.eof } };
}
function countLines(text) {
  if (text.length === 0) return 0;
  let n = 1;
  for (let i = 0; i < text.length; i++) if (text.charCodeAt(i) === 10) n++;
  return n;
}
async function watchFile(remote, sessionId, path, signal, onChange, workspace, hostOverride) {
  const stream = remote.changes(sessionId, locationOf(workspace, path, hostOverride), signal);
  for await (const frame of stream) {
    if (signal.aborted) return;
    if (frame.kind === "change") onChange(frame.change);
  }
}

// package/src/client/markdown/parse.ts
function plainTextBlocks(text) {
  const lines = text.split("\n");
  const blocks = [];
  for (let i = 0; i < lines.length; i++) {
    if (lines[i].trim().length === 0) continue;
    blocks.push({ kind: "paragraph", lines: [lines[i]], start: i + 1, end: i + 1 });
  }
  return blocks;
}
var RE_HEADING = /^(#{1,6})(?:[ \t]+(.*?))?[ \t]*#*[ \t]*$/;
var RE_FENCE = /^([ \t]*)(`{3,}|~{3,})[ \t]*(\S*)/;
var RE_HR = /^[ \t]{0,3}([-*_])(?:[ \t]*\1){2,}[ \t]*$/;
var RE_QUOTE = /^[ \t]{0,3}>[ \t]?/;
var RE_LIST = /^([ \t]*)([-+*]|\d{1,9}[.)])([ \t]+)(.*)$/;
var RE_TASK = /^\[([ xX])\][ \t]+(.*)$/;
var RE_TABLE_DELIM = /^[ \t]*\|?[ \t]*:?-+:?[ \t]*(\|[ \t]*:?-+:?[ \t]*)*\|?[ \t]*$/;
function parseMarkdown(lines) {
  return parseLines(lines.map((text, i) => ({ text, line: i + 1 })));
}
function parseLines(lines) {
  const blocks = [];
  let i = 0;
  while (i < lines.length) {
    const line = lines[i];
    const text = line.text;
    if (text.trim() === "") {
      i++;
      continue;
    }
    const fence = RE_FENCE.exec(text);
    if (fence) {
      const marker = fence[2];
      const lang = fence[3] ?? "";
      const start = line.line;
      const body = [];
      let j = i + 1;
      for (; j < lines.length; j++) {
        const close = RE_FENCE.exec(lines[j].text);
        if (close && close[2][0] === marker[0] && close[2].length >= marker.length && close[3] === "" && lines[j].text.trim().length <= marker.length) break;
        body.push(dedent(lines[j].text, fence[1]));
      }
      blocks.push({ kind: "code", lang, lines: body, start, end: lines[Math.min(j, lines.length - 1)].line });
      i = j + 1;
      continue;
    }
    if (RE_HR.test(text)) {
      blocks.push({ kind: "hr", start: line.line, end: line.line });
      i++;
      continue;
    }
    const heading = RE_HEADING.exec(text);
    if (heading) {
      blocks.push({ kind: "heading", level: heading[1].length, text: (heading[2] ?? "").trim(), start: line.line, end: line.line });
      i++;
      continue;
    }
    if (RE_QUOTE.test(text)) {
      const start = line.line;
      const inner = [];
      let j = i;
      for (; j < lines.length; j++) {
        if (RE_QUOTE.test(lines[j].text)) inner.push({ text: lines[j].text.replace(RE_QUOTE, ""), line: lines[j].line });
        else if (lines[j].text.trim() !== "" && inner.length > 0 && !startsBlock(lines[j].text)) inner.push({ text: lines[j].text, line: lines[j].line });
        else break;
      }
      blocks.push({ kind: "quote", children: parseLines(inner), start, end: inner[inner.length - 1].line });
      i = j;
      continue;
    }
    if (looksLikeRow(text) && i + 1 < lines.length && RE_TABLE_DELIM.test(lines[i + 1].text) && lines[i + 1].text.includes("-")) {
      const header = splitRow(text);
      const aligns = splitRow(lines[i + 1].text).map((cell) => alignOf(cell));
      const rows = [];
      let j = i + 2;
      const start = line.line;
      for (; j < lines.length && looksLikeRow(lines[j].text); j++) {
        const cells = splitRow(lines[j].text);
        while (cells.length < aligns.length) cells.push("");
        rows.push(cells.slice(0, aligns.length));
      }
      blocks.push({ kind: "table", header, aligns, rows, start, end: lines[j - 1].line });
      i = j;
      continue;
    }
    if (RE_LIST.test(text)) {
      const group = [];
      let j = i;
      const opener = RE_LIST.exec(text);
      const baseIndent = widthOf(opener[1]);
      const ordered = /\d/.test(opener[2][0]);
      while (j < lines.length) {
        const marker = RE_LIST.exec(lines[j].text);
        if (marker) {
          if (widthOf(marker[1]) === baseIndent && /\d/.test(marker[2][0]) !== ordered) break;
          group.push(lines[j]);
        } else if (lines[j].text.trim() !== "" && group.length > 0 && !startsBlock(lines[j].text)) group.push(lines[j]);
        else if (lines[j].text.trim() === "" && group.length > 0 && j + 1 < lines.length && (RE_LIST.test(lines[j + 1].text) || isContinuation(lines[j + 1].text))) {
          group.push(lines[j]);
          j++;
        } else break;
        j++;
      }
      const parsed = parseList(group);
      if (parsed) {
        blocks.push(parsed);
        i = j;
        continue;
      }
    }
    {
      const start = line.line;
      const para = [];
      let j = i;
      for (; j < lines.length; j++) {
        if (lines[j].text.trim() === "" || startsBlock(lines[j].text)) break;
        para.push(lines[j].text.trim());
      }
      blocks.push({ kind: "paragraph", lines: para, start, end: lines[Math.max(i, j - 1)].line });
      i = j;
    }
  }
  return blocks;
}
function startsBlock(text) {
  return RE_HEADING.test(text) || RE_FENCE.test(text) || RE_HR.test(text) || RE_QUOTE.test(text) || RE_LIST.test(text);
}
function isContinuation(text) {
  return /^[ \t]{2,}\S/.test(text);
}
function dedent(text, indent) {
  if (indent.length === 0) return text;
  if (text.startsWith(indent)) return text.slice(indent.length);
  return text.replace(/^[ \t]{1,indent.length}/, "");
}
function parseList(group) {
  const first = RE_LIST.exec(group[0].text);
  if (!first) return void 0;
  const baseIndent = widthOf(first[1]);
  const ordered = /\d/.test(first[2][0]);
  const items = [];
  let k = 0;
  while (k < group.length) {
    const marker = RE_LIST.exec(group[k].text);
    if (!marker || widthOf(marker[1]) > baseIndent) {
      k++;
      continue;
    }
    const itemStart = group[k].line;
    const markerWidth = marker[1].length + marker[2].length + marker[3].length;
    const chunk = [{ text: marker[4], line: group[k].line }];
    let endLine = group[k].line;
    let m = k + 1;
    for (; m < group.length; m++) {
      const nextMarker = RE_LIST.exec(group[m].text);
      if (nextMarker && widthOf(nextMarker[1]) <= baseIndent) break;
      chunk.push({ text: undent(group[m].text, markerWidth), line: group[m].line });
      endLine = group[m].line;
    }
    let checkbox;
    const task = RE_TASK.exec(chunk[0].text);
    if (task) {
      checkbox = task[1].toLowerCase() === "x" ? "on" : "off";
      chunk[0] = { text: task[2], line: chunk[0].line };
    }
    const content = parseLines(chunk.filter((l, idx) => idx > 0 ? l.text.trim() !== "" : true));
    items.push({ content, checkbox, start: itemStart, end: endLine });
    k = m;
  }
  if (items.length === 0) return void 0;
  return { kind: "list", ordered, start: group[0].line, end: group[group.length - 1].line, items };
}
function widthOf(ws) {
  let w = 0;
  for (const ch of ws) w += ch === "	" ? 4 : 1;
  return w;
}
function undent(text, n) {
  let i = 0;
  while (i < n && i < text.length && (text[i] === " " || text[i] === "	")) i++;
  return text.slice(i);
}
function looksLikeRow(text) {
  return text.includes("|") && text.trim() !== "";
}
function splitRow(text) {
  let t = text.trim();
  if (t.startsWith("|")) t = t.slice(1);
  if (t.endsWith("|")) t = t.slice(0, -1);
  const cells = [];
  let current = "";
  for (let i = 0; i < t.length; i++) {
    const ch = t[i];
    if (ch === "\\" && t[i + 1] === "|") {
      current += "|";
      i++;
      continue;
    }
    if (ch === "|") {
      cells.push(current.trim());
      current = "";
      continue;
    }
    current += ch;
  }
  cells.push(current.trim());
  return cells;
}
function alignOf(cell) {
  const t = cell.trim();
  const left = t.startsWith(":");
  const right = t.endsWith(":");
  if (left && right) return "center";
  if (right) return "right";
  if (left) return "left";
  return "none";
}

// package/src/client/markdown/render.tsx
var import_react = __toESM(require("react"), 1);

// package/src/client/markdown/inline.ts
function parseInline(src) {
  const root = [];
  let buffer = "";
  let i = 0;
  const flush = () => {
    if (buffer.length > 0) {
      root.push({ kind: "text", text: buffer });
      buffer = "";
    }
  };
  while (i < src.length) {
    const ch = src[i];
    if (ch === "\\" && i + 1 < src.length && /[\\`*_~\[\]()#!|]/.test(src[i + 1])) {
      buffer += src[i + 1];
      i += 2;
      continue;
    }
    if (ch === "`") {
      let run = 0;
      while (src[i + run] === "`") run++;
      const close = findClosingBacktick(src, i + run, run);
      if (close !== -1) {
        flush();
        let code = src.slice(i + run, close);
        if (code.length >= 2 && code.startsWith(" ") && code.endsWith(" ")) code = code.slice(1, -1);
        root.push({ kind: "code", text: code });
        i = close + run;
        continue;
      }
      buffer += "`".repeat(run);
      i += run;
      continue;
    }
    if (ch === "!" && src[i + 1] === "[") {
      const consumed = tryLink(src, i + 1, true);
      if (consumed !== void 0) {
        flush();
        root.push(consumed.node);
        i = consumed.next;
        continue;
      }
    }
    if (ch === "[") {
      const consumed = tryLink(src, i, false);
      if (consumed !== void 0) {
        flush();
        root.push(consumed.node);
        i = consumed.next;
        continue;
      }
    }
    if (ch === "~" && src[i + 1] === "~") {
      const consumed = tryEmphasis(src, i, "~~", "del");
      if (consumed !== void 0) {
        flush();
        root.push(consumed.node);
        i = consumed.next;
        continue;
      }
    }
    if (ch === "*" || ch === "_") {
      const double = src[i + 1] === ch;
      const token = double ? ch.repeat(2) : ch;
      const consumed = tryEmphasis(src, i, token, double ? "strong" : "em");
      if (consumed !== void 0) {
        flush();
        root.push(consumed.node);
        i = consumed.next;
        continue;
      }
    }
    buffer += ch;
    i++;
  }
  flush();
  return root;
}
function findClosingBacktick(src, from, run) {
  let i = from;
  while (i < src.length) {
    if (src[i] === "\\") {
      i += 2;
      continue;
    }
    if (src[i] === "`") {
      let n = 0;
      while (src[i + n] === "`") n++;
      if (n === run) return i;
      i += n;
      continue;
    }
    i++;
  }
  return -1;
}
function tryLink(src, at, image) {
  const labelEnd = matchBracket(src, at, "[", "]");
  if (labelEnd === -1) return void 0;
  let i = labelEnd + 1;
  if (src[i] === " ") i++;
  if (src[i] !== "(") return void 0;
  const destEnd = matchBracket(src, i, "(", ")");
  if (destEnd === -1) return void 0;
  let dest = src.slice(i + 1, destEnd).trim();
  const titleMatch = /^(\S+)?\s+(["'])(.*)\2$/.exec(dest);
  if (titleMatch) dest = titleMatch[1] ?? "";
  if (dest.startsWith("<") && dest.endsWith(">")) dest = dest.slice(1, -1);
  const label = src.slice(at + 1, labelEnd);
  if (image) return { node: { kind: "image", alt: label, url: dest }, next: destEnd + 1 };
  return { node: { kind: "link", children: parseInline(label), url: dest }, next: destEnd + 1 };
}
function tryEmphasis(src, at, token, kind) {
  const len = token.length;
  let i = at + len;
  while (i < src.length) {
    if (src.startsWith(token, i)) {
      const inner = src.slice(at + len, i);
      if (inner.length > 0 && !/^\s|\s$/.test(inner)) {
        return { node: { kind, children: parseInline(inner) }, next: i + len };
      }
    }
    if (src[i] === "\\") {
      i += 2;
      continue;
    }
    i++;
  }
  return void 0;
}
function matchBracket(src, at, open, close) {
  let depth = 0;
  for (let i = at; i < src.length; i++) {
    if (src[i] === "\\") {
      i++;
      continue;
    }
    if (src[i] === open) depth++;
    else if (src[i] === close) {
      depth--;
      if (depth === 0) return i;
    }
  }
  return -1;
}
function classifyUrl(url) {
  if (/^[a-z][a-z0-9+.-]*:/i.test(url) && !url.startsWith("javascript:") && !url.startsWith("data:")) return url.startsWith("#") ? "anchor" : "external";
  if (url.startsWith("#")) return "anchor";
  if (url.startsWith("/")) return "internal";
  if (/^www\./i.test(url)) return "external";
  return "internal";
}

// package/src/client/markdown/render.tsx
function renderBlocks(blocks, opts = {}) {
  return renderWithSlugs(blocks, opts, /* @__PURE__ */ new Map());
}
function headingSlug(text) {
  const slug = text.toLowerCase().replace(/[^\p{L}\p{N}_-]+/gu, " ").trim().replace(/\s+/g, "-");
  return slug === "" ? "section" : slug;
}
function uniqueSlug(seen, text) {
  const base = headingSlug(text);
  const count = seen.get(base);
  if (count === void 0) {
    seen.set(base, 0);
    return base;
  }
  seen.set(base, count + 1);
  return `${base}-${count + 1}`;
}
function headingAnchors(blocks) {
  const seen = /* @__PURE__ */ new Map();
  const out = [];
  const walk = (list) => {
    for (const block of list) {
      if (block.kind === "heading") {
        out.push({ slug: uniqueSlug(seen, block.text), text: block.text, index: out.length + 1 });
      } else if (block.kind === "quote") {
        walk(block.children);
      } else if (block.kind === "list") {
        for (const item of block.items) walk(item.content);
      }
    }
  };
  walk(blocks);
  return out;
}
function renderWithSlugs(blocks, opts, seen) {
  return blocks.map((block, index) => renderBlock(block, index, opts, seen));
}
function blockProps(block, opts) {
  return {
    "data-je-s": block.start,
    "data-je-e": block.end,
    ...opts.changedStarts?.has(block.start) === true ? { "data-je-changed": 1 } : {}
  };
}
function renderBlock(block, key, opts, seen) {
  switch (block.kind) {
    case "heading": {
      const slug = uniqueSlug(seen, block.text);
      return import_react.default.createElement(`h${Math.min(6, block.level)}`, {
        key,
        className: `je-h je-h${block.level}`,
        id: slug,
        "data-je-slug": slug,
        ...blockProps(block, opts)
      }, ...renderInline(parseInline(block.text), opts));
    }
    case "paragraph":
      return import_react.default.createElement("p", { key, className: "je-p", ...blockProps(block, opts) }, ...block.lines.flatMap((line, i) => [
        ...i > 0 ? [import_react.default.createElement("br", { key: `br${i}` })] : [],
        ...renderInline(parseInline(line), opts)
      ]));
    case "code":
      return import_react.default.createElement(
        "pre",
        { key, className: "je-pre", ...blockProps(block, opts) },
        import_react.default.createElement("code", null, block.lines.join("\n"))
      );
    case "hr":
      return import_react.default.createElement("hr", { key, className: "je-hr", ...blockProps(block, opts) });
    case "quote":
      return import_react.default.createElement("blockquote", { key, className: "je-bq", ...blockProps(block, opts) }, renderWithSlugs(block.children, opts, seen));
    case "list":
      return renderList(block, key, opts, seen);
    case "table":
      return renderTable(block, key, opts);
  }
}
function renderList(list, key, opts, seen) {
  const tag = list.ordered ? "ol" : "ul";
  return import_react.default.createElement(
    tag,
    { key, className: "je-list", ...blockProps(list, opts) },
    list.items.map((item, i) => {
      const single = item.content.length === 1 && item.content[0].kind === "paragraph" ? item.content[0].lines : void 0;
      const body = single !== void 0 ? single.flatMap((line, j) => [...j > 0 ? [import_react.default.createElement("br", { key: `br${j}` })] : [], ...renderInline(parseInline(line), opts)]) : renderWithSlugs(item.content, opts, seen);
      return import_react.default.createElement(
        "li",
        { key: i, className: "je-li", ...blockProps(item, opts) },
        item.checkbox !== void 0 ? import_react.default.createElement("span", { key: "c", className: `je-check je-check-${item.checkbox}`, "aria-hidden": true }, item.checkbox === "on" ? "\u2611" : "\u2610") : null,
        body
      );
    })
  );
}
function renderTable(table, key, opts) {
  const alignStyle = (index) => {
    const a = table.aligns[index] ?? "none";
    return a === "none" ? {} : { textAlign: a };
  };
  return import_react.default.createElement(
    "table",
    { key, className: "je-table", ...blockProps(table, opts) },
    import_react.default.createElement("thead", null, import_react.default.createElement(
      "tr",
      null,
      table.header.map((cell, i) => import_react.default.createElement("th", { key: i, style: alignStyle(i) }, ...renderInline(parseInline(cell), opts)))
    )),
    import_react.default.createElement("tbody", null, table.rows.map((row, r) => import_react.default.createElement(
      "tr",
      { key: r },
      row.map((cell, c) => import_react.default.createElement("td", { key: c, style: alignStyle(c) }, ...renderInline(parseInline(cell), opts)))
    )))
  );
}
function renderInline(nodes, opts) {
  const out = [];
  nodes.forEach((node, i) => {
    switch (node.kind) {
      case "text":
        out.push(node.text);
        break;
      case "code":
        out.push(import_react.default.createElement("code", { key: i, className: "je-code" }, node.text));
        break;
      case "strong":
        out.push(import_react.default.createElement("strong", { key: i }, ...renderInline(node.children, opts)));
        break;
      case "em":
        out.push(import_react.default.createElement("em", { key: i }, ...renderInline(node.children, opts)));
        break;
      case "del":
        out.push(import_react.default.createElement("del", { key: i }, ...renderInline(node.children, opts)));
        break;
      case "link": {
        const cls = classifyUrl(node.url);
        if (cls === "external") {
          out.push(import_react.default.createElement("a", { key: i, className: "je-a", href: node.url, target: "_blank", rel: "noopener noreferrer" }, ...renderInline(node.children, opts)));
        } else if (opts.resolveLink !== void 0) {
          const target = opts.resolveLink(node.url);
          if (target !== void 0) {
            out.push(import_react.default.createElement("a", {
              key: i,
              className: "je-a je-a-file",
              title: target.title,
              "data-je-href": target.title,
              onClick: (event) => {
                event.preventDefault();
                target.open();
              }
            }, ...renderInline(node.children, opts)));
            break;
          }
          out.push(import_react.default.createElement("span", { key: i, className: "je-ref", title: node.url }, ...renderInline(node.children, opts)));
        } else {
          out.push(import_react.default.createElement("span", { key: i, className: "je-ref", title: node.url }, ...renderInline(node.children, opts)));
        }
        break;
      }
      case "image": {
        const url = node.url.startsWith("http") || node.url.startsWith("data:") ? void 0 : opts.resolveImage?.(node.url);
        if (url !== void 0) out.push(import_react.default.createElement("img", { key: i, className: "je-img", src: url, alt: node.alt }));
        else out.push(import_react.default.createElement("span", { key: i, className: "je-img-missing" }, `\u26EC ${node.alt || node.url}`));
        break;
      }
    }
  });
  return out;
}
function parseDocument(text) {
  const lines = text.split("\n");
  const fm = findFrontmatter(lines);
  if (fm === void 0) return { blocks: parseMarkdown(lines) };
  const masked = lines.map((line, i) => i >= fm.start && i <= fm.end ? "" : line);
  return { frontmatter: lines.slice(fm.start + 1, fm.end).join("\n"), blocks: parseMarkdown(masked) };
}
function findFrontmatter(lines) {
  if (lines.length < 2 || lines[0].trim() !== "---") return void 0;
  for (let i = 1; i < lines.length; i++) {
    if (lines[i].trim() === "---" || lines[i].trim() === "...") return { start: 0, end: i };
  }
  return void 0;
}

// package/src/client/markdown/diff.ts
var LCS_CELL_LIMIT = 4e6;
function changedLineRanges(before, after) {
  let lo = 0;
  while (lo < before.length && lo < after.length && before[lo] === after[lo]) lo++;
  let hiB = before.length - 1;
  let hiA = after.length - 1;
  while (hiB >= lo && hiA >= lo && before[hiB] === after[hiA]) {
    hiB--;
    hiA--;
  }
  if (hiB < lo && hiA < lo) return [];
  const midB = before.slice(lo, hiB + 1);
  const midA = after.slice(lo, hiA + 1);
  if (midB.length === 0 || midA.length === 0 || midB.length * midA.length > LCS_CELL_LIMIT) {
    return hiA >= lo ? [{ start: lo + 1, end: hiA + 1 }] : [];
  }
  const n = midB.length;
  const m = midA.length;
  const dp = new Int32Array((n + 1) * (m + 1));
  const at = (i2, j2) => i2 * (m + 1) + j2;
  for (let i2 = n - 1; i2 >= 0; i2--) {
    for (let j2 = m - 1; j2 >= 0; j2--) {
      dp[at(i2, j2)] = midB[i2] === midA[j2] ? dp[at(i2 + 1, j2 + 1)] + 1 : Math.max(dp[at(i2 + 1, j2)], dp[at(i2, j2 + 1)]);
    }
  }
  const touched = new Array(m).fill(false);
  let i = 0;
  let j = 0;
  while (i < n && j < m) {
    if (midB[i] === midA[j]) {
      i++;
      j++;
    } else if (dp[at(i + 1, j)] >= dp[at(i, j + 1)]) i++;
    else {
      touched[j] = true;
      j++;
    }
  }
  while (j < m) {
    touched[j] = true;
    j++;
  }
  const ranges = [];
  let k = 0;
  while (k < m) {
    if (!touched[k]) {
      k++;
      continue;
    }
    const s = k;
    while (k < m && (touched[k] || k + 1 < m && touched[k + 1])) k++;
    ranges.push({ start: lo + s + 1, end: lo + k });
    k++;
  }
  return ranges;
}

// package/src/client/settings.ts
var REPLACE_KEY = "just-edit-review:replace";
var replacePreview = false;
var listeners = /* @__PURE__ */ new Set();
function loadReplacePreview() {
  try {
    replacePreview = localStorage.getItem(REPLACE_KEY) === "1";
  } catch {
    replacePreview = false;
  }
  return replacePreview;
}
function getReplacePreview() {
  return replacePreview;
}
function setReplacePreview(value) {
  replacePreview = value;
  try {
    if (value) localStorage.setItem(REPLACE_KEY, "1");
    else localStorage.removeItem(REPLACE_KEY);
  } catch {
  }
  for (const listener of listeners) listener();
}
function subscribeReplace(listener) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}
var WATCH_KEY = "just-edit-review:watch";
var watchEnabled = true;
var watchListeners = /* @__PURE__ */ new Set();
function loadWatchEnabled() {
  try {
    watchEnabled = localStorage.getItem(WATCH_KEY) !== "0";
  } catch {
    watchEnabled = true;
  }
  return watchEnabled;
}
function getWatchEnabled() {
  return watchEnabled;
}
function setWatchEnabled(value) {
  watchEnabled = value;
  try {
    if (value) localStorage.removeItem(WATCH_KEY);
    else localStorage.setItem(WATCH_KEY, "0");
  } catch {
  }
  for (const listener of watchListeners) listener();
}
function subscribeWatch(listener) {
  watchListeners.add(listener);
  return () => {
    watchListeners.delete(listener);
  };
}
var lastShiftClickAt = 0;
function noteShiftClick() {
  lastShiftClickAt = Date.now();
}
function shiftClickActive(windowMs = 400) {
  return Date.now() - lastShiftClickAt <= windowMs;
}

// package/src/client/store.ts
var STORAGE_PREFIX = "just-edit-review:";
function createStore(deps) {
  let state = {
    listStatus: "loading",
    files: [],
    listTruncated: false,
    listErrors: 0,
    listErrorDetails: [],
    listDirs: 0,
    listScanning: false,
    docStatus: "none",
    blocks: [],
    changedRanges: [],
    watching: false
  };
  const listeners2 = /* @__PURE__ */ new Set();
  const publish = (patch) => {
    state = { ...state, ...patch };
    for (const l of listeners2) l();
  };
  let disposed = false;
  let listRun = 0;
  let docRun = 0;
  let watchAbort;
  let docAbort;
  let listAbort;
  let rescanAbort;
  const storageKey = () => `${STORAGE_PREFIX}${String(deps.sessionId)}`;
  const ws = () => deps.workspace?.();
  const listKey = () => `${STORAGE_PREFIX}list:${String(deps.sessionId)}`;
  const LIST_CACHE_MAX = 600;
  function readListCache() {
    try {
      const raw = localStorage.getItem(listKey());
      if (raw === null) return void 0;
      const parsed = JSON.parse(raw);
      if (typeof parsed.at !== "number" || !Array.isArray(parsed.files)) return void 0;
      const files = parsed.files.filter((f) => typeof f?.path === "string").slice(0, LIST_CACHE_MAX);
      return files.length > 0 ? { at: parsed.at, files } : void 0;
    } catch {
      return void 0;
    }
  }
  function writeListCache(files) {
    try {
      localStorage.setItem(listKey(), JSON.stringify({ at: Date.now(), files: files.slice(0, LIST_CACHE_MAX) }));
    } catch {
    }
  }
  const cached = readListCache();
  if (cached !== void 0) {
    state = { ...state, listStatus: "ready", files: cached.files, listCachedAt: cached.at };
  }
  async function runList() {
    const run = ++listRun;
    listAbort?.abort();
    listAbort = new AbortController();
    if (disposed) return;
    publish(state.files.length > 0 ? { listScanning: true, listDirs: 0 } : { listStatus: "loading", listScanning: true, listDirs: 0 });
    try {
      const listing = await walkManuscripts(deps.remote, deps.sessionId, ws(), listAbort.signal, (progress) => {
        if (run !== listRun || disposed) return;
        publish({ files: progress.files.slice(), listDirs: progress.dirs, listTruncated: progress.truncated });
      });
      if (run !== listRun || disposed) return;
      publish({
        listStatus: "ready",
        files: listing.files,
        listTruncated: listing.truncated,
        listErrors: listing.errors.length,
        listErrorDetails: listing.errors.slice(0, 6),
        listScanning: false,
        listCachedAt: void 0
      });
      writeListCache(listing.files);
      scheduleDirRefresh(listing.files);
    } catch (error) {
      if (run !== listRun || disposed) return;
      publish({ listStatus: "error", listScanning: false, listError: String(error?.message ?? error) });
    }
  }
  let dirTimer;
  let dirAbort;
  let knownSignature = "";
  let lastRescanAt = 0;
  const RESCAN_MIN_GAP_MS = 5e3;
  function scheduleDirRefresh(files) {
    knownSignature = JSON.stringify(files.map((f) => f.path));
    if (dirAbort !== void 0 || !getWatchEnabled()) return;
    dirAbort = new AbortController();
    void (async () => {
      let delay = 1e3;
      while (!disposed && dirAbort !== void 0 && !dirAbort.signal.aborted && getWatchEnabled()) {
        let sawFrame = false;
        try {
          for await (const frame of deps.remote.changes(deps.sessionId, locationOf(ws(), ""), dirAbort.signal)) {
            if (disposed || dirAbort?.signal.aborted) return;
            sawFrame = true;
            if (frame.kind !== "change") continue;
            clearTimeout(dirTimer);
            const wait = Math.max(1200, RESCAN_MIN_GAP_MS - (Date.now() - lastRescanAt));
            dirTimer = setTimeout(() => {
              lastRescanAt = Date.now();
              void (async () => {
                rescanAbort?.abort();
                rescanAbort = new AbortController();
                const listing = await walkManuscripts(deps.remote, deps.sessionId, ws(), rescanAbort.signal);
                if (disposed) return;
                const signature = JSON.stringify(listing.files.map((f) => f.path));
                if (signature !== knownSignature) {
                  knownSignature = signature;
                  publish({ files: listing.files, listTruncated: listing.truncated, listErrors: listing.errors.length, listErrorDetails: listing.errors.slice(0, 6) });
                  writeListCache(listing.files);
                }
              })().catch(() => {
              });
            }, wait);
          }
        } catch {
        }
        if (disposed || dirAbort?.signal.aborted || !getWatchEnabled()) return;
        if (sawFrame) delay = 1e3;
        await new Promise((resolve) => setTimeout(resolve, delay));
        delay = Math.min(15e3, delay * 2);
      }
    })();
  }
  let lastScroll = 0;
  let openedHost;
  let scrollTimer;
  function persistCurrent(path) {
    try {
      if (path === void 0) localStorage.removeItem(storageKey());
      else localStorage.setItem(storageKey(), JSON.stringify({ path, scrollTop: lastScroll }));
    } catch {
    }
  }
  function saveScroll(top) {
    lastScroll = top;
    clearTimeout(scrollTimer);
    scrollTimer = setTimeout(() => {
      if (!disposed && state.current !== void 0) persistCurrent(state.current);
    }, 700);
  }
  async function openDoc(path, silent, restoreTop, hostOverride) {
    const run = ++docRun;
    docAbort?.abort();
    docAbort = new AbortController();
    if (!silent) openedHost = hostOverride;
    if (!silent) {
      lastScroll = restoreTop ?? 0;
      publish({ current: path, docStatus: "loading", docError: void 0, changedRanges: [], restoreScroll: restoreTop });
    }
    try {
      const result = await readDocument(deps.remote, deps.sessionId, path, docAbort.signal, silent ? state.doc?.version : void 0, ws(), openedHost);
      if (run !== docRun || disposed) return;
      if (!result.ok) {
        if (silent && state.doc !== void 0 && state.blocks.length > 0) {
          publish({ docRefreshError: deps.t("doc.refreshFailed") });
          return;
        }
        if (result.error.code === "workspace-file/not-found") publish({ docStatus: "missing", docError: deps.t("doc.missing") });
        else publish({ docStatus: "none", docError: result.error.message });
        return;
      }
      if (silent && result.value.version === state.doc?.version) return;
      if (silent && result.value.text.trim().length === 0 && previousText.trim().length > 0) {
        publish({ docRefreshError: deps.t("doc.refreshEmpty") });
        return;
      }
      const parsed = /\.txt$/i.test(path) ? { blocks: plainTextBlocks(result.value.text), frontmatter: void 0 } : parseDocument(result.value.text);
      if (silent) {
        const changed = changedLineRanges(previousText.split("\n"), result.value.text.split("\n"));
        previousText = result.value.text;
        publish({
          current: path,
          docStatus: "ready",
          doc: result.value,
          blocks: parsed.blocks,
          frontmatter: parsed.frontmatter,
          docError: void 0,
          docRefreshError: void 0,
          refreshedAt: Date.now(),
          changedRanges: changed.length > 0 && changed.length < 60 ? changed : []
        });
        if (changed.length > 0) {
          clearTimeout(flashTimer);
          flashTimer = setTimeout(() => publish({ changedRanges: [] }), 2600);
        }
      } else {
        previousText = result.value.text;
        publish({
          current: path,
          docStatus: "ready",
          doc: result.value,
          blocks: parsed.blocks,
          frontmatter: parsed.frontmatter,
          docError: void 0,
          docRefreshError: void 0,
          changedRanges: [],
          restoreScroll: restoreTop
        });
        persistCurrent(path);
        startWatch(result.value.absolutePath, openedHost);
      }
    } catch (error) {
      if (run !== docRun || disposed) return;
      publish({ docStatus: "none", docError: String(error?.message ?? error) });
    }
  }
  let watchGeneration = 0;
  let watchDebounce;
  function startWatch(absolutePath, hostOverride) {
    if (!getWatchEnabled()) {
      publish({ watching: false });
      return;
    }
    const gen = ++watchGeneration;
    watchAbort?.abort();
    clearTimeout(watchDebounce);
    watchAbort = new AbortController();
    publish({ watching: true });
    void (async () => {
      let retryDelay = 1e3;
      while (!disposed && !watchAbort?.signal.aborted && gen === watchGeneration) {
        try {
          await watchFile(deps.remote, deps.sessionId, absolutePath, watchAbort.signal, (change) => {
            if (change.absent) {
              publish({ docStatus: "missing", docError: deps.t("doc.missing") });
              return;
            }
            const path = state.current;
            if (path === void 0) return;
            clearTimeout(watchDebounce);
            watchDebounce = setTimeout(() => {
              if (!disposed && state.current === path && state.doc?.absolutePath === absolutePath) void openDoc(path, true);
            }, 300);
          }, ws(), hostOverride);
          return;
        } catch {
          if (disposed || gen !== watchGeneration) return;
          publish({ watching: false });
          await new Promise((r) => setTimeout(r, retryDelay));
          retryDelay = Math.min(15e3, retryDelay * 2);
          if (!disposed && gen === watchGeneration) publish({ watching: true });
        }
      }
    })();
  }
  let previousText = "";
  let flashTimer;
  try {
    const saved = localStorage.getItem(storageKey());
    if (saved !== null) {
      const parsed = JSON.parse(saved);
      if (typeof parsed.path === "string") void openDoc(parsed.path, false, typeof parsed.scrollTop === "number" ? parsed.scrollTop : void 0);
    }
  } catch {
  }
  runList();
  return {
    getSnapshot: () => state,
    subscribe: (listener) => {
      listeners2.add(listener);
      return () => {
        listeners2.delete(listener);
      };
    },
    refreshList: () => {
      void runList();
    },
    cancelList: () => {
      listRun++;
      listAbort?.abort();
      if (!disposed) publish({ listStatus: "ready", listScanning: false, listTruncated: true });
    },
    open: (path, options) => {
      void openDoc(path, false, void 0, options?.hostId);
    },
    retry: () => {
      void runList();
      if (state.current !== void 0) void openDoc(state.current, false);
    },
    reload: () => {
      if (state.current !== void 0) void openDoc(state.current, false, lastScroll);
    },
    saveScroll,
    refreshWatchers: () => {
      if (disposed) return;
      if (!getWatchEnabled()) {
        watchAbort?.abort();
        watchAbort = void 0;
        dirAbort?.abort();
        dirAbort = void 0;
        clearTimeout(dirTimer);
        publish({ watching: false });
        return;
      }
      if (dirAbort === void 0 && state.files.length > 0) scheduleDirRefresh(state.files);
      if (state.doc !== void 0) startWatch(state.doc.absolutePath, openedHost);
    },
    dispose: () => {
      disposed = true;
      listRun++;
      docRun++;
      watchAbort?.abort();
      docAbort?.abort();
      dirAbort?.abort();
      listAbort?.abort();
      rescanAbort?.abort();
      clearTimeout(dirTimer);
      clearTimeout(watchDebounce);
      clearTimeout(flashTimer);
      clearTimeout(scrollTimer);
      listeners2.clear();
    }
  };
}

// package/src/client/markdown/quote.ts
var SKIPPABLE = /* @__PURE__ */ new Set(["*", "_", "~", "`", "\\", "[", "]", "(", ")", "#", ">", "|", "!", " ", "	", "\r", "\n"]);
var INNER_GAP = /^[\s*_~`\\]*$/;
var MAX_STEPS = 4e3;
function alignRenderedToSource(source, rendered, upto) {
  const limit = Math.min(upto, rendered.length);
  if (limit <= 0) return void 0;
  const dead = /* @__PURE__ */ new Set();
  let steps = 0;
  const walk = (r, p) => {
    if (r >= limit) return [];
    if (steps++ > MAX_STEPS) return void 0;
    const key = `${r}:${p}`;
    if (dead.has(key)) return void 0;
    const ch = rendered[r];
    if (source[p] === ch) {
      const rest = walk(r + 1, p + 1);
      if (rest !== void 0) {
        rest.unshift(p);
        return rest;
      }
    }
    for (const next of skips(source, p)) {
      if (next === p) continue;
      const rest = walk(r, next);
      if (rest !== void 0) return rest;
    }
    dead.add(key);
    return void 0;
  };
  return walk(0, 0);
}
function skips(source, p) {
  const out = [];
  const ch = source[p];
  if (ch === void 0) return out;
  if (ch === "(" || ch === "[") {
    const close = matchGroup(source, p);
    if (close > p) out.push(close + 1);
  }
  if (SKIPPABLE.has(ch)) out.push(p + 1);
  return out;
}
function matchGroup(source, at) {
  const open = source[at];
  const close = open === "(" ? ")" : "]";
  let depth = 0;
  for (let i = at; i < source.length; i++) {
    if (source[i] === "\\") {
      i++;
      continue;
    }
    if (source[i] === open) depth++;
    else if (source[i] === close) {
      depth--;
      if (depth === 0) return i;
    }
  }
  return -1;
}
function sourceSliceForSelection(source, rendered, start, end) {
  if (start < 0 || end <= start || end > rendered.length) return void 0;
  const map = alignRenderedToSource(source, rendered, end);
  if (map === void 0 || map.length < end) return void 0;
  const from = map[start];
  const to = map[end - 1];
  if (from === void 0 || to === void 0 || to < from) return void 0;
  for (let r = start; r + 1 < end; r++) {
    const gap = source.slice(map[r] + 1, map[r + 1]);
    if (gap.length > 0 && !INNER_GAP.test(gap)) return void 0;
  }
  return source.slice(from, to + 1);
}

// package/src/client/selection.ts
function selectionBounds(container) {
  const sel = window.getSelection();
  if (sel === null || sel.isCollapsed || sel.rangeCount === 0) return void 0;
  const text = sel.toString();
  if (text.trim().length === 0) return void 0;
  const range = sel.getRangeAt(0);
  if (!container.contains(range.commonAncestorContainer)) return void 0;
  const startEl = blockAncestor(nodeOf(range.startContainer), container);
  const endEl = blockAncestor(nodeOf(range.endContainer), container);
  const rects = Array.from(range.getClientRects()).filter((r) => r.width > 0 || r.height > 0);
  if (rects.length === 0) {
    const r = range.getBoundingClientRect();
    if (r.width === 0 && r.height === 0) return void 0;
    rects.push(r);
  }
  const top = Math.min(...rects.map((r) => r.top));
  const bottom = Math.max(...rects.map((r) => r.bottom));
  const left = Math.min(...rects.map((r) => r.left));
  const right = Math.max(...rects.map((r) => r.right));
  const attrNum = (el, attr) => {
    const raw = el?.getAttribute(attr);
    if (raw === void 0) return void 0;
    const n = Number(raw);
    return Number.isFinite(n) ? n : void 0;
  };
  const startLine = attrNum(startEl, "data-je-s") ?? attrNum(startEl, "data-je-e");
  const endLine = attrNum(endEl, "data-je-e") ?? attrNum(endEl, "data-je-s");
  let blockText;
  let startInBlock;
  let endInBlock;
  if (startEl !== void 0 && startEl === endEl) {
    try {
      const before = document.createRange();
      before.selectNodeContents(startEl);
      before.setEnd(range.startContainer, range.startOffset);
      const after = document.createRange();
      after.selectNodeContents(startEl);
      after.setStart(range.endContainer, range.endOffset);
      const full = startEl.textContent ?? "";
      const pre = before.toString().length;
      const post = after.toString().length;
      blockText = full;
      startInBlock = pre;
      endInBlock = full.length - post;
    } catch {
      blockText = void 0;
      startInBlock = void 0;
      endInBlock = void 0;
    }
  }
  return {
    text,
    startLine,
    endLine,
    blockText,
    startInBlock,
    endInBlock,
    coversBlock: blockText !== void 0 && blockText.trim() === text.trim(),
    top,
    bottom,
    left,
    right
  };
}
function nodeOf(node) {
  return node.nodeType === Node.TEXT_NODE ? node.parentElement ?? node : node;
}
function selbarPlacement(sel, view, bar) {
  const gap = 8;
  const edge = 4;
  const centerX = (sel.left + sel.right) / 2 - bar.width / 2;
  const x = Math.min(Math.max(edge, centerX), Math.max(edge, view.width - bar.width - edge * 2));
  const below = sel.bottom + gap;
  const above = sel.top - bar.height - gap;
  if (below + bar.height <= view.height - edge) return { x, y: below };
  if (above >= edge) return { x, y: above };
  return { x, y: Math.max(edge, Math.min(below, view.height - bar.height - edge)) };
}
function blockAncestor(node, container) {
  let el = node instanceof Element ? node : node.parentElement;
  while (el !== null && el !== void 0 && container.contains(el)) {
    if (el.hasAttribute("data-je-s")) return el;
    el = el.parentElement ?? void 0;
  }
  return void 0;
}

// package/src/client/prompt.ts
var REVIEW_ACTIONS = [
  { id: "modify", labelKey: "action.modify" },
  // 'insert' rather than a looser 'adjust': 修改 already covers tone/structure tweaks,
  // so the second button adds something new instead of overlapping with the first.
  { id: "insert", labelKey: "action.insert" },
  { id: "delete", labelKey: "action.delete" }
];
var EDIT_SCOPES = ["paragraph", "document", "directory", "workspace"];
var DEFAULT_SCOPE = "paragraph";
function buildReviewMessage(input) {
  const where = input.startLine !== void 0 ? `${input.copy.file}\uFF1A${input.path}\uFF08${input.copy.lines} ${input.startLine}${input.endLine !== void 0 && input.endLine !== input.startLine ? `\u2013${input.endLine}` : ""}\uFF09` : `${input.copy.file}\uFF1A${input.path}`;
  const description = input.description.trim().length > 0 ? input.description.trim() : input.copy.emptyDescription;
  return [
    `\u3010${input.copy.tag} \xB7 ${input.actionLabel}\u3011${where}`,
    "",
    `${input.copy.instruction}`,
    "",
    `${input.copy.quoteStart}`,
    input.selection,
    `${input.copy.quoteEnd}`,
    "",
    `${input.copy.descriptionLabel}\uFF1A${description}`,
    "",
    input.copy.actionNotes[input.action.id] ?? input.copy.actionNotes.default,
    input.copy.scopes[input.scope] ?? input.copy.scopes[DEFAULT_SCOPE]
  ].join("\n");
}

// package/src/client/submit.ts
var NO_REPLY = Symbol("no-reply");
var LANDED = Symbol("landed");
async function attemptWithin(call, timeoutMs, landed, pollMs) {
  let timer;
  let poll;
  try {
    return await Promise.race([
      call,
      new Promise((resolve) => {
        timer = setTimeout(() => resolve(NO_REPLY), timeoutMs);
      }),
      new Promise((resolve) => {
        poll = setInterval(() => {
          if (landed()) {
            clearInterval(poll);
            resolve(LANDED);
          }
        }, pollMs);
      })
    ]);
  } finally {
    if (timer !== void 0) clearTimeout(timer);
    if (poll !== void 0) clearInterval(poll);
  }
}
var FINAL_CODES = /* @__PURE__ */ new Set(["session/not-found", "session/closed", "gateway/cancelled", "gateway/peer-disposed", "remote-access/denied"]);
async function submitWithRecovery(options) {
  const timeoutMs = options.timeoutMs ?? 8e3;
  const attempts = Math.max(1, options.attempts ?? 3);
  const pollMs = Math.max(25, options.pollMs ?? 250);
  const backoff = options.backoffMs ?? [400, 1500];
  let lastError = "";
  for (let attempt = 1; attempt <= attempts; attempt++) {
    if (attempt > 1) {
      const pause = backoff[Math.min(attempt - 2, backoff.length - 1)];
      if (pause > 0) await new Promise((resolve) => setTimeout(resolve, pause));
      if (options.landed()) return { kind: "landed" };
    }
    const reply = await attemptWithin(options.send(), timeoutMs, options.landed, pollMs);
    if (reply === LANDED) return { kind: "landed" };
    if (reply === NO_REPLY) {
      if (options.landed()) return { kind: "landed" };
      continue;
    }
    if (reply.ok) return { kind: "accepted" };
    lastError = reply.error?.message ?? "prompt failed";
    if (reply.error?.code !== void 0 && FINAL_CODES.has(reply.error.code)) return { kind: "error", message: lastError };
    if (options.landed()) return { kind: "landed" };
  }
  if (options.landed()) return { kind: "landed" };
  return { kind: "error", message: lastError };
}

// package/src/client/list-filters.ts
var EMPTY_FILTERS = { kind: "all", include: [], exclude: [] };
var MARKDOWN_EXTENSIONS = ["md", "markdown"];
var TEXT_EXTENSIONS = ["txt"];
function extensionOf(path) {
  const dot = path.lastIndexOf(".");
  return dot < 0 ? "" : path.slice(dot + 1).toLowerCase();
}
function matchesKind(path, kind) {
  if (kind === "all") return true;
  const ext = extensionOf(path);
  if (kind === "md") return MARKDOWN_EXTENSIONS.includes(ext);
  if (kind === "txt") return TEXT_EXTENSIONS.includes(ext);
  return MANUSCRIPT_EXTENSIONS.includes(ext);
}
function matcher(term) {
  const text = term.trim();
  if (text === "") return () => true;
  try {
    const re = new RegExp(text, "i");
    return (path) => re.test(path);
  } catch {
    const lower = text.toLowerCase();
    return (path) => path.toLowerCase().includes(lower);
  }
}
function filterManuscripts(files, filters, query) {
  const q = query.trim().toLowerCase();
  const include = filters.include.map(matcher);
  const exclude = filters.exclude.map(matcher);
  return files.filter((entry) => {
    if (q !== "" && !entry.path.toLowerCase().includes(q)) return false;
    if (!matchesKind(entry.path, filters.kind)) return false;
    if (!include.every((test) => test(entry.path))) return false;
    return !exclude.some((test) => test(entry.path));
  });
}
var STORAGE_KEY = "just-edit-review:filters";
function loadFilters() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw === null) return EMPTY_FILTERS;
    const parsed = JSON.parse(raw);
    const kind = parsed.kind === "md" || parsed.kind === "txt" ? parsed.kind : "all";
    const terms = (value) => Array.isArray(value) ? value.filter((t) => typeof t === "string" && t.trim() !== "").slice(0, 20) : [];
    return { kind, include: terms(parsed.include), exclude: terms(parsed.exclude) };
  } catch {
    return EMPTY_FILTERS;
  }
}
function saveFilters(filters) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(filters));
  } catch {
  }
}

// package/src/client/version.ts
var PLUGIN_VERSION = true ? "0.8.11" : "dev";

// package/src/client/panel.tsx
var MAX_QUOTE_CHARS = 8e3;
var MODE_KEY = "just-edit-review:mode";
var ACTIONS_KEY = "just-edit-review:actions";
var SCOPE_KEY = "just-edit-review:scope";
function readStoredMode() {
  try {
    return localStorage.getItem(MODE_KEY) === "steer" ? "steer" : "queue";
  } catch {
    return "queue";
  }
}
function storeMode(mode) {
  try {
    localStorage.setItem(MODE_KEY, mode);
  } catch {
  }
}
function readStoredScope() {
  try {
    const raw = localStorage.getItem(SCOPE_KEY);
    return EDIT_SCOPES.includes(raw) ? raw : DEFAULT_SCOPE;
  } catch {
    return DEFAULT_SCOPE;
  }
}
function storeScope(scope) {
  try {
    localStorage.setItem(SCOPE_KEY, scope);
  } catch {
  }
}
function readStoredActions() {
  try {
    const raw = localStorage.getItem(ACTIONS_KEY);
    if (raw === null) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter((a) => typeof a === "object" && a !== null && typeof a.id === "string" && typeof a.label === "string" && typeof a.instruction === "string").slice(0, 12);
  } catch {
    return [];
  }
}
function persistActions(actions) {
  try {
    localStorage.setItem(ACTIONS_KEY, JSON.stringify(actions));
  } catch {
  }
}
function selKeyOf(bounds) {
  return `${Math.round(bounds.top)}:${Math.round(bounds.bottom)}:${Math.round(bounds.left)}:${Math.round(bounds.right)}:${bounds.text.length}`;
}
function ReviewPanel(props) {
  const { sessionId, t, useSession, deps } = props;
  const useTabInfo = typeof props.useTabInfo === "function" ? props.useTabInfo : void 0;
  const storeRef = (0, import_react2.useRef)();
  if (storeRef.current === void 0 || storeRef.current.key !== sessionId) {
    storeRef.current?.dispose();
    storeRef.current = Object.assign(
      createStore({
        remote: deps.remote,
        sessionId,
        t,
        // The 0.4.0+ file wire is absolute-location based and names the
        // execution host; the store keeps workspace-relative identities and
        // resolves root+host fresh at every call (a Session can move its tool
        // calls to a remote execution host while the panel stays open).
        workspace: () => sessionWorkspace(deps.sessions, sessionId)
      }),
      { key: sessionId }
    );
  }
  const store = storeRef.current;
  (0, import_react2.useEffect)(() => () => storeRef.current?.dispose(), [sessionId]);
  const st = (0, import_react2.useSyncExternalStore)(store.subscribe, store.getSnapshot, store.getSnapshot);
  const selector = typeof useSession === "function";
  const running = selector ? useSession((s) => s?.running === true) : false;
  const queuedCount = selector ? useSession((s) => (s?.pendingSubmissions ?? []).filter((p) => typeof p.text === "string" && p.text.startsWith(`\u3010${t("prompt.tag")}`)).length) : 0;
  const queuedBlob = selector ? useSession((s) => (s?.pendingSubmissions ?? []).map((p) => typeof p.text === "string" ? p.text.slice(0, 160) : "").join("\0")) : "";
  const liveSession = (0, import_react2.useRef)({ running, queuedBlob });
  liveSession.current = { running, queuedBlob };
  const [notice, setNotice] = (0, import_react2.useState)();
  (0, import_react2.useEffect)(() => {
    if (notice === void 0) return;
    const timer = setTimeout(() => setNotice(void 0), 8e3);
    return () => clearTimeout(timer);
  }, [notice]);
  const imgCache = (0, import_react2.useRef)(/* @__PURE__ */ new Map());
  const imgPending = (0, import_react2.useRef)(/* @__PURE__ */ new Set());
  const [imgTick, setImgTick] = (0, import_react2.useState)(0);
  (0, import_react2.useEffect)(() => {
    const cache = imgCache.current;
    cache.clear();
    return () => {
      for (const url of cache.values()) URL.revokeObjectURL(url);
      cache.clear();
    };
  }, [st.current]);
  const resolveImage = (0, import_react2.useCallback)((relUrl) => {
    const doc = st.doc;
    if (doc === void 0) return void 0;
    const key = `${doc.absolutePath}|${relUrl}`;
    const hit = imgCache.current.get(key);
    if (hit !== void 0) return hit;
    if (!imgPending.current.has(key)) {
      imgPending.current.add(key);
      void (async () => {
        try {
          const hostId = sessionWorkspace(deps.sessions, sessionId)?.hostId;
          const r = await deps.remote.readBytes(sessionId, { path: relUrl, ...hostId === void 0 ? {} : { hostId } }, { baseFile: doc.absolutePath });
          if (r?.ok !== true || r.value?.data === void 0) return;
          const bytes = r.value.data instanceof Uint8Array ? r.value.data : Uint8Array.from(r.value.data);
          const type = imageMime(relUrl);
          if (type === void 0 || bytes.length === 0) return;
          imgCache.current.set(key, URL.createObjectURL(new Blob([bytes], { type })));
          setImgTick((n) => n + 1);
        } catch {
        } finally {
          imgPending.current.delete(key);
        }
      })();
    }
    return void 0;
  }, [st.doc, deps, sessionId]);
  const rootRef = (0, import_react2.useRef)(null);
  const bodyRef = (0, import_react2.useRef)(null);
  const selbarRef = (0, import_react2.useRef)(null);
  const appliedRestore = (0, import_react2.useRef)();
  const [selMenu, setSelMenu] = (0, import_react2.useState)();
  const [dialog, setDialog] = (0, import_react2.useState)();
  const [showList, setShowList] = (0, import_react2.useState)(false);
  const revealHeading = (0, import_react2.useCallback)((index) => {
    const body = bodyRef.current;
    if (body === null) return;
    const headings = Array.from(body.querySelectorAll("[data-je-slug]"));
    const el = headings[index - 1];
    if (el === void 0) return;
    try {
      el.scrollIntoView({ block: "start", behavior: "smooth" });
    } catch {
    }
    el.classList.add("je-jump-flash");
    setTimeout(() => el.classList.remove("je-jump-flash"), 1600);
  }, []);
  const anchors = (0, import_react2.useMemo)(() => headingAnchors(st.blocks), [st.blocks]);
  const resolveLink = (0, import_react2.useCallback)((url) => {
    if (url.startsWith("#")) {
      let slug = url.slice(1);
      try {
        slug = decodeURIComponent(slug);
      } catch {
      }
      if (slug === "") return void 0;
      const hit = anchors.find((a) => a.slug === slug) ?? anchors.find((a) => a.slug.replace(/-/g, "") === slug.replace(/-/g, ""));
      if (hit === void 0) return void 0;
      return {
        title: `${t("link.anchor")} \xB7 ${hit.text} (#${hit.slug})`,
        open: () => revealHeading(hit.index)
      };
    }
    const doc = st.doc;
    if (doc === void 0) return void 0;
    const workspace = sessionWorkspace(deps.sessions, sessionId);
    const target = resolveDocLink(doc.absolutePath, url, workspace?.root);
    if (target === void 0) return void 0;
    const hostId = workspace?.hostId;
    return {
      title: target,
      open: () => {
        if (isManuscriptPath(target)) {
          const rel = relativizePath(workspace?.root, target);
          store.open(rel === "" ? target : rel, hostId === void 0 ? void 0 : { hostId });
        } else deps.openResource?.(fileAddress(sessionId, target, hostId));
      }
    };
  }, [st.doc, anchors, deps, sessionId, store, revealHeading, t]);
  const tabInfo = useTabInfo !== void 0 ? useTabInfo() : void 0;
  const navSeen = (0, import_react2.useRef)(0);
  const jumpRef = (0, import_react2.useRef)();
  (0, import_react2.useEffect)(() => {
    const nav = tabInfo?.tab?.navigation;
    if (nav === void 0 || typeof nav.revision !== "number" || nav.revision === navSeen.current) return;
    navSeen.current = nav.revision;
    const params = nav.params;
    const fromAddress = parseFileResource(nav.address);
    const host = typeof params?.hostId === "string" && params.hostId !== "" ? params.hostId : fromAddress?.hostId;
    const workspace = sessionWorkspace(deps.sessions, sessionId);
    const file = typeof params?.file === "string" && params.file !== "" ? params.file : fromAddress !== void 0 ? host !== void 0 && host !== workspace?.hostId ? fromAddress.path : relativizePath(workspace?.root, fromAddress.path) : void 0;
    if (typeof file !== "string" || file === "") return;
    store.open(file, host === void 0 ? void 0 : { hostId: host });
    if (typeof params?.line === "number" && Number.isInteger(params.line) && params.line >= 1) {
      jumpRef.current = { path: file, line: params.line };
    }
  }, [tabInfo]);
  (0, import_react2.useEffect)(() => {
    const jump = jumpRef.current;
    if (jump === void 0 || st.current !== jump.path) return;
    const body = bodyRef.current;
    if (body === null || st.blocks.length === 0) return;
    jumpRef.current = void 0;
    let target = null;
    let best = -1;
    for (const el of Array.from(body.querySelectorAll("[data-je-s]"))) {
      const s = Number(el.getAttribute("data-je-s"));
      if (s <= jump.line && s > best) {
        best = s;
        target = el;
      }
    }
    if (target !== null) {
      try {
        target.scrollIntoView({ block: "start", behavior: "smooth" });
      } catch {
      }
      const el = target;
      el.classList.add("je-jump-flash");
      setTimeout(() => el.classList.remove("je-jump-flash"), 1600);
    }
  }, [st.current, st.blocks]);
  const [now, setNow] = (0, import_react2.useState)(() => Date.now());
  const [listQuery, setListQuery] = (0, import_react2.useState)("");
  const [filters, setFilters] = (0, import_react2.useState)(() => loadFilters());
  const [includeDraft, setIncludeDraft] = (0, import_react2.useState)("");
  const [excludeDraft, setExcludeDraft] = (0, import_react2.useState)("");
  const listBoxRef = (0, import_react2.useRef)(null);
  const [sendMode, setSendMode] = (0, import_react2.useState)(readStoredMode);
  const [scope, setScope] = (0, import_react2.useState)(readStoredScope);
  const [customActions, setCustomActions] = (0, import_react2.useState)(readStoredActions);
  const [showActions, setShowActions] = (0, import_react2.useState)(false);
  const [replace, setReplace] = (0, import_react2.useState)(getReplacePreview);
  const toggleReplace = (on) => {
    setReplacePreview(on);
    setReplace(on);
  };
  const [watch, setWatch] = (0, import_react2.useState)(getWatchEnabled);
  const toggleWatch = (on) => {
    setWatchEnabled(on);
    setWatch(on);
    storeRef.current?.refreshWatchers();
  };
  (0, import_react2.useEffect)(() => subscribeReplace(() => setReplace(getReplacePreview)), []);
  (0, import_react2.useEffect)(() => subscribeWatch(() => setWatch(getWatchEnabled)), []);
  const dialogRef = (0, import_react2.useRef)(null);
  const prevFocus = (0, import_react2.useRef)(null);
  const toastTtl = 2600;
  const needTick = running || st.refreshedAt !== void 0 && now - st.refreshedAt < toastTtl;
  (0, import_react2.useEffect)(() => {
    if (!needTick) return;
    const timer = setInterval(() => setNow(Date.now()), 1e3);
    return () => clearInterval(timer);
  }, [needTick]);
  const escArmed = (0, import_react2.useRef)(false);
  (0, import_react2.useEffect)(() => {
    if (selMenu === void 0 && dialog === void 0) return;
    const onDown = (event) => {
      const target = event.target;
      if (selMenu !== void 0 && target.closest(".je-selbar") === null) {
        dismissedSel.current = selKeyOf(selMenu.bounds);
        setSelMenu(void 0);
      }
    };
    const onKey = (event) => {
      if (event.key !== "Escape") return;
      if (dialog !== void 0) {
        if (dialog.description.trim() !== "" && !escArmed.current) {
          escArmed.current = true;
          setDialog((d) => d === void 0 ? d : { ...d, error: t("dialog.escWarn") });
          return;
        }
        setDialog(void 0);
        window.getSelection()?.removeAllRanges();
      } else {
        if (selMenu !== void 0) dismissedSel.current = selKeyOf(selMenu.bounds);
        setSelMenu(void 0);
      }
    };
    document.addEventListener("mousedown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("keydown", onKey);
      escArmed.current = false;
    };
  }, [selMenu, dialog, t]);
  (0, import_react2.useEffect)(() => {
    if (selMenu === void 0) return;
    const close = () => setSelMenu(void 0);
    bodyRef.current?.addEventListener("scroll", close, { passive: true });
    window.addEventListener("resize", close);
    return () => {
      bodyRef.current?.removeEventListener("scroll", close);
      window.removeEventListener("resize", close);
    };
  }, [selMenu]);
  const dismissedSel = (0, import_react2.useRef)();
  const selbarSize = (0, import_react2.useRef)({ width: 0, height: 32 });
  const buildSelMenu = () => {
    const body = bodyRef.current;
    const root = rootRef.current;
    if (body === null || root === null) return void 0;
    const bounds = selectionBounds(body);
    if (bounds === void 0) return void 0;
    const box = root.getBoundingClientRect();
    const rect = {
      left: bounds.left - box.left,
      right: bounds.right - box.left,
      top: bounds.top - box.top,
      bottom: bounds.bottom - box.top
    };
    const at = selbarPlacement(rect, { width: root.clientWidth, height: root.clientHeight }, selbarSize.current);
    return { bounds, x: at.x, y: at.y };
  };
  const onMouseUp = () => {
    const sm = buildSelMenu();
    if (sm === void 0) {
      setSelMenu(void 0);
      return;
    }
    dismissedSel.current = void 0;
    setSelMenu(sm);
  };
  (0, import_react2.useEffect)(() => {
    let timer;
    const onSelChange = () => {
      clearTimeout(timer);
      timer = setTimeout(() => {
        const sm = buildSelMenu();
        if (sm === void 0) {
          setSelMenu(void 0);
          return;
        }
        const key = selKeyOf(sm.bounds);
        if (dismissedSel.current === key) return;
        setSelMenu(sm);
      }, 150);
    };
    document.addEventListener("selectionchange", onSelChange);
    return () => {
      clearTimeout(timer);
      document.removeEventListener("selectionchange", onSelChange);
    };
  }, []);
  const dialogOpen = dialog !== void 0;
  (0, import_react2.useEffect)(() => {
    if (!dialogOpen) return;
    prevFocus.current = document.activeElement;
    const onTab = (event) => {
      if (event.key !== "Tab") return;
      const dlg = dialogRef.current;
      if (dlg === null) return;
      const items = Array.from(dlg.querySelectorAll('button:not([disabled]), textarea:not([disabled]), input:not([disabled]), [tabindex="0"]'));
      if (items.length === 0) return;
      const first = items[0];
      const last = items[items.length - 1];
      const active = document.activeElement;
      const outside = active === null || !dlg.contains(active);
      if (event.shiftKey) {
        if (active === first || outside) {
          event.preventDefault();
          last.focus();
        }
      } else if (active === last || outside) {
        event.preventDefault();
        first.focus();
      }
    };
    document.addEventListener("keydown", onTab);
    return () => {
      document.removeEventListener("keydown", onTab);
      const el = prevFocus.current;
      if (el !== null && el.isConnected) {
        try {
          el.focus();
        } catch {
        }
      }
    };
  }, [dialogOpen]);
  const shownFiles = (0, import_react2.useMemo)(() => {
    return filterManuscripts(st.files, filters, listQuery);
  }, [listQuery, filters, st.files]);
  const addFilterTerm = (field, raw) => {
    const term = raw.trim();
    if (term === "") return;
    const next = { ...filters, [field]: Array.from(/* @__PURE__ */ new Set([...filters[field], term])) };
    setFilters(next);
    saveFilters(next);
    if (field === "include") setIncludeDraft("");
    else setExcludeDraft("");
  };
  const removeFilterTerm = (field, term) => {
    const next = { ...filters, [field]: filters[field].filter((x) => x !== term) };
    setFilters(next);
    saveFilters(next);
  };
  const setKind = (kind) => {
    const next = { ...filters, kind };
    setFilters(next);
    saveFilters(next);
  };
  const filtersActive = filters.kind !== "all" || filters.include.length > 0 || filters.exclude.length > 0;
  (0, import_react2.useEffect)(() => {
    if (!showList || st.current === void 0) return;
    const rows = listBoxRef.current?.querySelectorAll("[data-je-file]") ?? [];
    for (const row of Array.from(rows)) {
      if (row.getAttribute("data-je-file") === st.current) {
        try {
          row.scrollIntoView({ block: "center" });
        } catch {
        }
        break;
      }
    }
  }, [showList, st.current]);
  (0, import_react2.useLayoutEffect)(() => {
    const bar = selbarRef.current;
    const root = rootRef.current;
    if (bar === null || root === null || selMenu === void 0) return;
    const size = { width: bar.offsetWidth, height: bar.offsetHeight };
    if (size.width === 0 && size.height === 0) return;
    selbarSize.current = size;
    const box = root.getBoundingClientRect();
    const at = selbarPlacement(
      {
        left: selMenu.bounds.left - box.left,
        right: selMenu.bounds.right - box.left,
        top: selMenu.bounds.top - box.top,
        bottom: selMenu.bounds.bottom - box.top
      },
      { width: root.clientWidth, height: root.clientHeight },
      size
    );
    bar.style.left = `${at.x}px`;
    bar.style.top = `${at.y}px`;
  }, [selMenu]);
  const quoteFor = (bounds) => {
    if (st.doc !== void 0 && bounds.blockText !== void 0 && bounds.startInBlock !== void 0 && bounds.endInBlock !== void 0 && bounds.coversBlock !== true && bounds.startLine !== void 0 && bounds.endLine !== void 0) {
      const blockSource = st.doc.text.split("\n").slice(bounds.startLine - 1, bounds.endLine).join("\n");
      const exact = sourceSliceForSelection(blockSource, bounds.blockText, bounds.startInBlock, bounds.endInBlock);
      if (exact !== void 0 && exact.trim().length > 0) return { quote: exact.slice(0, MAX_QUOTE_CHARS), fromSource: true };
      return { quote: bounds.text.slice(0, MAX_QUOTE_CHARS), fromSource: false };
    }
    if (st.doc !== void 0 && bounds.startLine !== void 0 && bounds.endLine !== void 0) {
      const lines = st.doc.text.split("\n").slice(bounds.startLine - 1, bounds.endLine);
      const src = lines.join("\n").trim();
      if (src.length > 0) return { quote: src.slice(0, MAX_QUOTE_CHARS), fromSource: true };
    }
    return { quote: bounds.text.slice(0, MAX_QUOTE_CHARS), fromSource: false };
  };
  const openDialog = (action) => {
    if (selMenu === void 0) return;
    const { quote, fromSource } = quoteFor(selMenu.bounds);
    setDialog({ action, bounds: selMenu.bounds, quote, fromSource, description: "", scope, instruction: action.instruction, sending: false });
    setSelMenu(void 0);
  };
  const send = async () => {
    if (dialog === void 0 || dialog.sending) return;
    const actionLabel = dialog.action.label ?? t(dialog.action.labelKey);
    const copy = {
      tag: t("prompt.tag"),
      file: t("prompt.file"),
      lines: t("prompt.lines"),
      instruction: (dialog.instruction ?? t("prompt.instruction")).replace("{action}", actionLabel),
      quoteStart: t("prompt.quoteStart"),
      quoteEnd: t("prompt.quoteEnd"),
      descriptionLabel: t("prompt.descriptionLabel"),
      emptyDescription: t("prompt.emptyDescription"),
      // How (action nuance) and how far (chosen scope) are separate lines: the
      // scope used to be welded into the action wording and could not be changed.
      actionNotes: {
        modify: t("action.note.modify"),
        insert: t("action.note.insert"),
        delete: t("action.note.delete"),
        // Custom actions carry their own instruction, so they land here.
        default: t("action.note.default")
      },
      scopes: Object.fromEntries(EDIT_SCOPES.map((s) => [s, t(`scope.line.${s}`)]))
    };
    const text = buildReviewMessage({
      action: dialog.action,
      actionLabel,
      path: st.current ?? "",
      startLine: dialog.bounds.startLine,
      endLine: dialog.bounds.endLine,
      selection: dialog.quote,
      description: dialog.description,
      scope: dialog.scope,
      copy
    });
    setDialog({ ...dialog, sending: true, error: void 0 });
    try {
      const binding = deps.sessions.binding(sessionId);
      if (binding === void 0) {
        setDialog((d) => d === void 0 ? d : { ...d, sending: false, error: t("dialog.unavailable") });
        return;
      }
      const mode = sendMode === "steer" && running ? "steer" : "queue";
      const wasRunning = liveSession.current.running;
      const marker = text.slice(0, 160);
      const outcome = await submitWithRecovery({
        send: () => binding.session.prompt([{ type: "text", text }], mode),
        landed: () => liveSession.current.queuedBlob.includes(marker) || liveSession.current.running && !wasRunning
      });
      if (outcome.kind === "error") {
        const transport = /failed to fetch|networkerror|ERR_NETWORK|load failed/i.test(outcome.message);
        const shown = outcome.message ? transport ? `${t("dialog.networkLost")}
(${outcome.message})` : outcome.message : t("dialog.noReply");
        setDialog((d) => d === void 0 ? d : { ...d, sending: false, error: shown });
        return;
      }
      setDialog(void 0);
      window.getSelection()?.removeAllRanges();
      if (outcome.kind === "landed") setNotice(t("dialog.lostReply"));
    } catch (error) {
      setDialog((d) => d === void 0 ? d : { ...d, sending: false, error: String(error?.message ?? error) });
    }
  };
  const lastBlocksRef = (0, import_react2.useRef)(st.blocks);
  const anchorRef = (0, import_react2.useRef)();
  (0, import_react2.useLayoutEffect)(() => {
    const body = bodyRef.current;
    if (body === null) return;
    if (st.blocks !== lastBlocksRef.current) {
      lastBlocksRef.current = st.blocks;
      const anchor = anchorRef.current;
      if (anchor !== void 0 && st.changedRanges.length > 0) {
        const el = body.querySelector(`[data-je-s="${anchor.line}"]`);
        if (el !== null) {
          const box = body.getBoundingClientRect();
          const newTop = el.getBoundingClientRect().top - box.top + body.scrollTop;
          const delta = newTop - anchor.top;
          if (Math.abs(delta) > 2) body.scrollTop += delta;
        }
      }
      anchorRef.current = void 0;
    }
  }, [st.blocks, st.changedRanges]);
  const changedStarts = (0, import_react2.useMemo)(() => {
    const set = /* @__PURE__ */ new Set();
    for (const b of st.blocks) {
      for (const r of st.changedRanges) {
        if (b.start <= r.end && b.end >= r.start) {
          set.add(b.start);
          break;
        }
      }
    }
    return set;
  }, [st.changedRanges, st.blocks]);
  const docEl = (0, import_react2.useMemo)(
    () => renderBlocks(st.blocks, { changedStarts, resolveImage, resolveLink }),
    [st.blocks, changedStarts, resolveImage, resolveLink, imgTick]
  );
  const recordAnchor = (0, import_react2.useCallback)(() => {
    const body = bodyRef.current;
    if (body === null) return;
    const box = body.getBoundingClientRect();
    const mid = box.top + box.height / 2;
    const els = Array.from(body.querySelectorAll("[data-je-s]"));
    let best;
    let bestDist = Infinity;
    for (const el of els) {
      const r = el.getBoundingClientRect();
      const dist = Math.abs(r.top + Math.min(r.height, 60) / 2 - mid);
      if (dist < bestDist) {
        bestDist = dist;
        best = { line: Number(el.getAttribute("data-je-s")), top: r.top - box.top + body.scrollTop };
      }
    }
    anchorRef.current = best;
  }, []);
  (0, import_react2.useEffect)(() => {
    const body = bodyRef.current;
    if (body === null) return;
    let raf = 0;
    const onScroll = () => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => {
        recordAnchor();
        if (bodyRef.current !== null) store.saveScroll(bodyRef.current.scrollTop);
      });
    };
    body.addEventListener("scroll", onScroll, { passive: true });
    recordAnchor();
    return () => {
      body.removeEventListener("scroll", onScroll);
      cancelAnimationFrame(raf);
    };
  }, [st.blocks, recordAnchor, store]);
  (0, import_react2.useEffect)(() => {
    if (st.docStatus !== "ready" || st.restoreScroll === void 0 || st.current === void 0) return;
    const key = `${st.current}:${st.restoreScroll}`;
    if (appliedRestore.current === key) return;
    appliedRestore.current = key;
    const body = bodyRef.current;
    if (body !== null) body.scrollTop = st.restoreScroll;
  }, [st.docStatus, st.restoreScroll, st.current]);
  const jumpToFirstChange = () => {
    const body = bodyRef.current;
    if (body === null || st.changedRanges.length === 0) return;
    const range = st.changedRanges[0];
    const block = st.blocks.find((b) => b.start <= range.end && b.end >= range.start);
    if (block === void 0) return;
    const el = body.querySelector(`[data-je-s="${block.start}"]`);
    if (el !== null) el.scrollIntoView({ block: "center", behavior: "smooth" });
  };
  return /* @__PURE__ */ import_react2.default.createElement("div", { className: "je-root", "data-je-panel": true, ref: rootRef }, /* @__PURE__ */ import_react2.default.createElement("style", null, panel_default), /* @__PURE__ */ import_react2.default.createElement("div", { className: "je-bar" }, /* @__PURE__ */ import_react2.default.createElement("span", { className: `je-dot ${running ? "je-dot-run" : "je-dot-idle"}`, "aria-hidden": "true" }), /* @__PURE__ */ import_react2.default.createElement("span", { className: "je-status" }, running ? t("status.running") : t("status.idle")), queuedCount > 0 && /* @__PURE__ */ import_react2.default.createElement("span", { className: "je-queued", title: t("status.queued") }, "\u23F3", queuedCount), /* @__PURE__ */ import_react2.default.createElement("span", { className: "je-spacer" }), st.current !== void 0 && /* @__PURE__ */ import_react2.default.createElement("span", { className: `je-watch ${st.watching ? "je-watch-on" : "je-watch-off"}`, title: st.watching ? t("watch.on") : t("watch.off") }, st.watching ? "\u29BF" : "\u25CC"), /* @__PURE__ */ import_react2.default.createElement(
    "button",
    {
      type: "button",
      className: `je-btn ${showList ? "je-btn-on" : ""}`,
      "aria-expanded": showList,
      onClick: () => {
        const next = !showList;
        setShowList(next);
        if (next) {
          setShowActions(false);
          if (st.files.length === 0) store.refreshList();
        }
      },
      title: t("list.title")
    },
    "\u2630"
  ), /* @__PURE__ */ import_react2.default.createElement(
    "button",
    {
      type: "button",
      className: `je-btn ${showActions ? "je-btn-on" : ""}`,
      "aria-expanded": showActions,
      onClick: () => {
        const next = !showActions;
        setShowActions(next);
        if (next) setShowList(false);
      },
      title: t("settings.title")
    },
    "\u2699"
  ), st.current !== void 0 && /* @__PURE__ */ import_react2.default.createElement("button", { type: "button", className: "je-btn", onClick: () => {
    recordAnchor();
    store.reload();
  }, title: t("doc.reload") }, "\u27F3")), notice !== void 0 && /* @__PURE__ */ import_react2.default.createElement("div", { className: "je-msg je-notice", role: "status" }, notice), showActions && /* @__PURE__ */ import_react2.default.createElement("div", { className: "je-listbox", role: "group", "aria-label": t("settings.title") }, /* @__PURE__ */ import_react2.default.createElement("div", { className: "je-listbox-head" }, /* @__PURE__ */ import_react2.default.createElement("span", null, t("settings.title")), /* @__PURE__ */ import_react2.default.createElement("span", { className: "je-spacer" }), /* @__PURE__ */ import_react2.default.createElement("button", { type: "button", className: "je-btn", onClick: () => setShowActions(false), "aria-label": t("list.close") }, "\u2715")), /* @__PURE__ */ import_react2.default.createElement("div", { className: "je-settings-row" }, /* @__PURE__ */ import_react2.default.createElement("span", { className: "je-hint" }, t("settings.replace")), /* @__PURE__ */ import_react2.default.createElement("span", { className: "je-spacer" }), /* @__PURE__ */ import_react2.default.createElement("button", { type: "button", className: `je-seg ${!replace ? "je-seg-on" : ""}`, onClick: () => toggleReplace(false) }, t("settings.off")), /* @__PURE__ */ import_react2.default.createElement("button", { type: "button", className: `je-seg ${replace ? "je-seg-on" : ""}`, onClick: () => toggleReplace(true) }, t("settings.on"))), /* @__PURE__ */ import_react2.default.createElement("div", { className: "je-note" }, t("settings.replaceHint")), /* @__PURE__ */ import_react2.default.createElement("div", { className: "je-settings-row" }, /* @__PURE__ */ import_react2.default.createElement("span", { className: "je-hint" }, t("settings.watch")), /* @__PURE__ */ import_react2.default.createElement("span", { className: "je-spacer" }), /* @__PURE__ */ import_react2.default.createElement("button", { type: "button", className: `je-seg ${watch ? "je-seg-on" : ""}`, onClick: () => toggleWatch(true) }, t("settings.on")), /* @__PURE__ */ import_react2.default.createElement("button", { type: "button", className: `je-seg ${!watch ? "je-seg-on" : ""}`, onClick: () => toggleWatch(false) }, t("settings.off"))), /* @__PURE__ */ import_react2.default.createElement("div", { className: "je-note" }, t("settings.watchHint")), /* @__PURE__ */ import_react2.default.createElement("div", { className: "je-settings-row" }, /* @__PURE__ */ import_react2.default.createElement("span", { className: "je-hint" }, t("action.editTitle"))), /* @__PURE__ */ import_react2.default.createElement("div", { className: "je-note" }, t("action.editHint")), customActions.map((a) => /* @__PURE__ */ import_react2.default.createElement("div", { key: a.id, className: "je-action-row" }, /* @__PURE__ */ import_react2.default.createElement(
    "input",
    {
      className: "je-input je-action-label",
      value: a.label,
      placeholder: t("action.labelPlaceholder"),
      onChange: (e) => {
        const next = customActions.map((x) => x.id === a.id ? { ...x, label: e.target.value } : x);
        setCustomActions(next);
        persistActions(next);
      }
    }
  ), /* @__PURE__ */ import_react2.default.createElement(
    "input",
    {
      className: "je-input je-action-instr",
      value: a.instruction,
      placeholder: t("action.instructionPlaceholder").replace("{action}", a.label || t("action.custom")),
      onChange: (e) => {
        const next = customActions.map((x) => x.id === a.id ? { ...x, instruction: e.target.value } : x);
        setCustomActions(next);
        persistActions(next);
      }
    }
  ), /* @__PURE__ */ import_react2.default.createElement(
    "button",
    {
      type: "button",
      className: "je-btn",
      title: t("action.remove"),
      onClick: () => {
        const next = customActions.filter((x) => x.id !== a.id);
        setCustomActions(next);
        persistActions(next);
      }
    },
    "\u2715"
  ))), /* @__PURE__ */ import_react2.default.createElement("div", null, /* @__PURE__ */ import_react2.default.createElement(
    "button",
    {
      type: "button",
      className: "je-btn2",
      onClick: () => {
        const next = [...customActions, { id: `c${Date.now().toString(36)}`, label: "", instruction: "" }];
        setCustomActions(next);
        persistActions(next);
      }
    },
    "+ ",
    t("action.add")
  )), /* @__PURE__ */ import_react2.default.createElement("div", { className: "je-settings-row" }, /* @__PURE__ */ import_react2.default.createElement("span", { className: "je-hint" }, t("settings.version")), /* @__PURE__ */ import_react2.default.createElement("span", { className: "je-spacer" }), /* @__PURE__ */ import_react2.default.createElement("span", { className: "je-note", title: t("settings.versionHint") }, "v", PLUGIN_VERSION))), showList && /* @__PURE__ */ import_react2.default.createElement("div", { className: "je-listbox", role: "navigation", "aria-label": t("list.title"), ref: listBoxRef }, /* @__PURE__ */ import_react2.default.createElement("div", { className: "je-listbox-head" }, /* @__PURE__ */ import_react2.default.createElement("span", null, t("list.title")), /* @__PURE__ */ import_react2.default.createElement(
    "button",
    {
      type: "button",
      className: "je-btn",
      onClick: () => store.refreshList(),
      title: t("list.refresh"),
      "aria-label": t("list.refresh")
    },
    "\u27F3"
  ), /* @__PURE__ */ import_react2.default.createElement(
    "input",
    {
      className: "je-search",
      type: "search",
      value: listQuery,
      placeholder: t("list.search"),
      "aria-label": t("list.search"),
      onChange: (e) => setListQuery(e.target.value)
    }
  ), listQuery.trim() !== "" && /* @__PURE__ */ import_react2.default.createElement("span", { className: "je-note" }, shownFiles.length, "/", st.files.length), st.listTruncated && /* @__PURE__ */ import_react2.default.createElement("span", { className: "je-note" }, "\xB7 ", t("list.truncated")), st.listErrors > 0 && /* @__PURE__ */ import_react2.default.createElement("span", { className: "je-note", title: (st.listErrorDetails ?? []).join("\n") }, "\xB7 ", t("list.partialErrors").replace("{n}", String(st.listErrors))), /* @__PURE__ */ import_react2.default.createElement("span", { className: "je-spacer" }), /* @__PURE__ */ import_react2.default.createElement("button", { type: "button", className: "je-btn", onClick: () => setShowList(false), "aria-label": t("list.close") }, "\u2715")), /* @__PURE__ */ import_react2.default.createElement("div", { className: "je-filterrow" }, /* @__PURE__ */ import_react2.default.createElement(
    "select",
    {
      className: "je-select",
      value: filters.kind,
      "aria-label": t("list.kind"),
      onChange: (e) => setKind(e.target.value)
    },
    /* @__PURE__ */ import_react2.default.createElement("option", { value: "all" }, t("list.kind.all")),
    /* @__PURE__ */ import_react2.default.createElement("option", { value: "md" }, t("list.kind.md")),
    /* @__PURE__ */ import_react2.default.createElement("option", { value: "txt" }, t("list.kind.txt"))
  ), /* @__PURE__ */ import_react2.default.createElement("span", { className: "je-chips" }, filters.include.map((term) => /* @__PURE__ */ import_react2.default.createElement("button", { key: term, type: "button", className: "je-chip", title: t("list.chipRemove"), onClick: () => removeFilterTerm("include", term) }, term, " \u2715"))), /* @__PURE__ */ import_react2.default.createElement(
    "input",
    {
      className: "je-search je-filterinput",
      type: "text",
      value: includeDraft,
      placeholder: t("list.includePlaceholder"),
      "aria-label": t("list.include"),
      onChange: (e) => setIncludeDraft(e.target.value),
      onKeyDown: (e) => {
        if (e.key === "Enter") {
          e.preventDefault();
          addFilterTerm("include", includeDraft);
        }
      }
    }
  ), /* @__PURE__ */ import_react2.default.createElement("span", { className: "je-chips" }, filters.exclude.map((term) => /* @__PURE__ */ import_react2.default.createElement("button", { key: term, type: "button", className: "je-chip je-chip-out", title: t("list.chipRemove"), onClick: () => removeFilterTerm("exclude", term) }, term, " \u2715"))), /* @__PURE__ */ import_react2.default.createElement(
    "input",
    {
      className: "je-search je-filterinput",
      type: "text",
      value: excludeDraft,
      placeholder: t("list.excludePlaceholder"),
      "aria-label": t("list.exclude"),
      onChange: (e) => setExcludeDraft(e.target.value),
      onKeyDown: (e) => {
        if (e.key === "Enter") {
          e.preventDefault();
          addFilterTerm("exclude", excludeDraft);
        }
      }
    }
  ), filtersActive && /* @__PURE__ */ import_react2.default.createElement("button", { type: "button", className: "je-btn", onClick: () => {
    setFilters(EMPTY_FILTERS);
    saveFilters(EMPTY_FILTERS);
  } }, t("list.clearFilters"))), st.listScanning && /* @__PURE__ */ import_react2.default.createElement("div", { className: "je-msg" }, st.files.length > 0 ? t("list.scanning").replace("{n}", String(st.listDirs)) : t("list.loading"), /* @__PURE__ */ import_react2.default.createElement(
    "div",
    {
      className: "je-progress",
      role: "progressbar",
      "aria-label": t("list.scanning").replace("{n}", String(st.listDirs)),
      "aria-valuemin": 0,
      "aria-valuemax": MAX_WALK_CALLS,
      "aria-valuenow": st.listDirs
    },
    /* @__PURE__ */ import_react2.default.createElement("span", { className: "je-progress-fill", style: { width: `${Math.max(3, Math.min(100, Math.round(st.listDirs / MAX_WALK_CALLS * 100)))}%` } })
  ), st.listCachedAt !== void 0 && /* @__PURE__ */ import_react2.default.createElement("span", { className: "je-note" }, t("list.cached")), /* @__PURE__ */ import_react2.default.createElement("button", { type: "button", className: "je-btn", onClick: () => store.cancelList() }, t("list.cancel"))), st.listStatus === "error" && /* @__PURE__ */ import_react2.default.createElement("div", { className: "je-msg" }, t("list.error"), /* @__PURE__ */ import_react2.default.createElement("button", { type: "button", className: "je-btn", onClick: () => store.retry() }, t("list.retry"))), st.listStatus === "ready" && st.files.length === 0 && /* @__PURE__ */ import_react2.default.createElement("div", { className: "je-msg" }, t("list.empty"), (st.listErrorDetails ?? []).length > 0 && /* @__PURE__ */ import_react2.default.createElement("div", { className: "je-note je-empty-detail" }, st.listErrorDetails.map((d) => /* @__PURE__ */ import_react2.default.createElement("div", { key: d }, d)), /* @__PURE__ */ import_react2.default.createElement("button", { type: "button", className: "je-btn", onClick: () => store.retry() }, t("list.retry")))), /* @__PURE__ */ import_react2.default.createElement("ul", { className: "je-files" }, (listQuery.trim() !== "" || filtersActive) && shownFiles.length === 0 && /* @__PURE__ */ import_react2.default.createElement("li", null, /* @__PURE__ */ import_react2.default.createElement("div", { className: "je-msg" }, t("list.searchEmpty"))), shownFiles.map((f) => /* @__PURE__ */ import_react2.default.createElement("li", { key: f.path }, /* @__PURE__ */ import_react2.default.createElement(
    "button",
    {
      type: "button",
      "data-je-file": f.path,
      className: `je-file ${st.current === f.path ? "je-file-on" : ""}`,
      onClick: () => {
        recordAnchor();
        store.open(f.path);
        setShowList(false);
      }
    },
    /* @__PURE__ */ import_react2.default.createElement("span", { className: "je-file-path" }, f.path),
    f.size !== void 0 && /* @__PURE__ */ import_react2.default.createElement("span", { className: "je-file-size" }, formatBytes(f.size))
  ))))), st.current !== void 0 && /* @__PURE__ */ import_react2.default.createElement("div", { className: "je-crumb", title: st.current }, /* @__PURE__ */ import_react2.default.createElement("span", { className: "je-crumb-path" }, st.current), st.doc !== void 0 && /* @__PURE__ */ import_react2.default.createElement("span", { className: "je-crumb-meta" }, st.doc.lines, " ", t("doc.lines"))), /* @__PURE__ */ import_react2.default.createElement("div", { className: "je-body", ref: bodyRef, onMouseUp }, st.docStatus === "none" && st.current === void 0 && /* @__PURE__ */ import_react2.default.createElement("div", { className: "je-msg" }, t("doc.notSelected"), /* @__PURE__ */ import_react2.default.createElement("button", { type: "button", className: "je-btn", onClick: () => setShowList(true) }, t("list.title"))), st.docStatus === "loading" && /* @__PURE__ */ import_react2.default.createElement("div", { className: "je-msg" }, t("doc.loading")), st.docStatus === "missing" && /* @__PURE__ */ import_react2.default.createElement("div", { className: "je-msg" }, t("doc.missing"), /* @__PURE__ */ import_react2.default.createElement("button", { type: "button", className: "je-btn", onClick: () => store.retry() }, t("doc.retryLoad")), /* @__PURE__ */ import_react2.default.createElement("button", { type: "button", className: "je-btn", onClick: () => setShowList(true) }, t("list.title"))), st.docError !== void 0 && st.docStatus === "ready" && /* @__PURE__ */ import_react2.default.createElement("div", { className: "je-note" }, st.docError), st.docRefreshError !== void 0 && st.docStatus === "ready" && /* @__PURE__ */ import_react2.default.createElement("div", { className: "je-msg je-notice", role: "status" }, st.docRefreshError, /* @__PURE__ */ import_react2.default.createElement("button", { type: "button", className: "je-btn", onClick: () => {
    recordAnchor();
    store.reload();
  } }, t("doc.reload"))), st.docStatus === "ready" && /* @__PURE__ */ import_react2.default.createElement("article", { className: "je-doc" }, st.frontmatter !== void 0 && st.frontmatter.trim() !== "" && /* @__PURE__ */ import_react2.default.createElement("details", { className: "je-fm" }, /* @__PURE__ */ import_react2.default.createElement("summary", null, t("doc.frontmatter")), /* @__PURE__ */ import_react2.default.createElement("pre", null, st.frontmatter)), docEl, st.doc?.truncated === true && /* @__PURE__ */ import_react2.default.createElement("div", { className: "je-note" }, t("doc.truncated")))), st.refreshedAt !== void 0 && now - st.refreshedAt < toastTtl && /* @__PURE__ */ import_react2.default.createElement("div", { className: "je-toast", role: "status" }, t("status.updated"), st.changedRanges.length > 0 && /* @__PURE__ */ import_react2.default.createElement("button", { type: "button", className: "je-btn", onClick: jumpToFirstChange }, t("status.viewChanges"))), selMenu !== void 0 && /* @__PURE__ */ import_react2.default.createElement("div", { className: "je-selbar", ref: selbarRef, style: { left: selMenu.x, top: selMenu.y }, role: "toolbar" }, [...REVIEW_ACTIONS, ...customActions.filter((a) => a.label.trim() !== "" && a.instruction.trim() !== "").map((a) => ({ id: a.id, labelKey: "", label: a.label, instruction: a.instruction }))].map((a) => /* @__PURE__ */ import_react2.default.createElement("button", { key: a.id, type: "button", className: "je-selbtn", onMouseDown: (e) => e.preventDefault(), onClick: () => openDialog(a) }, a.label ?? t(a.labelKey)))), dialog !== void 0 && /* @__PURE__ */ import_react2.default.createElement("div", { className: "je-backdrop", onMouseDown: (e) => {
    if (e.target === e.currentTarget) {
      setDialog(void 0);
      window.getSelection()?.removeAllRanges();
    }
  } }, /* @__PURE__ */ import_react2.default.createElement("div", { className: "je-dialog", ref: dialogRef, role: "dialog", "aria-modal": "true", "aria-label": t("dialog.title") }, /* @__PURE__ */ import_react2.default.createElement("div", { className: "je-dialog-head" }, t("dialog.title").replace("{action}", dialog.action.label ?? t(dialog.action.labelKey))), /* @__PURE__ */ import_react2.default.createElement("div", { className: "je-dialog-meta" }, st.current, dialog.bounds.startLine !== void 0 ? ` \xB7 ${t("prompt.lines")} ${dialog.bounds.startLine}${dialog.bounds.endLine !== void 0 && dialog.bounds.endLine !== dialog.bounds.startLine ? `\u2013${dialog.bounds.endLine}` : ""}` : "", dialog.fromSource ? ` \xB7 ${t("dialog.sourceQuote")}` : ` \xB7 ${t("dialog.pickedQuote")}`), /* @__PURE__ */ import_react2.default.createElement("div", { className: "je-dquote" }, dialog.quote.length > 600 ? `${dialog.quote.slice(0, 600)}\u2026` : dialog.quote), /* @__PURE__ */ import_react2.default.createElement(
    "textarea",
    {
      className: "je-input",
      autoFocus: true,
      rows: 4,
      placeholder: t("dialog.descriptionPlaceholder"),
      value: dialog.description,
      onChange: (e) => {
        escArmed.current = false;
        setDialog((d) => d === void 0 ? d : { ...d, description: e.target.value, error: void 0 });
      },
      onKeyDown: (e) => {
        if (e.key === "Enter" && (e.ctrlKey || e.metaKey) && !dialog.sending) void send();
      }
    }
  ), dialog.error !== void 0 && /* @__PURE__ */ import_react2.default.createElement("div", { className: "je-error" }, dialog.error), /* @__PURE__ */ import_react2.default.createElement("div", { className: "je-mode" }, /* @__PURE__ */ import_react2.default.createElement("span", { className: "je-hint" }, t("dialog.mode")), /* @__PURE__ */ import_react2.default.createElement("button", { type: "button", className: `je-seg ${sendMode === "queue" ? "je-seg-on" : ""}`, onClick: () => {
    setSendMode("queue");
    storeMode("queue");
  } }, t("mode.queue")), /* @__PURE__ */ import_react2.default.createElement("button", { type: "button", className: `je-seg ${sendMode === "steer" ? "je-seg-on" : ""}`, disabled: !running, title: running ? t("mode.steerHint") : t("mode.steerIdle"), onClick: () => {
    setSendMode("steer");
    storeMode("steer");
  } }, t("mode.steer")), sendMode === "steer" && !running && /* @__PURE__ */ import_react2.default.createElement("span", { className: "je-note" }, t("mode.steerIdle"))), /* @__PURE__ */ import_react2.default.createElement("div", { className: "je-settings-row" }, /* @__PURE__ */ import_react2.default.createElement("span", { className: "je-hint", title: t("scope.hint") }, t("scope.label")), /* @__PURE__ */ import_react2.default.createElement("span", { className: "je-spacer" }), EDIT_SCOPES.map((s) => /* @__PURE__ */ import_react2.default.createElement(
    "button",
    {
      key: s,
      type: "button",
      className: `je-seg ${dialog.scope === s ? "je-seg-on" : ""}`,
      title: t(`scope.line.${s}`),
      "aria-pressed": dialog.scope === s,
      onClick: () => {
        setDialog({ ...dialog, scope: s });
        setScope(s);
        storeScope(s);
      }
    },
    t(`scope.${s}`)
  ))), /* @__PURE__ */ import_react2.default.createElement("div", { className: "je-dialog-actions" }, /* @__PURE__ */ import_react2.default.createElement("span", { className: "je-hint" }, t("dialog.hint")), /* @__PURE__ */ import_react2.default.createElement("button", { type: "button", className: "je-btn2", onClick: () => {
    setDialog(void 0);
    window.getSelection()?.removeAllRanges();
  } }, t("dialog.cancel")), /* @__PURE__ */ import_react2.default.createElement("button", { type: "button", className: "je-btn2 je-btn2-primary", disabled: dialog.sending, onClick: () => void send() }, dialog.sending ? t("dialog.sending") : t("dialog.send"))))));
}
function formatBytes(bytes) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / 1024 / 1024).toFixed(1)} MB`;
}
function imageMime(path) {
  const ext = path.slice(path.lastIndexOf(".") + 1).toLowerCase();
  switch (ext) {
    case "png":
      return "image/png";
    case "jpg":
    case "jpeg":
      return "image/jpeg";
    case "gif":
      return "image/gif";
    case "webp":
      return "image/webp";
    case "bmp":
      return "image/bmp";
    case "svg":
      return "image/svg+xml";
    case "avif":
      return "image/avif";
    default:
      return void 0;
  }
}
var PanelBoundary = class extends import_react2.default.Component {
  state = {};
  static getDerivedStateFromError(error) {
    return { error };
  }
  render() {
    const e = this.state.error;
    if (e === void 0) return this.props.children ?? null;
    return /* @__PURE__ */ import_react2.default.createElement("div", { className: "je-crash" }, /* @__PURE__ */ import_react2.default.createElement("div", null, this.props.t("panel.error")), /* @__PURE__ */ import_react2.default.createElement("pre", null, String(e.message ?? e), (e.stack ?? "").split("\n").slice(1, 4).join("\n")));
  }
};

// package/src/client/review-card.tsx
var import_react3 = __toESM(require("react"), 1);
function ReviewRequestCard({ block, openFile, openReview, t }) {
  const args = block?.args ?? {};
  const text = (key) => {
    try {
      const value = args.text?.(key);
      return typeof value === "string" ? value.trim() : "";
    } catch {
      return "";
    }
  };
  const line = (key) => {
    try {
      const value = args.number?.(key);
      if (typeof value === "number" && Number.isInteger(value) && value >= 1) return value;
    } catch {
    }
    const parsed = Number(text(key));
    return Number.isInteger(parsed) && parsed >= 1 ? parsed : void 0;
  };
  const file = text("file");
  const action = text("action") || t?.("card.defaultAction") || "\u5BA1\u9605";
  const note = text("note");
  const quote = text("quote");
  const start = line("startLine");
  const end = line("endLine");
  const range = start === void 0 ? "" : `#${start}${end !== void 0 && end !== start ? `\u2013${end}` : ""}`;
  return /* @__PURE__ */ import_react3.default.createElement("div", { className: "je-reviewcard" }, /* @__PURE__ */ import_react3.default.createElement("style", null, panel_default), /* @__PURE__ */ import_react3.default.createElement("div", { className: "je-reviewcard-head" }, /* @__PURE__ */ import_react3.default.createElement("span", { className: "je-reviewcard-tag" }, t?.("card.title") ?? "\u7A3F\u4EF6\u5BA1\u9605"), /* @__PURE__ */ import_react3.default.createElement("span", { className: "je-reviewcard-action" }, action), file !== "" && /* @__PURE__ */ import_react3.default.createElement(
    "button",
    {
      type: "button",
      className: "je-reviewcard-file",
      title: t?.("card.open") ?? "\u6253\u5F00\u7A3F\u4EF6",
      onClick: () => {
        const line2 = start === void 0 ? void 0 : start;
        if (openReview !== void 0 && openReview({ file, line: line2 })) return;
        try {
          openFile?.(file, line2 === void 0 ? void 0 : { line: line2 });
        } catch {
        }
      }
    },
    file,
    range !== "" ? ` ${range}` : ""
  )), note !== "" && /* @__PURE__ */ import_react3.default.createElement("p", { className: "je-reviewcard-note" }, note), quote !== "" && /* @__PURE__ */ import_react3.default.createElement("blockquote", { className: "je-reviewcard-quote" }, quote));
}

// package/src/client/review-jump.tsx
var import_react4 = require("react");

// package/src/client/jump.ts
var panelOpener;
function setReviewOpener(opener) {
  panelOpener = opener;
}
function jumpToReview(target) {
  if (panelOpener === void 0) return false;
  try {
    return panelOpener(target) === true;
  } catch {
    return false;
  }
}

// package/src/client/review-jump.tsx
function ReviewJumpChip({ node, raw }) {
  const data = node?.data ?? {};
  const file = typeof data.file === "string" ? data.file : void 0;
  const canJump = file !== void 0;
  const hint = file === void 0 ? "" : `${file}${data.line !== void 0 ? ` #${data.line}${data.end !== void 0 && data.end !== data.line ? `\u2013${data.end}` : ""}` : ""}`;
  return (0, import_react4.createElement)(
    "button",
    {
      type: "button",
      className: "je-jumpchip",
      title: hint || void 0,
      disabled: !canJump,
      // DSH Go's phone layout forces 44x44 touch targets on controls inside the
      // conversation slot, which would break this inline chip's flow. Opt the
      // subtree out of that adaptation; the chip keeps its authored geometry.
      "data-dsh-adapt": "off",
      onClick: () => {
        if (file !== void 0) jumpToReview({ file, line: data.line, end: data.end });
      }
    },
    raw ?? hint
  );
}

// package/src/client/plugin-settings.tsx
var import_react5 = __toESM(require("react"), 1);
var ROW = { display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" };
var BUTTON = {
  padding: "2px 10px",
  fontSize: 12,
  color: "inherit",
  background: "transparent",
  border: "1px solid var(--dsw-alias-border-color, rgba(255, 255, 255, 0.2))",
  borderRadius: 999,
  cursor: "pointer"
};
var BUTTON_ON = {
  ...BUTTON,
  background: "var(--dsw-alias-primary-bg-color, #247bbf)",
  color: "#fff",
  boxShadow: "inset 0 0 0 1px var(--dsw-alias-primary-bg-color, #247bbf)"
};
var HINT = { fontSize: 12, opacity: 0.7, lineHeight: 1.5 };
function PluginSettings({ t, view }) {
  const [replace, setReplace] = (0, import_react5.useState)(getReplacePreview);
  (0, import_react5.useEffect)(() => subscribeReplace(() => setReplace(getReplacePreview())), []);
  if (view === "summary") {
    return /* @__PURE__ */ import_react5.default.createElement("span", { style: HINT }, `${t("settings.replace")}: ${replace ? t("settings.on") : t("settings.off")}`);
  }
  return /* @__PURE__ */ import_react5.default.createElement("div", { style: { display: "grid", gap: 6 } }, /* @__PURE__ */ import_react5.default.createElement("div", { style: ROW }, /* @__PURE__ */ import_react5.default.createElement("span", null, t("settings.replace")), /* @__PURE__ */ import_react5.default.createElement("button", { type: "button", style: replace ? BUTTON : BUTTON_ON, onClick: () => setReplacePreview(false) }, t("settings.off")), /* @__PURE__ */ import_react5.default.createElement("button", { type: "button", style: replace ? BUTTON_ON : BUTTON, onClick: () => setReplacePreview(true) }, t("settings.on"))), /* @__PURE__ */ import_react5.default.createElement("div", { style: HINT }, t("settings.replaceHint")));
}

// package/src/client/index.ts
var PACKAGE_ID = "@zhongjie-cai/just-edit-review";
var ROW_ID = "just-edit-review";
var REVIEW_ID = PACKAGE_ID;
var REVIEW_KIND = "just-edit-review";
var REVIEW_TEXT_KEY = "just-edit-review";
var inject = ["slots", "locale", "uiConversation", "sidebarRight", "sidebarRightTabs", "contextMenus", "sessions", "remote", "remote.workspaceFiles"];
function apply(ctx) {
  ctx.effect(() => ctx.locale.register(NS, { zh, en }), "just-edit-review: dictionaries");
  const t = ctx.locale.bind(NS);
  loadReplacePreview();
  loadWatchEnabled();
  ctx.effect(() => {
    if (typeof document === "undefined") return;
    const onClick = (event) => {
      if (event.shiftKey) noteShiftClick();
    };
    document.addEventListener("click", onClick, true);
    return () => document.removeEventListener("click", onClick, true);
  }, "just-edit-review: shift-click tracker");
  let sidebarRight;
  try {
    sidebarRight = ctx.sidebarRight;
  } catch {
    sidebarRight = void 0;
  }
  const deps = {
    remote: ctx.remote.workspaceFiles,
    sessions: ctx.sessions,
    // In-manuscript links to non-manuscript files (images, code, PDFs) hand
    // their resource address to the Sidebar; the claim bands decide the tab.
    openResource: typeof sidebarRight?.openResource === "function" ? (address) => {
      try {
        sidebarRight.openResource(address);
      } catch {
      }
    } : void 0
  };
  const Panel = (props) => (0, import_react6.createElement)(
    PanelBoundary,
    { t },
    (0, import_react6.createElement)(ReviewPanel, { ...props, deps })
  );
  let openReviewTab;
  if (typeof sidebarRight?.openTab === "function") {
    openReviewTab = (params) => {
      try {
        sidebarRight.openTab(REVIEW_KIND, { params });
        return true;
      } catch {
        return false;
      }
    };
  }
  setReviewOpener(openReviewTab);
  ctx.effect(() => {
    let contextMenus;
    try {
      contextMenus = ctx.contextMenus;
    } catch {
      return;
    }
    if (typeof contextMenus?.register !== "function") return;
    return contextMenus.register({
      id: "just-edit-review",
      target: "file",
      order: 60,
      resolve: (target) => {
        if (typeof target?.path !== "string" || !isManuscriptPath(target.path)) return [];
        return [{
          id: "just-edit-review.open",
          label: t("menu.open"),
          run: () => {
            const host = typeof target.hostId === "string" && target.hostId !== "" ? target.hostId : void 0;
            const workspace = sessionWorkspace(ctx.sessions, target.sessionId);
            const file = host !== void 0 && host !== workspace?.hostId ? target.path : relativizePath(workspace?.root, target.path);
            openReviewTab?.({ file, line: typeof target.line === "number" ? target.line : void 0, hostId: host });
          }
        }];
      }
    });
  });
  ctx.effect(() => ctx.sidebarRightTabs.register({
    id: REVIEW_ID,
    kind: REVIEW_KIND,
    priority: "extension",
    // Claim workspace-file resources so the ordinary file links the agent
    // writes (and the ones in the file tree / diffs) open in the review panel
    // instead of the built-in document preview. That preview registers at the
    // `fallback` band, so an `extension` claiming the same address wins — this
    // is the designed override point. `canOpen` narrows the takeover to
    // manuscripts (`.md`/`.markdown`/`.txt`); every other file type drops back
    // to the preview untouched.
    patterns: ["dsh-resource://file/[\\s\\S]+"],
    canOpen: (address) => {
      const file = parseFileResource(address);
      if (file === void 0 || !isManuscriptPath(file.path)) return false;
      return getReplacePreview() === true || shiftClickActive();
    },
    // The tab-chip title. We intentionally do NOT override the
    // `sidebar.right.pane.tab.title` seat: that seat injects `useTabInfo`/`tab`
    // but not `t`, and an overriding component that assumed `t` rendered an
    // empty chip. Left unregistered, the framework falls back to this thunk —
    // a file resource names its own file, the guide page stays "just-edit".
    title: (address) => {
      const file = parseFileResource(address);
      return file !== void 0 ? basenameOfPath(file.path) : "just-edit";
    },
    guide: [{
      id: "manuscripts",
      order: 450,
      title: () => t("guide.title"),
      description: () => t("guide.description")
    }]
  }), "just-edit-review: tab type");
  ctx.effect(() => ctx.slots.inject("sidebar.right.pane.tab", () => ctx.slots.register({
    name: "sidebar.right.pane.tab",
    key: REVIEW_ID,
    locale: NS
  }, Panel)), "just-edit-review: body");
  ctx.effect(() => ctx.slots.inject("tool.call.toolview", () => ctx.slots.register({
    name: "tool.call.toolview",
    key: "review_request",
    locale: NS
  }, (props) => (0, import_react6.createElement)(ReviewRequestCard, { ...props, openReview: openReviewTab }))), "just-edit-review: review card");
  ctx.effect(() => {
    try {
      return ctx.slots.inject("plugins.row.config", () => ctx.slots.register({
        // Keyed `<package name>#<row id>`, exactly as the bundle's patch declares.
        name: "plugins.row.config",
        key: `${PACKAGE_ID}#${ROW_ID}`
      }, (props) => (0, import_react6.createElement)(PluginSettings, { t, view: props?.view ?? "page" })));
    } catch {
      return void 0;
    }
  }, "just-edit-review: plugin settings");
  ctx.effect(() => {
    const marker = `\u3010${t("prompt.tag")} \xB7 `;
    const rule = {
      id: REVIEW_TEXT_KEY,
      order: 50,
      match: (text, from) => {
        if (!text.startsWith(marker, from)) return void 0;
        const lineEnd = text.indexOf("\n", from);
        const stop = lineEnd === -1 ? text.length : lineEnd;
        const line = text.slice(from, stop);
        const colon = line.indexOf("\uFF1A");
        if (colon === -1) return void 0;
        const after = line.slice(colon + 1);
        const openParen = after.indexOf("\uFF08");
        const file = (openParen === -1 ? after : after.slice(0, openParen)).trim();
        if (file.length === 0) return void 0;
        let line1;
        let line2;
        if (openParen !== -1) {
          const nums = after.slice(openParen).match(/\d+/g);
          if (nums !== null && nums.length > 0) {
            line1 = Number.parseInt(nums[0], 10);
            if (nums.length > 1) line2 = Number.parseInt(nums[1], 10);
          }
        }
        return { id: REVIEW_TEXT_KEY, start: from, end: stop, data: { file, line: line1, end: line2 } };
      }
    };
    const registry = ctx.uiConversation?.userText;
    if (typeof registry?.register !== "function") return;
    return registry.register(rule);
  }, "just-edit-review: user-text rule");
  ctx.effect(() => ctx.slots.inject("conversation.user.text.node", () => ctx.slots.register({
    name: "conversation.user.text.node",
    key: REVIEW_TEXT_KEY,
    locale: NS
  }, ReviewJumpChip)), "just-edit-review: in-message jump chip");
}

    return module.exports;
  },
});

