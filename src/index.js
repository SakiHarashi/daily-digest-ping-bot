require('dotenv').config();
const { Client, GatewayIntentBits, Collection } = require('discord.js');
const fs = require('fs').promises;
const path = require('path');
const Logger = require('./utils/logger');

// Load configuration
const config = require('./config.json');

// Validate required environment variables
const requiredEnvVars = ['DISCORD_TOKEN', 'GUILD_ID', 'FORUM_CHANNEL_ID', 'DIGEST_CHANNEL_ID'];
for (const envVar of requiredEnvVars) {
  if (!process.env[envVar]) {
    Logger.error(`Missing required environment variable: ${envVar}`);
    process.exit(1);
  }
}

// Initialize Discord.js client with required intents
const client = new Client({
  intents: [
    GatewayIntentBits.Guilds,
    GatewayIntentBits.GuildMessages,
    GatewayIntentBits.DirectMessages,
    GatewayIntentBits.MessageContent
  ]
});

// Store config on client for events to access
client.config = config;

// Initialize collections for commands and tasks
client.commands = new Collection();
client.tasks = [];

/**
 * Load event handlers from events directory
 */
async function loadEvents() {
  const eventsPath = path.join(__dirname, 'events');
  const eventFiles = await fs.readdir(eventsPath);
  const jsFiles = eventFiles.filter(file => file.endsWith('.js'));

  for (const file of jsFiles) {
    const event = require(path.join(eventsPath, file));
    
    if (event.once) {
      client.once(event.name, (...args) => event.execute(...args));
    } else {
      client.on(event.name, (...args) => event.execute(...args));
    }
    
    Logger.info(`✓ Event loaded: ${file}`);
  }
}

/**
 * Load scheduled tasks from tasks directory
 */
async function loadTasks() {
  const tasksPath = path.join(__dirname, 'tasks');
  try {
    const taskFiles = await fs.readdir(tasksPath);
    const jsFiles = taskFiles.filter(file => file.endsWith('.js'));

    for (const file of jsFiles) {
      const task = require(path.join(tasksPath, file));
      
      if (task.setup) {
        await task.setup(client, config);
        Logger.info(`✓ Task loaded: ${file}`);
      }
    }
  } catch (error) {
    if (error.code !== 'ENOENT') {
      Logger.error('Error loading tasks', error.message);
    }
  }
}

/**
 * Register slash commands with Discord
 */
async function registerCommands() {
  try {
    const commandsPath = path.join(__dirname, 'commands');
    const commandFiles = await fs.readdir(commandsPath);
    const jsFiles = commandFiles.filter(file => file.endsWith('.js'));
    
    const commands = [];
    for (const file of jsFiles) {
      const command = require(path.join(commandsPath, file));
      commands.push({
        name: command.name,
        description: command.description
      });
    }

    if (commands.length > 0) {
      const guild = await client.guilds.fetch(process.env.GUILD_ID);
      await guild.commands.set(commands);
      Logger.info(`✓ Registered ${commands.length} slash command(s)`);
    }
  } catch (error) {
    Logger.error('Error registering commands', error.message);
  }
}

/**
 * Initialize bot
 */
async function init() {
  try {
    Logger.info('Initializing bot...');
    
    await loadEvents();
    await loadTasks();
    // Don't call registerCommands here - it will be called from the ready event
    
    await client.login(process.env.DISCORD_TOKEN);
  } catch (error) {
    Logger.error('Failed to initialize bot', error.message);
    process.exit(1);
  }
}

// Handle process errors
process.on('unhandledRejection', error => {
  Logger.error('Unhandled Promise Rejection', error);
});

process.on('uncaughtException', error => {
  Logger.error('Uncaught Exception', error);
  process.exit(1);
});

// Start the bot
init();