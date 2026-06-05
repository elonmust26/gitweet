<div align="center">

# gitweet

**One command to share your GitHub project on X / Twitter.**

No API key. No OAuth. No $100/month.  
Just a link that opens X with your release text ready to post.

[![npm](https://img.shields.io/npm/v/gitweet.svg)](https://www.npmjs.com/package/gitweet)
[![license](https://img.shields.io/badge/license-MIT-blue.svg)](./LICENSE)
[![zero deps](https://img.shields.io/badge/dependencies-0-brightgreen.svg)](#)

</div>

```bash
npx gitweet --open
```

---

## The problem

You ship a new release. Then you have to manually write a tweet about it —
copy the repo URL, the version, the description, paste it all in… every time.

gitweet automates the text. You still click **Tweet** (because it's your account
and your words), but the hard part is done.

## How it works

1. Run `npx gitweet --open` in your repo.
2. gitweet reads your `package.json` (name, version, description) + git remote.
3. It generates a tweet text and opens X with it pre-filled.
4. You read it, adjust if needed, and click **Tweet**.

No API key. No OAuth token. No server. Just a
[tweet web intent](https://developer.twitter.com/en/docs/twitter-for-websites/tweet-button/guides/web-intent)
— the same mechanism the Twitter "Share" button uses.

## Usage

```bash
# Auto-detect from package.json + git
npx gitweet

# Open directly in your browser (tweet-ready)
npx gitweet --open

# Preview the text without opening
npx gitweet --dry

# LinkedIn instead of X
npx gitweet --platform linkedin --open

# Custom options
npx gitweet --name "myapp" --description "A cool tool" --hashtags "#OpenSource #DevTools" --open
```

## Customize with `.gitweet.yml`

Drop a `.gitweet.yml` in your repo root to customize the template for all runs:

```yaml
template: "Just shipped {name} {version} — {description}\n\n{hashtags}\n{url}"
hashtags: "#OpenSource #DevTools #IndieHacker"
url: https://myapp.com
```

**Available variables:** `{name}` `{version}` `{description}` `{url}` `{hashtags}`

## GitHub Action

Automatically generate a tweet link on every release — appears in the Actions
summary so you can post it in one click:

```yaml
# .github/workflows/release-tweet.yml
name: Share release
on:
  release:
    types: [published]

jobs:
  tweet:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: elonmust26/gitweet@v1
        with:
          hashtags: "#OpenSource #DevTools"
          template: "Just shipped {name} {version} — {description}\n\n{hashtags}\n{url}"
```

After the release, the Action summary shows a **"Click to post on X"** link.
You click it, review, and tweet. Done.

### Action outputs

```yaml
- uses: elonmust26/gitweet@v1
  id: gitweet
  with:
    hashtags: "#OpenSource"

- name: Post link in release comment
  run: echo "Tweet link: ${{ steps.gitweet.outputs.tweet_url }}"
```

| Output | Description |
|---|---|
| `tweet_url` | The pre-filled X or LinkedIn share URL |
| `tweet_text` | The generated tweet text |

## Why not auto-post?

X's write API costs $100/month. gitweet is free because it uses
[web intents](https://developer.twitter.com/en/docs/twitter-for-websites/tweet-button/guides/web-intent)
— the same open mechanism behind every "Share on Twitter" button on the web.
You stay in control: you always read and approve before posting.

## License

[MIT](./LICENSE) — built by [@ElonCmedia](https://x.com/ElonCmedia)
