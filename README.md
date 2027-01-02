# Wedding website

A website for our wedding guests to RSVP, plan their travel, find things to do in the Bay Area, and give a gift if they'd like to. It takes inspiration from Joy (withjoy.com), Zola and Honeyfund.

**Status:** The Home page, RSVP page and admin tool are deployed on DigitalOcean. Sample invitations are only available locally.

**How to read this file:** items under "Decided" are settled. Items marked **Proposed** still need a yes or no. Facts we are waiting on are under [Information still needed](#information-still-needed).

## How we're working

- Suman is building this to practice AI skills. **Suman builds and directs, and Claude guides.** Explain each step and the reason for it.
- Work in small steps that can each be seen working before the next one starts.
- Never put passwords or API keys in chat or in GitHub.
- This repository is public. Private planning notes and open security items go in `NOTES.md`, which Git ignores.
- Every change goes on its own branch and into a pull request, and is merged to `main` after an approval.

## Event details

None of these are final, so keep them easy to change in one place.

| | Welcome dinner | Main ceremony |
|---|---|---|
| Date | Saturday, May 22, 2027 | Sunday, May 23, 2027, morning |
| Location | Foster City, CA | San Ramon, CA |
| Food | Buffet style | Set lunch menu served on a banana leaf |
| Dietary options | Vegan and gluten-free | Vegan and gluten-free |

- **Suggested hotels (under consideration):** San Ramon Marriott and Pleasanton Marriott. Guests would stay 1 to 2 nights and travel to both events from there.

## Decided

### Site

- A simple, high-level site with four tabs: **Home** (intro, schedule, RSVP button), **Travel** (hotels, shuttles, parking), **Things To Do** and **Registry**.
- Home shows names and dates first, then photos, a short intro, the two events side by side, and the RSVP button. Photos are a sideways strip on a computer and one large photo at a time on a phone. They only move when a guest moves them.
- Tabs are added to the menu as each page is built.
- FAQs go in the section they belong to.
- Content to cover: home and about us, schedule, travel and hotels, registry, things to do, and FAQs. Dress code has its own section on Home, and parking goes on Travel.

### Guest list and invitations

- Admins enter each party's name, the person the invitation is issued to, email and seat limit. The email address is optional and only for reference.
- The guest list starts in a Google Sheet. The admin tool imports its tabs as CSV files, shows a preview to check, and never sends anything.
- Party names are shown to guests, so nicknames and reminders from the sheet go in a private note that only admins see.
- Each party gets one permanent private link as soon as it is added. Admins can copy it at any time, and it only changes if an admin replaces it. There are no guest passwords.
- Admins tick "Shared" once they have sent a party its link, and the date is saved. Replacing a link clears it.
- The site sends no emails. We send each party its link ourselves.
- The RSVP buttons on the other pages work after a guest opens their link, until they close the tab. Nothing is remembered after that, in case the computer is shared.
- A party sees only its own invitation and can't go over its seat limit, so nobody can add surprise plus-ones.
- Admins can enter or correct an RSVP for any party, for guests who reply by phone or have no email.

### RSVP

- One person replies for the whole party and names everyone in it, so we can plan table seating later.
- Each party replies separately for the welcome dinner and the main ceremony.
- The first person is already filled in with the name the invitation was issued to, and can be edited.
- Wording works for a party of any size, so the site avoids "we", "us" and "I".
- For each person, they give a name, adult or child, which events they're attending, vegan or gluten-free needs, and any allergies.
- Kids' meals are accounted for.
- Parties staying at one of the two suggested hotels say yes or no to a shuttle for each event someone is attending. Other parties see a note that the shuttle only runs from those hotels. Parties attending neither event aren't asked about hotels or shuttles.
- The deadline is **April 15, 2027**. Parties can edit their reply until then.
- The page confirms when a reply is saved. Guests who come back see a short summary of their reply, with a button to change it. The dashboard lists who hasn't replied, with their links, so we can follow up ourselves.

### Private dashboard

- One shared admin login
- Headcount for each event
- Meal and dietary totals, and who has each need
- Shuttle seats for each event and hotel, counting only the people attending that event
- Seats accepted, declined and waiting, out of all the seats offered. Unused seats in a party that has replied count as declined.
- Who hasn't replied
- An export for the caterer

### Travel

- Hotel and transport information for guests.
- We arrange room blocks directly with the hotels. The site shows the booking link, group rate and a countdown to the cutoff date.

### Registry

- No physical gifts needed.
- Honeymoon fund by Zelle or Venmo, to avoid fees.
- The page has three parts: **Give a trip** (honeymoon ideas, Venmo, Zelle or cash), **Give time** (live-in cat sitting) and **Give back** (favorite charities).
- Zelle and cat sitting are shown only to guests who have opened their private link in that tab.
- A party can offer to cat sit for 1 or 2 weeks, change it or withdraw it. Offers appear on the admin dashboard.
- The live site's Venmo username and Zelle details are set in DigitalOcean as `WEDDING_VENMO` and `WEDDING_ZELLE`. Each stays hidden until it is set.

### Things to do in the Bay Area

- This is the main place to practice building something dynamic with AI.
- Start with a list of places we picked.
- Once RSVPs work, add an AI planner. Guests enter their dates, interests, whether they have kids and whether they have a car, and get an itinerary drawn only from our list.

## Information still needed

- Welcome dinner venue name, and both addresses
- Main ceremony time. The site says "Time to be confirmed" until it is added to `application.yml`.
- Final guest count
- Confirmed hotels, group rates, booking links and cutoff dates
- Venmo and Zelle details, to set in DigitalOcean, never in this project's files
- A photo of the cats
- Our list of favorite Bay Area places

## Technical plan

**Decided:** a Java GraphQL API with a React site in front of it.

| Part | Folder | Built with |
|---|---|---|
| API | `backend/` | Azul Zulu JDK 27, Spring Boot 4.2, Netflix DGS 12.2 (GraphQL), Gradle |
| Site | `frontend/` | React, TypeScript, Vite, Node 24 |

Event details, suggested hotels and the RSVP deadline are in `backend/src/main/resources/application.yml`.

### Run it on your computer

Use Azul Zulu JDK 27. With SDKMAN, run `sdk env install` once from the repository root and `sdk env` to select the project JDK in your terminal.

Start Docker Desktop first, because the API uses it to run a practice database on your computer. Then use two terminals, both starting in the project folder. Start the API:

```bash
cd backend && ./gradlew bootRun
```

Start the site, then open <http://localhost:5173>:

```bash
cd frontend && npm install && npm run dev
```

To try GraphQL queries directly, open <http://localhost:8080/graphiql>. It only works on your own computer, because the live site turns it off.

To try the RSVP page, open one of the sample invitations. They only exist on your computer.

| Party | Private link |
|---|---|
| The Sample Family, 4 seats | <http://localhost:5173/rsvp#sample-family-link> |
| Sam Solo, 1 seat | <http://localhost:5173/rsvp#sample-solo-link> |

The admin tool is at <http://localhost:5173/admin>. On your own computer the password is `local-admin-only`.

To look inside the practice database while the API is running:

```bash
cd backend && docker compose exec postgres psql -U wedding
```

Run the site's tests with `npm test` in `frontend/`, and the API tests with `./gradlew test` in `backend/`. The API tests use a separate throwaway database.

### Changing the tables

Tables are created by the numbered files in `backend/src/main/resources/db/migration/`. Flyway runs any new ones when the API starts. Once a file has run on the live database, never edit it. Add a new one, such as `V2__add_something.sql`.

### Put it online

The `wedding-register` app runs one container on port 8080. GitHub Actions builds
React and packages its files inside the Spring Boot JAR using `backend/Dockerfile`.
Spring Boot serves the site, GraphQL and admin login. Local development still uses Vite.

Pull requests targeting `main` build the image and smoke-test it with temporary
PostgreSQL. Docker Buildx caches intermediate layers in GitHub Actions.
Pushes to `main` and manual runs on `main` run the same checks, then publish the
tested image to `ghcr.io/sumansundaresh/wedding-register` with both the commit
SHA and the tag `main`. Once the app ID is configured, `doctl` checks the app name,
requests deployment and waits for App Platform to report success. DigitalOcean
pulls the image directly from GitHub Container Registry (GHCR).

#### One-time setup

1. Merge the workflow into `main` after review. In GitHub **Actions → Deploy wedding-register**,
   check that **build** succeeds and publishes the image. **deploy** skips until you set the app ID.
   Publishing uses GitHub's built-in workflow token.
2. For a private image, create a [GitHub personal access token (classic)](https://github.com/settings/tokens)
   with only `read:packages` under the package owner's account. Store it in your password
   manager. DigitalOcean needs it for every pull. Renew it before it expires.
3. Check that the existing PostgreSQL cluster has database `wedding` and user `wedding_app`.
   Sign in to the correct DigitalOcean team with `doctl auth init` if needed.
4. From the repository root run `python3 .do/create.py` once. This creates a **billable
   app** from the published image. Enter the existing cluster name, the GitHub pull
   token (blank for a public image), and a new random admin password saved in your
   password manager. The script passes credentials through stdin. Save the printed app ID.
5. Under database **Network Access**, verify that the new app is a trusted source.
   Preserve existing entries. If startup failed while access was pending, redeploy.
   Flyway creates the wedding tables when the API starts.
6. Create a dedicated DigitalOcean API token with `app:read` and `app:update`.
   Under GitHub **Settings → Secrets and variables → Actions**, add repository secret
   `DIGITALOCEAN_ACCESS_TOKEN` and repository variable `DIGITALOCEAN_APP_ID`.
   Use the new app's UUID. Keep database and admin credentials out of GitHub.
7. Run **Actions → Deploy wedding-register → Run workflow** on `main` to test automatic
   deployment. Verify the home page, admin login and a made-up party's RSVP and dashboard totals.

The workflow redeploys the existing app. For infrastructure changes, update the live
settings separately and keep `.do/app.yaml` in sync. Never commit a populated spec.

#### Test the production image locally

Run from the repository root with Docker, Bash, Node 24, curl and jq installed.

```bash
docker build -f backend/Dockerfile -t wedding-register:check .
bash .github/check-image.sh
```

The same check runs in CI. It limits the web container to one CPU and 512 MiB
with no swap. PostgreSQL runs in a separate temporary container. Only the test
container gets a future RSVP deadline so this check also works after the wedding.

The check imports 80 synthetic parties (160 guests), generates invitations and
exercises up to 12 parties at once. It checks 80 submissions and 20 edits against
the reopened invitations and the admin dashboard. The log reports request latency,
memory after the test and, where supported, peak container memory including file
cache. These short local bursts exclude internet latency and hosted database traffic.

The JVM uses a 192 MiB maximum heap, Serial GC and first-tier JIT compilation.
After deploying the tested image, resize the existing web component separately
in App Platform to match `.do/app.yaml`. Monitor memory, restarts and response
times in Insights. Return to 1 GiB if the service runs out of memory.

#### Check wedding database permissions

If Flyway reports a permissions error, connect to the wedding database as its owner.

```sql
SELECT has_database_privilege('wedding_app', 'wedding', 'CONNECT'),
       has_schema_privilege('wedding_app', 'public', 'USAGE'),
       has_schema_privilege('wedding_app', 'public', 'CREATE');
-- All three should be true for Flyway.
```

Keep grants for `wedding_app` scoped to `wedding` and its schema. Leave existing applications and their permissions unchanged.

### Services

Costs are as noted in December 2026, so check them before signing up.

| Service | Purpose | Cost | Status |
|---|---|---|---|
| [GitHub](https://github.com/sumansundaresh/wedding-site) | Stores the code | Free | In use |
| DigitalOcean PostgreSQL 18 | Database for the guest list and RSVPs | No extra cost | **Decided.** Database created, with its own limited login |
| DigitalOcean [App Platform](https://www.digitalocean.com/pricing/app-platform) | Runs the API and the site | $5 a month at 512 MiB or $10 at 1 GiB | In use. The spec targets 512 MiB |
| Domain name | Site address: <https://wedding.sumanandpaul.com> | Small yearly fee | In use |
| Claude API key | Itinerary planner | Pay per use | Needed later |

No SerpApi key is needed.

### Privacy and security

The database will hold guests' names, emails and allergies.

- Within the wedding app, only the Java API talks to the database, using a limited login and never the server's admin login.
- The live site takes its admin password from `WEDDING_ADMIN_PASSWORD`, and won't start without one of at least 12 characters. Use a long random one.
- The Java code must check that each party sees only its own data. Cover this with tests.
- Links are long random codes made by the database, because they are the only thing protecting an invitation. They are stored in readable form so admins can copy them, so anyone who can read the database can open any invitation.
- The site asks search engines not to list it.
- Any new admin query or change goes in `AdminDataFetcher.java`, which requires the admin login. A test fails if one is left unprotected.
- Spring Boot serves the public React pages and assets. Admin data and changes require an authenticated session.
- After 10 login attempts, a visitor has to wait up to 15 minutes. `LoginLimit.java` does this.
- Never put the real guest list, or names from it, in this project's files. Tests use made-up people.
- Guests must never be able to read another party's information.
- Keep keys in an environment file that Git ignores, and in the hosting service's settings.

## Build order

1. Create the starter API and site, then put them online (done).
2. Create the guest list and RSVP tables in Postgres (done).
3. Build the RSVP form behind each party's private link (done).
4. Build admin login and guest list entry, including each party's permanent link (done).
5. Build the dashboard and caterer export (done).
6. Set up the domain (done).
7. Fill in the Home (done), Registry (done) and Travel pages.
8. Build the Things To Do itinerary planner.
9. Test with a few family members before inviting everyone.

## Starting a new project with this file

Add this file to the new project, then send:

> Read README.md. It has the requirements for my wedding website. Guide me through the next unfinished step of the build order, explaining each step because I'm learning.
