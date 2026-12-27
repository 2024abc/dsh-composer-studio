/** Host half of Composer Studio: registers the local prompt-summary skill. The Client module owns every visible surface. */

const PROMPT_INBOX_PATH = '.composer-studio/prompts-inbox.json'
const SKILL_NAME = 'composer-prompt-summary'

const SKILL_DESCRIPTION = '提示词总结：把本次会话中成功完成的操作或工作流总结成一条可复用的提示词，并加入输入框工坊（Composer Studio）的提示词库。只生成提示词模板，不创建或修改任何 SKILL/技能文件。用于“提示词总结”“把这次操作加入提示词模板”“保存为提示词模板”“以后还能照这样做”等请求。'

const SKILL_WHEN_TO_USE = '仅当用户希望把本次成功的操作沉淀为之后可复用的提示词模板时使用；不要用于普通回答、润色或单次任务。'

const SKILL_CONTENT = `# 提示词总结：把本次成功操作加入输入框工坊模板

## 目标

根据当前会话中已经成功完成的操作，提炼一条以后可以复用的**提示词**，写入输入框工坊（Composer Studio）的提示词收纳文件；插件会把它同步进提示词库。不要把这个操作本身再执行一遍，也不要创建、修改或注册任何 SKILL/技能文件——这次只产出一条提示词模板。

## 步骤

1. 回顾当前会话，找到最近一次用户满意或成功的操作：用户的目标、提供的材料或上下文、关键约束、实际有效的步骤、期望的输出形式。
2. 写一条可复用的模板：
   - **标题**：简短（建议 4–30 个字符），让人一眼看出适用场景。
   - **正文**：面向未来使用的完整提示词。用 \`{{占位符}}\` 标出会随任务变化的输入，保留本次已验证有效的步骤、约束和输出要求。
   - 去掉仅属于本次对话的具体内容、临时路径、密钥、个人隐私和无关闲聊。不要编造本次没有使用过的步骤；结果尚不确定时，写得保守一些。
3. 更新当前工作区的 \`${PROMPT_INBOX_PATH}\`（相对当前工作目录）：
   - 文件不存在时，创建目录并写入：
     {
       "format": "dsh-composer-studio.prompts",
       "version": 1,
       "prompts": [{ "title": "...", "body": "..." }]
     }
   - 文件已存在时，先读取并保留已有 \`prompts\`，只追加本次新条目，使用相同格式。不要覆盖其他条目，不要删除任何内容。按 title 与 body 完全相同去重。
   - 保留 \`format\` 与 \`version\` 字段不变；\`exportedAt\` 可以省略。
   - 只写这一个提示词收纳文件，不要写别的文件，不要创建 SKILL.md 或任何技能定义。
4. 回复用户：
   - 说明已把哪个标题的提示词加入模板，以及适用场景。
   - 提醒用户：打开输入框工坊的「提示词」面板时会自动同步并出现在列表顶部；如果尚未出现，重新打开面板，或检查 \`${PROMPT_INBOX_PATH}\` 是否写到了当前工作区。
   - 如果无法写入文件（例如目录只读或没有文件工具），请直接把模板以标题和正文贴在回复里，让用户点击提示词面板里的“新建”手动保存，并说明写入失败的原因。

## 质量检查

- 标题和正文使用用户当前使用的语言。
- 正文能独立使用，不依赖本次对话才能理解。
- 不包含 API key、登录凭证或私密信息；有的话改写成占位符。
- 不包含模型思维链，只保留操作说明和必要约束。
`

/**
 * Register the local skill used to turn a successful conversation into a saved prompt template.
 * @param ctx - Host context carrying the skill registry.
 */
export function apply(ctx) {
  ctx.effect(() => ctx.skills.register({
    name: SKILL_NAME,
    description: SKILL_DESCRIPTION,
    whenToUse: SKILL_WHEN_TO_USE,
    source: 'runtime',
    invocation: { modelInvocable: true, userInvocable: true },
    content: SKILL_CONTENT,
  }), 'composer-studio: prompt summary skill')
}

export const name = 'composer-studio'
export const inject = ['skills']
