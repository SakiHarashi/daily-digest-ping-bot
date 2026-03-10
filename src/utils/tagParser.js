/**
 * Utility to extract forum tags from Discord threads
 * and filter them by configured tag mappings
 */

class TagParser {
  /**
   * Extract forum tag IDs from a thread
   * @param {ThreadChannel} thread - The forum thread/post
   * @returns {string[]} Array of forum tag IDs applied to the thread
   */
  static extractForumTags(thread) {
    if (!thread || !thread.appliedTags) {
      return [];
    }

    return thread.appliedTags;
  }

  /**
   * Extract forum tags that have role mappings
   * @param {ThreadChannel} thread - The forum thread/post
   * @param {Object} tagMappings - Config object with tag ID to role mappings
   * @returns {string[]} Array of forum tag IDs that have role mappings
   */
  static extractMappedTags(thread, tagMappings) {
    const allTags = this.extractForumTags(thread);
    
    // Filter to only tags that have mappings
    return allTags.filter(tagId => tagId in tagMappings);
  }

  /**
   * Get all roles for a set of forum tag IDs
   * @param {string[]} tagIds - Array of forum tag IDs
   * @param {Object} tagMappings - Config object with tag ID to role mappings
   * @returns {Set<string>} Set of unique role IDs
   */
  static getRoleIdsForTags(tagIds, tagMappings) {
    const roleIds = new Set();
    
    for (const tagId of tagIds) {
      if (tagId in tagMappings) {
        roleIds.add(tagMappings[tagId]);
      }
    }

    return roleIds;
  }

  /**
   * Get tag name from forum channel
   * @param {ForumChannel} forum - The forum channel
   * @param {string} tagId - The tag ID
   * @returns {string} The tag name, or the ID if not found
   */
  static getTagName(forum, tagId) {
    if (!forum || !forum.availableTags) {
      return tagId;
    }

    const tag = forum.availableTags.find(t => t.id === tagId);
    return tag ? tag.name : tagId;
  }
}

module.exports = TagParser;
