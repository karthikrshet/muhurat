<h1 align="center">muhurat</h1>
<p align="center"><b>Is it a good time to deploy?</b></p>

<p align="center"><img src="docs/images/tuesday.svg" alt="A wall calendar page for Tuesday 22 December in Bengaluru: no deploys 15:09 to 16:34, which is Rahu Kaal" width="680"></p>

<p align="center">
  <a href="https://github.com/karthikrshet/muhurat/actions/workflows/ci.yml"><img alt="CI" src="https://github.com/karthikrshet/muhurat/actions/workflows/ci.yml/badge.svg"></a>
  <a href="https://github.com/karthikrshet/mcp-kavach"><img alt="Checked by mcp-kavach" src="https://github.com/karthikrshet/muhurat/actions/workflows/kavach.yml/badge.svg"></a>
  <img alt="Zero dependencies" src="https://img.shields.io/badge/dependencies-0-2ea043">
  <a href="LICENSE"><img alt="MIT license" src="https://img.shields.io/badge/license-MIT-blue"></a>
</p>

<h3 align="center"><a href="https://karthikrshet.github.io/muhurat/">Ask right now, in your browser</a></h3>

In India, a new house, a new car and a wedding all wait for a good *muhurat*, an auspicious time. Many families will not start anything during *Rahu Kaal*, about an hour and a half each day. Why should production be any different?

muhurat works out Rahu Kaal for your city from the real sunrise and sunset. It also knows the engineering superstitions that turn out to be true: not on Friday evening, not at the weekend, not during the freeze.

```console
$ npx github:karthikrshet/muhurat Bengaluru
Bengaluru, 2026-12-23 13:00
Don't deploy.
Rahu Kaal until 13:44.
Next good time: 13:44.
```

## In a deploy workflow

```yaml
- uses: karthikrshet/muhurat@v1
  with:
    city: Bengaluru
    avoid: rahu, friday-evening, weekend
    freeze: 2026-12-24..2027-01-02
```

By default it only warns, so a joke can never hold up your production. Set `mode: block` to stop the job for real. Pass `urgent: true` to go ahead with a hotfix. [A complete workflow](examples/deploy.yml) has a button for that.

| Input | Default | Meaning |
| --- | --- | --- |
| `city` | `Bengaluru` | one of [30 cities](src/places.js), or `latitude,longitude,Time/Zone` |
| `avoid` | `rahu, friday-evening` | any of the rules below |
| `freeze` | none | dates and ranges when nothing ships |
| `mode` | `warn` | `warn` or `block` |
| `urgent` | `false` | `true` goes ahead whatever the hour |
| `card` | none | also draw the calendar page to this `.svg` |

Outputs: `ok`, `next` (UTC) and `message`.

## The rules

| Rule | When |
| --- | --- |
| `rahu` | Rahu Kaal, one eighth of the daylight, set by the weekday |
| `yamaganda`, `gulika` | the two other eighths that people avoid |
| `friday-evening` | Friday from 16:00 |
| `weekend` | Saturday and Sunday |
| `night` | before 09:00 and after 18:00 |

Two of these come from tradition and three from being paged. Even without the first row, it is a small and complete deploy-freeze check.

## In a terminal

```bash
npx github:karthikrshet/muhurat Mumbai && ./deploy.sh        # deploy only on a yes
npx github:karthikrshet/muhurat --at 2026-12-25T17:00+05:30  # ask about another moment
npx github:karthikrshet/muhurat Delhi --card muhurat.svg     # draw today's page
```

It exits with 0 for yes, 1 for no and 2 for a mistake, and `--json` answers for scripts.

## On your README

[This workflow](examples/card.yml) turns the page every night. Then:

```html
<img src="https://raw.githubusercontent.com/YOU/REPO/muhurat/muhurat.svg" alt="Today's deploy muhurat">
```

## How right is it?

Sunrise and sunset come from the NOAA solar equations. The tests hold them, and the parts of the day, to within two minutes of published almanac and panchang times. Panchangs differ from each other by a minute or two as well, depending on what each one calls sunrise. [How the day is divided](docs/how-it-works.md)

The arithmetic is serious. We make no claim that planets affect servers, and mean no disrespect to anyone who keeps these times. For a wedding, please ask a person.

## Good to know

- Zero runtime dependencies, no network calls, no tokens.
- The action writes only the card you ask for, and only inside the workspace.
- A wrong input fails the job with a clear message. It never quietly passes.

[Contributing](CONTRIBUTING.md) · [Security](SECURITY.md) · [MIT](LICENSE) © [Karthik Rajesh Shet](https://github.com/karthikrshet)
