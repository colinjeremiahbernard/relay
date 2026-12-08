# Relay — Operations Inbox

Relay helps operations teams turn emails and chat messages into reviewable work items. It drafts a title and summary, suggests a team and priority, and shows which terms informed its routing suggestion. A reviewer can edit the draft before approving it.

## Run locally

Install Node.js, then run this command from the project folder:

```sh
node server.mjs
```

Open http://localhost:3000. No dependencies to install or API keys to configure.

## Try the workflow

Choose **New request → Use example → Draft request**. Review the original message and the suggested fields, then save the request for review or approve it.

Relay uses a lightweight classifier trained on sample requests. The prototype stores requests in your browser and records approvals in Relay.
