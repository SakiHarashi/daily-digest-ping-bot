/**
 * Daily digest task - scheduled to run at configured time (default: noon EST)
 * Compiles new forum posts by tag and prepares for role-based notifications
 */

const { CronJob } = require('cron');
const { EmbedBuilder, ChannelType } = require('discord.js');
const Logger = require('../utils/logger');
const TagParser = require('../utils/tagParser');
const StateManager = require('../utils/stateManager');

// Initialize state manager
const state = new StateManager('./data/state.json');

/**
 * Format a single post as an embed field
 * @param {Object} post - Post data object
 * @returns {Object} Object with name and value for embed field
 */
function formatPostField(post) {
  const fieldName = `📌 ${post.title}`;
  const fieldValue = `[Open Post](${post.url})`;
  
  return { name: fieldName, value: fieldValue, inline: false };
}

/**
 * Create and send digest embed for a role
 * @param {Client} client - Discord client
 * @param {string} roleId - Role ID
 * @param {Array} posts - Array of post objects for this role
 * @param {Guild} guild - Discord guild
 * @returns {Promise<void>}
 */
async function sendRoleDigest(client, roleId, posts, guild) {
  try {
    if (!posts || posts.length === 0) {
      Logger.info(`No new posts for role ${roleId}, skipping`);
      return;
    }

    // Fetch role
    const role = await guild.roles.fetch(roleId);
    if (!role) {
      Logger.error(`Could not fetch role ${roleId}`);
      return;
    }

    // Fetch digest channel
    const digestChannelId = process.env.DIGEST_CHANNEL_ID;
    const digestChannel = await client.channels.fetch(digestChannelId);
    
    if (!digestChannel || !digestChannel.isTextBased()) {
      throw new Error('Digest channel is not text-based or not found');
    }

    // Create embed
    const embed = new EmbedBuilder()
      .setColor('#5865F2') // Discord blue
      .setTitle(`📬 Daily Digest for @${role.name}`)
      .setDescription(`These new projects are available: (${posts.length} new)`)
      .setFooter({ text: 'Posted at ' + new Date().toLocaleString('de-DE', { timeZone: 'Europe/Berlin' }) + ' CET' })
      .setTimestamp();

    // Add each post as a field
    for (const post of posts) {
      embed.addFields(formatPostField(post));
    }

    // Create message content with role mention
    const messageContent = `<@&${roleId}>`;

    // Send message
    await digestChannel.send({
      content: messageContent,
      embeds: [embed]
    });

    Logger.info(`✓ Sent digest for @${role.name} with ${posts.length} post(s) to #${digestChannel.name}`);

  } catch (error) {
    Logger.error(`Error sending digest for role ${roleId}`, error.message);
  }
}

/**
 * Fetch all active forum threads and compile new posts by role
 * @param {Client} client - Discord client
 * @param {Object} config - Configuration object with tag mappings
 * @returns {Object} Object with roleId -> posts mapping
 */
