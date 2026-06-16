---
Links: https://github.com/containers/bubblewrap
---

## Notes
- there is no support for Windows Sandboxes. 
- Sandbox is not Enabled out of the box, and even when you enable it, it's usually per project. You have to go out of your way to enable it globally. 
---

### Questions: If the bash command has to make changes to the local filesystem what security benefit does it even provide?
### Answer: https://code.claude.com/docs/en/sandboxing#how-sandboxing-works.
 So basically, it's directory-level isolation with temp dirs, main project dir, and worktree write back to parent project git dir so that git commit and shit works.

### Question: figure out what arguments Claude Code is actually passing to bubble wrap.
### Answer: Probably found in here https://github.com/anthropic-experimental/sandbox-runtime, https://github.com/copilot/share/021c533c-0b24-84f3-b952-384140362858
bwrap is the outer sandbox.
It sets up the main Linux isolation boundary: filesystem mounts, network namespace, PID namespace, and /proc.

Filesystem restrictions are expressed entirely as bwrap mount rules.
--ro-bind, --bind, --tmpfs, and /dev/null mounts are used to allow, deny, or hide paths.

Non-existent denied paths are specially handled.
The runtime mounts /dev/null or an empty directory at the first missing component so the sandbox can’t create a denied path later.

--tmpfs is the read-deny mechanism for directories.
It hides the real directory contents, then selectively re-binds any explicitly allowed subpaths.

PID isolation has two modes.

Default: --unshare-pid --proc /proc
Weaker nested mode: --unshare-pid --unshare-user --bind /proc /proc
The weaker PID mode exists mainly for Docker-like environments.
It forces bwrap down a user-namespace path so it can run where the strict mode may fail.

apply-seccomp is a second sandbox layer inside bwrap.
Its main purpose is to block Unix socket creation via seccomp, not to replace bwrap’s isolation.

Seccomp’s primary unique value here is blocking AF_UNIX socket creation.
The rest of the setup around it is mostly enabling machinery, not the core protection.

Network access on Linux is proxy-based, not kernel-domain-filter-based.
bwrap gives network isolation; the host-side proxy enforces domain allow/deny rules.

The “proxy” is a Node.js server running on the host.
It’s created by the sandbox runtime and makes the actual allow/deny decision.

socat is the transport bridge, not the policy engine.

Inside sandbox: listens on localhost ports
On host: listens on Unix sockets and forwards to the Node proxy
The Unix socket is just a file path endpoint.
bwrap bind-mounts that socket file into the sandbox so in-sandbox socat can connect to it.

The host-side socat exists to bridge the Unix socket to the host proxy port.
It does not decide whether traffic is allowed.

Final traffic path for a proxied request is:
curl -> in-sandbox socat -> bind-mounted Unix socket -> host socat -> host Node proxy -> upstream

Final conclusion:
The sandbox’s security model is a layered system:

bwrap enforces namespace and filesystem boundaries
proxy logic enforces network allow/deny policy
socat is just plumbing between those layers
seccomp mainly prevents Unix socket creation by the final user command

### Question: How do commands and code inside the container know to use the proxy? 


### Question: The documentation said that some commands can't be run in The Bash Sandbox. Figure out what commands it's talking about. 