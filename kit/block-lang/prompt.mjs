// Block Lang v1: the system-prompt section, generated from components.json. Pure and deterministic: the same
// library gives a byte-identical prompt (one signature line per component, grouped, then three tiny examples).
// Idea from OpenUI's prompt generator (spec/prompt.md §2, §4; MIT, Copyright (c) 2011-2024 Thesys Inc.); text ours.
//
//   import { promptSection } from './prompt.mjs';
//   const system = promptSection(library);       // ~1,200 tokens
//
// Command line: node prompt.mjs   prints the section (and its size on stderr).

export const EXAMPLES = [
  {
    ask: 'A login form',
    code: [
      'root = Page("Log In", [form])',
      'form = Form([email, password, remember, login])',
      'email = Input("Email", "email", "you@example.com")',
      'password = Input("Password", "password")',
      'remember = Checkbox("Keep me logged in")',
      'login = Button("Log In", @ToAssistant("Log me in"))',
    ],
  },
  {
    ask: 'Weekly sales with a chart',
    code: [
      'root = Page("Sales", [kpis, chart])',
      'kpis = Row([Metric("Revenue", "¥420,000", "+9%"), Metric("Orders", "312")])',
      'chart = Chart("Orders per day", "bar", ["Mon", "Tue", "Wed"], [12, 18, 15])',
    ],
  },
  {
    ask: 'Today\'s tasks',
    code: [
      'root = Page("Today", [tasks, add])',
      'tasks = Card("3 tasks", [List([Checkbox("Buy milk", true), Checkbox("Call Ana"), Checkbox("Pay rent")])])',
      'add = Button("Add a Task", @ToAssistant("Add a task"), "outline")',
    ],
  },
];

function argText(a) {
  const base = a.name + (a.required ? '' : '?');
  return a.type === 'enum' ? `${base}: ${a.values.map(v => JSON.stringify(v)).join('|')}` : base;
}

/** One line per component: `Button(label, action?, variant?: primary|...)  an action; ...` */
export function signatureLines(library) {
  const out = [];
  for (const g of library.groups) {
    out.push(`${g.name}:`);
    for (const name of g.components) {
      const c = library.components[name];
      out.push(`  ${name}(${c.args.map(argText).join(', ')})  ${c.use}`);
    }
  }
  return out;
}

/** The whole prompt section, Markdown. */
export function promptSection(library, { examples = EXAMPLES, fence = 'ui' } = {}) {
  const root = library.root;
  const lines = [
    '## Block Lang: answer with a screen',
    '',
    `When the person asks for a screen, a form or a chart, write a Block Lang program in a \`\`\`${fence} block. The chat draws it line by line while you write.`,
    '',
    'Rules:',
    '- One statement per line: name = Component(arg, arg, ...). Names are lowercase words; each name once.',
    `- The first line is root = ${root}("Title", [a, b]). Then define every name you used, parents before children.`,
    '- Arguments are positional, in the order shown. "?" marks an optional one: leave it out at the end, or write null to skip it.',
    '- Values: "text", numbers, true, false, null, [lists], {"key": value}, or a name defined on another line.',
    '- A children list holds names or inline calls: [title, Button("Save")]. Every component you define must be in some list.',
    '- Actions: @ToAssistant("message") sends the message, with the values of the Form around the button, to the chat. @OpenUrl("https://...") opens a link. A Button without an action sends its label.',
    '- Only the components below. No HTML, CSS, JavaScript, Markdown or image URLs inside the block.',
    '',
    'Components (name(arguments)  what it is for):',
    ...signatureLines(library),
    '',
    'Argument types: children = [names or calls]; items = [strings or components]; options/labels/columns = ["a", "b"]; rows = [["a", 1], ["b", 2]]; values = [numbers] or {"Series": [numbers], ...}; checked/on = true or false.',
    '',
    'Examples:',
  ];
  for (const ex of examples) {
    lines.push('', `${ex.ask}:`, '```' + fence, ...ex.code, '```');
  }
  return lines.join('\n') + '\n';
}

/** A rough token count: 3 characters a token. Measured 2026-12-07 on this section: 3,580 characters were 1,206 tokens
 *  with the tokenizer in agentbench's benches/expert-stream/.tokenizer (a local model's), so /3 errs on the high side. */
export function estimateTokens(text) {
  return Math.ceil(text.length / 3);
}

// node prompt.mjs: print the section
if (typeof process !== 'undefined' && process.argv?.[1] && import.meta.url === new URL(`file://${process.argv[1]}`).href) {
  const { readFileSync } = await import('node:fs');
  const library = JSON.parse(readFileSync(new URL('./components.json', import.meta.url), 'utf8'));
  const text = promptSection(library);
  process.stdout.write(text);
  process.stderr.write(`\n${text.length} characters, about ${estimateTokens(text)} tokens\n`);
}
