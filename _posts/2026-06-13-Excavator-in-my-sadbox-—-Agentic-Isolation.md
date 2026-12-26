---
title: Excavator in My Sandbox — Agentic Isolation
kind: Blog
author: Altoid0
tags: [AI, agents, containers, sandboxes]
---

In my quest to employmentmaxx I forgot about this blog so now's my turn to add to the AI security slop pile. No AI was used to write this so hopefully this is more engaging than the claude sessions you've been staring at all day.

## Lets Talk About the Excavator in the Room
> What is he even talking about?

Agent isolation is probably the single biggest concern as we grew to give LLMs tools access to our the same compute and filesystem that houses the rest of our data. If regular code static code is a like a shovel in a sandbox, these hostile-by-design coding agents are like excavators. I mean, we've all seen the the [posts about people destroying their drives instantaneously with AI agents](https://www.reddit.com/r/google_antigravity/comments/1p82or6/google_antigravity_just_deleted_the_contents_of/). The simplest and correct solution is some type of local system guardrail. This post will be exploring the different approaches of agent isolation employed by coding agents like Claude Code and Codex, from tool specific guardrails to containers to native sandboxes.

Most notably, this blog does not consider guardrails for agentic capabilities that extend outside the local system. The issues we read about, like the [Meta Supperintelligence director using her superintelliegence to delete her inbox with openclaw](https://x.com/summeryue0/status/2025774069124399363) or devs deleting production databases are the result of exercising a broken security model (blind trust in a non-deterministic system) with non-atomic semi-irreversible changes.

> People pulled the grenade pin and were surprised when it exploded

No amount of local sandboxing was going to fix that.

### Network isolation
Network isolation is another a key gardrail. Often times we'll see it bundled with the filesystem isolation mechanism since a lot of container platforms support controls for both. However, network sandboxing is vast topic that deserves its own post so we'll largely exclude it from this post.


## Flavors of Agentic Sandboxing
https://www.truefoundry.com/blog/claude-code-sandboxing#:~:text=Claude%20Code%20routes%20sandboxed%20network,confirmation%20for%20newly%20requested%20domains.

https://code.claude.com/docs/en/permissions
"	Auto-approves tool calls with background safety checks that verify actions align with your request. Currently a research preview" I'm not sure that would have solved this issue https://github.com/anthropics/claude-code/issues/12637 since claude muight have thought its actions aligned with the prompt intent

https://code.claude.com/docs/en/sandboxing
"Commands that cannot be sandboxed, such as those needing network access to non-allowed hosts, fall back to the regular permission flow" So in theory you could append a bad command to curl and it would be gg?

Scenarios to validate:
1. Whether or not Claude in the SRT environment creates nested sandboxes
2. Whether or not locally hosted applications on the host are accessible inside the container 













