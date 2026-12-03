---
title: "How to give AI agents access to your production database, without giving them the keys"
description: "Six ways to let an AI agent query production Postgres, compared, with a checklist for whichever you pick."
date: 2026-12-02
author: Nnamdi Ogundu
tags: [postgres, ai-agents, security]
draft: false
---

An agent that can't see real data isn't much use for the jobs people actually want it for: debugging a customer issue, answering a "how many users did X last week" question, digging through an incident. So sooner or later someone pastes a `DATABASE_URL` into an MCP config and moves on.

That works, and it's also how you end up with an agent holding the same access as your app. It can write. It can read every column, including emails, addresses and whatever else lives in `customers`. The credential sits in a config file on someone's laptop. And when you look at the logs later, you can see the queries but not who asked for them or why.

I've spent a lot of this year working on this problem, so here are the six approaches I see people use, what each one actually protects you from, and where it stops. They aren't either/or. Most setups I'd trust use two or three of them together.

All the examples are Postgres, but the ideas carry over.

## Option 1: a read replica

Point the agent at a replica instead of the primary. A [hot standby](https://www.postgresql.org/docs/current/hot-standby.html) rejects writes, so the agent can't `DELETE` anything, and a slow query from the agent hits the replica instead of slowing down your app.

What it doesn't do is limit what the agent can see. The replica has every row and every column the primary has. If the agent connects as a user that can read `customers`, it reads all of `customers`.

Two smaller things to know. Replicas lag, so the agent may be looking at data that's a few seconds (or more) behind. And you still need a database user for the agent, which brings you to option 2.

Good for: keeping agent load off production, and a hard stop on writes. Not a data access control on its own.

## Option 2: a read-only role

Create a role just for the agent and give it only what it needs:

```sql
-- a login role used only by the agent
CREATE ROLE agent_ro LOGIN PASSWORD 'use-a-generated-secret';

-- sensible defaults (the session can override both, see below)
ALTER ROLE agent_ro SET statement_timeout = '5s';
ALTER ROLE agent_ro SET default_transaction_read_only = on;

GRANT CONNECT ON DATABASE app TO agent_ro;
GRANT USAGE ON SCHEMA public TO agent_ro;

-- whole tables the agent can read
GRANT SELECT ON orders, products TO agent_ro;

-- only some columns of customers: no email, no address
GRANT SELECT (id, plan, country, created_at) ON customers TO agent_ro;
```

The [grants](https://www.postgresql.org/docs/current/ddl-priv.html) are what actually protect you here. `statement_timeout` and `default_transaction_read_only` are defaults, not limits: anything that can run SQL as this role can change them with a `SET`. It doesn't even take a query: a connection string with `options=-c statement_timeout=0` overrides the role's setting before the first statement runs, and nothing shows up in the logs, as [Christophe Pettus pointed out](https://lnkd.in/p/gXmzS_qn). They're useful for catching mistakes, not for stopping someone trying.

Don't stop at checking what you granted, either. A role can pick up more access than you gave it directly: from roles it's a member of, from grants to `PUBLIC`, from owning objects, or from `SECURITY DEFINER` functions it can call. I built an open-source tool, [agent-db-scan](https://github.com/vaultkit-inc/agent-db-scan), to check what a credential can really do, because reading the grants yourself misses these.

Column grants are underrated. They let you keep a column away from the agent completely without creating a view for it. One side effect: `SELECT * FROM customers` now fails with `permission denied`, and agents love `SELECT *`. Put the allowed columns in the agent's instructions, or expect it to retry a few times.

Things to avoid: the [predefined role](https://www.postgresql.org/docs/current/predefined-roles.html) `pg_read_all_data` (Postgres 14+) reads everything, and the app's own user is never a "read-only role". On Postgres 14 and older, also run `REVOKE CREATE ON SCHEMA public FROM PUBLIC`, because every role can create objects in `public` by default there.

Where it stops: a column is either visible or it isn't. There's no "show the domain, hide the name". The role also can't tell one task from another. A debugging session and an analytics question get exactly the same access, and so does anyone else who gets hold of the password.

## Option 3: views

Views fill the gap column grants leave. Put a view in a separate schema, give the agent access to the view only, and shape the data on the way out:

```sql
CREATE SCHEMA agent;

CREATE VIEW agent.customers AS
SELECT id, plan, country, created_at,
       regexp_replace(email, '^[^@]+', '***') AS email
FROM public.customers;

GRANT USAGE ON SCHEMA agent TO agent_ro;
GRANT SELECT ON agent.customers TO agent_ro;
```

By default a view runs with its owner's permissions, so the agent doesn't need any access to `public.customers` itself. It sees `***@example.com` and never the real address.

Two things to watch. Simple views like this one can be written through, so grant `SELECT` only and nothing else. And if a view filters rows (`WHERE tenant_id = 42`), create it `WITH (security_barrier)`, or a cleverly written function in the agent's query can see rows the view was supposed to hide.

Where it stops: every rule is decided in advance. A new column, a new table or a new kind of question means a new view and a migration. That's fine for an app whose queries you know. It's harder for an agent, which I'll come back to in option 6.

## Option 4: row-level security

[Row-level security](https://www.postgresql.org/docs/current/ddl-rowsecurity.html) (RLS) limits which rows a role can see. The usual reason for agents is scoping one to a tenant.

The tricky part is how the policy knows which tenant. A common pattern is a session setting like `current_setting('app.tenant_id')`, set by your code before the agent's query runs. That doesn't hold up for agents. If the agent can run SQL, it can change the setting itself, and not only with `SET`: `SELECT set_config('app.tenant_id', '43', false)` does it inside a single statement, so filtering out multiple statements doesn't save you.

What the agent can't change is which role it logged in as. So tie the policy to the role instead:

```sql
-- one login role per tenant, all members of agent_ro
CREATE ROLE agent_tenant_42 LOGIN PASSWORD '...' IN ROLE agent_ro;

-- which tenant each agent role belongs to
CREATE TABLE agent_tenants (role_name text PRIMARY KEY, tenant_id bigint NOT NULL);
INSERT INTO agent_tenants VALUES ('agent_tenant_42', 42);
GRANT SELECT ON agent_tenants TO agent_ro;

ALTER TABLE orders ENABLE ROW LEVEL SECURITY;

CREATE POLICY agent_one_tenant ON orders
  FOR SELECT TO agent_ro
  USING (tenant_id = (SELECT tenant_id FROM agent_tenants
                      WHERE role_name = current_user));
```

A role that isn't in `agent_tenants` gets no rows, which is the failure mode you want.

Also keep in mind that superusers and roles with `BYPASSRLS` skip policies, and so does the table owner unless you `FORCE ROW LEVEL SECURITY`.

Where it stops: it's rows, not columns. It's tied to who is querying, not why. And one role per tenant gets heavy if you have a lot of tenants. You'll want option 2 or 3 alongside it.

## Option 5: an MCP server

This is what most people are actually doing right now: install a Postgres MCP server, give it a connection string, and let Claude Code, Cursor or whatever agent you use call it as a tool.

The good part is that the model never sees the connection string. The MCP server holds it and the agent just calls `query`. That's a real improvement over pasting credentials into a prompt.

But an MCP server is a way of connecting, not a permission system. The agent gets whatever the database user behind it has. Some servers have a "read-only" mode, and that's worth turning on, but don't make it your only protection. The original reference Postgres MCP server enforced read-only by wrapping queries in a read-only transaction, and [Datadog Security Labs showed](https://securitylabs.datadoghq.com/articles/mcp-vulnerability-case-study-SQL-injection-in-the-postgresql-mcp-server/) it could be escaped with stacked statements. Connect the server as the role from option 2.

Logging varies a lot between servers. Most will tell you which SQL ran. Very few can tell you which person started the session or what they were trying to do.

Good for: keeping credentials out of the model's context and making setup easy. Pair it with a read-only role, and a replica if load matters.

## Option 6: a policy layer

Every option so far works best when you know ahead of time what access is needed. With a normal app you do: you know the queries your code runs and you design permissions around them. Agents are useful exactly because you don't. An agent looking into a production issue might ask a question nobody planned for. You want it to have that freedom without handing it everything underneath.

That's what a policy layer is for. It sits in front of the database and decides on each query, instead of relying on what one role or view allows. The agent asks the layer for data, the layer checks the request against your rules, and only then runs the query with its own credentials. The agent never holds a database password at all.

Because it sees every request, a policy layer can do things that are hard to do with the database alone:

- mask values based on the request, not a fixed view
- treat requests differently, so a routine question runs straight away and a query touching sensitive tables waits for a person to approve it
- give access that expires, tied to a task, instead of a password that lives forever
- log who asked, which agent ran it, what came back, and why it was allowed

Whether a given product actually does all of that depends on how it's built, so check.

This is the space I'm building in with VaultKit, so take my view with that in mind. The honest trade-offs are that it's another thing to run, it adds a bit of latency to each query, and understanding SQL well enough to enforce rules on it is harder than it looks. Aggregates are a good example: a `MIN` over a group of one can return a single person's value while looking like a harmless total. I'll write about that one separately.

## Comparing the options

| | Stops writes | Limits rows | Limits columns | Masks values | Logs who asked and why |
|---|---|---|---|---|---|
| Read replica | Yes | No | No | No | No |
| Read-only role | Yes, if nothing else grants writes | No | Yes | No | No |
| Views | If you grant SELECT only | Yes | Yes | Yes, fixed rules | No |
| Row-level security | Not by itself | Yes | No | No | No |
| MCP server | Depends on the role behind it | Depends | Depends | Depends | Depends |
| Policy layer | Can enforce | Can enforce | Can enforce | Can enforce, per request | Can provide |

The pattern: the database options are solid at what they do, and you should use them, but each covers one part, and all of them are decided in advance. Nothing built into Postgres knows which person started the task or why the agent wants the data. That has to live somewhere outside the database.

A setup I'd be comfortable with for most teams: a replica, a dedicated read-only role with column grants or views, and either an MCP server running as that role (small team, low-risk data) or a policy layer in front of it (customer PII, or anything you'd have to explain to an auditor).

## A checklist, whichever you pick

- Give the agent its own database role. Never the app's user, never yours.
- Keep the connection string out of prompts, chat history and anything you commit.
- Grant tables and columns one by one. No `pg_read_all_data`, no superuser.
- Check what the role can really do, including inherited roles, `PUBLIC` grants and functions, not just what you granted.
- Set a `statement_timeout` and cap how many rows come back, knowing the agent can change a timeout if it runs raw SQL.
- Point the agent at a replica if a bad query could hurt production.
- Hide or mask PII columns: emails, names, addresses, anything payment related.
- Log every query along with who started the session and why.
- Prefer access that expires over a password that lives forever, and rotate the one you have.
- Test it before you trust it, on staging or a throwaway copy, never production. Try an `INSERT`, `SELECT * FROM customers`, and a stacked statement like `SELECT 1; DELETE FROM orders`. Every one should fail. Then try `set_config` on any setting your policies rely on: the call itself will succeed, so check that it doesn't change what the agent can see. Then run a few queries the agent is supposed to answer and make sure those still work.

If you're wiring agents up to production data and want to compare notes, I'm at founders@vaultkit.io.
