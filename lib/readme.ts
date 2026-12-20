import { Project } from "./catalog";

export function buildReadme(p: Project, opts: { author?: string; repo?: string } = {}) {
  return `# ${p.title}

${p.pitch}

## Tech stack
${p.stack.map((s) => `- ${s}`).join("\n")}

## What I built
${p.milestones.map((m, i) => `${i + 1}. **${m.title}**: <one sentence on what you did and what you measured>`).join("\n")}

## Results
| Metric | Value |
|---|---|
| <e.g. requests/sec, accuracy, overshoot> | <your number> |

## How to run
\`\`\`bash
git clone ${opts.repo || "<your-repo-url>"}
cd <folder>
# install and run steps here
\`\`\`

## What I learned
- <the hardest bug and how you found it>
- <one design decision you would change>

${opts.author ? `Built by ${opts.author}.` : ""}
`;
}
