# Code Citations

## License: unknown
https://github.com/iernie/linkbot/blob/5b4386da9f3b885d3d9b9cf0fdbe51c518a21d84/index.js

```
The error is happening because `config` is undefined when the ready event is called. Discord's ready event only passes the client, not additional arguments. 

The fix is to store the config on the client object so events can access it. In [src/index.js](src/index.js), after loading config, add it to the client:

**In index.js, after loading config (around line 11), add:**

```javascript
// Load configuration
const config = require('./config.json');

// Store config on client for events to access
```

Then in the event loader (around line 60), pass only client:

```javascript
if (event.once) {
  client.once(event.name, (...args) => event.execute(...args));
} else {
  client.on(event.name, (...args) => event.execute(...args));
}
```

And in [src/events/ready.js](src/events/ready.js), update the function signature to get config from client:

```javascript
async execute(client) {
  Logger.info(`✓ Bot logged in as ${client.user.tag}`);

  try {
    // Get guild
    const guild = await client.guilds.fetch(process.env.GUILD_ID);
    Logger.info(`✓ Guild found: ${guild.name}`);

    //
```

