const Logger = require('../utils/logger');
const { sendDigest } = require('../tasks/dailyDigest');

/**
 * Handle slash command interactions
 */
module.exports = {
  name: 'interactionCreate',
  once: false,
  async execute(interaction) {
    // Only handle slash commands
    if (!interaction.isChatInputCommand()) return;

    const { commandName } = interaction;

    if (commandName === 'test-digest') {
      try {
        await interaction.deferReply({ ephemeral: true });
        
        Logger.info('Manual digest test triggered via command');
        await sendDigest(interaction.client, interaction.client.config);
        
        await interaction.editReply('✅ Digest compiled and sent!');
      } catch (error) {
        Logger.error('Error running test digest', error.message);
        await interaction.editReply(`❌ Error: ${error.message}`);
      }
    }

    if (commandName === 'create-test-post') {
      try {
        await interaction.deferReply({ ephemeral: true });

        const forum = await interaction.client.channels.fetch(process.env.FORUM_CHANNEL_ID);
        
        const testMessage = `This is an automated test post created at ${new Date().toLocaleTimeString()} #announcement`;
        
        const thread = await forum.threads.create({
          name: `🧪 Test Post - ${new Date().toLocaleTimeString()}`,
          message: {
            content: testMessage
          }
        });

        Logger.info(`✓ Created test forum post: ${thread.name}`);
        await interaction.editReply(`✅ Test post created: [${thread.name}](https://discord.com/channels/${thread.guildId}/${thread.id})\n\nNow run \`/test-digest\` to compile and send the digest!`);
      } catch (error) {
        Logger.error('Error creating test post', error.message);
        await interaction.editReply(`❌ Error: ${error.message}`);
      }
    }

    if (commandName === 'run-digest-now') {
      try {
        await interaction.deferReply({ ephemeral: true });
        
        Logger.info('Manual digest triggered via command');
        await sendDigest(interaction.client, interaction.client.config);
        
        await interaction.editReply('✅ Digest compiled and sent!');
      } catch (error) {
        Logger.error('Error running digest', error.message);
        await interaction.editReply(`❌ Error: ${error.message}`);
      }
    }
  }
};