// Writes recordings.json: model-like streams (prose, a ```ui block, chunks of 3-12 characters, a delay per chunk).
// The programs are hand-written; one has mistakes on purpose, to show error hints. node make_recordings.mjs
import { writeFileSync } from 'node:fs';

const programs = {
  'Habit tracker': `Here is a habit tracker for this week.

\`\`\`ui
root = Page("Habits", [summary, today, chart, actions])
summary = Row([Metric("Streak", "12 days", "+2"), Metric("Done today", "2 of 4"), Metric("This week", "81%")])
today = Card("Today", [habits])
habits = List([water, walk, read, sleep])
water = Checkbox("Drink 2 liters of water", true)
walk = Checkbox("Walk 30 minutes", true)
read = Checkbox("Read 20 pages")
sleep = Checkbox("In bed by 23:00")
chart = Chart("Habits done per day", "bar", ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"], [4, 3, 4, 2, 4, 3, 2])
actions = Row([add, Button("Weekly Review", @ToAssistant("Show my weekly review"), "outline")])
add = Button("Add a Habit", @ToAssistant("Add a habit"))
\`\`\`

Tick a habit and press a button: I will see it.`,

  'Settings, with mistakes': `\`\`\`ui
root = Page("Settings", [profile, notifications, danger])
profile = Card("Profile", [Form([name, email, lang, save])])
name = Input("Name", "text", "Ada Lovelace")
email = Input("Email", "email")
lang = Select("Language", ["English", "日本語", "Français"], "English")
save = Button("Save Changes", @ToAssistant("Save my profile"))
notifications = Card("Notifications", [mail, push, digest])
mail = Switch("Email me about replies", true)
push = Toggle("Push notifications")
digest = Select("Weekly digest", "Monday")
danger = Card("Danger zone", [Alert("Deleting is forever", "Your notes go too.", "error"), delete])
delete = Button("Delete Account", @OpenUrl("javascript:alert(1)"), "destructive")
docs = Button("Read the Docs", @OpenUrl("https://example.com/docs"), "ghost")
\`\`\``,
};

function chunks(text, seed) {
  let s = seed, out = [], i = 0;
  const rnd = () => (s = (s * 1103515245 + 12345) % 2147483648) / 2147483648;
  while (i < text.length) {
    const n = 3 + Math.floor(rnd() * 10);
    out.push([text.slice(i, i + n), 15 + Math.floor(rnd() * 40)]);
    i += n;
  }
  return out;
}

const rec = Object.fromEntries(Object.entries(programs).map(([name, text], i) => [name, { text, chunks: chunks(text, 7 + i) }]));
writeFileSync(new URL('./recordings.json', import.meta.url), JSON.stringify(rec, null, 1) + '\n');
console.log(Object.keys(rec).map(k => `${k}: ${rec[k].chunks.length} chunks`).join('\n'));
