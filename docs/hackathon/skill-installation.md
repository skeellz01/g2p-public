# Installation • 2026-12-24 UTC
Initial aws --version returned aws-cli/2.36.44 Python/3.14.6 Darwin/27.3.0 script-exe/arm64. Agent Toolkit help listed add-skill. No matching installed skill initially. The default region was unset. After specifying a registry region and allowing network access, the actual command and result were

    aws agent-toolkit add-skill --skill-name aws-amplify --agent codex --region us-east-1
    Installed aws-amplify (v3) to Codex — ~/.agents/skills/.

    aws agent-toolkit list-installed-skills --agent codex
    "agent": "Codex",
    "name": "aws-amplify",

Path omitted for privacy. Gen 3 help returned invalid choice on this original CLI.
