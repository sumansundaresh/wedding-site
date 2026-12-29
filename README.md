# Wedding website

A website for our wedding guests to RSVP, plan their travel, find things to do in the Bay Area, and give a gift if they'd like to. It takes inspiration from Joy (withjoy.com), Zola and Honeyfund.

**Status (December 28, 2026):** the Home page, the guest RSVP page and the admin tool work locally with sample invitations. Nothing is online yet.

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
- Content to cover: home and about us, schedule, travel and hotels, registry, things to do, and FAQs (including dress code, parking and kids).

### Guest list and invitations

- Admins enter each party's name, the person the invitation is issued to, email and seat limit. There is one email address per party, and it is optional.
- The guest list starts in a Google Sheet. The admin tool imports its tabs as CSV files, shows a preview to check, and never sends anything.
- Party names are shown to guests, so nicknames and reminders from the sheet go in a private note that only admins see.
- Each party gets a private link and its own unique password, both in the same invitation email.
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
- Parties get a confirmation email, and a reminder if they haven't replied.

### Private dashboard

- One shared admin login
- Headcount for each event
- Meal and dietary totals, and who has each need
- Shuttle seats for each event and hotel, counting only the people attending that event
- Who hasn't replied
- An export for the caterer

### Travel

- Hotel and transport information for guests.
- We arrange room blocks directly with the hotels. The site shows the booking link, group rate and a countdown to the cutoff date.

### Registry

- No physical gifts needed.
- Honeymoon fund by Zelle or Venmo, to avoid fees.
- Option to donate to one of our favorite charities instead.
- Zelle details are shown only to invited guests.

### Things to do in the Bay Area

- This is the main place to practice building something dynamic with AI.
- Start with a list of places we picked.
- Once RSVPs work, add an AI planner. Guests enter their dates, interests, whether they have kids and whether they have a car, and get an itinerary drawn only from our list.

## Information still needed

- Welcome dinner venue name, and both addresses
- Main ceremony time. The site says "Time to be confirmed" until it is added to `application.yml`.
- Final guest count
- Confirmed hotels, group rates, booking links and cutoff dates
- Venmo and Zelle details, and which charities to include (add these to the site, not to this file)
- Photos for Home. Put the originals in `photos/`, which Git ignores. Before they go on the site, they need shrinking and their hidden location data removed.
- Our list of favorite Bay Area places
- Domain name

## Technical plan

**Decided:** a Java GraphQL API with a React site in front of it.

| Part | Folder | Built with |
|---|---|---|
| API | `backend/` | Java 25, Spring Boot 4.2, Netflix DGS 12.2 (GraphQL), Gradle |
| Site | `frontend/` | React, TypeScript, Vite, Node 24 |

Event details, suggested hotels and the RSVP deadline are in `backend/src/main/resources/application.yml`.

### Run it on your computer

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

| Party | Private link | Password |
|---|---|---|
| The Sample Family, 4 seats | <http://localhost:5173/rsvp#sample-family-link> | `sample-family` |
| Sam Solo, 1 seat | <http://localhost:5173/rsvp#sample-solo-link> | `sample-solo` |

The admin tool is at <http://localhost:5173/admin>. On your own computer the password is `local-admin-only`.

To look inside the practice database while the API is running:

```bash
cd backend && docker compose exec postgres psql -U wedding
```

Run the site's tests with `npm test` in `frontend/`, and the API tests with `./gradlew test` in `backend/`. The API tests use a separate throwaway database.

### Changing the tables

Tables are created by the numbered files in `backend/src/main/resources/db/migration/`. Flyway runs any new ones when the API starts. Once a file has run on the live database, never edit it. Add a new one, such as `V2__add_something.sql`.

### Put it online

`.do/app.yaml` tells DigitalOcean how to run the site, and `backend/Dockerfile` how to package the API. Once the app exists, **every merge to `main` updates the live site**, including any new database tables.

To create the app the first time:

1. Create it from the project folder, with the real database server's name in place of `SERVER_NAME`. This starts the monthly cost.

   ```bash
   sed 's/YOUR_DATABASE_SERVER/SERVER_NAME/' .do/app.yaml | doctl apps create --spec -
   ```

2. In DigitalOcean, open the app's `api` settings and set `WEDDING_ADMIN_PASSWORD` to a long random password, marked as encrypted. The first deployment fails until this is done.
3. On the database server's Network Access page, check that the app is listed as a trusted source, and that the existing entries are still there.
4. Deploy again, then check the Home page, an admin login and a made-up RSVP.

Later changes to `.do/app.yaml` don't apply by themselves. Update the app's settings in DigitalOcean too.

### Services

Costs are as noted in December 2026, so check them before signing up.

| Service | Purpose | Cost | Status |
|---|---|---|---|
| [GitHub](https://github.com/sumansundaresh/wedding-site) | Stores the code | Free | In use |
| DigitalOcean PostgreSQL 18 | Database for the guest list and RSVPs | No extra cost | **Decided.** Database created, with its own limited login |
| DigitalOcean [App Platform](https://www.digitalocean.com/pricing/app-platform) | Runs the API and the site | $10 a month for the API with 1 GB of memory. The site is included | Set up in `.do/app.yaml`, not created yet |
| [Resend](https://resend.com/pricing) | Invitations, confirmations, reminders | Free up to 100 emails a day | Not confirmed |
| Domain name | Site address, and needed to email guests | Small yearly fee | Not confirmed |
| Claude API key | Itinerary planner | Pay per use | Needed later |

No SerpApi key is needed.

### Privacy and security

The database will hold guests' names, emails and allergies.

- Only the Java API talks to the database, using a limited login and never the server's admin login.
- The live site takes its admin password from `WEDDING_ADMIN_PASSWORD`, and won't start without one of at least 12 characters. Use a long random one.
- The Java code must check that each party sees only its own data. Cover this with tests.
- Real links and passwords must be long random codes that we generate, because they are the only thing protecting an invitation.
- Any new admin query or change goes in `AdminDataFetcher.java`, which requires the admin login. A test fails if one is left unprotected.
- When deployed, `/graphql` and `/auth` go to the Java app, and everything else goes to the site.
- After 10 login attempts, a visitor has to wait up to 15 minutes. `LoginLimit.java` does this.
- Never put the real guest list, or names from it, in this project's files. Tests use made-up people.
- Guests must never be able to read another party's information.
- Keep keys in an environment file that Git ignores, and in the hosting service's settings.

## Build order

1. Create the starter API and site (done), then put them online.
2. Create the guest list and RSVP tables in Postgres (done on your own computer, not on DigitalOcean yet).
3. Build the RSVP form behind each party's private link (done, except emails).
4. Build admin login and guest list entry, including creating or replacing a party's link and password (done).
5. Build the dashboard and caterer export (done).
6. Set up the domain, invitation emails, confirmations and reminders.
7. Fill in the Home (done, except photos), Travel and Registry pages.
8. Build the Things To Do itinerary planner.
9. Test with a few family members before inviting everyone.

## Starting a new project with this file

Add this file to the new project, then send:

> Read README.md. It has the requirements for my wedding website. Guide me through the next unfinished step of the build order, explaining each step because I'm learning.
