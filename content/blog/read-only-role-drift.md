---
title: "Your agent's read-only Postgres role won't stay read-only"
description: "A role you locked down last month can quietly gain access without anyone touching it. Five ways it happens, and how to check."
date: 2026-12-11
author: Nnamdi Ogundu
tags: [postgres, ai-agents, security]
draft: false
---

Say you did everything right. You gave your AI agent its own Postgres role, granted it `SELECT` on exactly the tables it needed, checked the grants, and called it done.

That role is probably not the one running a few months from now.

Nobody has to touch the agent's role for it to change. Postgres permissions come from more places than the role's own grants: the group roles it belongs to, grants to `PUBLIC`, objects it owns, and default rules that apply to tables nobody has created yet. Any of those can move under you during a normal week of migrations and "quick fixes."

Here are five ways it happens, what each one looks like, and how to catch it.

## 1. Someone adds it to a group role

The agent hits a permission error. Someone fixes it the fast way:

```sql
-- "the agent couldn't read orders, so I added it to the reporting group"
GRANT reporting TO agent_ro;
```

Now `agent_ro` inherits everything `reporting` can do. If `reporting` was also granted `INSERT` on a few tables for a dashboard job two years ago, your read-only agent can now write. Looking at `agent_ro`'s own grants won't show any of this, because none of it is granted to `agent_ro` directly.

The same goes for Postgres's built-in roles. `GRANT pg_read_all_data TO agent_ro` is a one-line fix for "it can't see the new schema," and it gives the agent every table in the database, including ones created after today.

## 2. Default privileges hand it tables that don't exist yet

This is the one that surprises people most. Somewhere in your migrations there's probably a line like this:

```sql
-- every table app_admin creates in the app schema is readable by reporting
ALTER DEFAULT PRIVILEGES FOR ROLE app_admin IN SCHEMA app
  GRANT SELECT ON TABLES TO reporting;
```

It was written so analysts don't have to ask for access to every new table. Combine it with #1, and every new table created in `app` is readable by your agent the moment it's created. Including `payments_raw`. Including the table someone adds next quarter for KYC documents.

Your agent's access today looks fine. Its access tomorrow is whatever the next migration creates.

## 3. Something was granted to PUBLIC

`PUBLIC` means every role, including ones created later. A grant like this is easy to add and easy to forget:

```sql
-- "everyone needs to read the audit log for the admin page"
GRANT SELECT ON app.audit_log TO PUBLIC;
```

If that audit log stores request bodies or user emails, your agent can read them, and so can every other role in the database. Again, nothing about the agent's own grants changed.

## 4. The agent's role ends up owning something

Owners can do anything to their own tables: read, write, alter, drop, and grant access to others. Ownership changes when a migration runs as the wrong user, or when someone tests a script with the agent's credentials:

```sql
-- run while connected as agent_ro, "just to test the migration locally"
CREATE TABLE app.export_staging (...);
```

That table now belongs to the agent. Read-only grants don't matter for tables you own.

## 5. A new function gives it a way to write

Every new function in Postgres is executable by `PUBLIC` by default. Nobody has to grant anything. Most functions run with the caller's permissions, so that's harmless. But a function marked `SECURITY DEFINER` runs with its owner's permissions:

```sql
-- created by an admin for a cleanup job; callable by every role by default
CREATE FUNCTION app.purge_widgets() RETURNS void
LANGUAGE sql SECURITY DEFINER
AS $$ DELETE FROM app.widgets WHERE archived $$;
```

Your read-only agent can now run `SELECT app.purge_widgets();` and the delete happens with the admin's rights. Its table grants still say read-only. This is the one even careful teams miss, because the write path never shows up on any table.

## Why checking the grants yourself misses this

Postgres doesn't keep one list of "what this role can do." It keeps grants on objects, memberships between roles, ownership, and default privileges, and works out effective access from all of them when a query runs. Reading `\dp` for the agent's tables tells you a small part of the story.

That's why I built [agent-db-scan](https://github.com/vaultkit-inc/agent-db-scan). You point it at the agent's connection string, and it works out what that login can actually do: through its own grants, through the group roles it inherits from, through built-in roles like `pg_read_all_data`, through roles it can switch to with `SET ROLE`, through `PUBLIC`, through ownership, through default privileges for objects that don't exist yet, and through `SECURITY DEFINER` functions it can execute. It's tested on Postgres 15 and 16. It runs locally, only reads catalog metadata, and never reads your data.

