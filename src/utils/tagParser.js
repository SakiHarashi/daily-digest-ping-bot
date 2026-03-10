/**
 * Utility to extract hashtags from message content
 * and filter them by configured tag mappings
 */

class TagParser {
  /**
   * Extract hashtags from content
   * @param {string} content - The message content to parse
   * @returns {string[]} Array of tag names (lowercase, without # symbol, deduplicated)
   */
  static extractTags(content) {
    if (!content || typeof content !== 'string') {
      return [];
    }

    // Match hashtags: # followed by one or more word characters
    const hashtagRegex = /#(\w+)/g;
    const matches = content.matchAll(hashtagRegex);
    
    // Extract tag names and normalize (lowercase, deduplicate)
    const tags = new Set();
    for (const match of matches) {
      tags.add(match[1].toLowerCase());
    }

    return Array.from(tags);
  }

  /**
   * Extract and filter tags by config mappings
   * @param {string} content - The message content to parse
   * @param {Object} tagMappings - Config object with tag to role mappings
   * @returns {string[]} Array of valid mapped tag names
   */
  static extractMappedTags(content, tagMappings) {
    const allTags = this.extractTags(content);
    
    // Filter to only tags that have mappings
    return allTags.filter(tag => tag in tagMappings);
  }

  /**
   * Get all roles for a set of tags
   * @param {string[]} tags - Array of tag names
   * @param {Object} tagMappings - Config object with tag to role mappings
   * @returns {Set<string>} Set of unique role IDs
   */
  static getRoleIdsForTags(tags, tagMappings) {
    const roleIds = new Set();
    
    for (const tag of tags) {
      if (tag in tagMappings) {
        roleIds.add(tagMappings[tag]);
      }
    }

    return roleIds;
  }
}

module.exports = TagParser;
