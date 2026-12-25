// The site's own check. A pull request may merge only after it passes. It needs no packages.
//
// checks/switches.json is for practice: "fail": true makes the check fail, and "wait_seconds" (0 to 900) makes it slow.
import { readdirSync, readFileSync, existsSync } from 'node:fs'
import { dirname, join, normalize } from 'node:path'

const root = 'site/practice-site'
const problems = []
const pages = readdirSync(root, { recursive: true }).map(String).filter((f) => f.endsWith('.html')).sort()
if (pages.length === 0) problems.push('there are no pages')
for (const page of pages) {
  const html = readFileSync(join(root, page), 'utf8')
  const say = (text) => problems.push(`${page}: ${text}`)
  const titles = [...html.matchAll(/<title>([^<]*)<\/title>/g)].map((m) => m[1].trim())
  if (titles.length !== 1 || !titles[0]) say('needs exactly one title')
  else if (titles[0].length > 90) say('the title is too long')
  const words = [...html.matchAll(/<meta name="description" content="([^"]*)">/g)].map((m) => m[1].trim())
  if (words.length !== 1 || !words[0]) say('needs exactly one description')
  if ((html.match(/<h1>/g) ?? []).length !== 1) say('needs exactly one main heading')
  if (!html.includes('is a made-up business.')) say('must say that the business is made up')
  for (const [, link] of html.matchAll(/href="([^"#:]+)"/g))
    if (!existsSync(normalize(join(root, dirname(page), link)))) say(`links to ${link}, which isn't there`)
}
const { fail, wait_seconds: wait } = JSON.parse(readFileSync('checks/switches.json', 'utf8'))
if (typeof fail !== 'boolean' || !Number.isInteger(wait) || wait < 0 || wait > 900) problems.push('checks/switches.json is not right')
else if (!process.argv.includes('--now')) await new Promise((done) => setTimeout(done, wait * 1000))
if (fail === true) problems.push('the practice switch says to fail')
for (const p of problems) console.error(p)
console.log(problems.length ? `${problems.length} problem(s)` : `${pages.length} pages are fine`)
process.exitCode = problems.length ? 1 : 0
