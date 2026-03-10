# Discord Forum Digest Bot

A Discord bot that monitors a forum channel for new posts, extracts hashtags, maps them to server roles, and sends daily digests with role-specific post summaries.

## Features

- 🔍 **Forum Monitoring**: Automatically monitors a Discord forum channel for new posts
- 🏷️ **Tag-Based Routing**: Extracts hashtags (#tag) from posts and maps them to roles
- 📬 **Daily Digests**: Compiles new posts by role and sends formatted embed messages
- 🔗 **Clickable Links**: Each post includes a direct link to the forum thread
- ✅ **Duplicate Prevention**: Tracks processed posts to avoid repeating digests
- ⏰ **Scheduled Delivery**: Sends digest at a configured time daily (default: noon EST)

## Getting Started

### Prerequisites

- Node.js 16+ ([Download](https://nodejs.org))
- A Discord server with appropriate permissions
- A Discord bot token

### Installation

1. **Clone or download this repository**

2. **Install dependencies**
   ```bash
   npm.cmd install
   ```

3. **Set up environment variables**
   - Copy `.env.example` to `.env`
   - Fill in required values (see below)

4. **Configure tag-to-role mappings**
   - Edit `src/config.json`
   - Map hashtags to role IDs

5. **Start the bot**
   ```bash
   npm.cmd start
   ```

## Configuration

### Environment Variables (`.env`)

Create `.env` from `.env.example` and populate:

```env
# Your Discord bot token (keep this SECRET!)
DISCORD_TOKEN=YOUR_BOT_TOKEN_HERE

# Your Discord server ID
GUILD_ID=YOUR_SERVER_ID_HERE

# Forum channel to monitor for posts
FORUM_CHANNEL_ID=YOUR_FORUM_CHANNEL_ID_HERE

# Channel where digests are sent
DIGEST_CHANNEL_ID=YOUR_DIGEST_CHANNEL_ID_HERE
```

### Config File (`src/config.json`)

Maps hashtags to server roles:

```json
{
  "tagMappings": {
    "announcement": "123456789012345678",
    "alert": "234567890123456789",
    "update": "345678901234567890"
  },
  "digestTimeZone": "America/New_York",
  "digestTime": "0 12 * * *"
}
```

**Example Usage:**
- Forum post content: `"Check this out #announcement #alert"`
- Result: Roles mapped to `announcement` and `alert` receive digest with this post
- Unrecognized tags are silently ignored

### Cron Schedule Format

The `digestTime` value uses cron syntax:

```
digestTime: "0 12 * * *"
             ↓  ↓  ↓ ↓ ↓
        minute  hr day mo dow
```

**Common examples:**
- `"0 9 * * *"` → 9:00 AM daily
- `"0 12 * * *"` → 12:00 PM daily (default)
- `"0 18 * * *"` → 6:00 PM daily
- `"0 12 * * 1-5"` → 12:00 PM weekdays only

## Getting Discord IDs

### Bot Token

1. Go to [Discord Developer Portal](https://discord.com/developers/applications)
2. Create a new application
3. Go to "Bot" → "Add Bot"
4. Under TOKEN, click "Copy"
5. Paste into `.env` as `DISCORD_TOKEN`

**Permissions needed:**
- Send Messages
- Embed Links
- Mention @everyone, @here, and All Roles

### Guild (Server) ID

1. Enable Developer Mode in Discord (User Settings → Advanced → Developer Mode)
2. Right-click your server name at top left
3. Click "Copy Server ID"

### Channel IDs

1. With Developer Mode enabled, right-click the channel name
2. Click "Copy Channel ID"

**Two channels needed:**
- **Forum Channel**: The forum to monitor (right-click forum name)
- **Digest Channel**: Where digests are sent (text channel)

### Role IDs

1. With Developer Mode enabled, right-click the role name
2. Click "Copy Role ID"
3. Add to `src/config.json` in `tagMappings`

## How It Works

### Daily Digest Flow

1. **Scheduled Trigger** ⏰
   - At configured time (default: noon EST), the cron job triggers

2. **Forum Scan** 🔍
   - Bot fetches all active threads in the forum channel
   - Skips any threads already processed (stored in `data/state.json`)

3. **Tag Extraction** 🏷️
   - For each new post, extracts all hashtags from content
   - Filters tags to only those configured in `config.json`

4. **Role Grouping** 👥
   - Groups posts by the roles that should receive them
   - One role can be listed multiple times if mapped to different tags

5. **Digest Sending** 📬
   - For each role with new posts:
     - Creates an embed message with all relevant posts
     - Mentions the role (`@everyone`, `@role`, etc.)
     - Sends to the configured digest channel
     - Each post shows title, link, and tags

6. **State Tracking** ✅
   - Marks all processed posts so they won't appear in future digests
   - State persisted to `data/state.json`

### Example

**Forum post:**
```
Title: "New projects for you!"
Content: "These new projects could interest you:"
Author: @admin
```

**Result:**
- Post added to digest for role mapped to `#alert`
- Post added to digest for role mapped to `#update`
- Both roles receive the digest mention at scheduled time
- Post link allows members to jump to forum thread
- Post won't appear in future digests

## Project Structure

```
ping-bot/
├── src/
│   ├── index.js                    # Bot entry point & initialization
│   ├── config.json                 # Tag-to-role mappings (EDIT THIS)
│   ├── events/
│   │   └── ready.js                # Bot startup validation
│   ├── tasks/
│   │   └── dailyDigest.js          # Daily digest compilation & sending
│   └── utils/
│       ├── logger.js               # Logging utility
│       ├── tagParser.js            # Hashtag extraction
│       └── stateManager.js         # Processed posts tracking
├── data/
│   └── state.json                  # Generated: processed posts list
├── .env                            # Generated: environment variables (DO NOT COMMIT)
├── .env.example                    # Template for .env (commit this)
├── package.json
├── .gitignore
└── README.md                       # This file
```

## Troubleshooting

### Bot doesn't start
- Check that all environment variables are set in `.env`
- Verify bot token is valid and bot has appropriate permissions
- Check console output for specific error messages

### Digest not sending
- Verify digest time in `config.json` is in correct cron format
- Check that guild, channels, and roles exist and bot has permissions
- Look at console logs to see if digest compiled successfully
- Ensure forum has active posts with mapped tags

### Posts not being picked up
- Check that post content contains hashtags (e.g., `#alert`)
- Verify hashtags are in lowercase in `config.json`
- Hashtags must use `#` symbol; other text won't be recognized
- Bot must have permission to visit forum channel

### Role mention not working
- Verify role ID is correct in `config.json`
- Ensure bot has permission to mention roles
- Check that role is not "mention @everyone"

### State not persisting
- Ensure `data/` folder exists and bot has write permissions
- Check file permissions on `data/state.json`
- On Windows, ensure path is correctly formatted

## Development

### Extending the Bot

The bot is designed to be extended. Possible future enhancements:

1. **Post Details**: Extract and display additional fields (author, timestamps, etc.)
2. **Multiple Forums**: Monitor multiple forum channels with different configs
3. **Archive Handling**: Include archived posts in digest
4. **Commands**: Add Discord slash commands to manage mappings dynamically
5. **Database**: Migrate state from JSON to a database (SQLite, MongoDB)
6. **Weekly Digests**: Add option for weekly or custom frequency digests
7. **Filtering**: Add date range filters or post count limits

### Logging

The bot logs all activities with timestamps:
- `[timestamp] [INFO]` - Normal operations
- `[timestamp] [WARN]` - Warnings (non-fatal issues)
- `[timestamp] [ERROR]` - Errors (operations that failed)

Check console output during development to debug issues.

## File Descriptions

| File | Purpose |
|------|---------|
| `src/index.js` | Initializes Discord client, loads config, starts bot |
| `src/config.json` | User-configurable tag-to-role mappings |
| `src/events/ready.js` | Validates all configuration on startup |
| `src/tasks/dailyDigest.js` | Core logic: fetches posts, compiles digest, sends messages |
| `src/utils/logger.js` | Simple logging with timestamps |
| `src/utils/tagParser.js` | Regex-based hashtag extraction and filtering |
| `src/utils/stateManager.js` | JSON file-based tracking of processed posts |
| `data/state.json` | Runtime-generated: list of processed post IDs |
| `.env.example` | Template for environment variables |

## Notes

- **State Management**: Uses JSON file (`data/state.json`) for simplicity. Can be migrated to a database later.
- **Timezone**: Defaults to America/New_York (EST). Change in `config.json` to use different timezone.
- **Rate Limiting**: Discord API has rate limits. Current design respects these; performance tested with ~100 posts.
- **Error Resilience**: If one role's digest fails, others still send. Most errors are logged.

## Support

For questions or issues:
1. Check console output for error messages (run with `npm.cmd start`)
2. Verify all IDs are correct (use Developer Mode)
3. Ensure bot has all required permissions
4. Check `config.json` syntax is valid JSON

---

**Created**: March 10, 2026
**Bot Version**: 1.0.0
