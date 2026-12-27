window.__ModuleLoader__.load({
  id: 'dsh-composer-studio',
  factory(require) {
    const React = require('react')
    const h = React.createElement
    const { useCallback, useEffect, useLayoutEffect, useRef, useState, useSyncExternalStore } = React

    const NS = 'composer-studio'
    const MAX_PRESETS = 100
    const MAX_TITLE = 80
    const MAX_BODY = 12000
    const STORAGE_SEND_MODE = 'dsh.composer-studio.send-mode.v1'
    const STORAGE_PRESETS = 'dsh.composer-studio.presets.v1'
    const DRAFT_BACKUP_PREFIX = 'dsh.composer-studio.draft.v1.'
    const DRAFT_FROZEN_PHASES = ['adjudicating', 'submitting', 'sending']
    const SELECTION_MENU_TARGET = 'composer-studio.selection'
    const selectionMenuRuntimes = new Map()
    const promptInbox = { read: null }
    const PROMPT_EXPORT_FORMAT = 'dsh-composer-studio.prompts'
    const PROMPT_EXPORT_VERSION = 1
    const PROMPT_IMPORT_MAX_BYTES = 8 * 1024 * 1024
    const COMPOSER_HEIGHT_KEY = 'dsh.composer-studio.composer-height.v1'
    const COMPOSER_HEIGHT_MIN = 36
    const COMPOSER_HEIGHT_MAX = 720
    const PROMPT_INBOX_PATH = '.composer-studio/prompts-inbox.json'
    const PROMPT_INBOX_SEEN_KEY = 'dsh.composer-studio.prompt-inbox-seen.v1'

    const INLINE_ACTIONS = ['bold', 'italic', 'strike', 'inlineCode']
    const HEADING_LEVELS = [1, 2, 3, 4, 5, 6]
    const HEADING_ACTIONS = HEADING_LEVELS.map(level => 'heading' + level)
    const BLOCK_ACTIONS = [...HEADING_ACTIONS, 'quote', 'bullet', 'ordered', 'codeBlock', 'heading']
    const BLOCK_BUTTONS = ['heading', 'quote', 'bullet', 'ordered', 'xmlTag', 'codeBlock']
    const FORMAT_ACTIONS = [...INLINE_ACTIONS, ...BLOCK_ACTIONS]
    const BLOCK_REASONS = {
      selection: 'status.selection',
      empty: 'status.empty',
      blocked: 'status.blocked',
      singleLine: 'status.singleLine',
      noop: 'status.noop',
      nothing: 'status.nothing',
    }
    const XML_TAG_REASONS = {
      tagRequired: 'status.tagRequired',
      tagInvalid: 'status.tagInvalid',
      selection: 'status.selection',
      empty: 'status.empty',
      blocked: 'status.blocked',
      stale: 'status.stale',
    }

    const STRINGS = {
      zh: {
        'toolbar.aria': '输入框编辑工具',
        'action.format': '格式',
        'action.formatAria': '打开 Markdown 格式工具',
        'action.prompts': '提示词',
        'action.promptsAria': '打开提示词库',
        'panel.formatTitle': 'Markdown 格式',
        'panel.promptsTitle': '提示词库',
        'panel.close': '关闭',
        'panel.formatHint': '先选中文字，再点击格式。标题可选 1–6 级；列表和引用也可以直接作用于当前行。',
        'group.inline': '行内格式',
        'group.blocks': '段落',
        'fmt.bold': '粗体',
        'fmt.bold.aria': '粗体',
        'fmt.italic': '斜体',
        'fmt.italic.aria': '斜体',
        'fmt.strike': '删除线',
        'fmt.strike.aria': '删除线',
        'fmt.inlineCode': '代码',
        'fmt.inlineCode.aria': '行内代码',
        'fmt.heading': '标题',
        'fmt.heading1': '一级标题',
        'fmt.heading1.aria': '一级标题',
        'fmt.heading2': '二级标题',
        'fmt.heading2.aria': '二级标题',
        'fmt.heading3': '三级标题',
        'fmt.heading3.aria': '三级标题',
        'fmt.heading4': '四级标题',
        'fmt.heading4.aria': '四级标题',
        'fmt.heading5': '五级标题',
        'fmt.heading5.aria': '五级标题',
        'fmt.heading6': '六级标题',
        'fmt.heading6.aria': '六级标题',
        'heading.levelLabel': '选择标题级别',
        'heading.chooseAria': '选择标题级别',
        'heading.toggleHint': '再次选择当前级别可取消标题',
        'fmt.quote': '引用',
        'fmt.quote.aria': '引用',
        'fmt.bullet': '无序列表',
        'fmt.bullet.aria': '无序列表',
        'fmt.ordered': '有序列表',
        'fmt.ordered.aria': '有序列表',
        'fmt.xmlTag': 'XML 标签',
        'fmt.xmlTag.aria': '用 XML 标签包裹',
        'fmt.codeBlock': '代码块',
        'fmt.codeBlock.aria': '代码块',
        'xml.title': 'XML 标签',
        'xml.hint': '用一对 XML/HTML 标签包裹选中的文字，例如 <mark>重点</mark>。再次应用相同标签会取消。',
        'xml.nameLabel': '标签名',
        'xml.namePlaceholder': '例如 mark、note、details',
        'xml.nameHint': '只填标签名，不需要输入尖括号。',
        'xml.back': '返回格式',
        'xml.apply': '应用标签',
        'fmt.tooltipWithShortcut': '{format}（{shortcut}）',
        'status.applied': '已应用：{format}',
        'status.removed': '已取消：{format}',
        'status.selection': '先选中要格式化的文字',
        'status.empty': '选中的内容里没有可格式化的文字',
        'status.blocked': '选区包含引用或特殊内容，无法安全格式化',
        'status.quoteUnavailable': '草稿里包含引用块，暂时无法格式化；请先移除引用块。',
        'status.singleLine': '行内代码只能用于单行文字',
        'status.noop': '当前内容不需要更改',
        'status.nothing': '当前没有可格式化的内容',
        'status.stale': '草稿刚刚发生变化，请再试一次',
        'status.busy': '输入框正在处理上一条内容，请稍候再试',
        'status.xmlApplied': '已添加 XML 标签：<{tag}>',
        'status.xmlRemoved': '已移除 XML 标签：<{tag}>',
        'status.tagRequired': '请输入标签名，例如 mark 或 note',
        'status.tagInvalid': '标签名只能包含字母、数字以及 _ . : -，并以字母或下划线开头',
        'send.label': 'Enter 键',
        'send.newline': '换行',
        'send.send': '发送',
        'send.newlineAria': '按 Enter 换行',
        'send.sendAria': '按 Enter 发送',
        'send.shortcutNote': 'Ctrl/⌘+Enter 始终发送',
        'hint.newline': 'Enter 换行 · Ctrl/⌘+Enter 发送',
        'hint.send': 'Enter 或 Ctrl/⌘+Enter 发送 · Shift+Enter 换行',
        'hint.settings': '可在「格式」中更改 Enter 键行为',
        'resize.label': '调整输入框高度',
        'resize.help': '拖动调整输入框高度；双击恢复默认，方向键可微调',
        'resize.auto': '自动高度',
        'draft.label': '本机草稿备份',
        'draft.unavailableShort': '草稿未自动保存',
        'draft.unavailableHelp': '此浏览器无法保存草稿备份。切换会话前请先复制文字。',
        'draft.restore': '恢复本机备份',
        'draft.conflictHelp': '本机草稿备份与当前输入框内容不同。恢复会替换当前未发送的文字。',
        'draft.dismiss': '忽略',
        'draft.dismissHelp': '忽略这份备份，以当前输入框的文字为准。',
        'draft.confirmReplace': '覆盖当前文字？',
        'draft.confirmRestore': '确认覆盖',
        'context.xmlTag': 'XML 标签…',
        'context.paragraphs': '段落格式',
        'context.headings': '标题级别',
        'context.fullPanel': '打开完整格式面板…',
        'context.failure': '格式化失败，请重新选择文字后再试',
        'context.copy': '复制',
        'context.cut': '剪切',
        'context.paste': '粘贴',
        'context.copied': '已复制',
        'context.cutDone': '已剪切',
        'context.pasted': '已粘贴',
        'context.copyFailed': '无法写入剪贴板',
        'context.cutFailed': '剪切失败，请重新选择文字后再试',
        'context.pasteFailed': '无法读取剪贴板，或草稿已发生变化',
        'prompt.new': '新建',
        'prompt.newAria': '新建提示词',
        'prompt.searchPlaceholder': '搜索提示词…',
        'prompt.searchAria': '搜索提示词',
        'prompt.insertAria': '插入提示词：{title}',
        'prompt.insertHint': '点击提示词即可插入到光标位置',
        'prompt.empty': '还没有提示词，新建一条常用话术吧。',
        'prompt.noMatch': '没有匹配的提示词',
        'prompt.footer': '词库保存在此浏览器中',
        'prompt.export': '导出',
        'prompt.import': '导入',
        'prompt.exportAria': '导出提示词库为 JSON 文件',
        'prompt.importAria': '从 JSON 文件导入提示词',
        'prompt.exportHelp': '把整个提示词库导出为一个 JSON 文件，方便迁移或分享。',
        'prompt.importHelp': '从导出的 JSON 文件导入提示词；重复的会跳过，不会覆盖现有内容。',
        'prompt.exported': '已导出 {count} 条提示词',
        'prompt.exportEmpty': '没有可导出的提示词',
        'prompt.exportFailed': '导出失败：当前环境无法创建下载文件',
        'prompt.imported': '已导入 {count} 条提示词',
        'prompt.importedSkipped': '已导入 {count} 条提示词，跳过 {skipped} 条（重复或达到数量上限）',
        'prompt.importNoNew': '没有导入新提示词（跳过 {skipped} 条重复项或超出上限的项）',
        'prompt.importInvalid': '导入失败：这个文件不是有效的提示词导出文件',
        'prompt.importEmpty': '导入失败：文件里没有可导入的提示词',
        'prompt.importTooLarge': '导入失败：文件过大（最大 8 MB）',
        'prompt.importReadFailed': '导入失败：无法读取文件',
        'prompt.inboxAdded': 'DSH 已添加 {count} 条提示词',
        'prompt.importedUnsaved': '已加入 {count} 条提示词，但未能保存到此浏览器；请释放存储空间后重试',
        'prompt.inboxFailed': '无法读取 DSH 提示词收纳文件，未能同步',
        'prompt.inboxInvalid': 'DSH 提示词收纳文件格式无效，未能同步',
        'prompt.inboxUnsaved': '未能保存 DSH 添加的提示词（{count} 条）。请释放浏览器存储空间后重新打开面板。',
        'prompt.inboxFull': '提示词库已满（最多 {max} 条），{skipped} 条来自 DSH 的提示词未加入',
        'prompt.inboxAddedSkipped': 'DSH 已添加 {count} 条提示词；提示词库已满，{skipped} 条未加入',
        'prompt.skillHint': '想把本次好用的方法存成模板？对 DSH 说「提示词总结」，生成的提示词会加入本词库（打开面板时自动同步）。',
        'prompt.newTitle': '新建提示词',
        'prompt.editTitle': '编辑提示词',
        'prompt.back': '返回提示词库',
        'prompt.nameLabel': '名称',
        'prompt.namePlaceholder': '例如：润色周报',
        'prompt.bodyLabel': '提示词内容',
        'prompt.bodyPlaceholder': '输入要插入到输入框的内容…',
        'prompt.save': '保存',
        'prompt.cancel': '取消',
        'prompt.edit': '编辑',
        'prompt.editAria': '编辑提示词：{title}',
        'prompt.delete': '删除',
        'prompt.deleteAria': '删除提示词：{title}',
        'prompt.nameRequired': '请填写提示词名称',
        'prompt.bodyRequired': '请填写提示词内容',
        'prompt.limit': '最多可以保存 {max} 条提示词',
        'prompt.saveFailed': '提示词已更新，但无法保存到此浏览器；本次修改只在当前页面有效。',
        'prompt.stale': '草稿刚刚发生变化，未能插入，请再试一次',
        'prompt.deleteConfirm': '确定删除“{title}”吗？此操作无法撤销。',
        'prompt.unsaved': '有未保存的修改。请先保存，或点击“取消”放弃修改。',
        'prompt.confirmDelete': '确认删除',
        'prompt.keep': '保留',
        'prompt.saved': '已保存',
        'prompt.deleted': '已删除',
        'storage.sendUnavailable': '当前环境无法保存 Enter 键设置，本次修改只在当前页面有效。',
        'storage.presetsUnavailable': '当前环境无法保存提示词，本次修改只在当前页面有效。',
        'default.polish.title': '润色文本',
        'default.polish.body': '请润色下面这段文字，使表达更清晰自然，保留原意，并简要说明主要修改：\n\n',
        'default.summarize.title': '总结要点',
        'default.summarize.body': '请把下面的内容总结为不超过 5 条的要点，并写出关键结论：\n\n',
        'default.explain.title': '通俗解释',
        'default.explain.body': '请用通俗易懂的语言解释下面的概念，并给出一个具体例子：\n\n',
        'default.review.title': '代码审查',
        'default.review.body': '请审查下面的代码，优先指出正确性、安全性和可维护性问题，并给出具体的修改建议：\n\n',
        'default.translate.title': '翻译成英文',
        'default.translate.body': '请把下面的中文翻译为自然、专业的英文，并保留原有格式：\n\n',
        'default.plan.title': '拆解任务',
        'default.plan.body': '请把下面的目标拆解为可执行的步骤，说明每一步的产出和验证方式：\n\n',
      },
      en: {
        'toolbar.aria': 'Composer editing tools',
        'action.format': 'Format',
        'action.formatAria': 'Open Markdown formatting tools',
        'action.prompts': 'Prompts',
        'action.promptsAria': 'Open prompt library',
        'panel.formatTitle': 'Markdown formatting',
        'panel.promptsTitle': 'Prompt library',
        'panel.close': 'Close',
        'panel.formatHint': 'Select text, then choose a format. Headings offer levels 1–6; lists and quotes also work on the current line.',
        'group.inline': 'Inline',
        'group.blocks': 'Blocks',
        'fmt.bold': 'Bold',
        'fmt.bold.aria': 'Bold',
        'fmt.italic': 'Italic',
        'fmt.italic.aria': 'Italic',
        'fmt.strike': 'Strike',
        'fmt.strike.aria': 'Strikethrough',
        'fmt.inlineCode': 'Code',
        'fmt.inlineCode.aria': 'Inline code',
        'fmt.heading': 'Heading',
        'fmt.heading1': 'Heading 1',
        'fmt.heading1.aria': 'Heading level 1',
        'fmt.heading2': 'Heading 2',
        'fmt.heading2.aria': 'Heading level 2',
        'fmt.heading3': 'Heading 3',
        'fmt.heading3.aria': 'Heading level 3',
        'fmt.heading4': 'Heading 4',
        'fmt.heading4.aria': 'Heading level 4',
        'fmt.heading5': 'Heading 5',
        'fmt.heading5.aria': 'Heading level 5',
        'fmt.heading6': 'Heading 6',
        'fmt.heading6.aria': 'Heading level 6',
        'heading.levelLabel': 'Choose a heading level',
        'heading.chooseAria': 'Choose a heading level',
        'heading.toggleHint': 'Choose the active level again to remove the heading',
        'fmt.quote': 'Quote',
        'fmt.quote.aria': 'Block quote',
        'fmt.bullet': 'Bulleted list',
        'fmt.bullet.aria': 'Bulleted list',
        'fmt.ordered': 'Numbered list',
        'fmt.ordered.aria': 'Numbered list',
        'fmt.xmlTag': 'XML tag',
        'fmt.xmlTag.aria': 'Wrap in an XML tag',
        'fmt.codeBlock': 'Code block',
        'fmt.codeBlock.aria': 'Code block',
        'xml.title': 'XML tag',
        'xml.hint': 'Wrap the selected text in a pair of XML/HTML tags, such as <mark>important</mark>. Applying the same tag again removes it.',
        'xml.nameLabel': 'Tag name',
        'xml.namePlaceholder': 'For example mark, note, details',
        'xml.nameHint': 'Enter the tag name only; angle brackets are not needed.',
        'xml.back': 'Back to formats',
        'xml.apply': 'Apply tag',
        'fmt.tooltipWithShortcut': '{format} ({shortcut})',
        'status.applied': 'Applied: {format}',
        'status.removed': 'Removed: {format}',
        'status.selection': 'Select the text you want to format first.',
        'status.empty': 'The selection has no text to format.',
        'status.blocked': 'The selection contains inline content that cannot be formatted safely.',
        'status.quoteUnavailable': 'Formatting is unavailable while the draft contains quoted blocks. Remove the quoted block first.',
        'status.singleLine': 'Inline code works on a single line.',
        'status.noop': 'Nothing needs to be changed.',
        'status.nothing': 'There is nothing to format here.',
        'status.stale': 'The draft just changed. Please try again.',
        'status.busy': 'The composer is still handling the previous message. Please try again in a moment.',
        'status.xmlApplied': 'Applied XML tag: <{tag}>',
        'status.xmlRemoved': 'Removed XML tag: <{tag}>',
        'status.tagRequired': 'Enter a tag name, such as mark or note.',
        'status.tagInvalid': 'Use a valid XML tag name: letters, digits, _, ., :, or -, starting with a letter or underscore.',
        'send.label': 'Enter key',
        'send.newline': 'New line',
        'send.send': 'Send',
        'send.newlineAria': 'Enter makes a new line',
        'send.sendAria': 'Enter sends the message',
        'send.shortcutNote': 'Ctrl/⌘+Enter always sends',
        'hint.newline': 'Enter for newline · Ctrl/⌘+Enter to send',
        'hint.send': 'Enter or Ctrl/⌘+Enter sends · Shift+Enter makes a newline',
        'hint.settings': 'Change the Enter key behavior in Format',
        'resize.label': 'Resize the composer',
        'resize.help': 'Drag to resize the composer; double-click to reset, or use the arrow keys',
        'resize.auto': 'Automatic height',
        'draft.label': 'Local draft backup',
        'draft.unavailableShort': 'Draft not auto-saved',
        'draft.unavailableHelp': 'This browser could not save a draft backup. Copy your text before switching conversations.',
        'draft.restore': 'Restore backup',
        'draft.conflictHelp': 'The local draft backup differs from the composer. Restoring replaces the current unsent text.',
        'draft.dismiss': 'Ignore',
        'draft.dismissHelp': 'Ignore this backup and keep the current composer text.',
        'draft.confirmReplace': 'Replace current text?',
        'draft.confirmRestore': 'Replace',
        'context.xmlTag': 'XML tag…',
        'context.paragraphs': 'Paragraph formats',
        'context.headings': 'Heading level',
        'context.fullPanel': 'Open full formatting panel…',
        'context.failure': 'Formatting failed. Select the text again and try.',
        'context.copy': 'Copy',
        'context.cut': 'Cut',
        'context.paste': 'Paste',
        'context.copied': 'Copied',
        'context.cutDone': 'Cut',
        'context.pasted': 'Pasted',
        'context.copyFailed': 'Could not write to the clipboard.',
        'context.cutFailed': 'Cut failed. Select the text again and try.',
        'context.pasteFailed': 'Could not read the clipboard, or the draft changed.',
        'prompt.new': 'New',
        'prompt.newAria': 'New prompt',
        'prompt.searchPlaceholder': 'Search prompts…',
        'prompt.searchAria': 'Search prompts',
        'prompt.insertAria': 'Insert prompt: {title}',
        'prompt.insertHint': 'Click a prompt to insert it at the cursor.',
        'prompt.empty': 'No prompts yet. Create one for a phrase you use often.',
        'prompt.noMatch': 'No prompts match your search.',
        'prompt.footer': 'The library is stored in this browser',
        'prompt.export': 'Export',
        'prompt.import': 'Import',
        'prompt.exportAria': 'Export prompt library as a JSON file',
        'prompt.importAria': 'Import prompts from a JSON file',
        'prompt.exportHelp': 'Export the whole prompt library as a JSON file for moving or sharing.',
        'prompt.importHelp': 'Import prompts from an exported JSON file. Duplicates are skipped; existing prompts are not overwritten.',
        'prompt.exported': 'Exported {count} prompts',
        'prompt.exportEmpty': 'There are no prompts to export.',
        'prompt.exportFailed': 'Export failed: this environment could not create the download.',
        'prompt.imported': 'Imported {count} prompts',
        'prompt.importedSkipped': 'Imported {count} prompts; skipped {skipped} (duplicates or over the limit)',
        'prompt.importNoNew': 'No new prompts were imported ({skipped} skipped as duplicates or over the limit).',
        'prompt.importInvalid': 'Import failed: this is not a valid prompt export file.',
        'prompt.importEmpty': 'Import failed: the file contains no importable prompts.',
        'prompt.importTooLarge': 'Import failed: the file is too large (8 MB maximum).',
        'prompt.importReadFailed': 'Import failed: could not read the file.',
        'prompt.inboxAdded': 'DSH added {count} prompts',
        'prompt.importedUnsaved': 'Added {count} prompts, but could not save them to this browser. Free storage and try again.',
        'prompt.inboxFailed': 'Could not read the DSH prompt inbox file; nothing was synced.',
        'prompt.inboxInvalid': 'The DSH prompt inbox file is not valid; nothing was synced.',
        'prompt.inboxUnsaved': 'Could not save {count} prompts from DSH. Free browser storage and reopen this panel.',
        'prompt.inboxFull': 'The prompt library is full ({max} maximum); {skipped} prompts from DSH were not added.',
        'prompt.inboxAddedSkipped': 'DSH added {count} prompts; the library is full, so {skipped} were not added.',
        'prompt.skillHint': 'Want to save a method that worked? Tell DSH “提示词总结” (prompt summary); it writes a prompt into this library and syncs when you open the panel.',
        'prompt.newTitle': 'New prompt',
        'prompt.editTitle': 'Edit prompt',
        'prompt.back': 'Back to prompts',
        'prompt.nameLabel': 'Name',
        'prompt.namePlaceholder': 'For example: Polish weekly update',
        'prompt.bodyLabel': 'Prompt',
        'prompt.bodyPlaceholder': 'Enter the text to insert into the composer…',
        'prompt.save': 'Save',
        'prompt.cancel': 'Cancel',
        'prompt.edit': 'Edit',
        'prompt.editAria': 'Edit prompt: {title}',
        'prompt.delete': 'Delete',
        'prompt.deleteAria': 'Delete prompt: {title}',
        'prompt.nameRequired': 'Enter a prompt name.',
        'prompt.bodyRequired': 'Enter prompt content.',
        'prompt.limit': 'You can save up to {max} prompts.',
        'prompt.saveFailed': 'The prompt was updated, but it could not be saved in this browser. Changes apply only on this page.',
        'prompt.stale': 'The draft just changed, so the prompt was not inserted. Please try again.',
        'prompt.deleteConfirm': 'Delete “{title}”? This cannot be undone.',
        'prompt.unsaved': 'You have unsaved changes. Save them, or choose Cancel to discard them.',
        'prompt.confirmDelete': 'Delete',
        'prompt.keep': 'Keep',
        'prompt.saved': 'Saved',
        'prompt.deleted': 'Deleted',
        'storage.sendUnavailable': 'The Enter key setting could not be saved in this environment. It applies only on this page.',
        'storage.presetsUnavailable': 'Prompts could not be saved in this environment. Changes apply only on this page.',
        'default.polish.title': 'Polish text',
        'default.polish.body': 'Please polish the text below. Make it clearer and more natural while preserving its meaning, and briefly explain the main edits:\n\n',
        'default.summarize.title': 'Summarize key points',
        'default.summarize.body': 'Summarize the content below in no more than five bullet points and state the key takeaway:\n\n',
        'default.explain.title': 'Explain simply',
        'default.explain.body': 'Explain the concept below in plain language and give one concrete example:\n\n',
        'default.review.title': 'Review code',
        'default.review.body': 'Review the code below. Prioritize correctness, security, and maintainability issues, and give concrete suggestions:\n\n',
        'default.translate.title': 'Translate to Chinese',
        'default.translate.body': 'Translate the text below into natural, professional Chinese while preserving its formatting:\n\n',
        'default.plan.title': 'Break down a task',
        'default.plan.body': 'Break the goal below into actionable steps. For each step, state the expected output and how to verify it:\n\n',
      },
    }

    const DEFAULT_SEEDS = [
      { id: 'default-polish', key: 'polish' },
      { id: 'default-summarize', key: 'summarize' },
      { id: 'default-explain', key: 'explain' },
      { id: 'default-review', key: 'review' },
      { id: 'default-translate', key: 'translate' },
      { id: 'default-plan', key: 'plan' },
    ]

    // ---- Pure formatting core -------------------------------------------------

    function failed(reason) {
      return { ok: false, reason }
    }

    function orderedOccurrences(occurrences) {
      if (!Array.isArray(occurrences)) return []
      return occurrences
        .filter(item => item && Number.isFinite(item.offset) && Number.isFinite(item.length) && item.length > 0)
        .map(item => ({ offset: item.offset, length: item.length }))
        .sort((a, b) => a.offset - b.offset)
    }

    function overlapsOccurrences(occurrences, start, end) {
      if (end <= start) return false
      return occurrences.some(item => start < item.offset + item.length && end > item.offset)
    }

    function detectToClipboard(draft, occurrences, offset) {
      let extra = 0
      for (const item of occurrences) {
        const clipStart = item.offset
        const clipEnd = clipStart + item.length
        const detectStart = clipStart - extra
        const detectEnd = detectStart + 1
        if (offset <= detectStart) return offset + extra
        if (offset >= detectEnd) {
          extra += item.length - 1
          continue
        }
        return null
      }
      return offset + extra
    }

    function clipboardToDetect(draft, occurrences, offset) {
      let extra = 0
      for (const item of occurrences) {
        const clipStart = item.offset
        const clipEnd = clipStart + item.length
        const detectStart = clipStart - extra
        if (offset < clipStart) return offset - extra
        if (offset === clipStart) return detectStart
        if (offset < clipEnd) return null
        extra += item.length - 1
      }
      return offset - extra
    }

    function mapDetectToClipboard(draft, occurrences, start, end) {
      if (!Number.isInteger(start) || !Number.isInteger(end) || start < 0 || end < start) return { blocked: true }
      const detectLength = draft.length - occurrences.reduce((sum, item) => sum + item.length - 1, 0)
      if (end > detectLength) return { blocked: true }
      // A chip is one code unit wide in detect coordinates, so this overlap
      // check uses detect starts even though occurrence offsets are clipboard
      // offsets.
      let extra = 0
      for (const item of occurrences) {
        const detectStart = item.offset - extra
        if (start < detectStart + 1 && end > detectStart) return { blocked: true }
        extra += item.length - 1
      }
      const clipStart = detectToClipboard(draft, occurrences, start)
      const clipEnd = detectToClipboard(draft, occurrences, end)
      if (clipStart === null || clipEnd === null || clipStart > clipEnd) return { blocked: true }
      return { blocked: false, start: clipStart, end: clipEnd }
    }

    function finishFormat(draft, occurrences, start, end, replacement, action, mode) {
      if (start < 0 || end > draft.length || start > end) return failed('blocked')
      const before = draft.slice(start, end)
      if (before === replacement) return failed('noop')
      const detectStart = clipboardToDetect(draft, occurrences, start)
      const detectEnd = clipboardToDetect(draft, occurrences, end)
      if (detectStart === null || detectEnd === null) return failed('blocked')
      return {
        ok: true,
        action,
        mode: mode === 'removed' ? 'removed' : 'applied',
        detectStart,
        detectEnd,
        replacement,
      }
    }

    function trimInlineRange(draft, start, end) {
      let from = start
      let to = end
      while (from < to && /\s/u.test(draft[from])) from += 1
      while (to > from && /\s/u.test(draft[to - 1])) to -= 1
      return from === to ? null : { start: from, end: to }
    }

    function starEmphasis(draft, occurrences, mapped, action, width) {
      const trimmed = trimInlineRange(draft, mapped.start, mapped.end)
      if (trimmed === null) return failed(mapped.start === mapped.end ? 'selection' : 'empty')
      const start = trimmed.start
      const end = trimmed.end
      const selected = draft.slice(start, end)
      const lead = (/^\*+/u.exec(selected) || [''])[0].length
      const trail = (/\*+$/u.exec(selected) || [''])[0].length
      const inner = selected.slice(lead, selected.length - trail)
      const innerHasText = selected.length > lead + trail && inner.trim() !== ''

      if (lead > 0 && trail > 0 && innerHasText) {
        const active = width === 2
          ? (lead >= 2 && trail >= 2)
          : (lead % 2 === 1 && trail % 2 === 1)
        if (active) return finishFormat(draft, occurrences, start, end, selected.slice(width, selected.length - width), action, 'removed')
        const mark = '*'.repeat(width)
        return finishFormat(draft, occurrences, start, end, mark + selected + mark, action, 'applied')
      }

      let left = 0
      while (draft[start - 1 - left] === '*') left += 1
      let right = 0
      while (draft[end + right] === '*') right += 1
      const active = width === 2
        ? (left >= 2 && right >= 2)
        : (left % 2 === 1 && right % 2 === 1)
      if (active) {
        return finishFormat(draft, occurrences, start - width, end + width, selected, action, 'removed')
      }
      const mark = '*'.repeat(width)
      return finishFormat(draft, occurrences, start, end, mark + selected + mark, action, 'applied')
    }

    function exactMarker(draft, occurrences, mapped, action, marker) {
      const trimmed = trimInlineRange(draft, mapped.start, mapped.end)
      if (trimmed === null) return failed(mapped.start === mapped.end ? 'selection' : 'empty')
      const start = trimmed.start
      const end = trimmed.end
      const selected = draft.slice(start, end)
      if (selected.length >= marker.length * 2 && selected.startsWith(marker) && selected.endsWith(marker)) {
        const inner = selected.slice(marker.length, selected.length - marker.length)
        if (inner.trim() !== '') return finishFormat(draft, occurrences, start, end, inner, action, 'removed')
      }
      if (draft.slice(start - marker.length, start) === marker && draft.slice(end, end + marker.length) === marker) {
        return finishFormat(draft, occurrences, start - marker.length, end + marker.length, selected, action, 'removed')
      }
      return finishFormat(draft, occurrences, start, end, marker + selected + marker, action, 'applied')
    }

    function longestBacktickRun(text) {
      let longest = 0
      let current = 0
      for (const char of text) {
        if (char === '`') {
          current += 1
          if (current > longest) longest = current
        } else {
          current = 0
        }
      }
      return longest
    }

    function inlineCode(draft, occurrences, mapped, action) {
      const trimmed = trimInlineRange(draft, mapped.start, mapped.end)
      if (trimmed === null) return failed(mapped.start === mapped.end ? 'selection' : 'empty')
      const start = trimmed.start
      const end = trimmed.end
      const selected = draft.slice(start, end)
      if (selected.includes('\n')) return failed('singleLine')

      const lead = (/^`+/u.exec(selected) || [''])[0].length
      const trail = (/`+$/u.exec(selected) || [''])[0].length
      if (lead > 0 && lead === trail && selected.length > lead * 2) {
        const inner = selected.slice(lead, selected.length - lead)
        if (inner.trim() !== '' && longestBacktickRun(inner) < lead) {
          return finishFormat(draft, occurrences, start, end, inner, action, 'removed')
        }
      }

      let left = 0
      while (draft[start - 1 - left] === '`') left += 1
      let right = 0
      while (draft[end + right] === '`') right += 1
      const adjacent = Math.min(left, right)
      if (adjacent > longestBacktickRun(selected)) {
        return finishFormat(draft, occurrences, start - adjacent, end + adjacent, selected, action, 'removed')
      }
      const fence = '`'.repeat(longestBacktickRun(selected) + 1)
      return finishFormat(draft, occurrences, start, end, fence + selected + fence, action, 'applied')
    }

    function normalizeXmlTagName(raw) {
      if (typeof raw !== 'string') return null
      let name = raw.trim()
      if (name.startsWith('<') && name.endsWith('>')) name = name.slice(1, -1).trim()
      if (name === '') return ''
      return /^[\p{L}_][\p{L}\p{N}\p{M}_.:-]*$/u.test(name) ? name : null
    }

    function computeXmlTagFormat(draft, occurrencesInput, selection, rawTag) {
      if (typeof draft !== 'string' || !selection || typeof selection !== 'object') return failed('noop')
      const raw = typeof rawTag === 'string' ? rawTag.trim() : ''
      if (raw === '') return failed('tagRequired')
      const tag = normalizeXmlTagName(raw)
      if (tag === null) return failed('tagInvalid')

      const occurrences = orderedOccurrences(occurrencesInput)
      const mapped = mapDetectToClipboard(draft, occurrences, selection.start, selection.end)
      if (mapped.blocked) return failed('blocked')
      if (mapped.start === mapped.end) return failed('selection')
      const trimmed = trimInlineRange(draft, mapped.start, mapped.end)
      if (trimmed === null) return failed('empty')

      const start = trimmed.start
      const end = trimmed.end
      const selected = draft.slice(start, end)
      const open = '<' + tag + '>'
      const close = '</' + tag + '>'
      let result

      if (selected.length >= open.length + close.length && selected.startsWith(open) && selected.endsWith(close)) {
        const inner = selected.slice(open.length, selected.length - close.length)
        result = finishFormat(draft, occurrences, start, end, inner, 'xmlTag', 'removed')
      } else if (
        start >= open.length
        && end + close.length <= draft.length
        && draft.slice(start - open.length, start) === open
        && draft.slice(end, end + close.length) === close
      ) {
        result = finishFormat(draft, occurrences, start - open.length, end + close.length, selected, 'xmlTag', 'removed')
      } else {
        result = finishFormat(draft, occurrences, start, end, open + selected + close, 'xmlTag', 'applied')
      }

      if (result.ok) result.tag = tag
      return result
    }

    function bodyOfLine(line) {
      return line.replace(/^[ \t]*/u, '')
    }

    function indentOfLine(line) {
      return (/^[ \t]*/u.exec(line) || [''])[0]
    }

    function lineTargets(draft, occurrences, start, end) {
      let endCursor = end
      if (end > start && draft[end - 1] === '\n') endCursor = end - 1
      const lineStart = draft.lastIndexOf('\n', start - 1) + 1
      let lineEnd = draft.indexOf('\n', endCursor)
      if (lineEnd < 0) lineEnd = draft.length
      if (overlapsOccurrences(occurrences, lineStart, lineEnd)) return { blocked: true }
      const text = draft.slice(lineStart, lineEnd)
      const lines = text.split('\n')
      const targets = []
      for (let index = 0; index < lines.length; index += 1) {
        if (bodyOfLine(lines[index]).trim() !== '') targets.push(index)
      }
      if (start === end) {
        let caretLine = 0
        for (let offset = lineStart; offset < start; offset += 1) {
          if (draft[offset] === '\n') caretLine += 1
        }
        if (!targets.includes(caretLine)) targets.push(caretLine)
      }
      return { blocked: false, lineStart, lineEnd, lines, targets }
    }

    function headingLevelOf(action) {
      if (action === 'heading') return 2
      const match = /^heading([1-6])$/u.exec(action)
      return match === null ? null : Number(match[1])
    }

    function headingLevelAtSelection(draft, occurrencesInput, selection) {
      if (typeof draft !== 'string' || !selection || typeof selection !== 'object') return null
      const occurrences = orderedOccurrences(occurrencesInput)
      const mapped = mapDetectToClipboard(draft, occurrences, selection.start, selection.end)
      if (mapped.blocked) return null
      const target = lineTargets(draft, occurrences, mapped.start, mapped.end)
      if (target.blocked || target.targets.length === 0) return null
      const levels = target.targets.map(index => {
        const match = /^(#{1,6})[ \t]+/u.exec(bodyOfLine(target.lines[index]))
        return match === null ? null : match[1].length
      })
      return levels.every(level => level !== null && level === levels[0]) ? levels[0] : null
    }

    function lineAction(draft, occurrences, mapped, action) {
      const target = lineTargets(draft, occurrences, mapped.start, mapped.end)
      if (target.blocked) return failed('blocked')
      if (target.targets.length === 0) return failed('nothing')
      const lines = target.lines.slice()
      const targets = target.targets
      let removed = false

      const bodies = targets.map(index => bodyOfLine(lines[index]))
      const headingPattern = /^#{1,6}[ \t]+/u
      const quotePattern = /^>[ \t]?/u
      const bulletPattern = /^[-*+][ \t]+/u
      const orderedPattern = /^[0-9]+[.)][ \t]+/u

      const headingLevel = headingLevelOf(action)
      if (headingLevel !== null) {
        const levelPattern = new RegExp('^#{' + headingLevel + '}[ \\t]+', 'u')
        removed = bodies.every(body => levelPattern.test(body))
        for (const index of targets) {
          const indent = indentOfLine(lines[index])
          let body = bodyOfLine(lines[index]).replace(headingPattern, '')
          if (!removed) body = '#'.repeat(headingLevel) + ' ' + body
          lines[index] = indent + body
        }
      } else if (action === 'quote') {
        removed = bodies.every(body => quotePattern.test(body))
        for (const index of targets) {
          const indent = indentOfLine(lines[index])
          let body = bodyOfLine(lines[index])
          if (removed) body = body.replace(quotePattern, '')
          else body = '> ' + body
          lines[index] = indent + body
        }
      } else if (action === 'bullet') {
        removed = bodies.every(body => bulletPattern.test(body))
        for (const index of targets) {
          const indent = indentOfLine(lines[index])
          let body = bodyOfLine(lines[index]).replace(orderedPattern, '').replace(bulletPattern, '')
          if (!removed) body = '- ' + body
          lines[index] = indent + body
        }
      } else if (action === 'ordered') {
        removed = bodies.every(body => orderedPattern.test(body))
        let ordinal = 1
        for (const index of targets) {
          const indent = indentOfLine(lines[index])
          let body = bodyOfLine(lines[index]).replace(orderedPattern, '').replace(bulletPattern, '')
          if (!removed) body = `${ordinal++}. ` + body
          lines[index] = indent + body
        }
      }

      return finishFormat(
        draft,
        occurrences,
        target.lineStart,
        target.lineEnd,
        lines.join('\n'),
        action,
        removed ? 'removed' : 'applied',
      )
    }

    function codeBlockAction(draft, occurrences, mapped, action) {
      if (mapped.end <= mapped.start) return failed('selection')
      let endCursor = mapped.end
      if (draft[endCursor - 1] === '\n') endCursor -= 1
      const lineStart = draft.lastIndexOf('\n', mapped.start - 1) + 1
      let lineEnd = draft.indexOf('\n', endCursor)
      if (lineEnd < 0) lineEnd = draft.length
      if (overlapsOccurrences(occurrences, lineStart, lineEnd)) return failed('blocked')
      const text = draft.slice(lineStart, lineEnd)
      const lines = text.split('\n')
      let removed = false
      let replacement = '```\n' + text + '\n```'
      if (lines.length >= 2) {
        const open = /^[ \t]*(`{3,}|~{3,})[^\n]*$/u.exec(lines[0])
        const close = /^[ \t]*(`{3,}|~{3,})[ \t]*$/u.exec(lines[lines.length - 1])
        if (open && close && open[1][0] === close[1][0] && close[1].length >= open[1].length) {
          removed = true
          replacement = lines.slice(1, -1).join('\n')
        }
      }
      return finishFormat(draft, occurrences, lineStart, lineEnd, replacement, action, removed ? 'removed' : 'applied')
    }

    function computeFormat(draft, occurrencesInput, selection, action) {
      if (typeof draft !== 'string' || !FORMAT_ACTIONS.includes(action) || !selection || typeof selection !== 'object') {
        return failed('noop')
      }
      const occurrences = orderedOccurrences(occurrencesInput)
      const mapped = mapDetectToClipboard(draft, occurrences, selection.start, selection.end)
      if (mapped.blocked) return failed('blocked')
      if (action === 'bold') return starEmphasis(draft, occurrences, mapped, action, 2)
      if (action === 'italic') return starEmphasis(draft, occurrences, mapped, action, 1)
      if (action === 'strike') return exactMarker(draft, occurrences, mapped, action, '~~')
      if (action === 'inlineCode') return inlineCode(draft, occurrences, mapped, action)
      if (action === 'codeBlock') return codeBlockAction(draft, occurrences, mapped, action)
      return lineAction(draft, occurrences, mapped, action)
    }

    // ---- Prompt data and the shared UI store ---------------------------------

    function newId() {
      try {
        if (globalThis.crypto && typeof globalThis.crypto.randomUUID === 'function') return globalThis.crypto.randomUUID()
      } catch (_error) {
        // Fall through to the time-based id for restricted WebViews.
      }
      return `prompt-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 9)}`
    }

    function normalizePreset(value) {
      if (!value || typeof value !== 'object') return null
      const title = typeof value.title === 'string' ? value.title.trim() : ''
      const body = typeof value.body === 'string' ? value.body.replace(/\r\n?/gu, '\n') : ''
      if (body.trim() === '') return null
      return {
        id: typeof value.id === 'string' && value.id !== '' ? value.id : newId(),
        title: (title || body.trim().split('\n')[0]).slice(0, MAX_TITLE),
        body: body.slice(0, MAX_BODY),
      }
    }

    function normalizePresets(value) {
      if (!Array.isArray(value)) return null
      const result = []
      const ids = new Set()
      for (const entry of value) {
        const preset = normalizePreset(entry)
        if (preset === null) continue
        let id = preset.id
        while (ids.has(id)) id = newId()
        ids.add(id)
        result.push({ ...preset, id })
        if (result.length === MAX_PRESETS) break
      }
      return result
    }

    function readEntry(storage, key) {
      if (!storage || typeof storage.getItem !== 'function') return { ok: false, value: null }
      try {
        return { ok: true, value: storage.getItem(key) }
      } catch (_error) {
        return { ok: false, value: null }
      }
    }

    function writeEntry(storage, key, value) {
      if (!storage || typeof storage.setItem !== 'function') return false
      try {
        storage.setItem(key, value)
        return true
      } catch (_error) {
        return false
      }
    }

    function getLocalStorage(providedStorage) {
      if (providedStorage !== undefined) return providedStorage
      try {
        return window.localStorage
      } catch (_error) {
        return null
      }
    }

    function draftBackupKey(sessionId) {
      return DRAFT_BACKUP_PREFIX + encodeURIComponent(sessionId)
    }

    function readDraftBackup(sessionId, providedStorage) {
      if (typeof sessionId !== 'string' || sessionId === '') return null
      const storage = getLocalStorage(providedStorage)
      const entry = readEntry(storage, draftBackupKey(sessionId))
      if (!entry.ok || entry.value === null) return null
      try {
        const parsed = JSON.parse(entry.value)
        if (parsed && parsed.version === 1 && typeof parsed.text === 'string' && parsed.text !== '') return parsed.text
      } catch (_error) {
        // Malformed backups are ignored; they must never restore invalid input.
      }
      return null
    }

    function clearDraftBackup(sessionId, providedStorage) {
      if (typeof sessionId !== 'string' || sessionId === '') return false
      const storage = getLocalStorage(providedStorage)
      if (!storage || typeof storage.removeItem !== 'function') return false
      try {
        storage.removeItem(draftBackupKey(sessionId))
        return true
      } catch (_error) {
        return false
      }
    }

    function writeDraftBackup(sessionId, text, providedStorage) {
      if (typeof sessionId !== 'string' || sessionId === '') return false
      if (typeof text !== 'string' || text === '') return clearDraftBackup(sessionId, providedStorage)
      const storage = getLocalStorage(providedStorage)
      const payload = JSON.stringify({ version: 1, text, savedAt: Date.now() })
      return writeEntry(storage, draftBackupKey(sessionId), payload)
    }

    function createEnhancerStore(providedStorage) {
      let storage = providedStorage
      if (storage === undefined) {
        try {
          storage = window.localStorage
        } catch (_error) {
          storage = null
        }
      }
      const sendRead = readEntry(storage, STORAGE_SEND_MODE)
      const presetsRead = readEntry(storage, STORAGE_PRESETS)
      const sendMode = sendRead.value === 'send' ? 'send' : 'newline'
      let presets = null
      if (presetsRead.value !== null) {
        try {
          presets = normalizePresets(JSON.parse(presetsRead.value))
        } catch (_error) {
          presets = null
        }
      }
      const listeners = new Set()
      let state = {
        sendMode,
        sendPersisted: sendRead.ok,
        presets,
        presetsPersisted: presetsRead.ok,
        draftStatus: {},
      }
      const emit = () => {
        for (const listener of [...listeners]) listener()
      }
      return {
        subscribe(listener) {
          listeners.add(listener)
          return () => { listeners.delete(listener) }
        },
        getSnapshot() {
          return state
        },
        setSendMode(next) {
          if (next !== 'newline' && next !== 'send') return false
          const persisted = writeEntry(storage, STORAGE_SEND_MODE, next)
          state = { ...state, sendMode: next, sendPersisted: persisted }
          emit()
          return persisted
        },
        replacePresets(next) {
          const normalized = normalizePresets(next) || []
          const persisted = writeEntry(storage, STORAGE_PRESETS, JSON.stringify(normalized))
          state = { ...state, presets: normalized, presetsPersisted: persisted }
          emit()
          return persisted
        },
        setDraftStatus(sessionId, next) {
          if (typeof sessionId !== 'string' || sessionId === '') return
          const current = state.draftStatus[sessionId]
          if (next === null || next === undefined) {
            if (current === undefined) return
            const draftStatus = { ...state.draftStatus }
            delete draftStatus[sessionId]
            state = { ...state, draftStatus }
            emit()
            return
          }
          if (current && current.kind === next.kind && current.backupText === next.backupText) return
          state = {
            ...state,
            draftStatus: {
              ...state.draftStatus,
              [sessionId]: {
                kind: next.kind,
                ...(next.backupText === undefined ? {} : { backupText: next.backupText }),
              },
            },
          }
          emit()
        },
        isSendPersisted() {
          return state.sendPersisted
        },
        isPresetsPersisted() {
          return state.presetsPersisted
        },
      }
    }

    function buildDefaultPresets(t) {
      return DEFAULT_SEEDS.map(seed => ({
        id: seed.id,
        title: t(`default.${seed.key}.title`),
        body: t(`default.${seed.key}.body`),
      }))
    }

    function presetDuplicateKey(preset) {
      return preset.title + '\u0000' + preset.body
    }

    function inboxPromptHash(preset) {
      const text = presetDuplicateKey(preset)
      const hash = (seed) => {
        let value = seed >>> 0
        for (let index = 0; index < text.length; index += 1) {
          value ^= text.charCodeAt(index)
          value = Math.imul(value, 0x01000193) >>> 0
        }
        return value.toString(16).padStart(8, '0')
      }
      return hash(0x811c9dc5) + hash(0x9e3779b9)
    }

    function buildPromptExport(presets, now = new Date()) {
      const normalized = normalizePresets(presets) || []
      return JSON.stringify({
        format: PROMPT_EXPORT_FORMAT,
        version: PROMPT_EXPORT_VERSION,
        exportedAt: now.toISOString(),
        prompts: normalized.map(preset => ({ title: preset.title, body: preset.body })),
      }, null, 2)
    }

    function parsePromptImport(raw) {
      if (typeof raw !== 'string') return { ok: false, reason: 'invalid' }
      let data
      try {
        data = JSON.parse(raw)
      } catch (_error) {
        return { ok: false, reason: 'invalid' }
      }
      let list
      if (Array.isArray(data)) {
        list = data
      } else if (
        data && typeof data === 'object'
        && data.format === PROMPT_EXPORT_FORMAT
        && data.version === PROMPT_EXPORT_VERSION
        && Array.isArray(data.prompts)
      ) {
        list = data.prompts
      } else {
        return { ok: false, reason: 'invalid' }
      }
      const prompts = []
      for (const item of list) {
        if (!item || typeof item !== 'object' || typeof item.body !== 'string' || item.body.trim() === '') continue
        const normalized = normalizePreset({ title: typeof item.title === 'string' ? item.title : '', body: item.body })
        if (normalized) prompts.push({ id: normalized.id, title: normalized.title, body: normalized.body })
      }
      return prompts.length === 0 ? { ok: false, reason: 'empty' } : { ok: true, prompts }
    }

    function mergeImportedPresets(existing, imported) {
      const current = normalizePresets(existing) || []
      const incoming = normalizePresets(imported) || []
      const seen = new Set(current.map(presetDuplicateKey))
      const accepted = []
      let duplicates = 0
      let skippedOverLimit = 0
      for (const preset of incoming) {
        const key = presetDuplicateKey(preset)
        if (seen.has(key)) {
          duplicates += 1
          continue
        }
        if (current.length + accepted.length >= MAX_PRESETS) {
          skippedOverLimit += 1
          continue
        }
        seen.add(key)
        accepted.push({ id: newId(), title: preset.title, body: preset.body })
      }
      return {
        presets: [...accepted, ...current],
        accepted,
        added: accepted.length,
        duplicates,
        skippedOverLimit,
      }
    }

    function clampComposerHeight(value, viewportHeight) {
      const number = Number(value)
      if (!Number.isFinite(number)) return COMPOSER_HEIGHT_MIN
      const viewport = Number.isFinite(viewportHeight)
        ? viewportHeight
        : (typeof window !== 'undefined' && Number.isFinite(window.innerHeight) ? window.innerHeight : 900)
      const upper = Math.max(COMPOSER_HEIGHT_MIN, Math.min(COMPOSER_HEIGHT_MAX, Math.round(viewport - 240)))
      return Math.max(COMPOSER_HEIGHT_MIN, Math.min(upper, Math.round(number)))
    }

    function readComposerHeight(providedStorage) {
      const storage = getLocalStorage(providedStorage)
      const entry = readEntry(storage, COMPOSER_HEIGHT_KEY)
      if (!entry.ok || entry.value === null || entry.value === '') return null
      const value = Number(entry.value)
      if (!Number.isFinite(value)) return null
      const rounded = Math.round(value)
      return rounded < COMPOSER_HEIGHT_MIN || rounded > COMPOSER_HEIGHT_MAX ? null : rounded
    }

    function writeComposerHeight(height, providedStorage) {
      const storage = getLocalStorage(providedStorage)
      const value = Number(height)
      if (!Number.isFinite(value)) return false
      const clamped = Math.max(COMPOSER_HEIGHT_MIN, Math.min(COMPOSER_HEIGHT_MAX, Math.round(value)))
      return writeEntry(storage, COMPOSER_HEIGHT_KEY, String(clamped))
    }

    function clearComposerHeight(providedStorage) {
      const storage = getLocalStorage(providedStorage)
      if (!storage || typeof storage.removeItem !== 'function') return false
      try {
        storage.removeItem(COMPOSER_HEIGHT_KEY)
        return true
      } catch (_error) {
        return false
      }
    }

    function readPromptInboxSeen(providedStorage) {
      const storage = getLocalStorage(providedStorage)
      const entry = readEntry(storage, PROMPT_INBOX_SEEN_KEY)
      if (!entry.ok || entry.value === null || entry.value === '') return new Set()
      try {
        const parsed = JSON.parse(entry.value)
        return new Set(Array.isArray(parsed) ? parsed.filter(key => typeof key === 'string') : [])
      } catch (_error) {
        return new Set()
      }
    }

    function rememberPromptInboxSeen(keys, providedStorage) {
      const storage = getLocalStorage(providedStorage)
      if (!storage) return false
      const current = [...readPromptInboxSeen(storage)]
      for (const key of keys) {
        if (typeof key !== 'string') continue
        const index = current.indexOf(key)
        if (index !== -1) current.splice(index, 1)
        current.push(key)
      }
      return writeEntry(storage, PROMPT_INBOX_SEEN_KEY, JSON.stringify(current))
    }

    // ---- React helpers -------------------------------------------------------

    function localeSnapshot(ctx) {
      return useSyncExternalStore(
        listener => ctx.locale.subscribe(listener),
        () => ctx.locale.getSnapshot(),
        () => ctx.locale.getSnapshot(),
      )
    }

    function useTranslator(ctx) {
      const snapshot = localeSnapshot(ctx)
      return {
        active: snapshot.active,
        t: ctx.locale.bind(NS),
        isApple: typeof navigator !== 'undefined' && /Mac|iPod|iPhone|iPad/u.test(navigator.platform || ''),
      }
    }

    function useComposerDraftBackup(sessionId, input, inputActions, store) {
      const flow = useRef({
        checked: null,
        pending: null,
        lastSaved: undefined,
        conflictText: null,
        baselineDraft: null,
      })
      const activeId = typeof sessionId === 'string' && sessionId !== '' ? sessionId : null
      const getStatus = () => {
        if (!activeId || !store || typeof store.getSnapshot !== 'function') return null
        const map = store.getSnapshot().draftStatus
        return map && map[activeId] ? map[activeId] : null
      }
      const setStatus = next => {
        if (!activeId || !store || typeof store.setDraftStatus !== 'function') return
        store.setDraftStatus(activeId, next)
      }

      // One restore attempt per session mount, and only into an empty, editable
      // composer. A differing non-empty host draft is never overwritten: the
      // backup is preserved and offered to the user as a manual recovery.
      useLayoutEffect(() => {
        if (!activeId || !inputActions || !input) return
        if (DRAFT_FROZEN_PHASES.includes(input.phase)) return
        const state = flow.current
        if (state.checked === activeId) return
        state.checked = activeId
        state.pending = null
        state.lastSaved = undefined
        state.conflictText = null
        state.baselineDraft = input.draft
        const saved = readDraftBackup(activeId)
        if (input.draft === '') {
          if (saved !== null) {
            state.pending = activeId
            setStatus(null)
            inputActions.setDraft(saved)
          } else {
            setStatus(null)
          }
          return
        }
        if (saved !== null && saved !== input.draft) {
          state.conflictText = saved
          setStatus({ kind: 'conflict', backupText: saved })
          return
        }
        state.lastSaved = saved === null ? undefined : input.draft
        setStatus(null)
      }, [activeId, inputActions, input, store])

      // Mirror the plain draft into browser storage. Starting a send clears the
      // backup so a message accepted after a session switch cannot later be
      // restored as an unsent draft.
      useLayoutEffect(() => {
        if (!activeId || !inputActions || !input) return
        const state = flow.current
        if (DRAFT_FROZEN_PHASES.includes(input.phase)) {
          state.pending = null
          state.lastSaved = null
          state.conflictText = null
          clearDraftBackup(activeId)
          setStatus(null)
          return
        }
        if (state.checked !== activeId) return
        if (state.pending === activeId && input.draft === '') return
        if (state.pending === activeId) state.pending = null

        if (state.conflictText !== null) {
          if (input.draft === state.conflictText) {
            state.conflictText = null
            state.lastSaved = input.draft
            setStatus(null)
            return
          }
          if (input.draft === state.baselineDraft) return
          state.conflictText = null
          setStatus(null)
        }

        if (state.lastSaved === input.draft) return
        state.lastSaved = input.draft
        const current = getStatus()
        if (input.draft === '') {
          clearDraftBackup(activeId)
          if (current && current.kind === 'unavailable') setStatus(null)
          return
        }
        const persisted = writeDraftBackup(activeId, input.draft)
        if (persisted) {
          if (current && current.kind === 'unavailable') setStatus(null)
        } else if (!current || current.kind !== 'unavailable') {
          setStatus({ kind: 'unavailable' })
        }
      }, [activeId, inputActions, input, store])

      const restoreBackup = () => {
        if (!activeId || !inputActions) return
        const current = getStatus()
        if (!current || current.kind !== 'conflict' || typeof current.backupText !== 'string') return
        flow.current.conflictText = current.backupText
        flow.current.lastSaved = null
        setStatus(null)
        inputActions.setDraft(current.backupText)
      }

      const dismissConflict = () => {
        if (!activeId) return
        const state = flow.current
        state.conflictText = null
        setStatus(null)
        if (!input || input.draft === '') {
          state.lastSaved = ''
          clearDraftBackup(activeId)
          return
        }
        const persisted = writeDraftBackup(activeId, input.draft)
        if (persisted) {
          state.lastSaved = input.draft
        } else {
          state.lastSaved = null
          setStatus({ kind: 'unavailable' })
        }
      }

      return { restoreBackup, dismissConflict }
    }

    async function writeClipboardText(text) {
      if (typeof navigator === 'undefined' || !navigator.clipboard || typeof navigator.clipboard.writeText !== 'function') return false
      try {
        await navigator.clipboard.writeText(text)
        return true
      } catch (_error) {
        return false
      }
    }

    async function readClipboardText() {
      if (typeof navigator === 'undefined' || !navigator.clipboard || typeof navigator.clipboard.readText !== 'function') return null
      try {
        return await navigator.clipboard.readText()
      } catch (_error) {
        return null
      }
    }

    function buildSelectionMenuActions(ctx, target) {
      const t = (key, params) => ctx.locale.bind(NS)(key, params)
      const span = { start: target.start, end: target.end, draftRev: target.draftRev }
      const getRuntime = () => selectionMenuRuntimes.get(target.sessionId) || null
      const disabled = !getRuntime()
      const selectedText = typeof target.text === 'string' ? target.text : ''
      const clipboardDisabled = disabled || selectedText === ''
      const notifyActionFailure = (runtime, fallbackKey) => {
        const failure = runtime && typeof runtime.getLastFailure === 'function' ? runtime.getLastFailure() : null
        ctx.contextMenus.notify(failure ? t(failure.key, failure.params || {}) : t(fallbackKey), false)
      }
      const formatAction = (action, separatorBefore = false) => ({
        id: action,
        label: t(`fmt.${action}.aria`),
        disabled,
        ...(separatorBefore ? { separatorBefore: true } : {}),
        failureLabel: t('context.failure'),
        run: () => {
          const runtime = getRuntime()
          if (!runtime || !runtime.applyFormat(action, span)) notifyActionFailure(runtime, 'context.failure')
        },
      })
      return [
        {
          id: 'copy',
          label: t('context.copy'),
          disabled: clipboardDisabled,
          failureLabel: t('context.copyFailed'),
          run: async () => {
            if (!(await writeClipboardText(selectedText))) throw new Error('Clipboard write unavailable')
            ctx.contextMenus.notify(t('context.copied'), true)
          },
        },
        {
          id: 'cut',
          label: t('context.cut'),
          disabled: clipboardDisabled,
          failureLabel: t('context.cutFailed'),
          run: async () => {
            const runtime = getRuntime()
            if (!runtime) throw new Error('Composer cut unavailable')
            if (!(await writeClipboardText(selectedText))) throw new Error('Clipboard write unavailable')
            if (!runtime.cutSelection(span)) {
              notifyActionFailure(runtime, 'context.cutFailed')
              return
            }
            ctx.contextMenus.notify(t('context.cutDone'), true)
          },
        },
        {
          id: 'paste',
          label: t('context.paste'),
          disabled,
          failureLabel: t('context.pasteFailed'),
          run: async () => {
            const runtime = getRuntime()
            if (!runtime) throw new Error('Composer paste unavailable')
            const clipboardText = await readClipboardText()
            if (clipboardText === null) throw new Error('Clipboard read unavailable')
            if (clipboardText === '') return
            if (!runtime.pasteTextAtSelection(clipboardText, span)) {
              notifyActionFailure(runtime, 'context.pasteFailed')
              return
            }
            ctx.contextMenus.notify(t('context.pasted'), true)
          },
        },
        formatAction('bold', true),
        formatAction('italic'),
        formatAction('strike'),
        formatAction('inlineCode'),
        {
          id: 'xmlTag',
          label: t('context.xmlTag'),
          disabled,
          failureLabel: t('context.failure'),
          run: () => {
            const runtime = getRuntime()
            if (!runtime || !runtime.openXmlFromSelection(span)) throw new Error('XML tag panel unavailable')
          },
        },
        {
          id: 'headings',
          label: t('context.headings'),
          disabled,
          separatorBefore: true,
          children: HEADING_ACTIONS.map(action => formatAction(action)),
        },
        {
          id: 'paragraphs',
          label: t('context.paragraphs'),
          disabled,
          children: ['quote', 'bullet', 'ordered', 'codeBlock'].map(action => formatAction(action)),
        },
        {
          id: 'fullPanel',
          label: t('context.fullPanel'),
          disabled,
          separatorBefore: true,
          failureLabel: t('context.failure'),
          run: () => {
            const runtime = getRuntime()
            if (!runtime || !runtime.openFullFormatFromSelection()) throw new Error('Format panel unavailable')
          },
        },
      ]
    }

    function popupStyle(kind, anchor) {
      const viewportWidth = window.innerWidth
      const viewportHeight = window.innerHeight
      const margin = 12
      const gap = 10
      const wanted = kind === 'prompts' ? 432 : 388
      const width = Math.min(wanted, Math.max(240, viewportWidth - margin * 2))
      const left = Math.max(margin, Math.min(anchor.left, viewportWidth - width - margin))
      const spaceAbove = Math.max(0, anchor.top - gap - margin)
      const spaceBelow = Math.max(0, viewportHeight - anchor.bottom - gap - margin)
      const preferred = kind === 'prompts' ? 560 : 430
      const openAbove = spaceAbove >= 260 || spaceAbove >= spaceBelow
      const available = openAbove ? spaceAbove : spaceBelow
      const maxHeight = Math.max(140, Math.min(preferred, available))
      if (openAbove) {
        return {
          position: 'fixed',
          left,
          width,
          bottom: viewportHeight - anchor.top + gap,
          maxHeight,
          zIndex: 2147483000,
        }
      }
      return {
        position: 'fixed',
        left,
        width,
        top: anchor.bottom + gap,
        maxHeight,
        zIndex: 2147483000,
      }
    }

    function renderIcon(paths, size) {
      return h(
        'svg',
        {
          viewBox: '0 0 16 16',
          width: size,
          height: size,
          fill: 'none',
          stroke: 'currentColor',
          strokeWidth: 1.5,
          strokeLinecap: 'round',
          strokeLinejoin: 'round',
          'aria-hidden': true,
          focusable: 'false',
        },
        ...paths.map((path, index) => h('path', { key: index, d: path })),
      )
    }

    function FormatIcon({ size = 14 }) {
      return renderIcon(['M2.8 13.2l.8-2.7L11 3.1a1.35 1.35 0 0 1 1.9 1.9l-7.4 7.4-2.7.8z', 'M9.8 4.3l1.9 1.9'], size)
    }

    function PromptIcon({ size = 14 }) {
      return renderIcon(['M4 2.3h8v11.4l-4-2.5-4 2.5z', 'M6.1 5.6h3.8', 'M6.1 8.1h2.4'], size)
    }

    function SearchIcon({ size = 14 }) {
      return h(
        'svg',
        {
          viewBox: '0 0 16 16',
          width: size,
          height: size,
          fill: 'none',
          stroke: 'currentColor',
          strokeWidth: 1.5,
          strokeLinecap: 'round',
          'aria-hidden': true,
          focusable: 'false',
        },
        h('circle', { cx: 7, cy: 7, r: 4.1 }),
        h('path', { d: 'M10.2 10.2L14 14' }),
      )
    }

    function CloseIcon({ size = 14 }) {
      return renderIcon(['M3.5 3.5l9 9', 'M12.5 3.5l-9 9'], size)
    }

    function PlusIcon({ size = 13 }) {
      return renderIcon(['M8 3v10', 'M3 8h10'], size)
    }

    function BackIcon({ size = 14 }) {
      return renderIcon(['M9.5 3.5L5 8l4.5 4.5', 'M5.2 8h7.3'], size)
    }

    function ResizeIcon({ size = 14 }) {
      return renderIcon(['M8 2.5v11', 'M5.2 5.3L8 2.5l2.8 2.8', 'M5.2 10.7L8 13.5l2.8-2.8'], size)
    }

    function visibleGlyph(action) {
      const headingLevel = headingLevelOf(action)
      if (headingLevel !== null) return 'H' + headingLevel
      if (action === 'bold') return 'B'
      if (action === 'italic') return 'I'
      if (action === 'strike') return 'S'
      if (action === 'inlineCode') return '</>'
      if (action === 'quote') return '>'
      if (action === 'bullet') return '•'
      if (action === 'ordered') return '1.'
      if (action === 'xmlTag') return '<>'
      return '{ }'
    }

    function glyphClass(action) {
      if (headingLevelOf(action) !== null) return 'cs-fmt-glyph cs-fmt-glyph--heading'
      return 'cs-fmt-glyph cs-fmt-glyph--' + action
    }

    function FormatPanel({ t, isApple, ui, store, status, applyFormat, applyXmlTag, resetStatus, closePanel, onXmlViewClosed, initialXml = false, activeHeading = null, submenuRef = null }) {
      const [xmlOpen, setXmlOpen] = useState(initialXml)
      const [headingOpen, setHeadingOpen] = useState(false)
      const [tagName, setTagName] = useState('')
      const tagInputRef = useRef(null)
      const xmlButtonRef = useRef(null)
      const xmlReturnFocusRef = useRef(false)
      const headingButtonRef = useRef(null)
      const headingMenuRef = useRef(null)
      const headingReturnFocusRef = useRef(false)

      useLayoutEffect(() => {
        if (xmlOpen) {
          if (tagInputRef.current) {
            tagInputRef.current.focus()
            tagInputRef.current.select()
          }
        } else if (xmlReturnFocusRef.current && xmlButtonRef.current) {
          xmlReturnFocusRef.current = false
          xmlButtonRef.current.focus()
        }
      }, [xmlOpen])

      useLayoutEffect(() => {
        if (xmlOpen) return
        if (headingOpen && headingMenuRef.current) {
          const first = headingMenuRef.current.querySelector('button')
          if (first && typeof first.focus === 'function') first.focus()
        } else if (!headingOpen && headingReturnFocusRef.current && headingButtonRef.current) {
          headingReturnFocusRef.current = false
          headingButtonRef.current.focus()
        }
      }, [headingOpen, xmlOpen])

      useEffect(() => {
        if (!submenuRef) return undefined
        const api = {
          isOpen: () => headingOpen && !xmlOpen,
          close: () => {
            headingReturnFocusRef.current = true
            setHeadingOpen(false)
          },
        }
        submenuRef.current = api
        return () => {
          if (submenuRef.current === api) submenuRef.current = null
        }
      }, [headingOpen, xmlOpen, submenuRef])

      const closeButton = h(
        'button',
        {
          type: 'button',
          className: 'cs-iconbtn',
          'aria-label': t('panel.close'),
          title: t('panel.close'),
          onMouseDown: event => { event.preventDefault() },
          onClick: () => { closePanel() },
        },
        h(CloseIcon, { size: 14 }),
      )
      const statusNode = h(
        'div',
        {
          className: 'cs-status' + (status && status.tone === 'error' ? ' cs-status--error' : ''),
          role: 'status',
          'aria-live': 'polite',
          'data-composer-studio-status': '',
        },
        status ? t(status.key, status.params || {}) : '',
      )
      const shortcutFor = action => action === 'bold' ? (isApple ? '⌘B' : 'Ctrl+B') : action === 'italic' ? (isApple ? '⌘I' : 'Ctrl+I') : null
      const leaveXml = () => {
        resetStatus()
        if (onXmlViewClosed) onXmlViewClosed()
        xmlReturnFocusRef.current = true
        setXmlOpen(false)
      }

      if (xmlOpen) {
        return h(
          React.Fragment,
          null,
          h(
            'div',
            { className: 'cs-titlebar' },
            h(
              'div',
              { className: 'cs-row cs-grow' },
              h(
                'button',
                {
                  type: 'button',
                  className: 'cs-iconbtn',
                  'aria-label': t('xml.back'),
                  title: t('xml.back'),
                  onClick: leaveXml,
                },
                h(BackIcon, { size: 14 }),
              ),
              h('div', { className: 'cs-title' }, t('xml.title')),
            ),
            closeButton,
          ),
          h('p', { className: 'cs-note' }, t('xml.hint')),
          h(
            'label',
            { className: 'cs-label' },
            h('span', null, t('xml.nameLabel')),
            h('input', {
              ref: tagInputRef,
              className: 'cs-field',
              type: 'text',
              value: tagName,
              maxLength: 64,
              placeholder: t('xml.namePlaceholder'),
              'aria-label': t('xml.nameLabel'),
              onChange: event => { setTagName(event.target.value) },
              onKeyDown: event => {
                const native = event.nativeEvent
                if (event.key === 'Enter' && !(native && (native.isComposing || native.keyCode === 229))) {
                  event.preventDefault()
                  applyXmlTag(tagName)
                }
              },
            }),
          ),
          h('p', { className: 'cs-note cs-note--compact' }, t('xml.nameHint')),
          statusNode,
          h(
            'div',
            { className: 'cs-form-actions' },
            h('button', { type: 'button', className: 'cs-btn', onClick: leaveXml }, t('prompt.cancel')),
            h('span', { className: 'cs-spacer' }),
            h('button', { type: 'button', className: 'cs-btn cs-btn--primary', onClick: () => { applyXmlTag(tagName) } }, t('xml.apply')),
          ),
        )
      }

      const button = action => {
        const label = t(`fmt.${action}.aria`)
        const shortcut = shortcutFor(action)
        const title = shortcut === null ? label : t('fmt.tooltipWithShortcut', { format: label, shortcut })
        return h(
          'button',
          {
            key: action,
            ref: action === 'xmlTag' ? xmlButtonRef : undefined,
            type: 'button',
            className: 'cs-fmt',
            'aria-label': label,
            title,
            onMouseDown: event => { event.preventDefault() },
            onClick: () => {
              if (action === 'xmlTag') {
                resetStatus()
                setHeadingOpen(false)
                setXmlOpen(true)
              } else {
                if (applyFormat(action)) setHeadingOpen(false)
              }
            },
          },
          h('span', { className: glyphClass(action), 'aria-hidden': true }, visibleGlyph(action)),
          h('span', null, t(`fmt.${action}`)),
        )
      }

      const headingButton = h(
        'button',
        {
          key: 'heading',
          ref: headingButtonRef,
          type: 'button',
          className: 'cs-fmt',
          'aria-expanded': headingOpen,
          'aria-controls': 'composer-studio-heading-levels',
          'aria-label': t('heading.chooseAria'),
          title: t('heading.chooseAria'),
          onMouseDown: event => { event.preventDefault() },
          onClick: () => { setHeadingOpen(open => !open) },
        },
        h('span', { className: 'cs-fmt-glyph cs-fmt-glyph--heading', 'aria-hidden': true }, 'H'),
        h('span', null, t('fmt.heading')),
        h('span', { className: 'cs-caret', 'aria-hidden': true }, '▾'),
      )
      const headingMenu = headingOpen
        ? h(
          'div',
          {
            key: 'heading-levels',
            ref: headingMenuRef,
            id: 'composer-studio-heading-levels',
            className: 'cs-heading-menu',
            role: 'group',
            'aria-label': t('heading.levelLabel'),
          },
          h(
            'div',
            { className: 'cs-heading-label' },
            h('span', null, t('heading.levelLabel')),
            h('span', { className: 'cs-heading-hint' }, t('heading.toggleHint')),
          ),
          h(
            'div',
            { className: 'cs-heading-options' },
            ...HEADING_LEVELS.map(level => {
              const action = 'heading' + level
              return h(
                'button',
                {
                  key: action,
                  type: 'button',
                  className: 'cs-heading-option' + (activeHeading === level ? ' cs-heading-option--active' : ''),
                  'aria-label': t(`fmt.${action}.aria`),
                  'aria-pressed': activeHeading === level,
                  title: t(`fmt.${action}.aria`),
                  onMouseDown: event => { event.preventDefault() },
                  onClick: () => {
                    if (!applyFormat(action)) return
                    headingReturnFocusRef.current = true
                    setHeadingOpen(false)
                  },
                },
                h('span', { className: 'cs-heading-option-glyph', 'aria-hidden': true }, 'H' + level),
                h('span', null, t(`fmt.${action}`)),
              )
            }),
          ),
        )
        : null

      const sendOption = (value, labelKey, ariaKey) => h(
        'button',
        {
          key: value,
          type: 'button',
          className: 'cs-seg-btn',
          'aria-pressed': ui.sendMode === value,
          'aria-label': t(ariaKey),
          onClick: () => { store.setSendMode(value) },
        },
        t(labelKey),
      )

      return h(
        React.Fragment,
        null,
        h(
          'div',
          { className: 'cs-titlebar' },
          h('div', { className: 'cs-title' }, t('panel.formatTitle')),
          closeButton,
        ),
        h('p', { className: 'cs-note' }, t('panel.formatHint')),
        h('div', { className: 'cs-section-title' }, t('group.inline')),
        h('div', { className: 'cs-grid cs-grid--inline' }, ...INLINE_ACTIONS.map(button)),
        h('div', { className: 'cs-section-title' }, t('group.blocks')),
        h(
          'div',
          { className: 'cs-grid cs-grid--blocks' },
          ...BLOCK_BUTTONS.flatMap(action => {
            if (action !== 'heading') return [button(action)]
            return headingMenu ? [headingButton, headingMenu] : [headingButton]
          }),
        ),
        statusNode,
        !ui.sendPersisted && h('div', { className: 'cs-banner cs-banner--error' }, t('storage.sendUnavailable')),
        h(
          'div',
          { className: 'cs-send-row' },
          h('div', { className: 'cs-send-label' }, t('send.label')),
          h(
            'div',
            { className: 'cs-seg-group', role: 'group', 'aria-label': t('send.label') },
            sendOption('newline', 'send.newline', 'send.newlineAria'),
            sendOption('send', 'send.send', 'send.sendAria'),
          ),
        ),
        h('p', { className: 'cs-note cs-note--compact' }, t('send.shortcutNote')),
      )
    }

    function PromptLibrary({ t, lang, ui, store, onInsert, onClose, guardRef, sessionId }) {
      const presets = ui.presets ?? buildDefaultPresets(t)
      const [view, setView] = useState('list')
      const [editingId, setEditingId] = useState(null)
      const [title, setTitle] = useState('')
      const [body, setBody] = useState('')
      const [initialTitle, setInitialTitle] = useState('')
      const [initialBody, setInitialBody] = useState('')
      const [error, setError] = useState(null)
      const [notice, setNotice] = useState(null)
      const [confirmDelete, setConfirmDelete] = useState(false)
      const [search, setSearch] = useState('')
      const searchRef = useRef(null)
      const titleRef = useRef(null)
      const listRef = useRef(null)
      const importInputRef = useRef(null)
      const exportAnchorRef = useRef(null)
      const inboxSyncingRef = useRef(false)
      const keepDeleteRef = useRef(null)
      const deleteTriggerRef = useRef(null)
      const restoreDeleteFocusRef = useRef(false)

      useLayoutEffect(() => {
        if (view === 'list' && searchRef.current) searchRef.current.focus()
        else if (view === 'form' && !confirmDelete && titleRef.current) titleRef.current.focus()
      }, [view, editingId])

      useEffect(() => {
        if (notice && notice.tone === 'ok') {
          const timer = window.setTimeout(() => { setNotice(null) }, 2600)
          return () => { window.clearTimeout(timer) }
        }
        return undefined
      }, [notice])

      useEffect(() => {
        let cancelled = false
        const syncInbox = async () => {
          if (inboxSyncingRef.current || typeof sessionId !== 'string' || sessionId === '') return
          if (typeof promptInbox.read !== 'function') return
          inboxSyncingRef.current = true
          try {
            let readResult
            try {
              readResult = await promptInbox.read(sessionId)
            } catch (_error) {
              readResult = { ok: false, missing: false }
            }
            if (cancelled) return
            if (!readResult || (readResult.ok === false && readResult.missing === true)) return
            if (readResult.ok !== true || typeof readResult.text !== 'string' || readResult.text === '') {
              setNotice({ tone: 'error', key: 'prompt.inboxFailed' })
              return
            }
            const parsed = parsePromptImport(readResult.text)
            if (!parsed.ok) {
              setNotice({ tone: 'error', key: 'prompt.inboxInvalid' })
              return
            }
            const seen = readPromptInboxSeen()
            const fresh = parsed.prompts.filter(preset => !seen.has(inboxPromptHash(preset)) && !seen.has(presetDuplicateKey(preset)))
            if (fresh.length === 0) return
            const snapshot = store.getSnapshot()
            const latestPresets = snapshot.presets ?? buildDefaultPresets(t)
            const merged = mergeImportedPresets(latestPresets, fresh)
            let persisted = snapshot.presetsPersisted !== false
            if (merged.added > 0) {
              persisted = store.replacePresets(merged.presets)
              if (!cancelled) setSearch('')
            }
            if (!persisted) {
              if (!cancelled) {
                setNotice({ tone: 'error', key: 'prompt.inboxUnsaved', params: { count: Math.max(merged.added, fresh.length) } })
              }
              return
            }
            const acceptedKeys = new Set((merged.accepted || []).map(presetDuplicateKey))
            const existingKeys = new Set(latestPresets.map(presetDuplicateKey))
            const markHashes = [...new Set(fresh
              .filter(preset => acceptedKeys.has(presetDuplicateKey(preset)) || existingKeys.has(presetDuplicateKey(preset)))
              .map(inboxPromptHash))]
            if (markHashes.length > 0) rememberPromptInboxSeen(markHashes)
            if (merged.added === 0) {
              if (!cancelled && merged.skippedOverLimit > 0) {
                setNotice({ tone: 'error', key: 'prompt.inboxFull', params: { skipped: merged.skippedOverLimit, max: MAX_PRESETS } })
              }
              return
            }
            if (!cancelled) {
              setSearch('')
              setNotice({
                tone: 'ok',
                key: merged.skippedOverLimit > 0 ? 'prompt.inboxAddedSkipped' : 'prompt.inboxAdded',
                params: { count: merged.added, skipped: merged.skippedOverLimit },
              })
            }
          } catch (_error) {
            // Inbox sync is best-effort; the local prompt library remains usable.
          } finally {
            inboxSyncingRef.current = false
          }
        }
        void syncInbox()
        return () => { cancelled = true }
      }, [sessionId])

      const needle = search.trim().toLocaleLowerCase(lang)
      const filtered = needle === ''
        ? presets
        : presets.filter(preset => preset.title.toLocaleLowerCase(lang).includes(needle) || preset.body.toLocaleLowerCase(lang).includes(needle))
      const dirty = view === 'form' && (title !== initialTitle || body !== initialBody)
      const requestClose = () => {
        const guard = guardRef && guardRef.current
        if (guard && guard.canClose === false) {
          guard.warn()
          return
        }
        onClose()
      }

      const startNew = () => {
        if (presets.length >= MAX_PRESETS) {
          setNotice({ tone: 'error', key: 'prompt.limit', params: { max: MAX_PRESETS } })
          return
        }
        setNotice(null)
        setError(null)
        setConfirmDelete(false)
        setEditingId(null)
        setTitle('')
        setBody('')
        setInitialTitle('')
        setInitialBody('')
        restoreDeleteFocusRef.current = false
        setView('form')
      }

      const startEdit = preset => {
        setNotice(null)
        setError(null)
        setConfirmDelete(false)
        setEditingId(preset.id)
        setTitle(preset.title)
        setBody(preset.body)
        setInitialTitle(preset.title)
        setInitialBody(preset.body)
        restoreDeleteFocusRef.current = false
        setView('form')
      }

      const backToList = () => {
        setView('list')
        setEditingId(null)
        setError(null)
        setConfirmDelete(false)
        setNotice(null)
        restoreDeleteFocusRef.current = false
      }

      const exportLibrary = () => {
        if (presets.length === 0) {
          setNotice({ tone: 'error', key: 'prompt.exportEmpty' })
          return
        }
        try {
          const text = buildPromptExport(presets)
          const url = URL.createObjectURL(new Blob([text], { type: 'application/json;charset=utf-8' }))
          const anchor = exportAnchorRef.current
          if (!anchor) {
            URL.revokeObjectURL(url)
            setNotice({ tone: 'error', key: 'prompt.exportFailed' })
            return
          }
          anchor.href = url
          anchor.download = 'composer-studio-prompts-' + new Date().toISOString().slice(0, 10) + '.json'
          anchor.click()
          window.setTimeout(() => URL.revokeObjectURL(url), 1000)
          setNotice({ tone: 'ok', key: 'prompt.exported', params: { count: presets.length } })
        } catch (_error) {
          setNotice({ tone: 'error', key: 'prompt.exportFailed' })
        }
      }

      const importFromFile = async event => {
        const file = event.target.files && event.target.files[0]
        event.target.value = ''
        if (!file) return
        if (file.size > PROMPT_IMPORT_MAX_BYTES) {
          setNotice({ tone: 'error', key: 'prompt.importTooLarge' })
          return
        }
        let raw
        try {
          raw = await file.text()
        } catch (_error) {
          setNotice({ tone: 'error', key: 'prompt.importReadFailed' })
          return
        }
        const parsed = parsePromptImport(raw)
        if (!parsed.ok) {
          setNotice({ tone: 'error', key: parsed.reason === 'empty' ? 'prompt.importEmpty' : 'prompt.importInvalid' })
          return
        }
        const merged = mergeImportedPresets(presets, parsed.prompts)
        const skipped = merged.duplicates + merged.skippedOverLimit
        if (merged.added === 0) {
          setNotice({ tone: 'error', key: 'prompt.importNoNew', params: { skipped } })
          return
        }
        const persisted = store.replacePresets(merged.presets)
        setSearch('')
        if (!persisted) {
          setNotice({ tone: 'error', key: 'prompt.importedUnsaved', params: { count: merged.added } })
          return
        }
        setNotice({
          tone: 'ok',
          key: skipped > 0 ? 'prompt.importedSkipped' : 'prompt.imported',
          params: { count: merged.added, skipped },
        })
      }

      const cancelConfirmDelete = () => {
        if (!confirmDelete) return
        restoreDeleteFocusRef.current = true
        setConfirmDelete(false)
        setError(null)
      }

      useLayoutEffect(() => {
        if (!guardRef) return undefined
        const warn = () => {
          if (confirmDelete) {
            restoreDeleteFocusRef.current = true
            setConfirmDelete(false)
            setError(null)
            return
          }
          if (dirty) {
            setError(null)
            setNotice({ tone: 'error', key: 'prompt.unsaved' })
          }
        }
        guardRef.current = {
          canClose: view !== 'form' || (!dirty && !confirmDelete),
          warn,
        }
        return () => {
          guardRef.current = { canClose: true, warn() {} }
        }
      }, [guardRef, view, dirty, confirmDelete])

      useLayoutEffect(() => {
        if (confirmDelete) {
          if (keepDeleteRef.current) keepDeleteRef.current.focus()
          return
        }
        if (restoreDeleteFocusRef.current && deleteTriggerRef.current) {
          restoreDeleteFocusRef.current = false
          deleteTriggerRef.current.focus()
        }
      }, [confirmDelete, view])

      const save = () => {
        const name = title.trim()
        if (name === '') { setError('prompt.nameRequired'); return }
        if (body.trim() === '') { setError('prompt.bodyRequired'); return }
        let next
        if (editingId !== null) {
          next = presets.map(preset => preset.id === editingId
            ? { ...preset, title: name.slice(0, MAX_TITLE), body: body.slice(0, MAX_BODY) }
            : preset)
        } else {
          if (presets.length >= MAX_PRESETS) {
            setError(null)
            setNotice({ tone: 'error', key: 'prompt.limit', params: { max: MAX_PRESETS } })
            return
          }
          next = [{ id: newId(), title: name.slice(0, MAX_TITLE), body: body.slice(0, MAX_BODY) }, ...presets]
        }
        const persisted = store.replacePresets(next)
        setSearch('')
        restoreDeleteFocusRef.current = false
        setView('list')
        setEditingId(null)
        setError(null)
        setConfirmDelete(false)
        setNotice(persisted
          ? { tone: 'ok', key: 'prompt.saved' }
          : { tone: 'error', key: 'prompt.saveFailed' })
      }

      const remove = () => {
        if (editingId === null) return
        const next = presets.filter(preset => preset.id !== editingId)
        const persisted = store.replacePresets(next)
        setSearch('')
        restoreDeleteFocusRef.current = false
        setView('list')
        setEditingId(null)
        setConfirmDelete(false)
        setError(null)
        setNotice(persisted
          ? { tone: 'ok', key: 'prompt.deleted' }
          : { tone: 'error', key: 'prompt.saveFailed' })
      }

      const insert = prompt => {
        if (onInsert(prompt.body)) return
        setNotice({ tone: 'error', key: 'prompt.stale' })
      }

      const headerButton = () => h(
        'button',
        {
          type: 'button',
          className: 'cs-iconbtn',
          'aria-label': t('panel.close'),
          title: t('panel.close'),
          onClick: requestClose,
        },
        h(CloseIcon, { size: 14 }),
      )

      if (view === 'form') {
        const editingExisting = editingId !== null
        return h(
          React.Fragment,
          null,
          h(
            'div',
            { className: 'cs-titlebar' },
            h(
              'div',
              { className: 'cs-row cs-grow' },
              h(
                'button',
                {
                  type: 'button',
                  className: 'cs-iconbtn',
                  'aria-label': t('prompt.back'),
                  title: t('prompt.back'),
                  onClick: backToList,
                },
                h(BackIcon, { size: 14 }),
              ),
              h('div', { className: 'cs-title' }, t(editingExisting ? 'prompt.editTitle' : 'prompt.newTitle')),
            ),
            headerButton(),
          ),
          h(
            'label',
            { className: 'cs-label' },
            h('span', null, t('prompt.nameLabel')),
            h('input', {
              ref: titleRef,
              className: 'cs-field',
              type: 'text',
              value: title,
              maxLength: MAX_TITLE,
              placeholder: t('prompt.namePlaceholder'),
              'aria-label': t('prompt.nameLabel'),
              onChange: event => { setTitle(event.target.value); setError(null); setNotice(null) },
            }),
          ),
          h(
            'label',
            { className: 'cs-label' },
            h('span', null, t('prompt.bodyLabel')),
            h('textarea', {
              className: 'cs-field cs-textarea',
              value: body,
              maxLength: MAX_BODY,
              placeholder: t('prompt.bodyPlaceholder'),
              'aria-label': t('prompt.bodyLabel'),
              onChange: event => { setBody(event.target.value); setError(null); setNotice(null) },
            }),
          ),
          error && h('div', { className: 'cs-banner cs-banner--error', role: 'alert' }, t(error)),
          notice && h('div', { className: 'cs-banner' + (notice.tone === 'error' ? ' cs-banner--error' : ''), role: notice.tone === 'error' ? 'alert' : 'status' }, t(notice.key, notice.params || {})),
          confirmDelete
            ? h(
              'div',
              { className: 'cs-confirm', role: 'alertdialog', 'aria-label': t('prompt.delete') },
              h('div', { className: 'cs-confirm-text' }, t('prompt.deleteConfirm', { title: title.trim() || t('prompt.nameLabel') })),
              h(
                'div',
                { className: 'cs-row cs-row--end' },
                h('button', { ref: keepDeleteRef, type: 'button', className: 'cs-btn', onClick: cancelConfirmDelete }, t('prompt.keep')),
                h('button', { type: 'button', className: 'cs-btn cs-btn--danger cs-btn--solid', onClick: remove }, t('prompt.confirmDelete')),
              ),
            )
            : h(
              'div',
              { className: 'cs-form-actions' },
              editingExisting && h(
                'button',
                { ref: deleteTriggerRef, type: 'button', className: 'cs-btn cs-btn--danger', onClick: () => { setConfirmDelete(true); setError(null); setNotice(null) } },
                t('prompt.delete'),
              ),
              h('span', { className: 'cs-spacer' }),
              h('button', { type: 'button', className: 'cs-btn', onClick: backToList }, t('prompt.cancel')),
              h('button', { type: 'button', className: 'cs-btn cs-btn--primary', onClick: save }, t('prompt.save')),
            ),
        )
      }

      return h(
        React.Fragment,
        null,
        h(
          'div',
          { className: 'cs-titlebar' },
          h('div', { className: 'cs-title' }, t('panel.promptsTitle')),
          h(
            'div',
            { className: 'cs-row' },
            h(
              'button',
              {
                type: 'button',
                className: 'cs-btn cs-btn--primary cs-btn--small',
                disabled: presets.length >= MAX_PRESETS,
                title: presets.length >= MAX_PRESETS ? t('prompt.limit', { max: MAX_PRESETS }) : t('prompt.newAria'),
                'aria-label': t('prompt.newAria'),
                onClick: startNew,
              },
              h(PlusIcon, { size: 12 }),
              h('span', null, t('prompt.new')),
            ),
            headerButton(),
          ),
        ),
        h(
          'div',
          { className: 'cs-search-wrap' },
          h('span', { className: 'cs-search-icon', 'aria-hidden': true }, h(SearchIcon, { size: 14 })),
          h('input', {
            ref: searchRef,
            type: 'search',
            className: 'cs-field cs-search',
            value: search,
            placeholder: t('prompt.searchPlaceholder'),
            'aria-label': t('prompt.searchAria'),
            title: t('prompt.insertHint'),
            onChange: event => { setSearch(event.target.value); setNotice(null) },
          }),
        ),
        notice && h('div', { className: 'cs-banner' + (notice.tone === 'error' ? ' cs-banner--error' : ''), role: notice.tone === 'error' ? 'alert' : 'status' }, t(notice.key, notice.params || {})),
        !ui.presetsPersisted && h('div', { className: 'cs-banner cs-banner--error' }, t('storage.presetsUnavailable')),
        h('p', { className: 'cs-note cs-note--compact' }, t('prompt.skillHint')),
        presets.length === 0
          ? h(
            'div',
            { className: 'cs-empty' },
            h('span', null, t('prompt.empty')),
            h('button', { type: 'button', className: 'cs-btn cs-btn--primary', onClick: startNew }, t('prompt.newAria')),
          )
          : filtered.length === 0
            ? h('div', { className: 'cs-empty' }, h('span', null, t('prompt.noMatch')))
            : h(
              'ul',
              { ref: listRef, className: 'cs-prompt-list', 'aria-label': t('panel.promptsTitle') },
              ...filtered.map(preset => h(
                'li',
                { key: preset.id, className: 'cs-prompt-row' },
                h(
                  'button',
                  {
                    type: 'button',
                    className: 'cs-prompt-main',
                    'aria-label': t('prompt.insertAria', { title: preset.title }),
                    title: t('prompt.insertHint'),
                    onClick: () => { insert(preset) },
                  },
                  h('span', { className: 'cs-prompt-title' }, preset.title),
                  h('span', { className: 'cs-prompt-preview' }, preset.body),
                ),
                h(
                  'div',
                  { className: 'cs-prompt-actions' },
                  h('button', {
                    type: 'button',
                    className: 'cs-mini',
                    'aria-label': t('prompt.editAria', { title: preset.title }),
                    title: t('prompt.edit'),
                    onClick: () => { startEdit(preset) },
                  }, t('prompt.edit')),
                  h('button', {
                    type: 'button',
                    className: 'cs-mini cs-mini--danger',
                    'aria-label': t('prompt.deleteAria', { title: preset.title }),
                    title: t('prompt.delete'),
                    onClick: () => { startEdit(preset); setConfirmDelete(true) },
                  }, t('prompt.delete')),
                ),
              )),
            ),
        h('p', { className: 'cs-note cs-note--compact' }, t('prompt.insertHint')),
        h(
          'div',
          { className: 'cs-footerbar' },
          h('span', { className: 'cs-footer-note' }, t('prompt.footer')),
          h(
            'div',
            { className: 'cs-row' },
            h(
              'button',
              {
                type: 'button',
                className: 'cs-btn cs-btn--small',
                'aria-label': t('prompt.exportAria'),
                title: t('prompt.exportHelp'),
                onClick: exportLibrary,
              },
              t('prompt.export'),
            ),
            h(
              'button',
              {
                type: 'button',
                className: 'cs-btn cs-btn--small',
                'aria-label': t('prompt.importAria'),
                title: t('prompt.importHelp'),
                onClick: () => { if (importInputRef.current) importInputRef.current.click() },
              },
              t('prompt.import'),
            ),
            h('input', {
              ref: importInputRef,
              type: 'file',
              accept: '.json,application/json',
              hidden: true,
              'aria-hidden': true,
              tabIndex: -1,
              onChange: importFromFile,
            }),
            h('a', {
              ref: exportAnchorRef,
              href: undefined,
              download: undefined,
              hidden: true,
              'aria-hidden': true,
              tabIndex: -1,
              'data-composer-studio': 'prompt-export-anchor',
            }),
          ),
        ),
      )
    }

    function makeToolbar(ctx, store) {
      return function ComposerToolbar({ useInput, inputActions, sessionId, useDocumentPortal }) {
        const input = useInput(value => value)
        const translator = useTranslator(ctx)
        const { t, isApple, active: lang } = translator
        const ui = useSyncExternalStore(
          listener => store.subscribe(listener),
          () => store.getSnapshot(),
          () => store.getSnapshot(),
        )
        const draftBackupActions = useComposerDraftBackup(sessionId, input, inputActions, store)
        const Portal = useDocumentPortal()
        const [panel, setPanel] = useState(null)
        const [anchor, setAnchor] = useState(null)
        const [status, setStatus] = useState(null)
        const [confirmRestore, setConfirmRestore] = useState(false)
        const [formatStartInXml, setFormatStartInXml] = useState(false)
        const [formatOpenSeq, setFormatOpenSeq] = useState(0)
        const [composerHeight, setComposerHeight] = useState(() => readComposerHeight())
        const [viewportHeight, setViewportHeight] = useState(() => (Number.isFinite(window.innerHeight) ? window.innerHeight : 900))
        const rootRef = useRef(null)
        const formatBtnRef = useRef(null)
        const promptsBtnRef = useRef(null)
        const popupRef = useRef(null)
        const focusPanelRef = useRef(false)
        const formatSubmenuRef = useRef(null)
        const xmlCapturedSpanRef = useRef(null)
        const lastActionFailureRef = useRef(null)
        const composerHeightRef = useRef(composerHeight)
        composerHeightRef.current = composerHeight
        const lastResizePointerDownRef = useRef(0)
        const promptGuardRef = useRef({ canClose: true, warn() {} })
        const draftBackupStatus = sessionId !== undefined && ui.draftStatus
          ? (ui.draftStatus[sessionId] || null)
          : null
        const compose = {
          sessionId,
          input,
          inputActions,
          panel,
          ui,
          t,
          isApple,
          lang,
          rootRef,
          formatBtnRef,
          promptsBtnRef,
          popupRef,
          formatSubmenuRef,
        }

        const focusEditor = useCallback(() => {
          const card = rootRef.current && rootRef.current.closest('[data-composer-card]')
          const editable = card && card.querySelector('[contenteditable="true"]')
          if (editable && typeof editable.focus === 'function') {
            try { editable.focus({ preventScroll: true }) } catch (_error) { editable.focus() }
          }
        }, [])

        const clearPanel = useCallback(() => {
          xmlCapturedSpanRef.current = null
          setPanel(null)
          setAnchor(null)
          setStatus(null)
        }, [])

        const closePanel = useCallback((restoreFocus = false) => {
          xmlCapturedSpanRef.current = null
          setPanel(null)
          setAnchor(null)
          setStatus(null)
          if (restoreFocus) window.setTimeout(focusEditor, 0)
        }, [focusEditor])

        const tryClosePanel = useCallback((restoreFocus = false) => {
          const guard = promptGuardRef.current
          if (guard && guard.canClose === false) {
            guard.warn()
            return false
          }
          closePanel(restoreFocus)
          return true
        }, [closePanel])

        const openPanel = useCallback((kind, button, preserveStatus = false, focusPanel = false) => {
          const element = button || (kind === 'format' ? formatBtnRef.current : promptsBtnRef.current)
          if (!element) return
          const rect = element.getBoundingClientRect()
          xmlCapturedSpanRef.current = null
          if (kind === 'format') setFormatStartInXml(false)
          setAnchor({ left: rect.left, top: rect.top, bottom: rect.bottom })
          focusPanelRef.current = focusPanel && kind === 'format'
          setPanel(kind)
          if (!preserveStatus) setStatus(null)
        }, [])

        const reportActionFailure = (key, params) => {
          const failure = { key, ...(params === undefined ? {} : { params }) }
          lastActionFailureRef.current = failure
          setStatus({ tone: 'error', ...failure })
          return false
        }

        const applyFormat = (action, spanOverride) => {
          const current = input
          if (!current || !inputActions || ['adjudicating', 'submitting', 'sending'].includes(current.phase)) {
            return reportActionFailure('status.busy')
          }
          const card = rootRef.current && rootRef.current.closest('[data-composer-card]')
          if (card && card.querySelector('[data-composer-quote]')) {
            return reportActionFailure('status.quoteUnavailable')
          }
          let span
          if (spanOverride) {
            if (spanOverride.draftRev !== current.draftRev) {
              return reportActionFailure('status.stale')
            }
            span = spanOverride
          } else {
            span = inputActions.captureInsertion()
          }
          const result = computeFormat(current.draft, current.occurrences, span, action)
          if (!result.ok) {
            return reportActionFailure(BLOCK_REASONS[result.reason] || 'status.noop')
          }
          const applied = inputActions.insertText(result.replacement, {
            start: result.detectStart,
            end: result.detectEnd,
            draftRev: span.draftRev,
          })
          if (!applied) {
            return reportActionFailure('status.stale')
          }
          lastActionFailureRef.current = null
          setStatus({
            tone: result.mode === 'removed' ? 'info' : 'ok',
            key: result.mode === 'removed' ? 'status.removed' : 'status.applied',
            params: { format: t(`fmt.${action}`) },
          })
          return true
        }

        const applyXmlTag = (rawTag, spanOverride) => {
          const current = input
          if (!current || !inputActions || ['adjudicating', 'submitting', 'sending'].includes(current.phase)) {
            return reportActionFailure('status.busy')
          }
          const card = rootRef.current && rootRef.current.closest('[data-composer-card]')
          if (card && card.querySelector('[data-composer-quote]')) {
            return reportActionFailure('status.quoteUnavailable')
          }
          let span
          if (spanOverride) {
            if (spanOverride.draftRev !== current.draftRev) {
              return reportActionFailure('status.stale')
            }
            span = spanOverride
          } else if (xmlCapturedSpanRef.current) {
            const captured = xmlCapturedSpanRef.current
            if (captured.draftRev === current.draftRev) {
              span = captured
            } else {
              xmlCapturedSpanRef.current = null
              span = inputActions.captureInsertion()
            }
          } else {
            span = inputActions.captureInsertion()
          }
          const result = computeXmlTagFormat(current.draft, current.occurrences, span, rawTag)
          if (!result.ok) {
            return reportActionFailure(XML_TAG_REASONS[result.reason] || 'status.noop')
          }
          const applied = inputActions.insertText(result.replacement, {
            start: result.detectStart,
            end: result.detectEnd,
            draftRev: span.draftRev,
          })
          if (!applied) {
            xmlCapturedSpanRef.current = null
            return reportActionFailure('status.stale')
          }
          xmlCapturedSpanRef.current = null
          lastActionFailureRef.current = null
          setStatus({
            tone: result.mode === 'removed' ? 'info' : 'ok',
            key: result.mode === 'removed' ? 'status.xmlRemoved' : 'status.xmlApplied',
            params: { tag: result.tag },
          })
          return true
        }

        const cutSelection = spanOverride => {
          const current = input
          if (!current || !inputActions || ['adjudicating', 'submitting', 'sending'].includes(current.phase)) {
            return reportActionFailure('status.busy')
          }
          if (!spanOverride || spanOverride.draftRev !== current.draftRev) return reportActionFailure('status.stale')
          if (spanOverride.start === spanOverride.end) return reportActionFailure('status.selection')
          if (!inputActions.insertText('', spanOverride)) return reportActionFailure('status.stale')
          lastActionFailureRef.current = null
          return true
        }

        const pasteTextAtSelection = (text, spanOverride) => {
          const current = input
          if (typeof text !== 'string') return reportActionFailure('status.noop')
          if (!current || !inputActions || ['adjudicating', 'submitting', 'sending'].includes(current.phase)) {
            return reportActionFailure('status.busy')
          }
          if (!spanOverride || spanOverride.draftRev !== current.draftRev) return reportActionFailure('status.stale')
          if (text === '') return true
          if (!inputActions.insertText(text, spanOverride)) return reportActionFailure('status.stale')
          lastActionFailureRef.current = null
          return true
        }

        const openXmlFromSelection = spanOverride => {
          if (!input || !formatBtnRef.current || !spanOverride || spanOverride.draftRev !== input.draftRev) return false
          if (panel === 'prompts' && promptGuardRef.current.canClose === false) {
            promptGuardRef.current.warn()
            return false
          }
          xmlCapturedSpanRef.current = {
            start: spanOverride.start,
            end: spanOverride.end,
            draftRev: spanOverride.draftRev,
          }
          window.setTimeout(() => {
            const button = formatBtnRef.current
            if (!button) {
              xmlCapturedSpanRef.current = null
              return
            }
            const rect = button.getBoundingClientRect()
            setAnchor({ left: rect.left, top: rect.top, bottom: rect.bottom })
            focusPanelRef.current = false
            setFormatStartInXml(true)
            setFormatOpenSeq(sequence => sequence + 1)
            setPanel('format')
            setStatus(null)
          }, 140)
          return true
        }

        const openFullFormatFromSelection = () => {
          if (!formatBtnRef.current) return false
          if (panel === 'prompts' && promptGuardRef.current.canClose === false) {
            promptGuardRef.current.warn()
            return false
          }
          xmlCapturedSpanRef.current = null
          window.setTimeout(() => {
            const button = formatBtnRef.current
            if (!button) return
            const rect = button.getBoundingClientRect()
            setAnchor({ left: rect.left, top: rect.top, bottom: rect.bottom })
            focusPanelRef.current = true
            setFormatStartInXml(false)
            setFormatOpenSeq(sequence => sequence + 1)
            setPanel('format')
            setStatus(null)
          }, 140)
          return true
        }

        const getComposerScroll = () => {
          const card = rootRef.current && rootRef.current.closest('[data-composer-card]')
          return card ? card.querySelector('[data-input-scroll]') : null
        }

        const resetComposerHeight = () => {
          composerHeightRef.current = null
          setComposerHeight(null)
          clearComposerHeight()
        }

        const onResizePointerDown = event => {
          if (event.pointerType === 'mouse' && event.button !== 0) return
          if (event.isPrimary === false) return
          event.preventDefault()
          const now = Date.now()
          if (now - lastResizePointerDownRef.current < 320) {
            lastResizePointerDownRef.current = 0
            resetComposerHeight()
            return
          }
          lastResizePointerDownRef.current = now
          const scroll = getComposerScroll()
          if (!scroll) return
          const pointerId = event.pointerId
          const startY = event.clientY
          const startHeight = composerHeightRef.current === null
            ? scroll.getBoundingClientRect().height
            : clampComposerHeight(composerHeightRef.current)
          let nextHeight = Math.round(startHeight)
          let changed = false
          const onMove = moveEvent => {
            if (moveEvent.pointerId !== pointerId) return
            moveEvent.preventDefault()
            const next = clampComposerHeight(startHeight + (startY - moveEvent.clientY))
            if (next === nextHeight) return
            nextHeight = next
            changed = true
            composerHeightRef.current = next
            setComposerHeight(next)
          }
          const finish = endEvent => {
            if (endEvent.pointerId !== pointerId) return
            window.removeEventListener('pointermove', onMove, true)
            window.removeEventListener('pointerup', finish, true)
            window.removeEventListener('pointercancel', finish, true)
            if (changed) writeComposerHeight(nextHeight)
          }
          window.addEventListener('pointermove', onMove, true)
          window.addEventListener('pointerup', finish, true)
          window.addEventListener('pointercancel', finish, true)
        }

        const onResizeKeyDown = event => {
          if (event.key !== 'ArrowUp' && event.key !== 'ArrowDown' && event.key !== 'Home') return
          event.preventDefault()
          if (event.key === 'Home') {
            resetComposerHeight()
            return
          }
          const scroll = getComposerScroll()
          const base = composerHeightRef.current === null
            ? (scroll ? scroll.getBoundingClientRect().height : COMPOSER_HEIGHT_MIN)
            : composerHeightRef.current
          const next = clampComposerHeight(base + (event.key === 'ArrowUp' ? 24 : -24))
          composerHeightRef.current = next
          setComposerHeight(next)
          writeComposerHeight(next)
        }

        const insertPreset = body => {
          if (!inputActions) return false
          const applied = inputActions.insertText(body, inputActions.captureInsertion())
          if (!applied) return false
          xmlCapturedSpanRef.current = null
          setPanel(null)
          setAnchor(null)
          setStatus(null)
          window.setTimeout(focusEditor, 0)
          return true
        }

        const togglePanel = (kind, button, fromKeyboard = false) => {
          if (panel === kind) {
            tryClosePanel(true)
            return
          }
          const leavingPrompts = panel === 'prompts'
          if (leavingPrompts && promptGuardRef.current.canClose === false) {
            promptGuardRef.current.warn()
            return
          }
          openPanel(kind, button, false, fromKeyboard)
          if (leavingPrompts && kind === 'format' && !fromKeyboard) window.setTimeout(focusEditor, 0)
        }

        // Keep the latest render's values reachable from the stable document
        // listeners without re-registering on every keystroke.
        const latest = useRef({})
        latest.current = {
          ...compose,
          applyFormat,
          cutSelection,
          pasteTextAtSelection,
          openXmlFromSelection,
          openFullFormatFromSelection,
          openPanel,
          closePanel,
          tryClosePanel,
          insertPreset,
          focusEditor,
          setStatus,
          lastActionFailureRef,
        }

        const selectionRuntimeRef = useRef(null)
        if (selectionRuntimeRef.current === null) {
          selectionRuntimeRef.current = {
            applyFormat: (action, span) => latest.current.applyFormat(action, span),
            cutSelection: span => latest.current.cutSelection(span),
            pasteTextAtSelection: (text, span) => latest.current.pasteTextAtSelection(text, span),
            openXmlFromSelection: span => latest.current.openXmlFromSelection(span),
            openFullFormatFromSelection: () => latest.current.openFullFormatFromSelection(),
            getLastFailure: () => latest.current.lastActionFailureRef.current,
          }
        }

        useEffect(() => {
          if (typeof sessionId !== 'string' || sessionId === '') return undefined
          const runtime = selectionRuntimeRef.current
          selectionMenuRuntimes.set(sessionId, runtime)
          return () => {
            if (selectionMenuRuntimes.get(sessionId) === runtime) selectionMenuRuntimes.delete(sessionId)
          }
        }, [sessionId])

        useEffect(() => {
          xmlCapturedSpanRef.current = null
          setPanel(null)
          setAnchor(null)
          setStatus(null)
          setFormatStartInXml(false)
        }, [sessionId])

        useEffect(() => {
          setConfirmRestore(false)
        }, [sessionId, draftBackupStatus && draftBackupStatus.kind])

        useLayoutEffect(() => {
          if (panel !== 'format' || !focusPanelRef.current) return undefined
          focusPanelRef.current = false
          const first = popupRef.current && popupRef.current.querySelector('.cs-fmt')
          if (first && typeof first.focus === 'function') first.focus()
          return undefined
        }, [panel, formatOpenSeq])

        useEffect(() => {
          const onViewportResize = () => { setViewportHeight(window.innerHeight) }
          window.addEventListener('resize', onViewportResize)
          return () => { window.removeEventListener('resize', onViewportResize) }
        }, [])

        useEffect(() => {
          const onContextMenu = event => {
            const current = latest.current
            const card = current.rootRef.current && current.rootRef.current.closest('[data-composer-card]')
            const target = event.target instanceof Element
              ? event.target
              : event.target && event.target.parentElement
            if (!card || !target || !card.contains(target)) return
            const editable = target.closest('[contenteditable="true"]')
            if (!editable || !card.contains(editable)) return
            if (current.panel !== null || !current.inputActions) return
            const span = current.inputActions.captureInsertion()
            if (!span || span.end <= span.start) return

            const domSelection = window.getSelection()
            let selectedText = domSelection && domSelection.rangeCount > 0 ? domSelection.toString() : ''
            try {
              const mapped = mapDetectToClipboard(
                current.input.draft,
                orderedOccurrences(current.input.occurrences),
                span.start,
                span.end,
              )
              if (!mapped.blocked) selectedText = current.input.draft.slice(mapped.start, mapped.end)
            } catch (_error) {
              // Fall back to the DOM selection text.
            }

            let x = event.clientX
            let y = event.clientY
            if (x === 0 && y === 0) {
              const rangeRect = domSelection && domSelection.rangeCount > 0
                ? domSelection.getRangeAt(0).getBoundingClientRect()
                : null
              const box = rangeRect && (rangeRect.width > 0 || rangeRect.height > 0)
                ? rangeRect
                : editable.getBoundingClientRect()
              x = Math.round(box.left)
              y = Math.round(box.bottom)
            }
            event.preventDefault()
            event.stopPropagation()
            ctx.contextMenus.open({
              kind: SELECTION_MENU_TARGET,
              value: {
                sessionId: current.sessionId,
                start: span.start,
                end: span.end,
                draftRev: span.draftRev,
                text: selectedText,
              },
            }, { x, y })
          }
          document.addEventListener('contextmenu', onContextMenu, true)
          return () => { document.removeEventListener('contextmenu', onContextMenu, true) }
        }, [])

        useEffect(() => {
          if (panel === null) return undefined
          const onPointerDown = event => {
            const target = event.target
            if (popupRef.current && popupRef.current.contains(target)) return
            if (rootRef.current && rootRef.current.contains(target)) return
            if (panel === 'prompts') tryClosePanel(false)
            else clearPanel()
          }
          const onResize = () => {
            if (panel === 'prompts') tryClosePanel(false)
            else clearPanel()
          }
          document.addEventListener('pointerdown', onPointerDown, true)
          window.addEventListener('resize', onResize)
          return () => {
            document.removeEventListener('pointerdown', onPointerDown, true)
            window.removeEventListener('resize', onResize)
          }
        }, [panel, clearPanel, tryClosePanel])

        useEffect(() => {
          let composing = false
          let composingUntil = 0
          const onCompositionStart = () => { composing = true }
          const onCompositionEnd = () => {
            composing = false
            composingUntil = Date.now() + 30
          }
          const onKeyDown = event => {
            const current = latest.current
            const inComposition = composing || Date.now() < composingUntil || event.isComposing || event.keyCode === 229
            if (event.key === 'Escape' && current.panel !== null && !inComposition) {
              event.preventDefault()
              event.stopImmediatePropagation()
              const submenu = current.formatSubmenuRef && current.formatSubmenuRef.current
              if (submenu && typeof submenu.isOpen === 'function' && submenu.isOpen()) {
                submenu.close()
                return
              }
              current.tryClosePanel(true)
              return
            }
            const card = current.rootRef.current && current.rootRef.current.closest('[data-composer-card]')
            if (!card || !(event.target instanceof Element) || !card.contains(event.target)) return
            const editable = event.target.closest('[contenteditable="true"]')
            if (!editable || !card.contains(editable)) return
            if (inComposition) return
            const key = event.key.toLowerCase()
            const modifier = event.ctrlKey || event.metaKey
            if (modifier && !event.altKey && !event.shiftKey && (key === 'b' || key === 'i')) {
              event.preventDefault()
              event.stopImmediatePropagation()
              const ok = current.applyFormat(key === 'b' ? 'bold' : 'italic')
              if (!ok && current.panel === null) current.openPanel('format', undefined, true)
              return
            }
            if (event.key === 'Enter' && !event.shiftKey && !event.ctrlKey && !event.metaKey && !event.altKey) {
              if (current.ui.sendMode !== 'newline') return
              // Only a highlighted menu option consumes Enter. An open menu
              // without a highlight would make the host submit the draft.
              if (card.querySelector('[data-trigger-menu] [role="listbox"][aria-activedescendant]')) return
              event.preventDefault()
              event.stopImmediatePropagation()
              const actions = current.inputActions
              if (!actions) return
              const applied = actions.insertText('\n', actions.captureInsertion())
              if (!applied) current.setStatus({ tone: 'error', key: 'status.stale' })
            }
          }
          document.addEventListener('compositionstart', onCompositionStart, true)
          document.addEventListener('compositionend', onCompositionEnd, true)
          document.addEventListener('keydown', onKeyDown, true)
          return () => {
            document.removeEventListener('compositionstart', onCompositionStart, true)
            document.removeEventListener('compositionend', onCompositionEnd, true)
            document.removeEventListener('keydown', onKeyDown, true)
          }
        }, [])

        const disabled = !inputActions
        const formatOpen = panel === 'format'
        const promptsOpen = panel === 'prompts'
        const maxResizeHeight = Math.max(
          COMPOSER_HEIGHT_MIN,
          Math.min(COMPOSER_HEIGHT_MAX, Math.round(viewportHeight - 240)),
        )
        const resizeValue = composerHeight === null
          ? Math.min(336, maxResizeHeight)
          : clampComposerHeight(composerHeight, viewportHeight)
        const effectiveComposerHeight = composerHeight === null ? null : resizeValue
        const composerHeightCss = effectiveComposerHeight === null
          ? ''
          : `[data-composer-card]:has(.cs-resize-handle[data-cs-height="${effectiveComposerHeight}"]) [data-input-scroll] { height: ${effectiveComposerHeight}px; max-height: ${effectiveComposerHeight}px; }`
        const activeHeadingLevel = panel === 'format' && input && inputActions
          ? headingLevelAtSelection(input.draft, input.occurrences, inputActions.captureInsertion())
          : null
        let popup = null
        if (panel !== null && anchor !== null) {
          popup = h(
            Portal,
            null,
            h(
              'div',
              {
                ref: popupRef,
                className: 'cs-popup cs-scope',
                role: 'dialog',
                'aria-label': panel === 'format' ? t('panel.formatTitle') : t('panel.promptsTitle'),
                'data-composer-studio-panel': panel,
                tabIndex: -1,
                style: popupStyle(panel, anchor),
              },
              panel === 'format'
                ? h(FormatPanel, {
                  key: 'format-panel-' + formatOpenSeq,
                  t,
                  isApple,
                  ui,
                  store,
                  status,
                  applyFormat,
                  applyXmlTag,
                  resetStatus: () => { setStatus(null) },
                  onXmlViewClosed: () => { xmlCapturedSpanRef.current = null },
                  closePanel: () => { closePanel(true) },
                  initialXml: formatStartInXml,
                  activeHeading: activeHeadingLevel,
                  submenuRef: formatSubmenuRef,
                })
                : h(PromptLibrary, {
                  t,
                  lang,
                  ui,
                  store,
                  sessionId,
                  onInsert: insertPreset,
                  onClose: () => { closePanel(true) },
                  guardRef: promptGuardRef,
                }),
            ),
          )
        }

        const renderDraftBackupNotice = () => {
          if (!draftBackupStatus) return null
          if (draftBackupStatus.kind === 'unavailable') {
            return h(
              'span',
              {
                key: 'draft-backup',
                className: 'cs-draft-notice',
                role: 'status',
                'aria-live': 'polite',
                title: t('draft.unavailableHelp'),
              },
              h('span', { className: 'cs-draft-chip cs-draft-chip--error' }, t('draft.unavailableShort')),
            )
          }
          if (draftBackupStatus.kind !== 'conflict') return null
          if (confirmRestore) {
            return h(
              'span',
              { key: 'draft-backup', className: 'cs-draft-notice', role: 'group', 'aria-label': t('draft.label') },
              h('span', { className: 'cs-draft-chip cs-draft-chip--warn' }, t('draft.confirmReplace')),
              h(
                'button',
                {
                  type: 'button',
                  className: 'cs-draft-chip cs-draft-chip--action',
                  title: t('draft.conflictHelp'),
                  onClick: () => {
                    draftBackupActions.restoreBackup()
                    setConfirmRestore(false)
                    window.setTimeout(focusEditor, 0)
                  },
                },
                t('draft.confirmRestore'),
              ),
              h(
                'button',
                {
                  type: 'button',
                  className: 'cs-draft-chip',
                  onClick: () => { setConfirmRestore(false) },
                },
                t('prompt.cancel'),
              ),
            )
          }
          return h(
            'span',
            { key: 'draft-backup', className: 'cs-draft-notice', role: 'group', 'aria-label': t('draft.label') },
            h(
              'button',
              {
                type: 'button',
                className: 'cs-draft-chip cs-draft-chip--action',
                title: t('draft.conflictHelp'),
                onClick: () => { setConfirmRestore(true) },
              },
              t('draft.restore'),
            ),
            h(
              'button',
              {
                type: 'button',
                className: 'cs-draft-chip',
                title: t('draft.dismissHelp'),
                onClick: () => {
                  draftBackupActions.dismissConflict()
                  setConfirmRestore(false)
                  window.setTimeout(focusEditor, 0)
                },
              },
              t('draft.dismiss'),
            ),
          )
        }

        return h(
          React.Fragment,
          null,
          h('style', null, STYLE),
          composerHeightCss === '' ? null : h('style', { key: 'cs-composer-height' }, composerHeightCss),
          h(
            'div',
            { ref: rootRef, className: 'cs-root cs-scope', role: 'group', 'aria-label': t('toolbar.aria'), 'data-composer-studio': 'toolbar' },
            h(
              'button',
              {
                ref: formatBtnRef,
                type: 'button',
                className: 'cs-trigger',
                'aria-haspopup': 'dialog',
                'aria-expanded': formatOpen,
                'aria-label': t('action.formatAria'),
                title: t('action.formatAria'),
                disabled,
                onMouseDown: event => { event.preventDefault() },
                onClick: event => { togglePanel('format', event.currentTarget, event.detail === 0) },
              },
              h(FormatIcon, { size: 14 }),
              h('span', { className: 'cs-trigger-label' }, t('action.format')),
            ),
            h(
              'button',
              {
                ref: promptsBtnRef,
                type: 'button',
                className: 'cs-trigger',
                'aria-haspopup': 'dialog',
                'aria-expanded': promptsOpen,
                'aria-label': t('action.promptsAria'),
                title: t('action.promptsAria'),
                disabled,
                onMouseDown: event => { event.preventDefault() },
                onClick: event => { togglePanel('prompts', event.currentTarget, event.detail === 0) },
              },
              h(PromptIcon, { size: 14 }),
              h('span', { className: 'cs-trigger-label' }, t('action.prompts')),
            ),
            h(
              'div',
              {
                className: 'cs-resize-handle',
                role: 'slider',
                tabIndex: 0,
                'aria-label': t('resize.label'),
                'aria-orientation': 'vertical',
                'aria-valuemin': COMPOSER_HEIGHT_MIN,
                'aria-valuemax': maxResizeHeight,
                'aria-valuenow': resizeValue,
                'aria-valuetext': composerHeight === null ? t('resize.auto') : `${resizeValue}px`,
                'aria-keyshortcuts': 'ArrowUp ArrowDown Home',
                title: t('resize.help'),
                onPointerDown: onResizePointerDown,
                onKeyDown: onResizeKeyDown,
                'data-composer-studio': 'resize-handle',
                'data-cs-height': effectiveComposerHeight === null ? undefined : effectiveComposerHeight,
              },
              h(ResizeIcon, { size: 14 }),
            ),
            renderDraftBackupNotice(),
            h(
              'span',
              { className: 'cs-sr', role: 'status', 'aria-live': 'polite' },
              status && panel !== 'format' ? t(status.key, status.params || {}) : '',
            ),
          ),
          popup,
        )
      }
    }

    function makeHint(ctx, store) {
      return function ComposerHint() {
        const translator = useTranslator(ctx)
        const ui = useSyncExternalStore(
          listener => store.subscribe(listener),
          () => store.getSnapshot(),
          () => store.getSnapshot(),
        )
        return h(
          React.Fragment,
          null,
          h('style', null, STYLE),
          h(
            'span',
            {
              className: 'cs-hint cs-scope',
              role: 'note',
              'aria-live': 'polite',
              title: translator.t('hint.settings'),
              'data-composer-studio': 'hint',
            },
            translator.t(ui.sendMode === 'newline' ? 'hint.newline' : 'hint.send'),
          ),
        )
      }
    }

    const STYLE = `
.cs-scope { box-sizing: border-box; font-family: inherit; }
.cs-root { display: inline-flex; align-items: center; gap: 4px; min-width: 0; }
.cs-trigger { appearance: none; display: inline-flex; align-items: center; gap: 5px; height: 28px; padding: 0 8px; border: 1px solid transparent; border-radius: 8px; background: transparent; color: var(--dsw-alias-label-secondary); font: inherit; font-size: 13px; font-weight: 500; line-height: 20px; white-space: nowrap; cursor: pointer; }
.cs-trigger:hover:not(:disabled) { color: var(--dsw-alias-label-primary); background: color-mix(in srgb, var(--dsw-alias-label-primary) 8%, transparent); }
.cs-trigger[aria-expanded="true"] { color: var(--dsw-alias-label-primary); border-color: var(--dsw-alias-border-l1); background: color-mix(in srgb, var(--dsw-alias-label-primary) 9%, transparent); }
.cs-trigger:focus-visible, .cs-btn:focus-visible, .cs-iconbtn:focus-visible, .cs-mini:focus-visible, .cs-fmt:focus-visible, .cs-seg-btn:focus-visible, .cs-prompt-main:focus-visible, .cs-draft-chip:focus-visible, .cs-resize-handle:focus-visible { outline: 2px solid var(--dsw-alias-brand-primary); outline-offset: 1px; }
.cs-trigger:disabled { opacity: .45; cursor: default; }
.cs-trigger svg { flex: none; }
.cs-resize-handle { position: relative; display: inline-grid; place-items: center; flex: none; width: 28px; height: 28px; margin-left: 3px; border-radius: 8px; color: var(--dsw-alias-label-secondary); cursor: ns-resize; touch-action: none; user-select: none; -webkit-user-select: none; }
.cs-resize-handle::before { content: ''; position: absolute; left: -3px; top: 6px; bottom: 6px; width: 1px; background: var(--dsw-alias-border-l1); pointer-events: none; }
.cs-resize-handle:hover { color: var(--dsw-alias-label-primary); background: color-mix(in srgb, var(--dsw-alias-label-primary) 8%, transparent); }
.cs-draft-notice { display: inline-flex; align-items: center; gap: 4px; min-width: 0; }
.cs-draft-chip { appearance: none; display: inline-flex; align-items: center; height: 24px; padding: 0 7px; border: 1px solid var(--dsw-alias-border-l1); border-radius: 7px; background: transparent; color: var(--dsw-alias-label-primary); font: inherit; font-size: 11px; font-weight: 500; line-height: 16px; white-space: nowrap; }
button.cs-draft-chip { cursor: pointer; }
button.cs-draft-chip:hover { border-color: var(--dsw-alias-border-l2); background: color-mix(in srgb, var(--dsw-alias-label-primary) 7%, transparent); }
.cs-draft-chip--error { border-color: color-mix(in srgb, var(--dsw-alias-state-error-primary) 42%, var(--dsw-alias-border-l1)); background: color-mix(in srgb, var(--dsw-alias-state-error-primary) 9%, transparent); font-weight: 600; }
.cs-draft-chip--warn { border-color: color-mix(in srgb, var(--dsw-alias-state-warn-primary) 48%, var(--dsw-alias-border-l1)); }
.cs-draft-chip--action { border-color: color-mix(in srgb, var(--dsw-alias-brand-primary) 46%, var(--dsw-alias-border-l1)); background: color-mix(in srgb, var(--dsw-alias-brand-primary) 12%, transparent); font-weight: 600; }
button.cs-draft-chip--action:hover { background: color-mix(in srgb, var(--dsw-alias-brand-primary) 18%, transparent); }
.cs-popup { display: flex; flex-direction: column; gap: 11px; min-height: 0; overflow-y: auto; padding: 14px; border: 1px solid var(--dsw-alias-border-l1); border-radius: 16px; background: var(--dsw-alias-bg-overlay); color: var(--dsw-alias-label-primary); box-shadow: var(--dsw-elevation-soft, 0 8px 24px color-mix(in srgb, var(--dsw-alias-label-primary) 14%, transparent)); font-size: 13px; line-height: 20px; }
.cs-titlebar { display: flex; align-items: center; justify-content: space-between; gap: 10px; flex: none; min-width: 0; }
.cs-title { font-size: 14px; font-weight: 600; line-height: 22px; letter-spacing: 0; }
.cs-row { display: flex; align-items: center; gap: 6px; min-width: 0; }
.cs-row--end { justify-content: flex-end; flex-wrap: wrap; }
.cs-grow { flex: 1; }
.cs-spacer { flex: 1; }
.cs-iconbtn { appearance: none; display: grid; place-items: center; flex: none; width: 28px; height: 28px; padding: 0; border: none; border-radius: 8px; background: transparent; color: var(--dsw-alias-label-primary); cursor: pointer; }
.cs-iconbtn:hover { color: var(--dsw-alias-label-primary); background: color-mix(in srgb, var(--dsw-alias-label-primary) 8%, transparent); }
.cs-note { margin: 0; color: var(--dsw-alias-label-primary); font-size: 12px; line-height: 18px; }
.cs-note--compact { font-size: 11px; line-height: 16px; }
.cs-section-title { margin-bottom: -5px; color: var(--dsw-alias-label-primary); font-size: 11px; font-weight: 600; line-height: 16px; letter-spacing: .02em; }
.cs-grid { display: grid; gap: 6px; }
.cs-grid--inline { grid-template-columns: repeat(4, minmax(0, 1fr)); }
.cs-grid--blocks { grid-template-columns: repeat(2, minmax(0, 1fr)); }
.cs-fmt { appearance: none; display: inline-flex; align-items: center; justify-content: center; gap: 5px; min-width: 0; min-height: 34px; padding: 4px 6px; border: 1px solid var(--dsw-alias-border-l1); border-radius: 9px; background: transparent; color: var(--dsw-alias-label-primary); font: inherit; font-size: 12px; line-height: 18px; white-space: nowrap; cursor: pointer; }
.cs-fmt:hover { border-color: var(--dsw-alias-border-l2); background: color-mix(in srgb, var(--dsw-alias-label-primary) 7%, transparent); }
.cs-fmt:active { background: color-mix(in srgb, var(--dsw-alias-brand-primary) 12%, transparent); }
.cs-caret { margin-left: -2px; color: var(--dsw-alias-label-secondary); font-size: 10px; line-height: 1; }
.cs-heading-menu { grid-column: 1 / -1; display: flex; flex-direction: column; gap: 6px; padding: 8px; border: 1px solid var(--dsw-alias-border-l1); border-radius: 10px; background: color-mix(in srgb, var(--dsw-alias-label-primary) 4%, transparent); }
.cs-heading-label { display: flex; align-items: baseline; justify-content: space-between; flex-wrap: wrap; gap: 4px 8px; color: var(--dsw-alias-label-secondary); font-size: 11px; font-weight: 600; line-height: 16px; }
.cs-heading-hint { color: var(--dsw-alias-label-secondary); font-size: 10px; font-weight: 400; line-height: 15px; }
.cs-heading-options { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 6px; }
.cs-heading-option { appearance: none; display: inline-flex; align-items: center; justify-content: center; gap: 5px; min-width: 0; min-height: 32px; padding: 4px 6px; border: 1px solid var(--dsw-alias-border-l1); border-radius: 8px; background: transparent; color: var(--dsw-alias-label-primary); font: inherit; font-size: 12px; line-height: 18px; white-space: nowrap; cursor: pointer; }
.cs-heading-option:hover { border-color: var(--dsw-alias-border-l2); background: color-mix(in srgb, var(--dsw-alias-label-primary) 7%, transparent); }
.cs-heading-option--active { border-color: color-mix(in srgb, var(--dsw-alias-brand-primary) 46%, var(--dsw-alias-border-l1)); background: color-mix(in srgb, var(--dsw-alias-brand-primary) 12%, transparent); font-weight: 600; }
.cs-heading-option:focus-visible { outline: 2px solid var(--dsw-alias-brand-primary); outline-offset: 1px; }
.cs-heading-option-glyph { font-weight: 700; font-size: 11px; color: var(--dsw-alias-label-primary); }
.cs-fmt-glyph { display: inline-block; min-width: 16px; color: var(--dsw-alias-label-primary); font-family: var(--dsw-font-family, inherit); font-size: 13px; line-height: 17px; text-align: center; }
.cs-fmt-glyph--bold { font-weight: 800; }
.cs-fmt-glyph--italic { font-style: italic; font-weight: 600; }
.cs-fmt-glyph--strike { text-decoration: line-through; font-weight: 600; }
.cs-fmt-glyph--inlineCode { font-family: ui-monospace, SFMono-Regular, Consolas, monospace; font-size: 10px; }
.cs-fmt-glyph--xmlTag { font-family: ui-monospace, SFMono-Regular, Consolas, monospace; font-size: 11px; letter-spacing: -.04em; }
.cs-fmt-glyph--heading, .cs-fmt-glyph--ordered { font-weight: 700; font-size: 11px; }
.cs-fmt-glyph--bullet, .cs-fmt-glyph--quote { font-weight: 700; }
.cs-status { position: relative; min-height: 18px; margin-top: -2px; color: var(--dsw-alias-label-primary); font-size: 12px; line-height: 18px; }
.cs-status:not(:empty) { padding-left: 10px; }
.cs-status:not(:empty)::before { content: ''; position: absolute; left: 0; top: 6px; width: 5px; height: 5px; border-radius: 50%; background: currentColor; }
.cs-status--error { font-weight: 600; }
.cs-banner { padding: 7px 9px 7px 8px; border-left: 3px solid var(--dsw-alias-state-warn-primary); border-radius: 8px; background: color-mix(in srgb, var(--dsw-alias-state-warn-primary) 11%, transparent); color: var(--dsw-alias-label-primary); font-size: 12px; line-height: 18px; flex: none; }
.cs-banner--error { border-left-color: var(--dsw-alias-state-error-primary); background: color-mix(in srgb, var(--dsw-alias-state-error-primary) 10%, transparent); color: var(--dsw-alias-label-primary); }
.cs-send-row { display: flex; align-items: center; justify-content: space-between; gap: 10px; padding-top: 11px; border-top: 1px solid var(--dsw-alias-border-l1); }
.cs-send-label { color: var(--dsw-alias-label-primary); font-size: 12px; font-weight: 600; }
.cs-seg-group { display: inline-flex; gap: 2px; padding: 2px; border-radius: 9px; background: color-mix(in srgb, var(--dsw-alias-label-primary) 6%, transparent); }
.cs-seg-btn { appearance: none; height: 26px; padding: 0 10px; border: none; border-radius: 7px; background: transparent; color: var(--dsw-alias-label-primary); font: inherit; font-size: 12px; line-height: 18px; cursor: pointer; white-space: nowrap; }
.cs-seg-btn:hover { background: color-mix(in srgb, var(--dsw-alias-label-primary) 6%, transparent); }
.cs-seg-btn[aria-pressed="true"] { background: var(--dsw-alias-bg-layer-1); color: var(--dsw-alias-label-primary); font-weight: 600; box-shadow: 0 1px 3px color-mix(in srgb, var(--dsw-alias-label-primary) 16%, transparent); }
.cs-field { box-sizing: border-box; width: 100%; min-width: 0; border: 1px solid var(--dsw-alias-border-l1); border-radius: 9px; background: var(--dsw-alias-bg-base); color: var(--dsw-alias-label-primary); padding: 7px 10px; font: inherit; font-size: 13px; line-height: 20px; outline: none; }
.cs-field::placeholder { color: var(--dsw-alias-label-primary); opacity: 1; }
.cs-field:focus { border-color: var(--dsw-alias-brand-primary); box-shadow: 0 0 0 2px color-mix(in srgb, var(--dsw-alias-brand-primary) 18%, transparent); }
.cs-search-wrap { position: relative; flex: none; }
.cs-search { height: 32px; padding-left: 30px; }
.cs-search-icon { position: absolute; left: 9px; top: 9px; display: inline-flex; color: var(--dsw-alias-label-primary); pointer-events: none; }
.cs-label { display: flex; flex-direction: column; gap: 5px; color: var(--dsw-alias-label-primary); font-size: 12px; font-weight: 600; line-height: 18px; }
.cs-label .cs-field { font-weight: 400; }
.cs-textarea { min-height: 142px; max-height: 260px; resize: vertical; }
.cs-prompt-list { display: flex; flex-direction: column; gap: 6px; min-height: 0; max-height: 322px; margin: 0; padding: 0 2px 0 0; overflow-y: auto; list-style: none; }
.cs-prompt-row { display: flex; align-items: stretch; gap: 5px; min-width: 0; }
.cs-prompt-main { appearance: none; flex: 1; min-width: 0; padding: 8px 10px; border: 1px solid var(--dsw-alias-border-l1); border-radius: 10px; background: transparent; color: var(--dsw-alias-label-primary); font: inherit; text-align: left; cursor: pointer; }
.cs-prompt-main:hover { border-color: var(--dsw-alias-border-l2); background: color-mix(in srgb, var(--dsw-alias-label-primary) 6%, transparent); }
.cs-prompt-title { display: block; overflow: hidden; font-size: 13px; font-weight: 600; line-height: 20px; text-overflow: ellipsis; white-space: nowrap; }
.cs-prompt-preview { display: -webkit-box; overflow: hidden; margin-top: 1px; color: var(--dsw-alias-label-primary); font-size: 12px; line-height: 18px; white-space: pre-wrap; overflow-wrap: anywhere; -webkit-box-orient: vertical; -webkit-line-clamp: 2; }
.cs-prompt-actions { display: flex; flex: none; flex-direction: column; justify-content: center; gap: 4px; }
.cs-mini { appearance: none; min-height: 25px; padding: 0 7px; border: 1px solid var(--dsw-alias-border-l1); border-radius: 7px; background: transparent; color: var(--dsw-alias-label-primary); font: inherit; font-size: 11px; line-height: 16px; cursor: pointer; white-space: nowrap; }
.cs-mini:hover { color: var(--dsw-alias-label-primary); background: color-mix(in srgb, var(--dsw-alias-label-primary) 7%, transparent); }
.cs-mini--danger:hover { border-color: color-mix(in srgb, var(--dsw-alias-state-error-primary) 40%, var(--dsw-alias-border-l1)); background: color-mix(in srgb, var(--dsw-alias-state-error-primary) 8%, transparent); color: var(--dsw-alias-label-primary); }
.cs-empty { display: flex; flex-direction: column; align-items: center; gap: 10px; padding: 22px 14px; color: var(--dsw-alias-label-primary); font-size: 12px; line-height: 18px; text-align: center; }
.cs-btn { appearance: none; display: inline-flex; align-items: center; justify-content: center; gap: 4px; height: 30px; padding: 0 10px; border: 1px solid var(--dsw-alias-border-l1); border-radius: 9px; background: transparent; color: var(--dsw-alias-label-primary); font: inherit; font-size: 12px; font-weight: 500; line-height: 18px; white-space: nowrap; cursor: pointer; }
.cs-btn:hover:not(:disabled) { background: color-mix(in srgb, var(--dsw-alias-label-primary) 7%, transparent); border-color: var(--dsw-alias-border-l2); }
.cs-btn:disabled { opacity: .45; cursor: default; }
.cs-btn--small { height: 28px; padding: 0 8px; }
.cs-btn--primary { border-color: color-mix(in srgb, var(--dsw-alias-brand-primary) 46%, var(--dsw-alias-border-l1)); background: color-mix(in srgb, var(--dsw-alias-brand-primary) 12%, transparent); font-weight: 600; }
.cs-btn--primary:hover:not(:disabled) { background: color-mix(in srgb, var(--dsw-alias-brand-primary) 19%, transparent); }
.cs-btn--danger { color: var(--dsw-alias-label-primary); border-color: color-mix(in srgb, var(--dsw-alias-state-error-primary) 32%, var(--dsw-alias-border-l1)); }
.cs-btn--solid { background: color-mix(in srgb, var(--dsw-alias-state-error-primary) 12%, transparent); }
.cs-form-actions { display: flex; align-items: center; flex-wrap: wrap; gap: 8px; padding-top: 11px; border-top: 1px solid var(--dsw-alias-border-l1); }
.cs-confirm { display: flex; flex-direction: column; gap: 9px; padding: 10px; border: 1px solid color-mix(in srgb, var(--dsw-alias-state-error-primary) 30%, var(--dsw-alias-border-l1)); border-radius: 10px; background: color-mix(in srgb, var(--dsw-alias-state-error-primary) 7%, transparent); }
.cs-confirm-text { font-size: 12px; line-height: 18px; }
.cs-footerbar { display: flex; align-items: center; justify-content: space-between; flex-wrap: wrap; gap: 8px; padding-top: 9px; border-top: 1px solid var(--dsw-alias-border-l1); }
.cs-footer-note { color: var(--dsw-alias-label-primary); font-size: 11px; line-height: 16px; }
.cs-hint { display: inline-block; color: var(--dsw-alias-label-primary); font-size: 12px; line-height: 20px; white-space: nowrap; }
.cs-sr { position: absolute; width: 1px; height: 1px; padding: 0; margin: -1px; overflow: hidden; clip: rect(0, 0, 0, 0); white-space: nowrap; border: 0; }
@media (max-width: 720px) { .cs-hint { display: none; } }
@media (prefers-reduced-motion: reduce) { .cs-scope * { transition: none !important; animation: none !important; } }
`

    return {
      inject: ['slots', 'locale', 'contextMenus'],
      apply(ctx) {
        ctx.effect(() => ctx.locale.register(NS, STRINGS), 'composer-studio: locale dictionaries')
        ctx.effect(() => ctx.contextMenus.register({
          id: 'composer-studio.selection',
          target: SELECTION_MENU_TARGET,
          order: 100,
          observe: () => [ctx.locale],
          resolve: target => buildSelectionMenuActions(ctx, target),
        }), 'composer-studio: selection context menu')
        ctx.inject(['remote', 'remote.workspaceFiles'], child => {
          promptInbox.read = async inboxSessionId => {
            try {
              const result = await child.remote.workspaceFiles.read(inboxSessionId, PROMPT_INBOX_PATH, {}, undefined)
              if (!result) return { ok: false, missing: false }
              if (!result.ok) {
                return {
                  ok: false,
                  missing: !!(result.error && result.error.code === 'workspace-file/not-found'),
                }
              }
              if (!result.value || typeof result.value.text !== 'string') return { ok: false, missing: false }
              return { ok: true, text: result.value.text }
            } catch (_error) {
              return { ok: false, missing: false }
            }
          }
          child.effect(() => () => { promptInbox.read = null }, 'composer-studio: prompt inbox reader')
        })
        const store = createEnhancerStore()
        const ComposerToolbar = makeToolbar(ctx, store)
        const ComposerHint = makeHint(ctx, store)
        ctx.slots.inject('conversation.input.left', () => ctx.slots.register({
          name: 'conversation.input.left',
          id: 'composer-studio',
          order: 40,
          label: () => ctx.locale.bind(NS)('action.format'),
        }, ComposerToolbar))
        ctx.slots.inject('conversation.composer.dock', () => ctx.slots.register({
          name: 'conversation.composer.dock',
          id: 'composer-studio-hint',
          order: 50,
          label: () => ctx.locale.bind(NS)('action.format'),
        }, ComposerHint))
      },
      // Pure helpers are exposed for local unit tests. They are not a public API.
      __testing: {
        NS,
        STRINGS,
        DEFAULT_SEEDS,
        BLOCK_BUTTONS,
        SELECTION_MENU_TARGET,
        selectionMenuRuntimes,
        promptInbox,
        STORAGE_SEND_MODE,
        STORAGE_PRESETS,
        DRAFT_BACKUP_PREFIX,
        MAX_PRESETS,
        MAX_TITLE,
        MAX_BODY,
        PROMPT_EXPORT_FORMAT,
        PROMPT_IMPORT_MAX_BYTES,
        PROMPT_INBOX_PATH,
        PROMPT_INBOX_SEEN_KEY,
        COMPOSER_HEIGHT_KEY,
        COMPOSER_HEIGHT_MIN,
        COMPOSER_HEIGHT_MAX,
        orderedOccurrences,
        mapDetectToClipboard,
        clipboardToDetect,
        computeFormat,
        computeXmlTagFormat,
        headingLevelAtSelection,
        normalizeXmlTagName,
        normalizePreset,
        normalizePresets,
        buildDefaultPresets,
        createEnhancerStore,
        readEntry,
        draftBackupKey,
        readDraftBackup,
        writeDraftBackup,
        clearDraftBackup,
        buildPromptExport,
        parsePromptImport,
        mergeImportedPresets,
        clampComposerHeight,
        readComposerHeight,
        writeComposerHeight,
        clearComposerHeight,
        readPromptInboxSeen,
        rememberPromptInboxSeen,
        inboxPromptHash,
      },
    }
  },
})