async function compileDigest(client, config) {
  try {
    // Fetch forum channel
    const forumChannelId = process.env.FORUM_CHANNEL_ID;
    const forum = await client.channels.fetch(forumChannelId);

    if (forum.type !== ChannelType.GuildForum) {
      throw new Error('Channel is not a forum channel');
    }

    Logger.info(`Fetching posts from forum: #${forum.name}`);

    // Fetch all active threads in forum
    const result = await forum.threads.fetchActive();
    const threads = result.threads;
    Logger.info(`Found ${threads.size} active thread(s) in forum`);

    // Data structure: roleId -> array of posts
    const digestByRole = {};

    // Initialize empty arrays for each role
    for (const roleId of Object.values(config.tagMappings)) {
      digestByRole[roleId] = [];
    }

    // Process each thread
    let newPostCount = 0;
    for (const thread of threads.values()) {
      // Skip if already processed
      if (state.isProcessed(thread.id)) {
        Logger.info(`Skipping already-processed post: ${thread.name}`);
        continue;
      }

      try {
        // Fetch the thread's starter message (the initial post)
        const starterMessage = await thread.fetchStarterMessage();
        
        if (!starterMessage) {
          Logger.warn(`No starter message found for thread: ${thread.name}`);
          continue;
        }

        // Extract forum tags applied to this thread
        const appliedTagIds = TagParser.extractMappedTags(thread, config.tagMappings);

        if (appliedTagIds.length === 0) {
          Logger.info(`No mapped forum tags found in post: ${thread.name}`);
          state.addProcessedPost(thread.id);
          continue;
        }

        // Get all roles for this post's tags
        const roleIds = TagParser.getRoleIdsForTags(appliedTagIds, config.tagMappings);

        // Get tag names for logging
        const tagNames = appliedTagIds.map(tagId => TagParser.getTagName(forum, tagId));

        // Add post to digest for each relevant role
        const postData = {
          threadId: thread.id,
          title: thread.name,
          url: `https://discord.com/channels/${thread.guildId}/${thread.id}`,
          tags: tagNames,
          authorId: starterMessage.author.id,
          authorName: starterMessage.author.username,
          createdAt: thread.createdAt
        };

        for (const roleId of roleIds) {
          digestByRole[roleId].push(postData);
          Logger.info(`Added post "${thread.name}" to digest for role ${roleId} (tags: ${tagNames.join(', ')})`);
        }

        // Mark as processed
        state.addProcessedPost(thread.id);
        newPostCount++;

      } catch (error) {
        Logger.error(`Error processing thread ${thread.name}`, error.message);
      }
    }

    Logger.info(`Compiled digest with ${newPostCount} new post(s)`);
    return digestByRole;

  } catch (error) {
    Logger.error('Error compiling digest', error.message);
    throw error;
  }
}

/**
 * Main digest send function
 * Compiles digest and sends to appropriate channel (Phase 6 will handle sending)
 */
async function sendDigest(client, config) {
  try {
    // Load state from disk
    await state.load();

    Logger.info('Starting daily digest compilation...');
    const digestByRole = await compileDigest(client, config);

    // Fetch guild for role resolution
    const guild = await client.guilds.fetch(process.env.GUILD_ID);

    // Send digest for each role with new posts
    let totalSent = 0;
    for (const [roleId, posts] of Object.entries(digestByRole)) {
      if (posts.length > 0) {
        await sendRoleDigest(client, roleId, posts, guild);
        totalSent++;
      }
    }

    Logger.info(`Daily digest complete. Sent ${totalSent} digest message(s).`);

  } catch (error) {
    Logger.error('Failed to send digest', error.message);
  }
}

/**
 * Setup the daily digest cron job
 * @param {Client} client - Discord client
 * @param {Object} config - Configuration object
 */
function setupDigestJob(client, config) {
  try {
    const cronTime = config.digestTime || '0 12 * * *'; // Default: noon daily
    const timeZone = config.digestTimeZone || 'America/New_York';

    Logger.info(`Setting up daily digest job: "${cronTime}" (${timeZone})`);

    const job = new CronJob(
      cronTime,
      () => sendDigest(client, config),
      null,
      true, // Start immediately
      timeZone
    );

    Logger.info('✓ Daily digest cron job started');

    // Store job on client for potential future control
    client.digestJob = job;

  } catch (error) {
    Logger.error('Failed to setup digest cron job', error.message);
    throw error;
  }
}

/**
 * Graceful shutdown - ensure state is saved before process exits
 */
process.on('SIGTERM', async () => {
  Logger.info('SIGTERM received, saving state...');
  await state.forceSave();
  process.exit(0);
});

process.on('SIGINT', async () => {
  Logger.info('SIGINT received, saving state...');
  await state.forceSave();
  process.exit(0);
});

module.exports = {
  setup: (client, config) => {
    setupDigestJob(client, config);
    return Promise.resolve();
  },
  compileDigest,
  sendDigest
};
