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
  }
};