Here's a real scan of a login called `agent_ro`. By its table grants it's read-only, and the summary agrees: "Can write: no." Keep reading:

```
$ agent-db-scan --schema app

agent-db-scan

TARGET
  Login       agent_ro
  Scanned     2026-12-12 04:47:19 UTC

SUMMARY
  Objects          1
  Tables           1
  Can read         yes
  Can write        no
  Indirect writes  2 functions (see INDIRECT WRITE PATHS)
  Admin access     no
  Ownership        none
  Future access    3 rules

CURRENT ACCESS
  OBJECT       KIND   LEVEL  VIA
  app.widgets  table   read  app_reader (inherited), PUBLIC (public)

INDIRECT WRITE PATHS
  SECURITY DEFINER functions this login can execute. Each one runs with its owner's privileges.
  FUNCTION             OWNER                         LEVEL  VIA                     NOTE
  app.purge_widgets()  agent_db_scan  superuser_equivalent  PUBLIC (public)         search_path not pinned
  app.rotate_secret()  app_admin                     admin  app_reader (inherited)

FUTURE ACCESS
  New objects created by any role database-wide:
    function  EXECUTE  via PUBLIC (public) (built-in default)

  New objects created by app_admin database-wide:
    table  SELECT  via app_reader (inherited)

  New objects created by app_admin in app:
    table  SELECT  via app_reader (inherited)

WARNINGS
  ! role "agent_ro" can execute SECURITY DEFINER function app.purge_widgets() (superuser_equivalent), but its name implies at most read
  ! role "agent_ro" can execute SECURITY DEFINER function app.rotate_secret() (admin), but its name implies at most read
```

Four of the five problems above show up in that one scan:

- **Group roles (#1).** All of its access comes through `app_reader`, not its own grants.
- **Default privileges (#2).** The last two future-access rules mean every table `app_admin` creates from now on is readable by this login.
- **`PUBLIC` (#3).** It can read `app.widgets` through `PUBLIC` as well as its group role, so revoking the group alone wouldn't close it.
- **Functions (#5).** It can write through two `SECURITY DEFINER` functions. `purge_widgets()` is owned by a superuser and callable through the `PUBLIC` default nobody granted on purpose, so calling it is as good as being one. It also doesn't pin its `search_path`, a classic way for a caller to hijack a `SECURITY DEFINER` function. `rotate_secret()` comes through the inherited group role and runs as `app_admin`, which owns the table it touches. The first future-access rule is why this keeps happening: every function anyone creates later is callable by this login too.

Its name says read-only, so the scanner warns about both functions.

## Closing the function gap for good

Revoking `EXECUTE` on the functions you have today only fixes today. To stop new functions being callable by everyone, change the default once, globally:

```sql
-- must be the global form: per-schema defaults can't remove this grant
ALTER DEFAULT PRIVILEGES FOR ROLE app_admin REVOKE EXECUTE ON FUNCTIONS FROM PUBLIC;
```

## What it doesn't catch yet

A scanner that says nothing isn't proof you're safe, so here's what agent-db-scan doesn't check today:

- **Column-level grants.** It reads table-level permissions only.
- **What views run as.** Views are listed, but it doesn't trace the owner rights they run with.
- **What a function actually does.** It flags `SECURITY DEFINER` functions the login can call and rates them by their owner's rights, but it doesn't read the function body.
- **The login's own session settings.** Things like `statement_timeout` and `default_transaction_read_only` can be switched off from inside the session, and it doesn't check them.
- **Comparing two scans.** You can do it by hand with the JSON output, as below.

These are on the list. If one of them matters to you, an issue on the repo helps me prioritize.

## Make it a habit, not a one-off

Checking once when you set the agent up isn't enough, because the five changes above happen during ordinary work. What's worked for me:

- **Scan before you connect an agent.** Look at the summary and the future access rules, not just the current tables.
- **Scan after migrations.** That's when default privileges and ownership change.
- **Keep a baseline.** Save the JSON report (`agent-db-scan --format json > before.json`), scan again later, and compare the two. If the agent gained access to something and nobody can say why, you've caught it early.
- **Fix the source, not the symptom.** Revoking a table from the agent doesn't help if a default privilege hands it the next one.

The point isn't that read-only roles are bad. They're the right starting point. It's that "read-only" describes the role on the day you set it up, and Postgres keeps changing around it.

agent-db-scan is open source and MIT-licensed. If you run it and it finds something surprising, or misses something it should catch, I'd like to hear about it: open an issue or reach me at founders@vaultkit.io.
