const { ChannelType } = require('discord.js');
const fs = require('fs').promises;
const path = require('path');
const Logger = require('../utils/logger');

/**
 * Register slash commands with Discord
 */
async function registerCommands(client) {
  try {
    const commandsPath = path.join(__dirname, '../commands');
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
 * Bot ready event handler
 * Validates configuration and checks that all required channels and roles exist
 */
module.exports = {
  name: 'ready',
  once: true,
  async execute(client) {
    Logger.info(`✓ Bot logged in as ${client.user.tag}`);

    try {
      // Get guild
      const guild = await client.guilds.fetch(process.env.GUILD_ID);
      Logger.info(`✓ Guild found: ${guild.name}`);

      // Validate forum channel
      const forumChannel = await client.channels.fetch(process.env.FORUM_CHANNEL_ID);
      if (forumChannel.type !== ChannelType.GuildForum) {
        throw new Error(`Channel ${process.env.FORUM_CHANNEL_ID} is not a forum channel`);
      }
      Logger.info(`✓ Forum channel found: #${forumChannel.name}`);

      // Log available forum tags with their IDs
      Logger.info('Available forum tags for mapping:');
      if (forumChannel.availableTags && forumChannel.availableTags.length > 0) {
        for (const tag of forumChannel.availableTags) {
          Logger.info(`  - "${tag.name}": "${tag.id}"`);
        }
      } else {
        Logger.warn('No tags found in forum channel');
      }

      // Validate digest channel
      const digestChannel = await client.channels.fetch(process.env.DIGEST_CHANNEL_ID);
      if (!digestChannel.isTextBased()) {
        throw new Error(`Channel ${process.env.DIGEST_CHANNEL_ID} is not a text channel`);
      }
      Logger.info(`✓ Digest channel found: #${digestChannel.name}`);

      // Validate all roles in config mappings exist
      const tagMappings = client.config.tagMappings;
      for (const [tag, roleId] of Object.entries(tagMappings)) {
        const role = await guild.roles.fetch(roleId);
        if (!role) {
          throw new Error(`Role ${roleId} (for tag #${tag}) not found in guild`);
        }
        Logger.info(`✓ Role found for tag #${tag}: @${role.name}`);
      }

      // Register slash commands (after validation, with authenticated client)
      await registerCommands(client);

      Logger.info('✓ All validations passed. Bot is ready!');
    } catch (error) {
      Logger.error('Failed to validate bot configuration', error.message);
      process.exit(1);
    }
  }
};